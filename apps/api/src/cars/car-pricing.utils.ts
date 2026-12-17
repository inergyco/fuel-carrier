import type { CarPricing } from '@fuel-carrier/shared-types';
import { carPricing } from '../database/schema/car-pricing.schema';

type CarPricingInsert = typeof carPricing.$inferInsert;

type CarPricingColumnUpdate = Pick<
  CarPricingInsert,
  | 'companyId'
  | 'petrolPricePerLiter'
  | 'feeThresholdX'
  | 'feeThresholdY'
  | 'feeThresholdZ'
  | 'feeUpToX'
  | 'feeXToY'
  | 'feeYToZ'
  | 'feeAboveZ'
  | 'dispenseLimitLiters'
>;

export type CarPricingUpsert = {
  values: CarPricingInsert;
  set: CarPricingColumnUpdate;
};

export function toCarPricingUpsert(options: {
  carId: string;
  companyId: string;
  pricing: CarPricing;
}): CarPricingUpsert {
  const columns = toCarPricingColumns(options.pricing);

  return {
    values: {
      carId: options.carId,
      companyId: options.companyId,
      ...columns,
    },
    set: {
      companyId: options.companyId,
      ...columns,
    },
  };
}

const toCarPricingColumns = (
  pricing: CarPricing,
): Omit<CarPricingColumnUpdate, 'companyId'> => ({
  petrolPricePerLiter: pricing.petrolPricePerLiter,
  feeThresholdX: pricing.feeThresholdX,
  feeThresholdY: pricing.feeThresholdY,
  feeThresholdZ: pricing.feeThresholdZ,
  feeUpToX: pricing.feeUpToX,
  feeXToY: pricing.feeXToY,
  feeYToZ: pricing.feeYToZ,
  feeAboveZ: pricing.feeAboveZ,
  dispenseLimitLiters: pricing.dispenseLimitLiters,
});
