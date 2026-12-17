import type { Car, CarTelemetry, CarTelemetryMarker } from '@fuel-carrier/shared-types';
import { isCarTelemetryHistoryRangeAllowed } from '@fuel-carrier/shared-types/car-telemetry';
import type { PathPoint } from './path-smoothing';

export type TrajectoryTimeRange = {
  carId: string;
  start: Date;
  end: Date;
};

export type TrajectoryHistoryRequest = {
  carId: string;
  start: string;
  end: string;
};

export function canRequestTrajectory({
  carId,
  start,
  end,
}: {
  carId: string;
  start: Date | null;
  end: Date | null;
}): boolean {
  if (!carId || start == null || end == null) {
    return false;
  }

  return isCarTelemetryHistoryRangeAllowed(start, end);
}

export function toHistoryRequest(range: TrajectoryTimeRange): TrajectoryHistoryRequest {
  return {
    carId: range.carId,
    start: range.start.toISOString(),
    end: range.end.toISOString(),
  };
}

export function toPathPoints(
  points: readonly CarTelemetry[],
): PathPoint[] {
  return points.map(function toPathPoint(point) {
    return {
      latitude: point.latitude,
      longitude: point.longitude,
    };
  });
}

export function getVehicleLabel({
  car,
  marker,
  fallback,
}: {
  car?: Car;
  marker: CarTelemetryMarker | null;
  fallback: string;
}): string {
  if (car?.licensePlate) {
    return car.licensePlate;
  }

  if (marker?.licensePlate) {
    return marker.licensePlate;
  }

  return fallback;
}

export function toHistoryMarker({
  car,
  liveMarker,
  point,
}: {
  car: Car;
  liveMarker: CarTelemetryMarker | null;
  point: Pick<
    CarTelemetry,
    | 'latitude'
    | 'longitude'
    | 'updatedAt'
    | 'speed'
    | 'remainFuel'
    | 'resistance'
    | 'mode'
  >;
}): CarTelemetryMarker {
  return {
    carId: car.id,
    licensePlate: car.licensePlate,
    companyId: car.companyId,
    companyName: liveMarker?.companyName,
    hasHighGrade: car.hasHighGrade,
    tankCount: car.tankCount,
    tankCapacityLiters: car.tankCapacityLiters,
    latitude: point.latitude,
    longitude: point.longitude,
    updatedAt: point.updatedAt,
    mode: point.mode,
    speed: point.speed,
    remainFuel: point.remainFuel,
    resistance: point.resistance,
  };
}
