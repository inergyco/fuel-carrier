import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ApiErrorCode,
  AuditActions,
  AuditEntityType,
  type Car,
  type CarFuelingAction,
  type CarFuelingCommandResult,
  type TenantContext,
} from '@fuel-carrier/shared-types';
import Redis from 'ioredis';
import { AuditLogService } from '../audit-logs/audit-log.service';
import {
  buildAuditContext,
  fetchCompanyName,
  formatAuditCarLabel,
} from '../audit-logs/audit-log.utils';
import { CarsReader } from '../cars/cars-reader.service';
import { createApiException } from '../common/exceptions/api.exception';
import { TenantDbService } from '../database/tenant-db.service';
import { REDIS } from '../redis/redis.tokens';
import { MqttAckCommandService } from './mqtt-ack-command.service';
import { MqttBrokerService } from './mqtt-broker.service';
import {
  MQTT_FUELING_ACK_CHANNEL,
  parseFuelingAckEvent,
  type MqttFuelingAckEvent,
} from './mqtt-fueling-ack.redis';
import {
  buildFuelingCommandPayload,
  isFuelingAckTopic,
  parseFuelingAckPayload,
} from './mqtt-fueling-command.utils';
import { toMqttDeviceIdentity } from './mqtt-output-command.utils';
import { buildMqttFuelingCommandTopic } from './mqtt-secret.utils';

/**
 * Publishes one MQTT fueling-system command from the HTTP-handling API
 * instance, then waits for the truck ACK.
 */
@Injectable()
export class MqttFuelingCommandService extends MqttAckCommandService<MqttFuelingAckEvent> {
  constructor(
    broker: MqttBrokerService,
    private readonly tenantDb: TenantDbService,
    private readonly carsReader: CarsReader,
    private readonly auditLogService: AuditLogService,
    @Inject(REDIS) redis: Redis,
  ) {
    super(broker, redis, {
      channel: MQTT_FUELING_ACK_CHANNEL,
      timeoutMessage: 'fueling ack timeout',
      cancelledMessage: 'fueling command cancelled',
      label: 'fueling-ack',
      isAckTopic: isFuelingAckTopic,
      parseAck: parseFuelingAckPayload,
      parseEvent: parseFuelingAckEvent,
    });
  }

  /**
   * Publish a single enable/disable fueling command and wait for the truck's
   * fueling-ack (locally or via Redis from another API instance).
   */
  async sendFuelingCommand(
    context: TenantContext,
    carId: string,
    action: CarFuelingAction,
  ): Promise<CarFuelingCommandResult> {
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

    const payload = buildFuelingCommandPayload({ identity, action });
    const commandId = payload.command.commandId;
    const topic = buildMqttFuelingCommandTopic(carId);
    const body = JSON.stringify(payload);

    const ackPromise = this.waitForAck({ carId, commandId });

    try {
      await this.broker.publish(topic, body, { qos: 2 });
    } catch (error) {
      this.cancelPending(commandId);
      this.logger.error(
        `Failed to publish fueling command ${commandId} for car ${carId}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw createApiException(
        HttpStatus.BAD_GATEWAY,
        ApiErrorCode.INTERNAL_ERROR,
        'Failed to publish fueling command to MQTT broker',
      );
    }

    let result: CarFuelingCommandResult;
    try {
      result = await ackPromise;
    } catch {
      throw createApiException(
        HttpStatus.GATEWAY_TIMEOUT,
        ApiErrorCode.INTERNAL_ERROR,
        'Timed out waiting for truck fueling acknowledgement',
      );
    }

    if (!result.success) {
      throw createApiException(
        HttpStatus.CONFLICT,
        ApiErrorCode.CONFLICT,
        result.message || 'Truck rejected the fueling command',
      );
    }

    const companyName = await this.tenantDb.run(context, (tx) =>
      fetchCompanyName(tx, car.companyId),
    );

    await this.auditLogService.record(context, {
      action:
        action === 'enable'
          ? AuditActions.CAR_FUELING_ENABLED
          : AuditActions.CAR_FUELING_DISABLED,
      companyId: car.companyId,
      entityType: AuditEntityType.CAR,
      entityId: car.id,
      metadata: {
        ...buildAuditContext({
          companyName,
          entityLabel: formatAuditCarLabel(car),
        }),
        snapshot: {
          commandId,
          action,
          message: result.message,
        },
      },
    });

    return result;
  }
}
