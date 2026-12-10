import { randomInt } from 'node:crypto';
import { z } from 'zod';
import {
  CarFuelingActions,
  type CarFuelingAction,
  type CarFuelingCommandResult,
} from '@fuel-carrier/shared-types';
import type { MqttDeviceIdentity } from './mqtt-output-command.utils';

const FUELING_ACK_TOPIC =
  /^telemetry\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/fueling-ack$/i;

const MAX_UINT32 = 0xffff_ffff;

const fuelingCommandPayloadSchema = z.object({
  version: z.literal(1),
  company: z.object({
    id: z.string().min(1),
  }),
  device: z.object({
    deviceId: z.string().min(1),
  }),
  command: z.object({
    commandId: z.number().int().min(0).max(MAX_UINT32),
    action: z.enum([CarFuelingActions.ENABLE, CarFuelingActions.DISABLE]),
  }),
});

const fuelingAckPayloadSchema = z.object({
  version: z.number().optional(),
  success: z.boolean(),
  companyId: z.string().optional(),
  deviceId: z.string().optional(),
  commandId: z.number().int(),
  action: z.enum([CarFuelingActions.ENABLE, CarFuelingActions.DISABLE]),
  pins: z
    .object({
      gpio22: z.boolean(),
    })
    .optional(),
  message: z.string(),
  deviceTime: z.string().optional(),
});

export type MqttFuelingCommandPayload = z.infer<
  typeof fuelingCommandPayloadSchema
>;

export type ParsedFuelingAck = CarFuelingCommandResult & {
  carId: string;
};

/** Build the fueling-system enable/disable JSON body. */
export function buildFuelingCommandPayload(options: {
  identity: MqttDeviceIdentity;
  action: CarFuelingAction;
  commandId?: number;
}): MqttFuelingCommandPayload {
  return fuelingCommandPayloadSchema.parse({
    version: 1,
    company: { id: options.identity.companyCode },
    device: { deviceId: options.identity.deviceId },
    command: {
      commandId: options.commandId ?? nextFuelingCommandId(),
      action: options.action,
    },
  });
}

/** Parse a device `fueling-ack` MQTT message. */
export function parseFuelingAckPayload(
  topic: string,
  raw: string | Buffer,
): ParsedFuelingAck | null {
  const carId = parseFuelingAckCarId(topic);
  if (!carId) {
    return null;
  }

  let json: unknown;
  try {
    json = JSON.parse(raw.toString());
  } catch {
    return null;
  }

  const parsed = fuelingAckPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return null;
  }

  const result: ParsedFuelingAck = {
    carId,
    success: parsed.data.success,
    action: parsed.data.action,
    commandId: parsed.data.commandId,
    message: parsed.data.message,
  };

  if (parsed.data.pins) {
    result.pins = parsed.data.pins;
  }

  if (parsed.data.deviceTime) {
    result.deviceTime = parsed.data.deviceTime;
  }

  return result;
}

export function parseFuelingAckCarId(topic: string): string | null {
  const match = FUELING_ACK_TOPIC.exec(topic);
  return match?.[1]?.toLowerCase() ?? null;
}

export function isFuelingAckTopic(topic: string): boolean {
  return FUELING_ACK_TOPIC.test(topic);
}

/** Random uint32 command id for fueling-system commands. */
export function nextFuelingCommandId(): number {
  return randomInt(0, MAX_UINT32 + 1);
}
