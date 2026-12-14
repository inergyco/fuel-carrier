import { CAR_FUELING_COMMAND_ID } from '@fuel-carrier/shared-types';
import {
  buildFuelingCommandPayload,
  isFuelingAckTopic,
  parseFuelingAckCarId,
  parseFuelingAckPayload,
} from './mqtt-fueling-command.utils';

const CAR_ID = '04543c49-a0df-4816-abad-884b5928983e';

describe('mqtt-fueling-command.utils', () => {
  it('builds an enable command payload with command id 19', () => {
    const payload = buildFuelingCommandPayload({
      identity: { companyCode: 'COMPANY_001', deviceId: 'TRUCK_12' },
      action: 'enable',
    });

    expect(payload).toEqual({
      version: 1,
      company: { id: 'COMPANY_001' },
      device: { deviceId: 'TRUCK_12' },
      command: { commandId: CAR_FUELING_COMMAND_ID, action: 'enable' },
    });
  });

  it('parses a successful enable ack', () => {
    const topic = `telemetry/${CAR_ID}/fueling-ack`;
    const ack = parseFuelingAckPayload(
      topic,
      JSON.stringify({
        version: 1,
        success: true,
        companyId: 'COMPANY_001',
        deviceId: 'TRUCK_12',
        commandId: CAR_FUELING_COMMAND_ID,
        action: 'enable',
        pins: { gpio19: true },
        message: 'output enabled',
        deviceTime: '2026-12-10T14:30:00+03:30',
      }),
    );

    expect(isFuelingAckTopic(topic)).toBe(true);
    expect(parseFuelingAckCarId(topic)).toBe(CAR_ID);
    expect(ack).toEqual({
      carId: CAR_ID,
      success: true,
      action: 'enable',
      commandId: CAR_FUELING_COMMAND_ID,
      message: 'output enabled',
      pins: { gpio19: true },
      deviceTime: '2026-12-10T14:30:00+03:30',
    });
  });

  it('parses a successful disable ack', () => {
    const ack = parseFuelingAckPayload(
      `telemetry/${CAR_ID}/fueling-ack`,
      JSON.stringify({
        version: 1,
        success: true,
        companyId: 'COMPANY_001',
        deviceId: 'TRUCK_12',
        commandId: CAR_FUELING_COMMAND_ID,
        action: 'disable',
        pins: { gpio19: false },
        message: 'output disabled',
        deviceTime: '2026-12-10T14:30:00+03:30',
      }),
    );

    expect(ack).toMatchObject({
      success: true,
      action: 'disable',
      pins: { gpio19: false },
      message: 'output disabled',
    });
  });

  it('keeps the current pin level when the truck rejects the command', () => {
    const ack = parseFuelingAckPayload(
      `telemetry/${CAR_ID}/fueling-ack`,
      JSON.stringify({
        version: 1,
        success: false,
        companyId: 'COMPANY_001',
        deviceId: 'TRUCK_12',
        commandId: CAR_FUELING_COMMAND_ID,
        action: 'enable',
        pins: { gpio19: false },
        message: 'identity mismatch',
        deviceTime: '2026-12-10T14:30:00+03:30',
      }),
    );

    expect(ack).toMatchObject({
      success: false,
      action: 'enable',
      pins: { gpio19: false },
      message: 'identity mismatch',
    });
  });

  it('rejects ack payloads that are not the fueling contract', () => {
    const topic = `telemetry/${CAR_ID}/fueling-ack`;
    expect(parseFuelingAckPayload(topic, '{')).toBeNull();
    expect(
      parseFuelingAckPayload(
        topic,
        JSON.stringify({ success: true, commandId: 1 }),
      ),
    ).toBeNull();
    expect(
      parseFuelingAckPayload(
        topic,
        JSON.stringify({
          success: true,
          commandId: CAR_FUELING_COMMAND_ID,
          action: 'enable',
          pins: { gpio25: true, gpio26: true },
          message: 'outputs enabled',
        }),
      ),
    ).toBeNull();
    expect(
      parseFuelingAckPayload(`telemetry/${CAR_ID}/output-ack`, '{}'),
    ).toBeNull();
  });
});
