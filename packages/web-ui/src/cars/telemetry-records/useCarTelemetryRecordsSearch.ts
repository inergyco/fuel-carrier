import { useNavigate, useSearch } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { DEFAULT_LIMIT, MAX_LIMIT } from '@fuel-carrier/shared-types'
import { isCarTelemetryHistoryRangeAllowed } from '@fuel-carrier/shared-types/car-telemetry'
import type { DateTimeRangeValue } from '../../ui/LocalizedDateTimeRangePicker'
import {
  parsePaginationSearch,
  type PaginationSearch,
} from '../../ui/usePagination'

/** Optional `?page=&limit=&start=&end=` on a car telemetry records route. */
export type CarTelemetryRecordsSearch = PaginationSearch & {
  start?: string
  end?: string
}

type CarDatedRangeSearchOptions = {
  /** When set, a span longer than the telemetry history window stays off the URL. */
  limitToTelemetryWindow?: boolean
}

/**
 * Syncs pagination and an optional time range with the route URL.
 * Telemetry passes the 48-hour history cap. Fuel movements leave it unset.
 */
export function useCarTelemetryRecordsSearch(
  options?: CarDatedRangeSearchOptions,
) {
  const limitToTelemetryWindow = options?.limitToTelemetryWindow
  const routeSearch = useSearch({ strict: false })
  const navigate = useNavigate()
  const parsed = parseCarDatedRangeSearch(routeSearch, {
    limitToTelemetryWindow,
  })
  const page = parsed.page ?? 1
  const limit = parsed.limit ?? DEFAULT_LIMIT
  const start = parsed.start
  const end = parsed.end
  const [draftRange, setDraftRange] = useState<DateTimeRangeValue>(() =>
    toDraftRange(start, end),
  )

  function patchSearch(next: {
    page: number
    limit: number
    start?: string
    end?: string
  }) {
    void navigate({
      to: '.',
      search: (previous: unknown) =>
        mergeUrlSearch(previous, toUrlSearch(next)),
      replace: true,
    })
  }

  useEffect(() => {
    setDraftRange(toDraftRange(start, end))
  }, [start, end])

  function handleRangeChange(nextRange: DateTimeRangeValue) {
    setDraftRange(nextRange)

    if (nextRange.start == null && nextRange.end == null) {
      patchSearch({ page: 1, limit, start: undefined, end: undefined })
      return
    }

    if (
      nextRange.start != null &&
      nextRange.end != null &&
      isDatedRangeAllowed(
        nextRange.start,
        nextRange.end,
        limitToTelemetryWindow,
      )
    ) {
      patchSearch({
        page: 1,
        limit,
        start: nextRange.start.toISOString(),
        end: nextRange.end.toISOString(),
      })
    }
  }

  function handlePageChange(nextPage: number) {
    patchSearch({ page: nextPage, limit, start, end })
  }

  function handleLimitChange(nextLimit: number) {
    patchSearch({
      page: 1,
      limit:
        Number.isInteger(nextLimit) &&
        nextLimit >= 1 &&
        nextLimit <= MAX_LIMIT
          ? nextLimit
          : DEFAULT_LIMIT,
      start,
      end,
    })
  }

  return {
    page,
    limit,
    start,
    end,
    draftRange,
    handleRangeChange,
    handlePageChange,
    handleLimitChange,
  }
}

/** Telemetry history routes. Drops a span longer than 48 hours. */
export function parseCarTelemetryRecordsSearch(
  search: Record<string, unknown>,
): CarTelemetryRecordsSearch {
  return parseCarDatedRangeSearch(search, { limitToTelemetryWindow: true })
}

/** Fuel movement routes. Any ordered range is kept. */
export function parseCarFuelMovementRecordsSearch(
  search: Record<string, unknown>,
): CarTelemetryRecordsSearch {
  return parseCarDatedRangeSearch(search)
}

function parseCarDatedRangeSearch(
  search: Record<string, unknown>,
  options?: CarDatedRangeSearchOptions,
): CarTelemetryRecordsSearch {
  const result: CarTelemetryRecordsSearch = { ...parsePaginationSearch(search) }
  const start = parseIsoSearchParam(search.start)
  const end = parseIsoSearchParam(search.end)

  if (
    !start ||
    !end ||
    !isDatedRangeAllowed(
      new Date(start),
      new Date(end),
      options?.limitToTelemetryWindow,
    )
  ) {
    return result
  }

  result.start = start
  result.end = end
  return result
}

function isDatedRangeAllowed(
  start: Date,
  end: Date,
  limitToTelemetryWindow?: boolean,
) {
  if (limitToTelemetryWindow) {
    return isCarTelemetryHistoryRangeAllowed(start, end)
  }

  return end.getTime() >= start.getTime()
}

function parseIsoSearchParam(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0) {
    return undefined
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return undefined
  }

  return parsed.toISOString()
}

const toDraftRange = (start?: string, end?: string): DateTimeRangeValue => ({
  start: start ? new Date(start) : null,
  end: end ? new Date(end) : null,
})

function toUrlSearch(params: {
  page: number
  limit: number
  start?: string
  end?: string
}): CarTelemetryRecordsSearch {
  return {
    page: params.page > 1 ? params.page : undefined,
    limit: params.limit !== DEFAULT_LIMIT ? params.limit : undefined,
    start: params.start,
    end: params.end,
  }
}

function mergeUrlSearch(
  previous: unknown,
  next: CarTelemetryRecordsSearch,
): CarTelemetryRecordsSearch {
  return {
    ...(previous !== null && typeof previous === 'object'
      ? (previous as CarTelemetryRecordsSearch)
      : {}),
    ...next,
  }
}
