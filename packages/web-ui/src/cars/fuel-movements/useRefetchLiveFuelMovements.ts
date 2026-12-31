import { useEffect, useRef } from 'react'
import { useQueryClient } from '../../query'
import { carFuelMovementKeys } from './useCarFuelMovements'

type UseRefetchLiveFuelMovementsOptions = {
  carId: string
  enabled: boolean
  updatedAt: string | undefined
  page: number
  limit: number
}

/** Reloads the default movements table when this car reports a new sample. */
export function useRefetchLiveFuelMovements({
  carId,
  enabled,
  updatedAt,
  page,
  limit,
}: UseRefetchLiveFuelMovementsOptions) {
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
        queryKey: carFuelMovementKeys.list({
          carId,
          page,
          limit,
        }),
      })
    },
    [carId, enabled, limit, page, queryClient, updatedAt],
  )
}
