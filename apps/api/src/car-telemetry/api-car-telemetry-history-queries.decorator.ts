import { applyDecorators } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { CAR_TELEMETRY_HISTORY_VIEWS } from '@fuel-carrier/shared-types/car-telemetry';

export const ApiCarTelemetryHistoryQueries = () =>
  applyDecorators(
    ApiQuery({ name: 'carId', format: 'uuid' }),
    ApiQuery({ name: 'start', type: String }),
    ApiQuery({ name: 'end', type: String }),
    ApiQuery({
      name: 'view',
      required: false,
      enum: [...CAR_TELEMETRY_HISTORY_VIEWS],
    }),
    ApiQuery({ name: 'page', required: false, type: Number, example: 1 }),
    ApiQuery({ name: 'limit', required: false, type: Number, example: 10 }),
  );
