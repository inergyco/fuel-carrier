import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ApiErrorCode,
  AuditActions,
  AuditEntityType,
  type Car,
  type CarFuelConfig,
  type CarFuelConfigCommandResult,
  type CarPricing,
  type TenantContext,
} from '@fuel-carrier/shared-types';
import Redis from 'ioredis';
import { AuditLogService } from '../audit-logs/audit-log.service';
import {
  buildAuditContext,
  diffAuditChanges,
  fetchCompanyName,
  formatAuditCarLabel,
} from '../audit-logs/audit-log.utils';
import { CarsReader } from '../cars/cars-reader.service';
import { CAR_AUDIT_FIELDS } from '../cars/cars.types';
import { toCarPricingUpsert } from '../cars/car-pricing.utils';
import { createApiException } from '../common/exceptions/api.exception';
import { carPricing } from '../database/schema/car-pricing.schema';
import type { TenantTransaction } from '../database/tenant-db.types';
import type { ApiTenantContext } from '../database/tenant-context.types';
import { TenantDbService } from '../database/tenant-db.service';
import { REDIS } from '../redis/redis.tokens';
import {
  MqttAckCommandService,
  MqttAckTimeoutError,
  pendingAckKey,
} from './mqtt-ack-command.service';
import { MqttBrokerService } from './mqtt-broker.service';
import {
  MqttPendingCommandKind,
  MqttPendingCommandService,
} from './mqtt-pending-command.service';
import {
  MQTT_FUEL_CONFIG_ACK_CHANNEL,
  parseFuelConfigAckEvent,
  type MqttFuelConfigAckEvent,
} from './mqtt-fuel-config-ack.redis';
import {
  buildFuelConfigCommandPayload,
  isFuelConfigAckTopic,
  parseFuelConfigAckPayload,
  toCarFuelConfig,
} from './mqtt-fuel-config-command.utils';
import {
  toMqttDeviceIdentity,
  type MqttDeviceIdentity,
} from './mqtt-output-command.utils';
import { buildMqttFuelConfigCommandTopic } from './mqtt-secret.utils';

type PreparedFuelConfigCommand = {
  context: TenantContext;
  car: Car;
  identity: MqttDeviceIdentity;
  pricing: CarPricing;
};

/**
 * Publishes one MQTT `setFuelConfig` command from the HTTP-handling API
 * instance, then waits for the truck ACK.
 */
@Injectable()
export class MqttFuelConfigCommandService extends MqttAckCommandService<MqttFuelConfigAckEvent> {
  constructor(
    broker: MqttBrokerService,
    private readonly tenantDb: TenantDbService,
    private readonly carsReader: CarsReader,
    private readonly auditLogService: AuditLogService,
    private readonly pendingCommands: MqttPendingCommandService,
    @Inject(REDIS) redis: Redis,
  ) {
    super(broker, redis, {
      channel: MQTT_FUEL_CONFIG_ACK_CHANNEL,
      timeoutMessage: 'fuel-config ack timeout',
      cancelledMessage: 'fuel-config command cancelled',
      label: 'fuel-config-ack',
      isAckTopic: isFuelConfigAckTopic,
      parseAck: parseFuelConfigAckPayload,
      parseEvent: parseFuelConfigAckEvent,
    });
  }

  /**
   * Resolve the truck command once: firmware identity, numeric ranges, and
   * broker connectivity. The pricing row is stored only after a success ack.
   */
  async prepareFuelConfig(options: {
    context: TenantContext;
    carId: string;
    pricing: CarPricing;
  }): Promise<PreparedFuelConfigCommand> {
    const prepared = await this._prepareFuelConfig(options);
    this.assertBrokerConnected();
    return {
      context: options.context,
      pricing: options.pricing,
      ...prepared,
    };
  }

  /**
   * Publish an already prepared `setFuelConfig` and wait for
   * `telemetry/<uuid>/fuel-config-ack`.
   * A timeout leaves the saved command in place and reports that the truck
   * has not confirmed yet.
   */
  async publishFuelConfig(
    command: PreparedFuelConfigCommand,
  ): Promise<{ awaitingTruckAck: boolean }> {
    const { context, car, pricing } = command;
    const payload = buildFuelConfigCommandPayload({
      identity: command.identity,
      fuelConfig: this._requireFuelConfig(pricing),
    });
    const commandId = payload.command.commandId;

    await this.pendingCommands.save({
      context,
      carId: car.id,
      companyId: car.companyId,
      kind: MqttPendingCommandKind.FUEL_CONFIG,
      commandId,
      saved: { context, pricing },
    });

    const pending = this.waitForAck({ carId: car.id, commandId });

    try {
      await this.broker.publish(
        buildMqttFuelConfigCommandTopic(car.id),
        JSON.stringify(payload),
      );
    } catch (error) {
      this.removeWait(pendingAckKey(car.id, commandId));
      await this.pendingCommands.remove({
        context,
        carId: car.id,
        kind: MqttPendingCommandKind.FUEL_CONFIG,
        commandId,
      });
      this.logger.error(
        `Failed to publish fuel-config command ${commandId} for car ${car.id}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw createApiException(
        HttpStatus.BAD_GATEWAY,
        ApiErrorCode.INTERNAL_ERROR,
        'Failed to publish fuel-config command to MQTT broker',
      );
    }

    let result: CarFuelConfigCommandResult;
    try {
      result = await pending;
    } catch (error) {
      if (error instanceof MqttAckTimeoutError) {
        return { awaitingTruckAck: true };
      }
      throw error;
    }

    if (!result.success) {
      throw createApiException(
        HttpStatus.CONFLICT,
        ApiErrorCode.CONFLICT,
        result.message || 'Truck rejected the fuel-config command',
      );
    }

    return { awaitingTruckAck: false };
  }

  protected applyAck(event: MqttFuelConfigAckEvent): Promise<boolean> {
    return this.pendingCommands.finish<FuelConfigPending>({
      carId: event.carId,
      kind: MqttPendingCommandKind.FUEL_CONFIG,
      commandId: event.commandId,
      success: event.success,
      apply: (tx, saved) => this._saveAcceptedFuelConfig(tx, saved, event),
    });
  }

  private async _saveAcceptedFuelConfig(
    tx: TenantTransaction,
    saved: FuelConfigPending,
    result: MqttFuelConfigAckEvent,
  ): Promise<void> {
    const { context, pricing, ipAddress, userAgent } = saved;
    const fuelConfig = this._requireFuelConfig(pricing);
    const existing = await this.carsReader.getById(tx, result.carId);
    const pricingWrite = toCarPricingUpsert({
      carId: existing.id,
      companyId: existing.companyId,
      pricing,
    });

    await tx.insert(carPricing).values(pricingWrite.values).onConflictDoUpdate({
      target: carPricing.carId,
      set: pricingWrite.set,
    });

    const updated = await this.carsReader.getById(tx, existing.id);
    const companyName = await fetchCompanyName(tx, updated.companyId);
    const auditContext = buildAuditContext({
      companyName,
      entityLabel: formatAuditCarLabel(updated),
    });

    await this.auditLogService.record(context, {
      action: AuditActions.CAR_FUEL_CONFIG_SENT,
      companyId: updated.companyId,
      entityType: AuditEntityType.CAR,
      entityId: updated.id,
      tx,
      ipAddress,
      userAgent,
      metadata: {
        ...auditContext,
        snapshot: {
          commandId: result.commandId,
          pricePerLiter: fuelConfig.pricePerLiter,
          wage: fuelConfig.wage,
          volumeThresholdLiters: fuelConfig.volumeThresholdLiters,
          dispenseLimitLiters: fuelConfig.dispenseLimitLiters,
          message: result.message,
        },
      },
    });

    await this.auditLogService.record(context, {
      action: AuditActions.CAR_UPDATED,
      companyId: updated.companyId,
      entityType: AuditEntityType.CAR,
      entityId: updated.id,
      tx,
      ipAddress,
      userAgent,
      metadata: {
        ...auditContext,
        changes: diffAuditChanges(existing, updated, CAR_AUDIT_FIELDS),
      },
    });
  }

  private async _prepareFuelConfig(options: {
    context: TenantContext;
    carId: string;
    pricing: CarPricing;
  }): Promise<{
    car: Car;
    identity: MqttDeviceIdentity;
  }> {
    const car = await this.tenantDb.run(options.context, (tx) =>
      this.carsReader.getById(tx, options.carId),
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

    this._requireFuelConfig(options.pricing);

    return { car, identity };
  }

  private _requireFuelConfig(pricing: CarPricing): CarFuelConfig {
    const mapped = toCarFuelConfig(pricing);
    if (!('fuelConfig' in mapped)) {
      throw createApiException(
        HttpStatus.BAD_REQUEST,
        ApiErrorCode.VALIDATION_ERROR,
        'Fuel price cannot be sent to the truck',
        mapped.fields,
      );
    }

    return mapped.fuelConfig;
  }
}

type FuelConfigPending = {
  context: ApiTenantContext;
  pricing: CarPricing;
  ipAddress: string | null;
  userAgent: string | null;
};
