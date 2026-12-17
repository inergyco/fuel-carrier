/** Longest span one telemetry history request may cover. */
export const CAR_TELEMETRY_HISTORY_MAX_RANGE_MS = 48 * 60 * 60 * 1000;

/** Same limit in hours, for validation copy. */
export const CAR_TELEMETRY_HISTORY_MAX_RANGE_HOURS =
  CAR_TELEMETRY_HISTORY_MAX_RANGE_MS / (60 * 60 * 1000);

/**
 * Evenly spaced samples returned for a map trail.
 * The records list stays on the normal page size.
 */
export const CAR_TELEMETRY_HISTORY_MAX_TRAIL_POINTS = 500;

export const CAR_TELEMETRY_HISTORY_VIEWS = ['records', 'trail'] as const;

export type CarTelemetryHistoryView =
  (typeof CAR_TELEMETRY_HISTORY_VIEWS)[number];

export const isCarTelemetryHistoryRangeAllowed = (
  start: Date,
  end: Date,
): boolean =>
  end.getTime() >= start.getTime() &&
  end.getTime() - start.getTime() <= CAR_TELEMETRY_HISTORY_MAX_RANGE_MS;

/** Window used when the history picker has no range. */
export const lastCarTelemetryHistoryRange = (now = new Date()) => ({
  start: new Date(
    now.getTime() - CAR_TELEMETRY_HISTORY_MAX_RANGE_MS,
  ).toISOString(),
  end: now.toISOString(),
});

/** Resistance probes reported by the industrial telemetry packet. */
export type TankResistanceReadings = {
  tankToGround: number;
  tankToNozzle: number;
  groundToVehicle: number;
};

/** Ohms strictly below this read as normal on the fleet UI. */
export const RESISTANCE_OK_MAX_OHMS = 5;

/**
 * Ohms above this are an error on the fleet UI and open a company
 * browser notification. Values from this threshold down to
 * {@link RESISTANCE_OK_MAX_OHMS} stay in the warning band.
 */
export const RESISTANCE_ALERT_THRESHOLD_OHMS = 10;

/**
 * Device sentinel for a disconnected bonding probe.
 * The meter reports uint16 max (`0xFFFF`). Packets may carry that raw
 * count, or the same count already scaled to ohms (`0xFFFF / 100` ≈ 655.35).
 */
export const RESISTANCE_OPEN_LINE_OHMS = 0xffff;

/** How far a scaled open-line reading may sit from `0xFFFF / 100` after one-decimal rounding. */
const RESISTANCE_OPEN_LINE_SCALED_TOLERANCE_OHMS = 0.06;

export const ResistanceProbeKeys = {
  TANK_TO_GROUND: "tankToGround",
  TANK_TO_NOZZLE: "tankToNozzle",
  GROUND_TO_VEHICLE: "groundToVehicle",
} as const;

export type ResistanceProbeKey =
  (typeof ResistanceProbeKeys)[keyof typeof ResistanceProbeKeys];

export const RESISTANCE_PROBE_KEYS = [
  ResistanceProbeKeys.TANK_TO_GROUND,
  ResistanceProbeKeys.TANK_TO_NOZZLE,
  ResistanceProbeKeys.GROUND_TO_VEHICLE,
] as const;

export const isResistanceAboveAlertThreshold = (value: number): boolean =>
  value > RESISTANCE_ALERT_THRESHOLD_OHMS;

export function isResistanceOpenLine(value: number): boolean {
  if (value === RESISTANCE_OPEN_LINE_OHMS) {
    return true;
  }

  return (
    Math.abs(value - RESISTANCE_OPEN_LINE_OHMS / 100) <
    RESISTANCE_OPEN_LINE_SCALED_TOLERANCE_OHMS
  );
}

/** Latest device telemetry for a car (served from Redis). */
export type CarTelemetry = {
  carId: string;
  latitude: number;
  longitude: number;
  /** Device sample time (ISO). History points use this as the trail timestamp. */
  updatedAt: string;
  /** Server ingest time (ISO). Live markers use this for online/offline. */
  createdAt?: string;
  /**
   * Device operating mode.
   * `fuelMode` maps to loading, `dispenseMode` maps to dispensing, otherwise idle.
   */
  mode: "idle" | "loading" | "dispensing";
  /** Ground speed from device telemetry (km/h when provided). */
  speed?: number;
  /** Remaining fuel volume in liters (`fuel.remainFuel` from device packet). */
  remainFuel?: number;
  /** Insulation / bonding resistances from the device packet (ohms). */
  resistance?: TankResistanceReadings;
};

/** Map marker payload: latest telemetry joined with car identity. */
export type CarTelemetryMarker = CarTelemetry & {
  licensePlate: string;
  companyId: string;
  companyName?: string;
  hasHighGrade: boolean;
  /** Compartment count used to scale remaining-fuel bands. */
  tankCount: number;
  /** Liters per tank. Tanks on one car share this capacity. */
  tankCapacityLiters: number;
};

/** Socket.IO / Redis fan-out event names for live telemetry updates. */
export const CarTelemetrySocketEvents = {
  TELEMETRY_UPDATED: 'telemetry.updated',
  TELEMETRY_REMOVED: 'telemetry.removed',
} as const;

export type CarTelemetrySocketEventName =
  (typeof CarTelemetrySocketEvents)[keyof typeof CarTelemetrySocketEvents];

/** Published to Redis and pushed to company WebSocket rooms. */
export type CarTelemetryRealtimeEvent =
  | {
      type: typeof CarTelemetrySocketEvents.TELEMETRY_UPDATED;
      companyId: string;
      marker: CarTelemetryMarker;
    }
  | {
      type: typeof CarTelemetrySocketEvents.TELEMETRY_REMOVED;
      companyId: string;
      carId: string;
    };
