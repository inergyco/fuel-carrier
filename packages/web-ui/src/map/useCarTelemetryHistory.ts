import type {
  CarTelemetry,
  CarTelemetryHistoryView,
  PaginatedResult,
} from '@fuel-carrier/shared-types'
import { lastCarTelemetryHistoryRange } from '@fuel-carrier/shared-types/car-telemetry'
import type { KyInstance } from '../api'
import { useQuery } from '../query'
import { CAR_TELEMETRY_FALLBACK_REFETCH_MS } from './useCarTelemetryLive'

export type CarTelemetryHistoryFilters = {
  carId: string
  start?: string
  end?: string
  view: CarTelemetryHistoryView
  page?: number
  limit?: number
  /** Default last-48-hours window. Recomputed on each fetch. */
  live?: boolean
}

export const carTelemetryHistoryKeys = {
  all: ['car-telemetry-history'] as const,
  range: (filters: CarTelemetryHistoryFilters) =>
    [
      ...carTelemetryHistoryKeys.all,
      filters.view,
      filters.carId,
      filters.start,
      filters.end,
      filters.page,
      filters.limit,
    ] as const,
  latest: (filters: CarTelemetryHistoryFilters) =>
    [
      ...carTelemetryHistoryKeys.all,
      filters.view,
      filters.carId,
      'latest',
      filters.page,
      filters.limit,
    ] as const,
}

export function useCarTelemetryHistory(
  api: KyInstance,
  filters: CarTelemetryHistoryFilters | null,
) {
  const live = filters?.live === true
  const liveFallback = live && (filters?.page ?? 1) === 1

  return useQuery({
    queryKey: toHistoryQueryKey(filters),
    queryFn: function loadCarTelemetryHistory() {
      if (filters == null) {
        return Promise.resolve(emptyHistoryPage())
      }

      return fetchCarTelemetryHistory(api, filters)
    },
    enabled: filters != null,
    placeholderData: (previous) => previous,
    refetchInterval: liveFallback ? CAR_TELEMETRY_FALLBACK_REFETCH_MS : false,
    refetchIntervalInBackground: false,
  })
}

export function fetchCarTelemetryHistory(
  api: KyInstance,
  filters: CarTelemetryHistoryFilters,
): Promise<PaginatedResult<CarTelemetry>> {
  const range = resolveHistoryRange(filters)
  const searchParams: Record<string, string | number> = {
    carId: filters.carId,
    start: range.start,
    end: range.end,
    view: filters.view,
  }

  if (filters.page != null) {
    searchParams.page = filters.page
  }

  if (filters.limit != null) {
    searchParams.limit = filters.limit
  }

  return api
    .get('car-telemetry/history', { searchParams })
    .json<PaginatedResult<CarTelemetry>>()
}

function toHistoryQueryKey(filters: CarTelemetryHistoryFilters | null) {
  if (filters == null) {
    return [...carTelemetryHistoryKeys.all, 'idle'] as const
  }

  if (filters.live) {
    return carTelemetryHistoryKeys.latest(filters)
  }

  return carTelemetryHistoryKeys.range(filters)
}

function resolveHistoryRange(filters: CarTelemetryHistoryFilters) {
  if (filters.live) {
    return lastCarTelemetryHistoryRange()
  }

  if (filters.start && filters.end) {
    return { start: filters.start, end: filters.end }
  }

  return lastCarTelemetryHistoryRange()
}

const emptyHistoryPage = (): PaginatedResult<CarTelemetry> => ({
  items: [],
  page: 1,
  limit: 1,
  totalItems: 0,
  totalPages: 1,
})
