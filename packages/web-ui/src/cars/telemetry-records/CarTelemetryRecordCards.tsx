import type { CarTelemetry } from '@fuel-carrier/shared-types'
import type { ReactNode } from 'react'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import { cn } from '../../utils'
import { CarModeStatus } from '../CarModeStatus'
import { formatVolume } from '../fuel-truck'
import { formatResistanceMeasure } from '../resistance-status'
import {
  formatCoordinate,
  formatMeasure,
  formatRecordTimestamp,
  formatSpeed,
} from './formatTelemetryRecord'
import {
  getRemainFuelRecordTone,
  getResistanceRecordTone,
  type TelemetryRecordTone,
} from './telemetryRecordTone'

type CarTelemetryRecordCardsProps = {
  records: CarTelemetry[]
  justArrivedId?: string | null
  totalCapacityLiters: number
}

export function CarTelemetryRecordCards({
  records,
  justArrivedId = null,
  totalCapacityLiters,
}: CarTelemetryRecordCardsProps) {
  const { LL, locale } = useI18nContext()
  const labels = LL.common.carTelemetry

  return (
    <ul className="flex flex-col gap-3">
      {records.map(function renderRecordCard(record) {
        return (
          <li
            key={record.updatedAt}
            className={cn(
              'rounded-2xl border border-base-content/8 bg-panel-wash/20 p-4',
              record.updatedAt === justArrivedId &&
                'record-just-arrived',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium tracking-tight">
                {formatRecordTimestamp(record.updatedAt, locale)}
              </p>
              <CarModeStatus mode={record.mode} isLive={true} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <RecordField
                label={labels.speed()}
                value={formatMeasure({
                  value: record.speed,
                  format: (value) => formatSpeed(value, locale),
                  unit: labels.speedUnit(),
                  empty: labels.emptyCell(),
                })}
              />
              <RecordField
                label={labels.remainFuel()}
                value={formatMeasure({
                  value: record.remainFuel,
                  format: formatVolume,
                  unit: labels.volumeUnit(),
                  empty: labels.emptyCell(),
                })}
                tone={getRemainFuelRecordTone({
                  value: record.remainFuel,
                  totalCapacityLiters,
                })}
              />
              <RecordField
                label={labels.latitude()}
                value={formatCoordinate(record.latitude)}
              />
              <RecordField
                label={labels.longitude()}
                value={formatCoordinate(record.longitude)}
              />
              <RecordField
                label={labels.resistanceTankToGround()}
                value={formatResistanceMeasure({
                  value: record.resistance?.tankToGround,
                  unit: labels.resistanceUnit(),
                  openLine: labels.resistanceOpenLine(),
                  empty: labels.emptyCell(),
                })}
                tone={getResistanceRecordTone(record.resistance?.tankToGround)}
              />
              <RecordField
                label={labels.resistanceTankToNozzle()}
                value={formatResistanceMeasure({
                  value: record.resistance?.tankToNozzle,
                  unit: labels.resistanceUnit(),
                  openLine: labels.resistanceOpenLine(),
                  empty: labels.emptyCell(),
                })}
                tone={getResistanceRecordTone(record.resistance?.tankToNozzle)}
              />
              <RecordField
                label={labels.resistanceGroundToVehicle()}
                value={formatResistanceMeasure({
                  value: record.resistance?.groundToVehicle,
                  unit: labels.resistanceUnit(),
                  openLine: labels.resistanceOpenLine(),
                  empty: labels.emptyCell(),
                })}
                tone={getResistanceRecordTone(
                  record.resistance?.groundToVehicle,
                )}
              />
            </dl>
          </li>
        )
      })}
    </ul>
  )
}

function RecordField({
  label,
  value,
  tone,
}: {
  label: string
  value: ReactNode
  tone?: TelemetryRecordTone
}) {
  return (
    <div
      className={cn(
        'min-w-0',
        tone && 'rounded-lg border border-base-content/8 px-3 py-2',
        tone?.className,
      )}
      style={tone?.style}
    >
      <dt
        className={cn(
          'text-xs',
          tone ? 'opacity-70' : 'text-base-content/45',
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          'mt-1 font-mono tabular-nums break-all',
          tone ? 'font-semibold' : 'text-base-content/85',
        )}
      >
        {value}
      </dd>
    </div>
  )
}
