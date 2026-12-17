import { carTelemetryHistoryQuerySchema } from './car-telemetry-history-query.dto';

const carId = '04543c49-a0df-4816-abad-884b5928983e';

describe('carTelemetryHistoryQuerySchema', () => {
  it('rejects a request with no time window', () => {
    const parsed = carTelemetryHistoryQuerySchema.safeParse({ carId });

    expect(parsed.success).toBe(false);
  });

  it('rejects a window longer than 48 hours', () => {
    const parsed = carTelemetryHistoryQuerySchema.safeParse({
      carId,
      start: '2026-01-01T00:00:00.000Z',
      end: '2026-01-04T00:00:00.000Z',
    });

    expect(parsed.success).toBe(false);
  });

  it('accepts a window inside 48 hours', () => {
    const parsed = carTelemetryHistoryQuerySchema.safeParse({
      carId,
      start: '2026-01-01T00:00:00.000Z',
      end: '2026-01-02T00:00:00.000Z',
      view: 'trail',
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) {
      return;
    }

    expect(parsed.data.view).toBe('trail');
    expect(parsed.data.limit).toBe(10);
  });

  it('rejects a page size above 100', () => {
    const parsed = carTelemetryHistoryQuerySchema.safeParse({
      carId,
      start: '2026-01-01T00:00:00.000Z',
      end: '2026-01-01T12:00:00.000Z',
      limit: 500,
    });

    expect(parsed.success).toBe(false);
  });
});
