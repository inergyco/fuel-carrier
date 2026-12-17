/** SDD §19 `setFuelConfig` command sent to a truck. */

export const CarFuelConfigActions = {
  SET: "setFuelConfig",
} as const;

export type CarFuelConfigAction =
  (typeof CarFuelConfigActions)[keyof typeof CarFuelConfigActions];

/**
 * Field-error codes returned when saved pricing cannot be encoded as
 * `fuelConfig`. The panel localizes these.
 */
export const CarFuelConfigFieldErrors = {
  INCOMPLETE: "incomplete",
  PRICE_RANGE: "price-range",
  WAGE_RANGE: "wage-range",
  THRESHOLD_RANGE: "threshold-range",
  THRESHOLD_ORDER: "threshold-order",
  DISPENSE_LIMIT_RANGE: "dispense-limit-range",
} as const;

export type CarFuelConfigFieldError =
  (typeof CarFuelConfigFieldErrors)[keyof typeof CarFuelConfigFieldErrors];

/** Smallest whole number for a wage or a liter threshold (SDD §7 / §19). */
export const CAR_FUEL_CONFIG_INT_MIN = 1;

/**
 * `wage` entries are whole numbers up to the maximum of an unsigned
 * two-byte integer (`uint16`).
 */
export const CAR_FUEL_CONFIG_WAGE_MAX = 65_535;

/** Liter thresholds are whole numbers up to this value. */
export const CAR_FUEL_CONFIG_THRESHOLD_MAX = 99;

/** `pricePerLiter` must be greater than 0 and at most this value. */
export const CAR_FUEL_CONFIG_PRICE_MAX = 1_000_000;

/**
 * `dispenseLimitLiters` is an unsigned integer under 100.
 * Stored as a 16-bit integer (`uint16`).
 */
export const CAR_FUEL_CONFIG_DISPENSE_LIMIT_MIN = 0;
export const CAR_FUEL_CONFIG_DISPENSE_LIMIT_MAX = 99;

/**
 * Fourth `volumeThresholdLiters` entry. The pricing form only has three
 * breakpoints; firmware ignores this value and we send the SDD maximum so
 * the four-element contract stays valid.
 */
export const CAR_FUEL_CONFIG_IGNORED_VOLUME_THRESHOLD_LITERS =
  CAR_FUEL_CONFIG_THRESHOLD_MAX;

export type CarFuelConfig = {
  pricePerLiter: number;
  wage: [number, number, number, number];
  volumeThresholdLiters: [number, number, number, number];
  /** Max liters allowed on one dispense. Unsigned integer under 100. */
  dispenseLimitLiters: number;
};

/** Result after the truck replies on `telemetry/<uuid>/fuel-config-ack`. */
export type CarFuelConfigCommandResult = {
  success: boolean;
  commandId: number;
  message: string;
  fuelConfig?: CarFuelConfig;
  deviceTime?: string;
};
