import type { CarTelemetryMarker } from "@fuel-carrier/shared-types";
import type { TelemetryLiveness } from "../../map/telemetry-liveness";
import { getFuelLevelColor } from "../../map/fuel-level";

const STALE_FUEL_COLOR =
  "color-mix(in oklab, var(--color-base-content) 38%, transparent)";

export function getRemainFuelLiters(
  telemetry: CarTelemetryMarker | null,
): number | null {
  if (telemetry?.remainFuel == null || !Number.isFinite(telemetry.remainFuel)) {
    return null;
  }

  return Math.max(0, telemetry.remainFuel);
}

export function getFuelFillPercent(
  remainFuel: number | null,
  totalCapacityLiters: number,
): number | null {
  if (remainFuel == null || totalCapacityLiters <= 0) {
    return null;
  }

  const percent = (remainFuel / totalCapacityLiters) * 100;

  return Math.min(100, Math.round(percent * 10) / 10);
}

export const formatFillPercent = (fillPercent: number) =>
  `${Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(fillPercent)}%`;

export function getCarCardFuelColor(options: {
  liveness: TelemetryLiveness;
  remainFuel: number | null;
  totalCapacityLiters: number;
}): string {
  if (options.liveness !== "live") {
    return STALE_FUEL_COLOR;
  }

  return getFuelLevelColor(options.remainFuel, options.totalCapacityLiters);
}
