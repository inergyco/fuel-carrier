import {
  CAR_FUEL_CONFIG_DISPENSE_LIMIT_MAX,
  CAR_FUEL_CONFIG_DISPENSE_LIMIT_MIN,
  CAR_FUEL_CONFIG_INT_MIN,
  CAR_FUEL_CONFIG_THRESHOLD_MAX,
  type CarPricing,
} from "@fuel-carrier/shared-types";
import { z, type RefinementCtx } from "zod";

export const CAR_PRICING_KEYS = [
  "petrolPricePerLiter",
  "feeThresholdX",
  "feeThresholdY",
  "feeThresholdZ",
  "feeUpToX",
  "feeXToY",
  "feeYToZ",
  "feeAboveZ",
  "dispenseLimitLiters",
] as const satisfies readonly (keyof CarPricing)[];

export type CarPricingValidationMessages = {
  numberInvalid: string;
  numberNegative: string;
  pricingIncomplete: string;
  feeThresholdOrder: string;
  thresholdRange: string;
  dispenseLimitRequired: string;
  dispenseLimitRange: string;
};

function toNullableNumber(value: unknown): unknown {
  if (value === "" || value === undefined || value === null) {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : value;
  }

  return value;
}

function nullableNonNegativeNumber(messages: CarPricingValidationMessages) {
  return z.unknown().transform(function parseNullableNumber(
    value,
    ctx,
  ): number | null {
    const parsed = toNullableNumber(value);
    if (parsed === null) {
      return null;
    }

    if (typeof parsed !== "number" || !Number.isFinite(parsed)) {
      ctx.addIssue({ code: "custom", message: messages.numberInvalid });
      return z.NEVER;
    }

    if (parsed < 0) {
      ctx.addIssue({ code: "custom", message: messages.numberNegative });
      return z.NEVER;
    }

    return parsed;
  });
}

function nullableThreshold(messages: CarPricingValidationMessages) {
  return z.unknown().transform(function parseThreshold(
    value,
    ctx,
  ): number | null {
    const parsed = toNullableNumber(value);
    if (parsed === null) {
      return null;
    }

    if (typeof parsed !== "number" || !Number.isFinite(parsed)) {
      ctx.addIssue({ code: "custom", message: messages.numberInvalid });
      return z.NEVER;
    }

    if (
      !Number.isInteger(parsed) ||
      parsed < CAR_FUEL_CONFIG_INT_MIN ||
      parsed > CAR_FUEL_CONFIG_THRESHOLD_MAX
    ) {
      ctx.addIssue({ code: "custom", message: messages.thresholdRange });
      return z.NEVER;
    }

    return parsed;
  });
}

function nullableDispenseLimit(messages: CarPricingValidationMessages) {
  return z.unknown().transform(function parseDispenseLimit(
    value,
    ctx,
  ): number | null {
    const parsed = toNullableNumber(value);
    if (parsed === null) {
      return null;
    }

    if (typeof parsed !== "number" || !Number.isFinite(parsed)) {
      ctx.addIssue({ code: "custom", message: messages.numberInvalid });
      return z.NEVER;
    }

    if (
      !Number.isInteger(parsed) ||
      parsed < CAR_FUEL_CONFIG_DISPENSE_LIMIT_MIN ||
      parsed > CAR_FUEL_CONFIG_DISPENSE_LIMIT_MAX
    ) {
      ctx.addIssue({ code: "custom", message: messages.dispenseLimitRange });
      return z.NEVER;
    }

    return parsed;
  });
}

export function carPricingObjectSchema(messages: CarPricingValidationMessages) {
  const field = nullableNonNegativeNumber(messages);

  return z.object({
    petrolPricePerLiter: field,
    feeThresholdX: nullableThreshold(messages),
    feeThresholdY: nullableThreshold(messages),
    feeThresholdZ: nullableThreshold(messages),
    feeUpToX: field,
    feeXToY: field,
    feeYToZ: field,
    feeAboveZ: field,
    dispenseLimitLiters: nullableDispenseLimit(messages),
  });
}

export function refineCarPricing(
  data: Partial<CarPricing>,
  ctx: RefinementCtx,
  messages: CarPricingValidationMessages,
): void {
  const definedKeys = CAR_PRICING_KEYS.filter((key) => data[key] !== undefined);

  if (definedKeys.length === 0) {
    return;
  }

  if (definedKeys.length < CAR_PRICING_KEYS.length) {
    for (const key of CAR_PRICING_KEYS) {
      if (data[key] === undefined) {
        ctx.addIssue({
          code: "custom",
          message: messages.pricingIncomplete,
          path: [key],
        });
      }
    }
    return;
  }

  const values = CAR_PRICING_KEYS.map((key) => data[key] as number | null);
  const anyNonNull = values.some((value) => value !== null);
  const anyNull = values.some((value) => value === null);

  if (anyNonNull && anyNull) {
    for (const key of CAR_PRICING_KEYS) {
      if (data[key] === null) {
        ctx.addIssue({
          code: "custom",
          message:
            key === "dispenseLimitLiters"
              ? messages.dispenseLimitRequired
              : messages.pricingIncomplete,
          path: [key],
        });
      }
    }
    return;
  }

  if (!anyNonNull) {
    return;
  }

  const x = data.feeThresholdX as number;
  const y = data.feeThresholdY as number;
  const z = data.feeThresholdZ as number;

  if (!(x > 0 && x < y && y < z)) {
    for (const key of [
      "feeThresholdX",
      "feeThresholdY",
      "feeThresholdZ",
    ] as const) {
      ctx.addIssue({
        code: "custom",
        message: messages.feeThresholdOrder,
        path: [key],
      });
    }
  }
}

export type UpdateCarPricingFormInput = z.input<
  ReturnType<typeof carPricingObjectSchema>
>;

export function createUpdateCarPricingDtoSchema(
  messages: CarPricingValidationMessages,
): z.ZodType<CarPricing, UpdateCarPricingFormInput> {
  // Zod infers each transformed field as optional. A successful parse still
  // returns every CarPricing key as number | null.
  return carPricingObjectSchema(messages).superRefine((data, ctx) => {
    refineCarPricing(data, ctx, messages);
  }) as z.ZodType<CarPricing, UpdateCarPricingFormInput>;
}

const defaultPricingMessages: CarPricingValidationMessages = {
  numberInvalid: "Must be a valid number",
  numberNegative: "Must be zero or greater",
  pricingIncomplete:
    "Petrol price, dispense limit, and all fee range fields must be set together",
  feeThresholdOrder: "Fee thresholds must satisfy 0 < x < y < z",
  thresholdRange: "Threshold must be a whole number from 1 to 99",
  dispenseLimitRequired: "Max liters per dispense is required",
  dispenseLimitRange: "Max liters per dispense must be a whole number from 0 to 99",
};

export const updateCarPricingDtoSchema: z.ZodType<CarPricing> =
  createUpdateCarPricingDtoSchema(defaultPricingMessages);

export type UpdateCarPricingDto = CarPricing;
