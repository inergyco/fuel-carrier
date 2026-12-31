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
  const ingestedAt = telemetry?.createdAt ?? telemetry?.updatedAt ?? null
  const liveness = useTelemetryLiveness(ingestedAt)
  const isLive = liveness === 'live'
  const statusLabel = isLive ? onlineLabel : offlineLabel

  if (telemetryQuery.isPending) {
    return <CarLivenessStatusSkeleton />
  }

  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex shrink-0 items-center gap-2 rounded-full border px-2 py-1 text-sm font-medium whitespace-nowrap',
        isLive
          ? 'border-success/35 bg-success/15 text-success'
          : 'border-base-content/15 bg-base-content/8 text-base-content/60',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'relative flex size-6 shrink-0 items-center justify-center rounded-full',
          isLive ? 'bg-success/20' : 'bg-base-content/10',
        )}
      >
        {isLive ? (
          <span
            key={ingestedAt ?? 'live'}
            className="car-status-live-halo pointer-events-none absolute inset-0 rounded-full"
          />
        ) : null}
        <span
          className={cn(
            'relative size-2.5 rounded-full',
            isLive
              ? 'bg-success shadow-[0_0_10px] shadow-success/60'
              : 'bg-base-content/35',
          )}
        />
      </span>
      <span>{statusLabel}</span>
    </p>
  )
}

export const CarLivenessStatusSkeleton = () => (
  <span
    aria-hidden
    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-base-content/10 bg-base-content/5 px-2 py-1"
  >
    <Skeleton className="size-6 shrink-0 rounded-full" />
    <Skeleton className="h-4 w-12" />
  </span>
)

const findCarTelemetry = (
  markers: CarTelemetryMarker[] | undefined,
  carId: string,
) => markers?.find((marker) => marker.carId === carId)
