import { updateCarPricingDtoSchema } from '@fuel-carrier/shared-validation/car/pricing';

const validPricing = {
  petrolPricePerLiter: 15_000,
  feeThresholdX: 10,
  feeThresholdY: 40,
  feeThresholdZ: 80,
  feeUpToX: 50_000,
  feeXToY: 100_000,
  feeYToZ: 200_000,
  feeAboveZ: 300_000,
  dispenseLimitLiters: 30,
};

describe('car pricing DTO schema', () => {
  it('accepts a full pricing set', () => {
    expect(updateCarPricingDtoSchema.parse(validPricing)).toEqual(validPricing);
  });

  it('rejects a partial set and unordered thresholds', () => {
    expect(
      updateCarPricingDtoSchema.safeParse({ petrolPricePerLiter: 1 }).success,
    ).toBe(false);

    const unordered = updateCarPricingDtoSchema.safeParse({
      ...validPricing,
      feeThresholdX: 40,
      feeThresholdY: 20,
      feeThresholdZ: 60,
    });
    expect(unordered.success).toBe(false);
    if (!unordered.success) {
      expect(unordered.error.issues).toEqual([
        expect.objectContaining({
          path: ['feeThresholdX'],
          message: 'Fee thresholds must satisfy 0 < x < y < z',
        }),
        expect.objectContaining({
          path: ['feeThresholdY'],
          message: 'Fee thresholds must satisfy 0 < x < y < z',
        }),
        expect.objectContaining({
          path: ['feeThresholdZ'],
          message: 'Fee thresholds must satisfy 0 < x < y < z',
        }),
      ]);
    }
  });

  it('rejects a liter threshold above 99', () => {
    const aboveMax = updateCarPricingDtoSchema.safeParse({
      ...validPricing,
      feeThresholdZ: 100,
    });
    expect(aboveMax.success).toBe(false);
    if (!aboveMax.success) {
      expect(aboveMax.error.issues).toEqual([
        expect.objectContaining({
          path: ['feeThresholdZ'],
          message: 'Threshold must be a whole number from 1 to 99',
        }),
      ]);
    }
  });

  it('accepts clearing every field together', () => {
    expect(
      updateCarPricingDtoSchema.parse({
        petrolPricePerLiter: null,
        feeThresholdX: null,
        feeThresholdY: null,
        feeThresholdZ: null,
        feeUpToX: null,
        feeXToY: null,
        feeYToZ: null,
        feeAboveZ: null,
        dispenseLimitLiters: null,
      }),
    ).toEqual({
      petrolPricePerLiter: null,
      feeThresholdX: null,
      feeThresholdY: null,
      feeThresholdZ: null,
      feeUpToX: null,
      feeXToY: null,
      feeYToZ: null,
      feeAboveZ: null,
      dispenseLimitLiters: null,
    });
  });

  it('requires the dispense limit when any other price is set', () => {
    const missingLimit = updateCarPricingDtoSchema.safeParse({
      ...validPricing,
      dispenseLimitLiters: '',
    });

    expect(missingLimit.success).toBe(false);
    if (!missingLimit.success) {
      expect(missingLimit.error.issues).toEqual([
        expect.objectContaining({
          path: ['dispenseLimitLiters'],
          message: 'Max liters per dispense is required',
        }),
      ]);
    }

    expect(
      updateCarPricingDtoSchema.safeParse({
        petrolPricePerLiter: null,
        feeThresholdX: null,
        feeThresholdY: null,
        feeThresholdZ: null,
        feeUpToX: null,
        feeXToY: null,
        feeYToZ: null,
        feeAboveZ: null,
        dispenseLimitLiters: null,
      }).success,
    ).toBe(true);
  });

  it('accepts a whole dispense limit under 100 and rejects anything else', () => {
    expect(
      updateCarPricingDtoSchema.parse({
        ...validPricing,
        dispenseLimitLiters: 0,
      }).dispenseLimitLiters,
    ).toBe(0);
    expect(
      updateCarPricingDtoSchema.parse({
        ...validPricing,
        dispenseLimitLiters: 99,
      }).dispenseLimitLiters,
    ).toBe(99);
    expect(
      updateCarPricingDtoSchema.safeParse({
        ...validPricing,
        dispenseLimitLiters: 100,
      }).success,
    ).toBe(false);
    expect(
      updateCarPricingDtoSchema.safeParse({
        ...validPricing,
        dispenseLimitLiters: -1,
      }).success,
    ).toBe(false);
    expect(
      updateCarPricingDtoSchema.safeParse({
        ...validPricing,
        dispenseLimitLiters: 30.5,
      }).success,
    ).toBe(false);
  });
});
