import type { TelemetryLiveness } from '../../map/telemetry-liveness'
import { clampFillRatio } from './layout'

export type FuelTankProps = {
  id: string
  cx: number
  cy: number
  rx: number
  ry: number
  /** Corner radius. Semicircular ends when omitted. */
  endRx?: number
  capacity: number
  filled: number
  liveness?: TelemetryLiveness
}

type LiquidPaint = {
  top: string
  topOpacity: number
  mid: string
  midOpacity: number
  bottom: string
  bottomOpacity: number
  surface: string
  surfaceOpacity: number
  roofOpacity: number
}

const LIVE_LIQUID_PAINT: LiquidPaint = {
  top: '#5eead4',
  topOpacity: 0.95,
  mid: '#14b8a6',
  midOpacity: 0.92,
  bottom: '#0f766e',
  bottomOpacity: 0.95,
  surface: '#99f6e4',
  surfaceOpacity: 0.85,
  roofOpacity: 0.35,
}

/** Theme-aware slate so stale fill stays readable after the truck fades. */
const OFFLINE_LIQUID_PAINT: LiquidPaint = {
  top: 'currentColor',
  topOpacity: 0.58,
  mid: 'currentColor',
  midOpacity: 0.46,
  bottom: 'currentColor',
  bottomOpacity: 0.36,
  surface: 'currentColor',
  surfaceOpacity: 0.64,
  roofOpacity: 0.3,
}

/** Liquid only — the tank outline lives in the schematic artwork. */
export function FuelTank({
  id,
  cx,
  cy,
  rx,
  ry,
  endRx,
  capacity,
  filled,
  liveness = 'live',
}: FuelTankProps) {
  const ratio = clampFillRatio(capacity, filled)
  if (ratio <= 0) {
    return null
  }

  const tankTop = cy - ry
  const tankBottom = cy + ry
  const liquidHeight = ry * 2 * ratio
  const liquidTop = tankBottom - liquidHeight
  const clipId = `${id}-liquid-clip`
  const glowId = `${id}-liquid-glow`
  const isCapsule = rx > ry * 1.2
  const paint = getLiquidPaint(liveness)

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          {isCapsule ? (
            <path
              d={capsulePath({
                cx,
                cy,
                rx,
                ry,
                endRx: endRx ?? ry,
              })}
            />
          ) : (
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
          )}
        </clipPath>
        <linearGradient id={glowId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop
            offset="0%"
            stopColor={paint.top}
            stopOpacity={paint.topOpacity}
          />
          <stop
            offset="55%"
            stopColor={paint.mid}
            stopOpacity={paint.midOpacity}
          />
          <stop
            offset="100%"
            stopColor={paint.bottom}
            stopOpacity={paint.bottomOpacity}
          />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect
          x={cx - rx}
          y={liquidTop}
          width={rx * 2}
          height={liquidHeight}
          fill={`url(#${glowId})`}
        />
        {ratio < 0.98 ? (
          <ellipse
            cx={cx}
            cy={liquidTop + 1}
            rx={Math.max(0, rx - (isCapsule ? 0 : 2))}
            ry={3}
            fill={paint.surface}
            opacity={paint.surfaceOpacity}
          />
        ) : null}
        {/* Keep full-height fill flush against the roof when nearly full. */}
        {ratio >= 0.98 ? (
          <rect
            x={cx - rx}
            y={tankTop}
            width={rx * 2}
            height={2}
            fill={paint.surface}
            opacity={paint.roofOpacity}
          />
        ) : null}
      </g>
    </g>
  )
}

function getLiquidPaint(liveness: TelemetryLiveness): LiquidPaint {
  if (liveness === 'offline') {
    return OFFLINE_LIQUID_PAINT
  }

  return LIVE_LIQUID_PAINT
}

/** Flat sides with rounded corners. `endRx === ry` is a semicircular end. */
function capsulePath(shape: {
  cx: number
  cy: number
  rx: number
  ry: number
  endRx: number
}) {
  const { cx, cy, rx, ry, endRx } = shape
  const left = cx - rx
  const right = cx + rx
  const top = cy - ry
  const bottom = cy + ry
  const radius = Math.min(endRx, rx, ry)

  return [
    `M ${left + radius} ${top}`,
    `H ${right - radius}`,
    `A ${radius} ${radius} 0 0 1 ${right} ${top + radius}`,
    `V ${bottom - radius}`,
    `A ${radius} ${radius} 0 0 1 ${right - radius} ${bottom}`,
    `H ${left + radius}`,
    `A ${radius} ${radius} 0 0 1 ${left} ${bottom - radius}`,
    `V ${top + radius}`,
    `A ${radius} ${radius} 0 0 1 ${left + radius} ${top}`,
    'Z',
  ].join(' ')
}
