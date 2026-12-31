import type { CSSProperties } from 'react'
import { isResistanceOpenLine } from '@fuel-carrier/shared-types/car-telemetry'
import { getRemainFuelSurfaceStyles } from '../../map/fuel-level'
import { cn } from '../../utils'
import {
  getResistanceStatus,
  getResistanceStatusStyles,
} from '../resistance-status'

export type TelemetryRecordTone = {
  className?: string
  style?: CSSProperties
}

export function getRemainFuelRecordTone({
  value,
  totalCapacityLiters,
}: {
  value: number | undefined
  totalCapacityLiters: number
}): TelemetryRecordTone | undefined {
  if (value == null || !Number.isFinite(value)) {
    return undefined
  }

  const styles = getRemainFuelSurfaceStyles(value, totalCapacityLiters)

  return {
    className: 'font-mono tabular-nums',
    style: {
      backgroundColor: styles.backgroundColor,
      color: styles.color,
    },
  }
}

export function getResistanceRecordTone(
  value: number | undefined,
): TelemetryRecordTone | undefined {
  if (value == null || !Number.isFinite(value)) {
    return undefined
  }

  const status = isResistanceOpenLine(value)
    ? 'error'
    : getResistanceStatus(value)
  const styles = getResistanceStatusStyles(status)

  return {
    className: cn('font-mono tabular-nums', styles.bg, styles.text),
  }
}
