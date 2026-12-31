import type { CarTelemetry } from '@fuel-carrier/shared-types'
import { MEDIA_QUERIES, useMediaQuery } from '../../ui'
import { CarTelemetryRecordCards } from './CarTelemetryRecordCards'
import { CarTelemetryRecordTable } from './CarTelemetryRecordTable'
import { useJustArrivedTelemetryRecord } from './useJustArrivedTelemetryRecord'

type CarTelemetryRecordListProps = {
  records: CarTelemetry[]
  highlightNewest?: boolean
  totalCapacityLiters: number
}

export function CarTelemetryRecordList({
  records,
  highlightNewest = false,
  totalCapacityLiters,
}: CarTelemetryRecordListProps) {
  const isMdUp = useMediaQuery(MEDIA_QUERIES.mdUp)
  const justArrivedId = useJustArrivedTelemetryRecord({
    newestUpdatedAt: records[0]?.updatedAt,
    enabled: highlightNewest,
  })

  if (!isMdUp) {
    return (
      <CarTelemetryRecordCards
        records={records}
        justArrivedId={justArrivedId}
        totalCapacityLiters={totalCapacityLiters}
      />
    )
  }

  return (
    <CarTelemetryRecordTable
      records={records}
      justArrivedId={justArrivedId}
      totalCapacityLiters={totalCapacityLiters}
    />
  )
}
