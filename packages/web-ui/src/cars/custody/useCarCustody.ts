import { useState } from 'react'
import type { Car, Driver } from '@fuel-carrier/shared-types'
import { ApiErrorCode } from '@fuel-carrier/shared-types'
import { isApiClientError } from '../../api'
import { useMutation, useQuery, useQueryClient } from '../../query'
import { useToast } from '../../ui'

export type CarCustodyMode = 'assign' | 'change'

export type CarCustodyTarget = {
  car: Car
  mode: CarCustodyMode
}

export type CarCustodyPickerMode = CarCustodyMode

export type CarCustodyToastLabels = {
  assigned: () => string
  changed: () => string
  driverBusyConflict: () => string
  custodyConflict: () => string
  custodyFailed: () => string
  noDriver: () => string
}

export type UseCarCustodyOptions = {
  driversQueryKey: readonly unknown[]
  fetchDrivers: () => Promise<Driver[]>
  assignDriver: (input: {
    carId: string
    driverId: string
    expectedDriverId: string | null
  }) => Promise<Car>
  /** Defaults to `[['cars'], ['drivers']]`. */
  invalidateQueryKeys?: readonly (readonly unknown[])[]
  labels: CarCustodyToastLabels
}

const DEFAULT_INVALIDATE_KEYS = [['cars'], ['drivers']] as const

function isDriverBusyConflict(error: unknown): boolean {
  return (
    isApiClientError(error) &&
    error.apiError.code === ApiErrorCode.CONFLICT &&
    Boolean(
      error.apiError.fields?.some(
        (field) =>
          field.message === 'Driver is already assigned to another vehicle',
      ),
    )
  )
}

export function useCarCustody(options: UseCarCustodyOptions) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [target, setTarget] = useState<CarCustodyTarget | null>(null)
  const {
    driversQueryKey,
    fetchDrivers,
    assignDriver,
    invalidateQueryKeys = DEFAULT_INVALIDATE_KEYS,
    labels,
  } = options

  const driversQuery = useQuery({
    queryKey: driversQueryKey,
    queryFn: fetchDrivers,
  })

  const mutation = useMutation({
    mutationFn: (input: {
      carId: string
      driverId: string
      expectedDriverId: string | null
      mode: CarCustodyMode
    }) =>
      assignDriver({
        carId: input.carId,
        driverId: input.driverId,
        expectedDriverId: input.expectedDriverId,
      }),
    onSuccess: async function onCustodyUpdated(_car, variables) {
      await Promise.all(
        invalidateQueryKeys.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
      setTarget(null)

      if (variables.mode === 'assign') {
        toast.success(labels.assigned())
        return
      }

      toast.success(labels.changed())
    },
    onError: function onCustodyError(error) {
      if (isDriverBusyConflict(error)) {
        toast.error(labels.driverBusyConflict())
        return
      }

      if (
        isApiClientError(error) &&
        error.apiError.code === ApiErrorCode.CONFLICT
      ) {
        toast.error(labels.custodyConflict())
        return
      }

      toast.error(labels.custodyFailed())
    },
  })

  function openAssign(car: Car) {
    setTarget({ car, mode: 'assign' })
  }

  function openChange(car: Car) {
    setTarget({ car, mode: 'change' })
  }

  function close() {
    if (!mutation.isPending) {
      setTarget(null)
    }
  }

  function driverLabel(driver: Driver): string {
    return `${driver.firstName} ${driver.lastName}`
  }

  function currentDriverName(car: Car): string {
    if (car.driver) {
      return `${car.driver.firstName} ${car.driver.lastName}`
    }

    return labels.noDriver()
  }

  return {
    target,
    drivers: driversQuery.data ?? [],
    driversLoading: driversQuery.isLoading,
    currentDriverName,
    driverLabel,
    mutation,
    openAssign,
    openChange,
    close,
  }
}

export type CarCustodyApi = ReturnType<typeof useCarCustody>
