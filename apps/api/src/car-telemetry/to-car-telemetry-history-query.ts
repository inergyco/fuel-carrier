import type { CarTelemetryHistoryQueryDto } from './car-telemetry-history-query.dto';
import type { ListCarTelemetryHistoryInput } from './car-telemetry.service';

export const toCarTelemetryHistoryQuery = (
  query: CarTelemetryHistoryQueryDto,
): ListCarTelemetryHistoryInput => ({
  carId: query.carId,
  start: new Date(query.start),
  end: new Date(query.end),
  page: query.page,
  limit: query.limit,
  view: query.view,
});
