import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ApiErrorCode,
  AuditActions,
  AuditEntityType,
  type Car,
  type CarOutputAction,
  type CarOutputCommandResult,
  type TenantContext,
} from '@fuel-carrier/shared-types';
import { and, eq, isNull, sql } from 'drizzle-orm';
import Redis from 'ioredis';
import { AuditLogService } from '../audit-logs/audit-log.service';
import {
  buildAuditContext,
  fetchCompanyName,
  formatAuditCarLabel,
} from '../audit-logs/audit-log.utils';
import { CarsReader } from '../cars/cars-reader.service';
import { createApiException } from '../common/exceptions/api.exception';
import { cars } from '../database/schema/cars.schema';
import { internalTenantContext } from '../database/tenant-context.utils';
import { TenantDbService } from '../database/tenant-db.service';
import type { TenantTransaction } from '../database/tenant-db.types';
import type { ApiTenantContext } from '../database/tenant-context.types';
import { REDIS } from '../redis/redis.tokens';
import {
  MqttAckCommandService,
  pendingAckKey,
  TRUCK_TIMEOUT_MESSAGE,
} from './mqtt-ack-command.service';
import {
  MqttPendingCommandKind,
  MqttPendingCommandService,
} from './mqtt-pending-command.service';
import { MqttBrokerService } from './mqtt-broker.service';
import {
  MQTT_OUTPUT_ACK_CHANNEL,
  parseOutputAckEvent,
  type MqttOutputAckEvent,
} from './mqtt-output-ack.redis';
import {
  buildOutputCommandPayload,
  isOutputAckTopic,
  parseOutputAckPayload,
  toMqttDeviceIdentity,
} from './mqtt-output-command.utils';
import { buildMqttOutputCommandTopic } from './mqtt-secret.utils';

/**
 * Publishes one MQTT GPIO command from the HTTP-handling API instance, then
 * waits for the truck ACK.
 */
@Injectable()
export class MqttDevicePowerCommandService extends MqttAckCommandService<MqttOutputAckEvent> {
  constructor(
    broker: MqttBrokerService,
    private readonly tenantDb: TenantDbService,
    private readonly carsReader: CarsReader,
    private readonly auditLogService: AuditLogService,
    private readonly pendingCommands: MqttPendingCommandService,
    @Inject(REDIS) redis: Redis,
  ) {
    super(broker, redis, {
      channel: MQTT_OUTPUT_ACK_CHANNEL,
      timeoutMessage: 'output ack timeout',
      cancelledMessage: 'output command cancelled',
      label: 'output-ack',
      isAckTopic: isOutputAckTopic,
      parseAck: parseOutputAckPayload,
      parseEvent: parseOutputAckEvent,
    });
  }

  /**
   * Backfill empty firmware identity fields from telemetry.
   * Never overwrites values already set on the car.
   */
  async rememberDeviceIdentity(
    carId: string,
    identity: { companyCode?: string; deviceId?: string },
  ): Promise<void> {
    const companyCode = identity.companyCode?.trim();
    const deviceId = identity.deviceId?.trim();
    if (!companyCode && !deviceId) {
      return;
    }

    await this.tenantDb.run(internalTenantContext(), async (tx) => {
      // One UPDATE: fill only null columns (never overwrite set IDs).
      await tx
        .update(cars)
        .set({
          ...(companyCode
            ? {
                firmwareCompanyId: sql`coalesce(${cars.firmwareCompanyId}, ${companyCode})`,
              }
            : {}),
          ...(deviceId
            ? {
                firmwareDeviceId: sql`coalesce(${cars.firmwareDeviceId}, ${deviceId})`,
              }
            : {}),
        })
        .where(and(eq(cars.id, carId), isNull(cars.deletedAt)));
    });
  }

  /**
   * Publish a single enable/disable GPIO command and wait for the truck's
   * output-ack (locally or via Redis from another API instance).
   */
  async sendOutputCommand(
    context: TenantContext,
    carId: string,
    action: CarOutputAction,
  ): Promise<CarOutputCommandResult> {
    const car: Car = await this.tenantDb.run(context, (tx) =>
      this.carsReader.getById(tx, carId),
    );

    const identity = toMqttDeviceIdentity(car);
    if (!identity) {
      throw createApiException(
        HttpStatus.CONFLICT,
        ApiErrorCode.CONFLICT,
        'Firmware company/device IDs are not set — add them on the vehicle, or wait for telemetry',
        [{ field: 'firmwareIdentity', message: 'required' }],
      );
    }

    this.assertBrokerConnected();

    const payload = buildOutputCommandPayload({ identity, action });
    const commandId = payload.command.commandId;

    await this.pendingCommands.save({
      context,
      carId,
      companyId: car.companyId,
      kind: MqttPendingCommandKind.DEVICE_POWER,
      commandId,
      saved: { context, action },
    });

    const pending = this.waitForAck({ carId, commandId });

    try {
      // Only this HTTP-handling instance publishes — one MQTT signal.
      await this.broker.publish(
        buildMqttOutputCommandTopic(carId),
        JSON.stringify(payload),
        { qos: 2 },
      );
    } catch (error) {
      this._takePending(pendingAckKey(carId, commandId));
      await this.pendingCommands.remove({
        context,
        carId,
        kind: MqttPendingCommandKind.DEVICE_POWER,
        commandId,
      });
      this.logger.error(
        `Failed to publish output command ${commandId} for car ${carId}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw createApiException(
        HttpStatus.BAD_GATEWAY,
        ApiErrorCode.INTERNAL_ERROR,
        'Failed to publish output command to MQTT broker',
      );
    }

    let result: CarOutputCommandResult;
    try {
      result = await pending;
    } catch {
      throw createApiException(
        HttpStatus.GATEWAY_TIMEOUT,
        'TRUCK_TIMEOUT',
        TRUCK_TIMEOUT_MESSAGE,
      );
    }

    if (!result.success) {
      throw createApiException(
        HttpStatus.CONFLICT,
        ApiErrorCode.CONFLICT,
        result.message || 'Truck rejected the output command',
      );
    }

    if (result.action !== action) {
      throw createApiException(
        HttpStatus.CONFLICT,
        ApiErrorCode.CONFLICT,
        'Truck acknowledged a different output command',
      );
    }

    return result;
  }

  protected applyAck(event: MqttOutputAckEvent): Promise<boolean> {
    return this.pendingCommands.finish<OutputPending>({
      carId: event.carId,
      kind: MqttPendingCommandKind.DEVICE_POWER,
      commandId: event.commandId,
      success: event.success,
      accept: (saved) => saved.action === event.action,
      apply: (tx, saved) => this._recordOutput(tx, saved, event),
    });
  }

  private async _recordOutput(
    tx: TenantTransaction,
    saved: OutputPending,
    event: MqttOutputAckEvent,
  ): Promise<void> {
    const car = await this.carsReader.getById(tx, event.carId);
    const companyName = await fetchCompanyName(tx, car.companyId);

    await this.auditLogService.record(saved.context, {
      action:
        saved.action === 'enable'
          ? AuditActions.CAR_OUTPUT_ENABLED
          : AuditActions.CAR_OUTPUT_DISABLED,
      companyId: car.companyId,
      entityType: AuditEntityType.CAR,
      entityId: car.id,
      tx,
      ipAddress: saved.ipAddress,
      userAgent: saved.userAgent,
      metadata: {
        ...buildAuditContext({
          companyName,
          entityLabel: formatAuditCarLabel(car),
        }),
        snapshot: {
          commandId: event.commandId,
          action: saved.action,
          message: event.message,
        },
      },
    });
  }
}

type OutputPending = {
  context: ApiTenantContext;
  action: CarOutputAction;
  ipAddress: string | null;
  userAgent: string | null;
};
