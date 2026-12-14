import { CAR_FUELING_COMMAND_ID } from '@fuel-carrier/shared-types';
import { parseFuelingAckEvent } from './mqtt-fueling-ack.redis';

describe('mqtt-fueling-ack.redis', () => {
  it('round-trips a fueling-ack event', () => {
    const event = {
      carId: '04543c49-a0df-4816-abad-884b5928983e',
      success: false,
      action: 'enable' as const,
      commandId: CAR_FUELING_COMMAND_ID,
      message: 'identity mismatch',
      pins: { gpio22: false },
      deviceTime: '2026-12-10T14:30:00+03:30',
    };

    expect(parseFuelingAckEvent(JSON.stringify(event))).toEqual(event);
  });

  it('rejects invalid payloads', () => {
    expect(parseFuelingAckEvent(null)).toBeNull();
    expect(parseFuelingAckEvent('{')).toBeNull();
    expect(parseFuelingAckEvent(JSON.stringify({ commandId: 1 }))).toBeNull();
  });
});
