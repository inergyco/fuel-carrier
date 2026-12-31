import { useId, type ReactNode } from 'react'
import type { TelemetryLiveness } from '../../map/telemetry-liveness'
import { cn } from '../../utils'
import { getTruckArtUrl } from './artwork'
import { FuelTankBank } from './FuelTankBank'
import { FuelTankLabels } from './FuelTankLabels'
import { getTruckArtMetrics } from './layout'

export type FuelTruckDiagramProps = {
  capacity: number
  filled: number[]
  unitLabel?: string
  className?: string
  leading?: ReactNode
  trailing?: ReactNode
  liveness?: TelemetryLiveness
}

export function FuelTruckDiagram({
  capacity,
  filled,
  unitLabel,
  className,
  leading,
  trailing,
  liveness = 'live',
}: FuelTruckDiagramProps) {
  const isLive = liveness === 'live'
  const reactId = useId().replace(/:/g, '')
  const tankCount = filled.length
  const artUrl = getTruckArtUrl(tankCount)
  const art = getTruckArtMetrics(tankCount)
  const ariaLabel =
    tankCount === 1
      ? 'BONIZ 300 fuel carrier side view'
      : 'BONIZ 500 fuel carrier side view'

  return (
    <figure
      data-liveness={liveness}
      className={cn(
        'relative w-full overflow-hidden rounded-2xl border border-base-content/8 bg-panel-card p-2 transition-all duration-300 sm:p-4 md:p-5',
        className,
      )}
    >
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -start-20 top-6 size-40 rounded-full blur-3xl transition-colors duration-300',
          isLive ? 'bg-primary/12' : 'bg-base-content/8',
        )}
      />
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -end-20 bottom-6 size-40 rounded-full blur-3xl transition-colors duration-300',
          isLive ? 'bg-primary/12' : 'bg-base-content/8',
        )}
      />

      <div className="relative flex flex-col gap-3 xl:grid xl:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)_minmax(0,11.5rem)] xl:items-center xl:gap-4">
        {leading ? (
          <div className="order-2 xl:order-none">{leading}</div>
        ) : null}
        <div className="order-1 min-w-0 xl:order-none">
          <div
            dir="ltr"
            className={cn(
              'relative mx-auto w-full max-w-3xl transition-opacity duration-300',
              isLive ? 'opacity-100' : 'opacity-55',
            )}
          >
            <div
              className="relative w-full"
              style={{
                aspectRatio: `${art.viewBoxWidth} / ${art.viewBoxHeight}`,
              }}
            >
              <FuelTankLabels filled={filled} unitLabel={unitLabel} />
              <svg
                viewBox={`${art.viewBoxX} ${art.viewBoxY} ${art.viewBoxWidth} ${art.viewBoxHeight}`}
                role="img"
                aria-label={ariaLabel}
                preserveAspectRatio="xMidYMid meet"
                className="absolute inset-0 size-full text-base-content"
              >
                <FuelTankBank
                  capacity={capacity}
                  filled={filled}
                  idPrefix={reactId}
                  liveness={liveness}
                />
                <image
                  href={artUrl}
                  x={0}
                  y={0}
                  width={art.width}
                  height={art.height}
                  className="pointer-events-none [html[data-theme='dark']_&]:invert [html[data-theme$='-dark']_&]:invert"
                />
              </svg>
            </div>
          </div>
        </div>
        {trailing ? (
          <div className="order-3 xl:order-none">{trailing}</div>
        ) : null}
      </div>
    </figure>
  )
}
