import { useEffect, useRef } from 'react'
import { carTelemetryHistoryKeys } from '../../map/useCarTelemetryHistory'
import { useQueryClient } from '../../query'

type UseRefetchLiveTelemetryHistoryOptions = {
  carId: string
  enabled: boolean
  updatedAt: string | undefined
  page: number
  limit: number
}

/** Reloads the live last-48h table when this car reports a new sample. */
export function useRefetchLiveTelemetryHistory({
  carId,
  enabled,
  updatedAt,
  page,
  limit,
}: UseRefetchLiveTelemetryHistoryOptions) {
  const queryClient = useQueryClient()
  const seenUpdatedAtRef = useRef<string | undefined>(undefined)

  useEffect(
    function refetchWhenSampleTimeChanges() {
      if (!enabled) {
        seenUpdatedAtRef.current = undefined
        return
      }

      if (updatedAt == null) {
        return
      }

      const previousUpdatedAt = seenUpdatedAtRef.current
      seenUpdatedAtRef.current = updatedAt

      if (previousUpdatedAt == null || previousUpdatedAt === updatedAt) {
        return
      }

      void queryClient.invalidateQueries({
        queryKey: carTelemetryHistoryKeys.latest({
          carId,
          view: 'records',
          page,
          limit,
          live: true,
        }),
      })
    },
    [carId, enabled, limit, page, queryClient, updatedAt],
  )
}
