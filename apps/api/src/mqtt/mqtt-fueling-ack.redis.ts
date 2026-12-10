import type { CarFuelingCommandResult } from '@fuel-carrier/shared-types';

/** Cross-instance fan-out for truck `fueling-ack` MQTT replies. */
export const MQTT_FUELING_ACK_CHANNEL = 'mqtt-fueling-ack';

export type MqttFuelingAckEvent = CarFuelingCommandResult & {
  carId: string;
};

export function parseFuelingAckEvent(
  raw: string | null | undefined,
): MqttFuelingAckEvent | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof (parsed as MqttFuelingAckEvent).carId !== 'string' ||
      typeof (parsed as MqttFuelingAckEvent).commandId !== 'number' ||
      typeof (parsed as MqttFuelingAckEvent).success !== 'boolean' ||
      typeof (parsed as MqttFuelingAckEvent).action !== 'string' ||
      typeof (parsed as MqttFuelingAckEvent).message !== 'string'
    ) {
      return null;
    }

    return parsed as MqttFuelingAckEvent;
  } catch {
    return null;
  }
}
