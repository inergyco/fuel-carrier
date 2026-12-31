import { Skeleton } from '../ui'
import { cn } from '../utils'

export type CarLivenessStatusPillProps = {
  isLive: boolean
  ingestedAt: string | null
  onlineLabel: string
  offlineLabel: string
}

export function CarLivenessStatusPill({
  isLive,
  ingestedAt,
  onlineLabel,
  offlineLabel,
}: CarLivenessStatusPillProps) {
  const statusLabel = isLive ? onlineLabel : offlineLabel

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
