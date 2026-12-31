import type { CSSProperties, ReactNode } from 'react'
import type { TelemetryLiveness } from '../map/telemetry-liveness'
import { cn } from '../utils'

type MetricColumnProps = {
  children: ReactNode
}

export function MetricColumn({ children }: MetricColumnProps) {
  return <dl className="grid grid-cols-3 gap-2 lg:grid-cols-1">{children}</dl>
}

type MetricCellProps = {
  label: ReactNode
  value: ReactNode
  liveness?: TelemetryLiveness
  className?: string
  valueClassName?: string
  style?: CSSProperties
  valueStyle?: CSSProperties
}

export function MetricCell({
  label,
  value,
  liveness = 'live',
  className,
  valueClassName,
  style,
  valueStyle,
}: MetricCellProps) {
  const isLive = liveness === 'live'

  return (
    <div
      data-liveness={liveness}
      className={cn(
        'flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border border-base-content/8 bg-panel-wash/30 px-2 py-2 text-center transition-opacity duration-300 lg:min-h-[4.5rem] lg:px-3',
        isLive ? 'opacity-100' : 'opacity-55',
        className,
      )}
      style={style}
    >
      <dt className="text-xs font-medium leading-snug text-base-content/65 sm:text-sm">
        {label}
      </dt>
      <dd
        className={cn(
          'text-sm font-semibold tabular-nums text-base-content sm:text-base',
          valueClassName,
        )}
        style={valueStyle}
      >
        {value}
      </dd>
    </div>
  )
}
