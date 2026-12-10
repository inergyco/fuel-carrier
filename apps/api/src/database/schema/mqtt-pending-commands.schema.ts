import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { cars } from './cars.schema';
import { companies } from './companies.schema';

/**
 * One outstanding truck command per car and kind. The row outlives the HTTP
 * request so a later success ack can still commit the device state.
 * A newer command for the same car and kind replaces the row.
 */
export const mqttPendingCommands = pgTable(
  'mqtt_pending_commands',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    carId: uuid('car_id')
      .notNull()
      .references(() => cars.id, { onDelete: 'cascade' }),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id, { onDelete: 'restrict' }),
    kind: varchar('kind', { length: 32 }).notNull(),
    /** Firmware command id. uint32, so this is bigint rather than integer. */
    commandId: bigint('command_id', { mode: 'number' }).notNull(),
    payload: jsonb('payload').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('mqtt_pending_commands_car_kind_unique').on(
      table.carId,
      table.kind,
    ),
    index('mqtt_pending_commands_company_id_idx').on(table.companyId),
    check(
      'mqtt_pending_commands_kind_check',
      sql`${table.kind} IN ('fuel-config', 'device-power', 'fueling')`,
    ),
  ],
);
