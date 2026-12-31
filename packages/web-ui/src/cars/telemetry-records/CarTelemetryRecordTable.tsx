import type { CarTelemetry } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableHeaderRow,
  DataTableRow,
} from '../../ui/DataTable'
import { CarModeStatus } from '../CarModeStatus'
import { formatVolume } from '../fuel-truck'
import { formatResistanceMeasure } from '../resistance-status'
import {
  formatCoordinate,
  formatMeasure,
  formatRecordTimestamp,
  formatSpeed,
} from './formatTelemetryRecord'

type CarTelemetryRecordTableProps = {
  records: CarTelemetry[]
  justArrivedId?: string | null
}

export function CarTelemetryRecordTable({
  records,
  justArrivedId = null,
}: CarTelemetryRecordTableProps) {
  const { LL, locale } = useI18nContext()
  const labels = LL.common.carTelemetry

  return (
    <DataTable>
      <DataTableHead>
        <DataTableHeaderRow>
          <DataTableHeaderCell>{labels.recordedAt()}</DataTableHeaderCell>
          <DataTableHeaderCell>{labels.mode()}</DataTableHeaderCell>
          <DataTableHeaderCell>{labels.speed()}</DataTableHeaderCell>
          <DataTableHeaderCell>{labels.remainFuel()}</DataTableHeaderCell>
          <DataTableHeaderCell>{labels.latitude()}</DataTableHeaderCell>
          <DataTableHeaderCell>{labels.longitude()}</DataTableHeaderCell>
          <DataTableHeaderCell>
            {labels.resistanceTankToGround()}
          </DataTableHeaderCell>
          <DataTableHeaderCell>
            {labels.resistanceTankToNozzle()}
          </DataTableHeaderCell>
          <DataTableHeaderCell>
            {labels.resistanceGroundToVehicle()}
          </DataTableHeaderCell>
        </DataTableHeaderRow>
      </DataTableHead>
      <DataTableBody>
        {records.map(function renderRecord(record) {
          return (
            <DataTableRow
              key={record.updatedAt}
              className={
                record.updatedAt === justArrivedId
                  ? 'transition-none telemetry-record-just-arrived'
                  : undefined
              }
            >
              <DataTableCell className="whitespace-nowrap">
                {formatRecordTimestamp(record.updatedAt, locale)}
              </DataTableCell>
              <DataTableCell>
                <CarModeStatus mode={record.mode} isLive={true} />
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatMeasure({
                  value: record.speed,
                  format: (value) => formatSpeed(value, locale),
                  unit: labels.speedUnit(),
                  empty: labels.emptyCell(),
                })}
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatMeasure({
                  value: record.remainFuel,
                  format: formatVolume,
                  unit: labels.volumeUnit(),
                  empty: labels.emptyCell(),
                })}
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatCoordinate(record.latitude)}
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatCoordinate(record.longitude)}
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatResistanceMeasure({
                  value: record.resistance?.tankToGround,
                  unit: labels.resistanceUnit(),
                  openLine: labels.resistanceOpenLine(),
                  empty: labels.emptyCell(),
                })}
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatResistanceMeasure({
                  value: record.resistance?.tankToNozzle,
                  unit: labels.resistanceUnit(),
                  openLine: labels.resistanceOpenLine(),
                  empty: labels.emptyCell(),
                })}
              </DataTableCell>
              <DataTableCell className="whitespace-nowrap font-mono tabular-nums">
                {formatResistanceMeasure({
                  value: record.resistance?.groundToVehicle,
                  unit: labels.resistanceUnit(),
                  openLine: labels.resistanceOpenLine(),
                  empty: labels.emptyCell(),
                })}
              </DataTableCell>
            </DataTableRow>
          )
        })}
      </DataTableBody>
    </DataTable>
  )
}
