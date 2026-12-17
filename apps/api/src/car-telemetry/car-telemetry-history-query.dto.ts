import { CAR_TELEMETRY_HISTORY_MAX_RANGE_MS } from '@fuel-carrier/shared-types/car-telemetry';
import { z } from 'zod';
import { paginationQuerySchema } from '../common/dto/pagination-query.dto';

export const carTelemetryHistoryViews = ['records', 'trail'] as const;

export const carTelemetryHistoryQuerySchema = paginationQuerySchema
  .extend({
    carId: z.uuid(),
    start: z.iso.datetime({ offset: true }),
    end: z.iso.datetime({ offset: true }),
    view: z.enum(carTelemetryHistoryViews).default('records'),
  })
  .refine(
    function hasAscendingTimeRange(value) {
      return new Date(value.start).getTime() <= new Date(value.end).getTime();
    },
    {
      message: 'Start datetime must be before end datetime',
      path: ['end'],
    },
  )
  .refine(
    function fitsHistoryWindow(value) {
      return (
        new Date(value.end).getTime() - new Date(value.start).getTime() <=
        CAR_TELEMETRY_HISTORY_MAX_RANGE_MS
      );
    },
    {
      message: 'History range cannot exceed 48 hours',
      path: ['end'],
    },
  );

export type CarTelemetryHistoryQueryDto = z.infer<
  typeof carTelemetryHistoryQuerySchema
>;
