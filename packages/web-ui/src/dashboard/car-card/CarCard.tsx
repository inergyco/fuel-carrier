import {
  getTotalTankCapacityLiters,
  type Car,
  type CarTelemetryMarker,
} from '@fuel-carrier/shared-types'
import type { ReactNode } from 'react'
import { carFuelTypeLabel, formatVolume } from '../../cars'
import { useTelemetryLiveness } from '../../map/telemetry-liveness'
import { CAR_CARD_SHELL_CLASS_NAME } from '../../ui/car-card-shell'
import { cn } from '../../utils'
import { CarCardDetails } from './CarCardDetails'
import { CarCardFooter } from './CarCardFooter'
import { CarCardFuelSection } from './CarCardFuelSection'
import { CarCardHeader } from './CarCardHeader'
import { CarCardWatermark } from './CarCardWatermark'
import type { CarCardLabels } from './car-card-labels'
import { getFuelFillPercent, getRemainFuelLiters } from './car-card-utils'

export type CarCardProps = {
  car: Car
  telemetry: CarTelemetryMarker | null
  labels: CarCardLabels
  detailsLink: ReactNode
  actions?: ReactNode
}

export function CarCard({
  car,
  telemetry,
  labels,
  detailsLink,
  actions,
}: CarCardProps) {
  const liveness = useTelemetryLiveness(
    telemetry?.createdAt ?? telemetry?.updatedAt ?? null,
  )
  const isLive = liveness === 'live'

  const totalCapacityLiters = getTotalTankCapacityLiters(
    car.tankCount,
    car.tankCapacityLiters,
  )
  const remainFuel = getRemainFuelLiters(telemetry)
  const fillPercent = getFuelFillPercent(remainFuel, totalCapacityLiters)

  const statusLabel = isLive ? labels.locationLive() : labels.statusOffline()

  const driverName = car.driver
    ? `${car.driver.firstName} ${car.driver.lastName}`
    : labels.noDriver()

  const mobileNumber =
    car.driver?.mobileNumber?.trim() || labels.mobileUnknown()

  const fuelTypeLabel = carFuelTypeLabel(car.hasHighGrade, labels.fuelType)

  const fuelVolumeLabel =
    remainFuel != null
      ? labels.fuelVolumeOfCapacity({
          volume: formatVolume(remainFuel),
          capacity: formatVolume(totalCapacityLiters),
          unit: labels.tankUnit(),
        })
      : null

  return (
    <article
      data-liveness={liveness}
      className={cn(
        CAR_CARD_SHELL_CLASS_NAME,
        'transition-all duration-300',
        isLive
          ? 'border-primary/20 shadow-[0_0_32px_-18px] shadow-primary/35'
          : 'border-base-content/8 shadow-none',
      )}
    >
      <CarCardWatermark
        fillPercent={fillPercent}
        remainFuel={remainFuel}
        totalCapacityLiters={totalCapacityLiters}
        liveness={liveness}
      />

      <CarCardHeader
        licensePlate={car.licensePlate}
        liveness={liveness}
        statusLabel={statusLabel}
        highGradeLabel={
          car.hasHighGrade ? labels.fuelType.fuelTypeHighGrade() : undefined
        }
      />

      <div className="relative z-10 flex flex-1 flex-col gap-2.5 px-4 pt-3">
        <CarCardDetails
          driverName={driverName}
          mobileNumber={mobileNumber}
          fuelTypeLabel={fuelTypeLabel}
        />
        <CarCardFuelSection
          remainFuel={remainFuel}
          fillPercent={fillPercent}
          totalCapacityLiters={totalCapacityLiters}
          remainFuelUnknown={labels.remainFuelUnknown()}
          fuelVolumeLabel={fuelVolumeLabel}
          liveness={liveness}
        />
      </div>

      <CarCardFooter
        detailsLink={detailsLink}
        actions={actions}
        liveness={liveness}
      />
    </article>
  )
}
