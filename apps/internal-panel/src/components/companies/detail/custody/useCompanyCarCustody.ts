import { useI18nContext } from '@fuel-carrier/i18n/react'
import { useCarCustody } from '@fuel-carrier/web-ui/cars'
import { carKeys, updateCar } from '../../../../lib/api/cars'
import { driverKeys, fetchAllDrivers } from '../../../../lib/api/drivers'
import { getCarCustodyToastLabels } from '../carCustodyLabels'

export function useCompanyCarCustody(companyId: string) {
  const { LL } = useI18nContext()

  return useCarCustody({
    driversQueryKey: [...driverKeys.byCompany(companyId), 'all'] as const,
    fetchDrivers: () => fetchAllDrivers(companyId),
    assignDriver: ({ carId, driverId, expectedDriverId }) =>
      updateCar(carId, { driverId, expectedDriverId }),
    invalidateQueryKeys: [carKeys.all, driverKeys.all],
    labels: getCarCustodyToastLabels(LL),
  })
}

export type CompanyCarCustodyApi = ReturnType<typeof useCompanyCarCustody>
