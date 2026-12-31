import { isResistanceOpenLine } from '@fuel-carrier/shared-types/car-telemetry'
import type { TelemetryLiveness } from '../map/telemetry-liveness'
import { ArrowRight } from '../icons/index'
import { cn } from '../utils'
import { MetricCell, MetricColumn } from './MetricColumn'
import { ResistanceValue } from './ResistanceValue'
import {
  getResistanceStatus,
  getResistanceStatusStyles,
} from './resistance-status'

export type ResistancePanelLabels = {
  resistanceTitle: () => string
  resistanceUnknown: () => string
  resistanceTank: () => string
  resistanceGround: () => string
  resistanceNozzle: () => string
  resistanceVehicle: () => string
  resistanceUnit: () => string
}

export type ResistancePanelProps = {
  labels: ResistancePanelLabels
  resistance?: {
    tankToGround: number
    tankToNozzle: number
    groundToVehicle: number
  }
  liveness?: TelemetryLiveness
}

type ResistanceReading = {
  fromLabel: string
  toLabel: string
  value: number
}

export function ResistancePanel({
  labels,
  resistance,
  liveness = 'live',
}: ResistancePanelProps) {
  const isLive = liveness === 'live'

  if (resistance == null) {
    return (
      <div
        data-liveness={liveness}
        className={cn(
          'flex min-h-16 items-center justify-center rounded-lg border border-base-content/8 bg-panel-wash/30 px-3 py-3 text-center text-sm text-base-content/65 transition-opacity duration-300',
          isLive ? 'opacity-100' : 'opacity-55',
        )}
      >
        {labels.resistanceUnknown()}
      </div>
    )
  }

  const unit = labels.resistanceUnit()
  const readings: ResistanceReading[] = [
    {
      fromLabel: labels.resistanceTank(),
      toLabel: labels.resistanceGround(),
      value: resistance.tankToGround,
    },
    {
      fromLabel: labels.resistanceTank(),
      toLabel: labels.resistanceNozzle(),
      value: resistance.tankToNozzle,
    },
    {
      fromLabel: labels.resistanceGround(),
      toLabel: labels.resistanceVehicle(),
      value: resistance.groundToVehicle,
    },
  ]

  return (
    <MetricColumn>
      {readings.map(function renderReading(reading) {
        const status = isResistanceOpenLine(reading.value)
          ? 'error'
          : getResistanceStatus(reading.value)
        const styles = isLive ? getResistanceStatusStyles(status) : null

        return (
          <MetricCell
            key={`${reading.fromLabel}-${reading.toLabel}`}
            liveness={liveness}
            className={styles ? cn(styles.border, styles.bg) : undefined}
            label={
              <span dir="ltr" className="inline-flex items-center gap-1">
                <span>{reading.fromLabel}</span>
                <ArrowRight
                  className="size-3.5 shrink-0 text-base-content/35"
                  aria-hidden
                />
                <span>{reading.toLabel}</span>
              </span>
            }
            value={
              <ResistanceValue
                value={reading.value}
                unit={unit}
                className="text-base"
                liveness={liveness}
              />
            }
          />
        )
      })}
    </MetricColumn>
  )
}
