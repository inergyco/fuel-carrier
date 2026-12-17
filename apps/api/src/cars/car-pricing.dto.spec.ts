import { updateCarPricingDtoSchema } from '@fuel-carrier/shared-validation/car/pricing';

const validPricing = {
  petrolPricePerLiter: 15_000,
  feeThresholdX: 100,
  feeThresholdY: 500,
  feeThresholdZ: 1000,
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
    expect(
      updateCarPricingDtoSchema.safeParse({
        ...validPricing,
        feeThresholdX: 900,
        feeThresholdY: 100,
        feeThresholdZ: 50,
      }).success,
    ).toBe(false);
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
