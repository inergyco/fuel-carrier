import type { CarTelemetry } from '@fuel-carrier/shared-types'
import { MEDIA_QUERIES, useMediaQuery } from '../../ui'
import { CarTelemetryRecordCards } from './CarTelemetryRecordCards'
import { CarTelemetryRecordTable } from './CarTelemetryRecordTable'
import { useJustArrivedTelemetryRecord } from './useJustArrivedTelemetryRecord'

type CarTelemetryRecordListProps = {
  records: CarTelemetry[]
  highlightNewest?: boolean
}

export function CarTelemetryRecordList({
  records,
  highlightNewest = false,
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
      />
    )
  }

  return (
    <CarTelemetryRecordTable records={records} justArrivedId={justArrivedId} />
  )
}
