import type { TelemetryLiveness } from '../../map/telemetry-liveness'
import { FuelTank } from './FuelTank'
import { getVisibleTankSlots } from './layout'

export type FuelTankBankProps = {
  capacity: number
  filled: number[]
  idPrefix: string
  liveness?: TelemetryLiveness
}

export function FuelTankBank({
  capacity,
  filled,
  idPrefix,
  liveness = 'live',
}: FuelTankBankProps) {
  const slots = getVisibleTankSlots(filled)

  if (slots.length === 0) {
    return null
  }

  return (
    <g data-tank-bank="">
      {slots.map(function renderTank(slot) {
        return (
          <FuelTank
            key={`${idPrefix}-tank-${slot.index}`}
            id={`${idPrefix}-tank-${slot.index}`}
            cx={slot.cx}
            cy={slot.cy}
            rx={slot.rx}
            ry={slot.ry}
            endRx={slot.endRx}
            capacity={capacity}
            filled={slot.filled}
            liveness={liveness}
          />
        )
      })}
    </g>
  )
}
