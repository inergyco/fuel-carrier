import type { CarTelemetryMarker } from '@fuel-carrier/shared-types'
import { api } from '../api'
import { useTelemetryLiveness } from '../map/telemetry-liveness'
import {
  carTelemetryKeys,
  fetchCarTelemetry,
} from '../map/useCarTelemetryLive'
import { useQuery } from '../query'
import { Skeleton } from '../ui'
import { cn } from '../utils'

export type CarLivenessStatusProps = {
  carId: string
  onlineLabel: string
  offlineLabel: string
}

export function CarLivenessStatus({
  carId,
  onlineLabel,
  offlineLabel,
}: CarLivenessStatusProps) {
  // Reads the shared telemetry cache. The detail page tank section keeps the socket open.
  const telemetryQuery = useQuery({
    queryKey: carTelemetryKeys.all,
    queryFn: () => fetchCarTelemetry(api),
  })
  const telemetry = findCarTelemetry(telemetryQuery.data, carId)
  const liveness = useTelemetryLiveness(
    telemetry?.createdAt ?? telemetry?.updatedAt ?? null,
  )
  const isLive = liveness === 'live'

  if (telemetryQuery.isPending) {
    return <CarLivenessStatusSkeleton />
  }

  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 border-s border-base-content/10 ps-2 text-sm',
        isLive ? 'text-success' : 'text-base-content/40',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 shrink-0 rounded-full',
          isLive ? 'car-status-live-dot bg-success' : 'bg-base-content/25',
        )}
      />
      {isLive ? onlineLabel : offlineLabel}
    </p>
  )
}

export const CarLivenessStatusSkeleton = () => (
  <span
    aria-hidden
    className="inline-flex shrink-0 items-center gap-1.5 border-s border-base-content/10 ps-2"
  >
    <Skeleton className="size-1.5 shrink-0 rounded-full" />
    <Skeleton className="h-4 w-14" />
  </span>
)

const findCarTelemetry = (
  markers: CarTelemetryMarker[] | undefined,
  carId: string,
) => markers?.find((marker) => marker.carId === carId)
