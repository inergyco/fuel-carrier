import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { TenantContext } from '@fuel-carrier/shared-types';
import { AuditRequestContext } from '../audit-logs/audit-request.context';
import { mqttPendingCommands } from '../database/schema/mqtt-pending-commands.schema';
import { internalTenantContext } from '../database/tenant-context.utils';
import { TenantDbService } from '../database/tenant-db.service';
import type { TenantTransaction } from '../database/tenant-db.types';

export const MqttPendingCommandKind = {
  FUEL_CONFIG: 'fuel-config',
  DEVICE_POWER: 'device-power',
  FUELING: 'fueling',
} as const;

export type MqttPendingCommandKind =
  (typeof MqttPendingCommandKind)[keyof typeof MqttPendingCommandKind];

/**
 * One saved truck command per car and kind.
 * It stays until that command is acknowledged, or a newer one replaces it.
 */
@Injectable()
export class MqttPendingCommandService {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly auditRequestContext: AuditRequestContext,
  ) {}

  /** Replaces any saved command of this kind for the car. */
  async save<T extends object>(options: {
    context: TenantContext;
    carId: string;
    companyId: string;
    kind: MqttPendingCommandKind;
    commandId: number;
    saved: T;
  }): Promise<void> {
    const payload = {
      ...options.saved,
      ipAddress: this.auditRequestContext.getIpAddress(),
      userAgent: this.auditRequestContext.getUserAgent(),
    };

    await this.tenantDb.run(options.context, async (tx) => {
      await tx
        .delete(mqttPendingCommands)
        .where(
          and(
            eq(mqttPendingCommands.carId, options.carId),
            eq(mqttPendingCommands.kind, options.kind),
          ),
        );
      await tx.insert(mqttPendingCommands).values({
        carId: options.carId,
        companyId: options.companyId,
        kind: options.kind,
        commandId: options.commandId,
        payload,
      });
    });
  }

  /** Drops the row when the broker publish itself failed. */
  async remove(options: {
    context: TenantContext;
    carId: string;
    kind: MqttPendingCommandKind;
    commandId: number;
  }): Promise<void> {
    await this.tenantDb.run(options.context, async (tx) => {
      await tx.delete(mqttPendingCommands).where(sameCommand(options));
    });
  }

  /**
   * Handles the ack for the saved command.
   * Returns false when this ack is not that command.
   * On success, `apply` runs and then the row is deleted.
   * On failure, the row is deleted and nothing is saved.
   */
  async finish<T>(options: {
    carId: string;
    kind: MqttPendingCommandKind;
    commandId: number;
    success: boolean;
    accept?: (saved: T) => boolean;
    apply: (tx: TenantTransaction, saved: T) => Promise<void>;
  }): Promise<boolean> {
    return this.tenantDb.run(internalTenantContext(), async (tx) => {
      const [row] = await tx
        .select()
        .from(mqttPendingCommands)
        .where(sameCommand(options))
        .for('update');

      if (!row) {
        return false;
      }

      const saved = row.payload as T;
      if (options.accept && !options.accept(saved)) {
        return false;
      }

      if (options.success) {
        await options.apply(tx, saved);
      }

      await tx
        .delete(mqttPendingCommands)
        .where(eq(mqttPendingCommands.id, row.id));
      return true;
    });
  }
}

const sameCommand = (options: {
  carId: string;
  kind: MqttPendingCommandKind;
  commandId: number;
}) =>
  and(
    eq(mqttPendingCommands.carId, options.carId),
    eq(mqttPendingCommands.kind, options.kind),
    eq(mqttPendingCommands.commandId, options.commandId),
  );
