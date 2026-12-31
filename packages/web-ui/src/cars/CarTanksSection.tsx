import { getTotalTankCapacityLiters } from '@fuel-carrier/shared-types'
import { api } from '../api/index'
import {
  formatFillPercent,
  getFuelFillPercent,
} from '../dashboard/car-card/car-card-utils'
import {
  getRemainFuelSurfaceStyles,
  type FuelLevelSurfaceStyles,
} from '../map/fuel-level'
import { useTelemetryLiveness } from '../map/telemetry-liveness'
import { useCarTelemetryLive } from '../map/useCarTelemetryLive'
import { cn } from '../utils'
import {
  distributeRemainFuel,
  formatVolume,
  FuelTruckDiagram,
} from './fuel-truck'
import { MetricCell, MetricColumn } from './MetricColumn'
import { ResistancePanel } from './ResistancePanel'

export type CarTanksSectionLabels = {
  tankUnit: () => string
  tankCapacity: (params: { volume: string }) => string
  remainFuel: (params: { volume: string }) => string
  remainFuelUnknown: () => string
  fillLevel: () => string
  resistanceTitle: () => string
  resistanceUnknown: () => string
  resistanceTank: () => string
  resistanceGround: () => string
  resistanceNozzle: () => string
  resistanceVehicle: () => string
  resistanceUnit: () => string
}

export type CarTanksSectionProps = {
  carId: string
  tankCount: number
  tankCapacityLiters: number
  labels: CarTanksSectionLabels
}

function captionBeforeColon(text: string) {
  const separator = text.lastIndexOf(':')
  if (separator === -1) return text
  return text.slice(0, separator).trim()
}

export function CarTanksSection({
  carId,
  tankCount,
  tankCapacityLiters,
  labels,
}: CarTanksSectionProps) {
  const telemetryQuery = useCarTelemetryLive(api)
  const telemetry = (telemetryQuery.data ?? []).find(function matchCar(marker) {
    return marker.carId === carId
  })

  const unitLabel = labels.tankUnit()
  const capacity = tankCapacityLiters
  const filled =
    telemetry?.remainFuel != null
      ? distributeRemainFuel(telemetry.remainFuel, tankCount, capacity)
      : Array.from({ length: tankCount }, () => 0)
  const totalCapacity = getTotalTankCapacityLiters(tankCount, capacity)
  const remainFuel =
    telemetry?.remainFuel != null && Number.isFinite(telemetry.remainFuel)
      ? Math.max(0, telemetry.remainFuel)
      : null
  const fillPercent = getFuelFillPercent(remainFuel, totalCapacity)
  const ingestedAt = telemetry?.createdAt ?? telemetry?.updatedAt ?? null
  const liveness = useTelemetryLiveness(ingestedAt)
  const isLive = liveness === 'live'
  const remainFuelStyles =
    isLive && remainFuel != null
      ? getRemainFuelSurfaceStyles(remainFuel, totalCapacity)
      : null

  return (
    <FuelTruckDiagram
      capacity={capacity}
      filled={filled}
      unitLabel={unitLabel}
      liveness={liveness}
      className={cn(
        isLive
          ? 'border-primary/10 bg-linear-to-b from-primary/8 via-panel-wash-muted/50 to-panel-wash-muted/20 shadow-[0_0_40px_-18px] shadow-primary/40'
          : 'border-base-content/8 bg-linear-to-b from-base-content/4 via-panel-wash-muted/40 to-panel-wash-muted/15',
      )}
      leading={
        <MetricColumn>
          <MetricCell
            label={captionBeforeColon(labels.tankCapacity({ volume: '' }))}
            value={`${formatVolume(capacity)} ${unitLabel}`}
          />
          <MetricCell
            liveness={liveness}
            label={captionBeforeColon(labels.remainFuel({ volume: '' }))}
            value={
              remainFuel != null
                ? `${formatVolume(remainFuel)} ${unitLabel}`
                : labels.remainFuelUnknown()
            }
            {...remainFuelMetricTone(remainFuelStyles)}
          />
          <MetricCell
            liveness={liveness}
            label={labels.fillLevel()}
            value={fillPercent != null ? formatFillPercent(fillPercent) : '—'}
            {...remainFuelMetricTone(remainFuelStyles)}
          />
        </MetricColumn>
      }
      trailing={
        <ResistancePanel
          labels={labels}
          resistance={telemetry?.resistance}
          liveness={liveness}
        />
      }
    />
  )
}

function remainFuelMetricTone(styles: FuelLevelSurfaceStyles | null) {
  if (styles == null) {
    return {}
  }

  return {
    style: {
      borderColor: styles.borderColor,
      backgroundColor: styles.backgroundColor,
    },
    valueStyle: { color: styles.color },
  }
}
