import type { CarTelemetry } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import { Skeleton } from '../ui'
import { cn } from '../utils'
import {
  TELEMETRY_MODE_CLASS_NAME,
  telemetryModeLabel,
} from './telemetry-records/TelemetryModeBadge'

type TelemetryMode = CarTelemetry['mode']

const OFFLINE_MODE_CLASS_NAME =
  'border-base-content/15 bg-base-content/8 text-base-content/60'

export type CarModeStatusProps = {
  mode: TelemetryMode
  isLive: boolean
}

export function CarModeStatus({ mode, isLive }: CarModeStatusProps) {
  const { LL } = useI18nContext()
  const labels = LL.common.carTelemetry

  return (
    <p
      role="status"
      className={cn(
        'inline-flex h-[34px] shrink-0 items-center rounded-full border px-2.5 text-sm font-medium whitespace-nowrap',
        isLive ? TELEMETRY_MODE_CLASS_NAME[mode] : OFFLINE_MODE_CLASS_NAME,
      )}
    >
      {telemetryModeLabel(labels, mode)}
    </p>
  )
}

export const CarModeStatusSkeleton = () => (
  <span
    aria-hidden
    className="inline-flex h-[34px] shrink-0 items-center rounded-full border border-base-content/10 bg-base-content/5 px-2.5"
  >
    <Skeleton className="h-4 w-16" />
  </span>
)
