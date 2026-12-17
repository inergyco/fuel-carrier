import type {
  CarTelemetry,
  CarTelemetryHistoryView,
  PaginatedResult,
} from '@fuel-carrier/shared-types'
import type { KyInstance } from '../api'
import { useQuery } from '../query'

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
}

export type CarTelemetryHistoryFilters = {
  carId: string
  start: string
  end: string
  view: CarTelemetryHistoryView
  page?: number
  limit?: number
}

export function fetchCarTelemetryHistory(
  api: KyInstance,
  filters: CarTelemetryHistoryFilters,
): Promise<PaginatedResult<CarTelemetry>> {
  const searchParams: Record<string, string | number> = {
    carId: filters.carId,
    start: filters.start,
    end: filters.end,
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

export function useCarTelemetryHistory(
  api: KyInstance,
  filters: CarTelemetryHistoryFilters | null,
) {
  return useQuery({
    queryKey: filters
      ? carTelemetryHistoryKeys.range(filters)
      : [...carTelemetryHistoryKeys.all, 'idle'],
    queryFn: function loadCarTelemetryHistory() {
      if (filters == null) {
        return Promise.resolve(emptyHistoryPage())
      }

      return fetchCarTelemetryHistory(api, filters)
    },
    enabled: filters != null,
    placeholderData: (previous) => previous,
  })
}

const emptyHistoryPage = (): PaginatedResult<CarTelemetry> => ({
  items: [],
  page: 1,
  limit: 1,
  totalItems: 0,
  totalPages: 1,
})
