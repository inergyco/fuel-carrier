import { useI18nContext } from '@fuel-carrier/i18n/react'
import { fetchAllPaginated } from '@fuel-carrier/web-ui/api'
import { useCarCustody as useSharedCarCustody } from '@fuel-carrier/web-ui/cars'
import { carKeys, updateCar } from '../../lib/api/cars'
import { driverKeys, fetchDrivers } from '../../lib/api/drivers'
import { getCarCustodyToastLabels } from './carCustodyLabels'

export function useCarCustody() {
  const { LL } = useI18nContext()

  return useSharedCarCustody({
    driversQueryKey: [...driverKeys.all, 'all'] as const,
    fetchDrivers: () => fetchAllPaginated(fetchDrivers),
    assignDriver: ({ carId, driverId, expectedDriverId }) =>
      updateCar(carId, { driverId, expectedDriverId }),
    invalidateQueryKeys: [carKeys.all, driverKeys.all],
    labels: getCarCustodyToastLabels(LL),
  })
}

export type CarCustodyApi = ReturnType<typeof useCarCustody>
