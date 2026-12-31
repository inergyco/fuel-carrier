import {
  FLEET_TOTAL_CAPACITY_LITERS,
  FUEL_LEVELS,
  getFuelLevel,
  type FuelLevel,
} from '@fuel-carrier/shared-types'

export { FLEET_TOTAL_CAPACITY_LITERS, FUEL_LEVELS, getFuelLevel }
export type { FuelLevel }

/** Marker / legend colors for remaining-fuel bands. */
export const FUEL_LEVEL_COLORS: Record<FuelLevel, string> = {
  high: 'var(--fuel-level-high)',
  midHigh: 'var(--fuel-level-mid-high)',
  midLow: 'var(--fuel-level-mid-low)',
  low: 'var(--fuel-level-low)',
  unknown: 'color-mix(in oklab, var(--color-base-content) 35%, transparent)',
}

export function getFuelLevelColor(
  remainFuel: number | null | undefined,
  totalCapacityLiters: number = FLEET_TOTAL_CAPACITY_LITERS,
): string {
  return FUEL_LEVEL_COLORS[getFuelLevel(remainFuel, totalCapacityLiters)]
}

/** Background, border, and text for remaining-fuel bands. */
export type FuelLevelSurfaceStyles = {
  color: string
  borderColor: string
  backgroundColor: string
}

export function getFuelLevelSurfaceStyles(
  level: FuelLevel,
): FuelLevelSurfaceStyles {
  const color = FUEL_LEVEL_COLORS[level]

  return {
    color,
    borderColor: `color-mix(in oklab, ${color} 35%, transparent)`,
    backgroundColor: `color-mix(in oklab, ${color} 12%, transparent)`,
  }
}

export function getRemainFuelSurfaceStyles(
  remainFuel: number | null | undefined,
  totalCapacityLiters: number = FLEET_TOTAL_CAPACITY_LITERS,
): FuelLevelSurfaceStyles {
  return getFuelLevelSurfaceStyles(
    getFuelLevel(remainFuel, totalCapacityLiters),
  )
}
