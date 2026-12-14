import type { Car, Driver } from '@fuel-carrier/shared-types'
import { Select } from '../../ui'
import type { CarCustodyApi } from './useCarCustody'

export type CarCustodyDriverSelectLabels = {
  driver: () => string
  loading: () => string
  selectDriver: () => string
}

export type CarCustodyDriverSelectProps = {
  car: Car
  custody: CarCustodyApi
  labels: CarCustodyDriverSelectLabels
  selectedDriverId: string
  onChange: (driverId: string) => void
}

function isSelectableDriver(driver: Driver, car: Car): boolean {
  if (!driver.car) {
    return true
  }

  return driver.car.id === car.id
}

export function CarCustodyDriverSelect({
  car,
  custody,
  labels,
  selectedDriverId,
  onChange,
}: CarCustodyDriverSelectProps) {
  const selectableDrivers = custody.drivers.filter((driver) =>
    isSelectableDriver(driver, car),
  )

  return (
    <Select
      label={labels.driver()}
      value={selectedDriverId}
      disabled={custody.driversLoading || custody.mutation.isPending}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">
        {custody.driversLoading ? labels.loading() : labels.selectDriver()}
      </option>
      {selectableDrivers.map((driver) => (
        <option key={driver.id} value={driver.id}>
          {custody.driverLabel(driver)}
        </option>
      ))}
    </Select>
  )
}
