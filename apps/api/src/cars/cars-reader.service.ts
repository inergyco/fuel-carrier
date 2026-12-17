import { HttpStatus, Injectable } from '@nestjs/common';
import { and, eq, isNull, type SQL } from 'drizzle-orm';
import type {
  Car,
  CarDriverSummary,
  CarPricing,
} from '@fuel-carrier/shared-types';
import { ApiErrorCode } from '@fuel-carrier/shared-types';
import { createApiException } from '../common/exceptions/api.exception';
import { toIsoTimestamp } from '../common/iso-timestamp.utils';
import { assertUuidParam } from '../common/validation/uuid.utils';
import { carPricing } from '../database/schema/car-pricing.schema';
import { cars } from '../database/schema/cars.schema';
import { drivers } from '../database/schema/drivers.schema';
import { mqttPendingCommands } from '../database/schema/mqtt-pending-commands.schema';
import { MqttPendingCommandKind } from '../mqtt/mqtt-pending-command.service';
import type { TenantTransaction } from '../database/tenant-db.types';
import { ImageUrlService } from '../uploads/image-url.service';

type CarRow = typeof cars.$inferSelect;
type CarPricingRow = typeof carPricing.$inferSelect;
type DriverRow = typeof drivers.$inferSelect;

const EMPTY_CAR_PRICING = {
  petrolPricePerLiter: null,
  feeThresholdX: null,
  feeThresholdY: null,
  feeThresholdZ: null,
  feeUpToX: null,
  feeXToY: null,
  feeYToZ: null,
  feeAboveZ: null,
  dispenseLimitLiters: null,
} as const;

/** Car lookups that run inside an existing tenant (RLS) transaction. */
@Injectable()
export class CarsReader {
  constructor(private readonly imageUrls: ImageUrlService) {}

  /** Live car only — soft-deleted rows look like not found. */
  async getById(tx: TenantTransaction, id: string): Promise<Car> {
    assertUuidParam(id);

    const car = await loadCar(tx, and(eq(cars.id, id), isNull(cars.deletedAt)));

    if (!car) {
      throw createApiException(
        HttpStatus.NOT_FOUND,
        ApiErrorCode.NOT_FOUND,
        'Car not found',
      );
    }

    return this.presentCar(car);
  }

  /** Includes soft-deleted rows (for idempotent DELETE). */
  async getByIdIncludingDeleted(
    tx: TenantTransaction,
    id: string,
  ): Promise<Car> {
    assertUuidParam(id);

    const car = await loadCar(tx, eq(cars.id, id));

    if (!car) {
      throw createApiException(
        HttpStatus.NOT_FOUND,
        ApiErrorCode.NOT_FOUND,
        'Car not found',
      );
    }

    return this.presentCar(car);
  }

  presentCar(car: Car): Promise<Car> {
    return presentCar(car, this.imageUrls);
  }

  presentCars(carList: Car[]): Promise<Car[]> {
    return Promise.all(carList.map((car) => this.presentCar(car)));
  }
}

export function mapCarDriverSummary(
  driverRow: DriverRow | null | undefined,
): CarDriverSummary | null {
  if (!driverRow || driverRow.deletedAt) {
    return null;
  }

  return {
    id: driverRow.id,
    firstName: driverRow.firstName,
    lastName: driverRow.lastName,
    mobileNumber: driverRow.mobileNumber,
    imageUrl: driverRow.imageUrl ?? null,
  };
}

export function mapCarRow(
  row: CarRow & { pricing?: CarPricingRow | null },
  driverRow?: DriverRow | null,
  pendingPricing: CarPricing | null = null,
): Car {
  const pricing = row.pricing ?? EMPTY_CAR_PRICING;

  return {
    id: row.id,
    licensePlate: row.licensePlate,
    companyId: row.companyId,
    driverId: row.driverId,
    driver: mapCarDriverSummary(driverRow),
    hasHighGrade: row.hasHighGrade,
    tankCount: row.tankCount,
    tankCapacityLiters: row.tankCapacityLiters,
    firmwareCompanyId: row.firmwareCompanyId ?? null,
    firmwareDeviceId: row.firmwareDeviceId ?? null,
    note: row.note,
    petrolPricePerLiter: pricing.petrolPricePerLiter,
    feeThresholdX: pricing.feeThresholdX,
    feeThresholdY: pricing.feeThresholdY,
    feeThresholdZ: pricing.feeThresholdZ,
    feeUpToX: pricing.feeUpToX,
    feeXToY: pricing.feeXToY,
    feeYToZ: pricing.feeYToZ,
    feeAboveZ: pricing.feeAboveZ,
    dispenseLimitLiters: pricing.dispenseLimitLiters,
    pendingPricing,
    deletedAt: row.deletedAt ? toIsoTimestamp(row.deletedAt) : null,
    createdAt: toIsoTimestamp(row.createdAt),
    updatedAt: toIsoTimestamp(row.updatedAt),
  };
}

export async function presentCar(
  car: Car,
  imageUrls: ImageUrlService,
): Promise<Car> {
  if (!car.driver) {
    return car;
  }

  return {
    ...car,
    driver: {
      ...car.driver,
      imageUrl: await imageUrls.signStored(car.driver.imageUrl),
    },
  };
}

async function loadCar(
  tx: TenantTransaction,
  where: SQL | undefined,
): Promise<Car | null> {
  const [row] = await tx
    .select({
      car: cars,
      pricing: carPricing,
      driver: drivers,
      pendingPayload: mqttPendingCommands.payload,
    })
    .from(cars)
    .leftJoin(carPricing, eq(carPricing.carId, cars.id))
    .leftJoin(drivers, eq(drivers.id, cars.driverId))
    .leftJoin(
      mqttPendingCommands,
      and(
        eq(mqttPendingCommands.carId, cars.id),
        eq(mqttPendingCommands.kind, MqttPendingCommandKind.FUEL_CONFIG),
      ),
    )
    .where(where)
    .limit(1);

  if (!row) {
    return null;
  }

  const pendingPricing =
    (row.pendingPayload as { pricing?: CarPricing } | null)?.pricing ?? null;

  return mapCarRow(
    { ...row.car, pricing: row.pricing },
    row.driver,
    pendingPricing,
  );
}

/** Hide firmware identity from company-facing (external) API responses. */
export function redactFirmwareIdentity(car: Car): Car {
  return {
    ...car,
    firmwareCompanyId: null,
    firmwareDeviceId: null,
  };
}
