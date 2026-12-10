import { useState } from 'react'
import type {
  CarFuelingAction,
  CarFuelingCommandResult,
} from '@fuel-carrier/shared-types'
import { CarFuelingActions } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import { api, isApiClientError, isTruckTimeoutError } from '../api'
import { useMutation } from '../query'
import { useToast } from '../ui'

async function sendCarFuelingCommand(options: {
  carId: string
  action: CarFuelingAction
}): Promise<CarFuelingCommandResult> {
  return api
    .post(`cars/${options.carId}/fueling`, {
      json: { action: options.action },
      timeout: 35_000,
    })
    .json<CarFuelingCommandResult>()
}

type PendingToggle = {
  carId: string
  action: CarFuelingAction
}

/** Shared fueling-system toggle — confirm, then command (defaults to on). */
export function useCarFuelingCommand() {
  const { LL } = useI18nContext()
  const toast = useToast()
  const [active, setActive] = useState(true)
  const [pendingToggle, setPendingToggle] = useState<PendingToggle | null>(
    null,
  )

  const mutation = useMutation({
    mutationFn: sendCarFuelingCommand,
    onSuccess: function onFuelingCommandSuccess(result) {
      setActive(result.action === CarFuelingActions.ENABLE)
      setPendingToggle(null)
      toast.success(
        result.action === CarFuelingActions.ENABLE
          ? LL.common.carFueling.enabledToast()
          : LL.common.carFueling.disabledToast(),
      )
    },
    onError: function onFuelingCommandError(error) {
      toast.error(
        localizeCarFuelingError(error, {
          firmwareIdentityRequired:
            LL.common.carFueling.firmwareIdentityRequired,
          truckTimeout: LL.common.truckTimeout,
          failed: LL.common.carFueling.failed,
        }),
      )
    },
  })

  function requestToggle(carId: string) {
    if (mutation.isPending) {
      return
    }
    setPendingToggle({
      carId,
      action: active ? CarFuelingActions.DISABLE : CarFuelingActions.ENABLE,
    })
  }

  function cancelToggle() {
    if (mutation.isPending) {
      return
    }
    setPendingToggle(null)
  }

  async function confirmToggle() {
    if (!pendingToggle) {
      return
    }
    try {
      await mutation.mutateAsync(pendingToggle)
    } catch {
      // Toast handled in onError; keep confirm open.
    }
  }

  return {
    active,
    pendingToggle,
    confirmOpen: pendingToggle !== null,
    willDisable: pendingToggle?.action === CarFuelingActions.DISABLE,
    requestToggle,
    cancelToggle,
    confirmToggle,
    isPending: mutation.isPending,
  }
}

function localizeCarFuelingError(
  error: unknown,
  labels: {
    firmwareIdentityRequired: () => string
    truckTimeout: () => string
    failed: () => string
  },
): string {
  if (!isApiClientError(error)) {
    return labels.failed()
  }

  const missingFirmware = error.apiError.fields?.some(
    (field) => field.field === 'firmwareIdentity',
  )
  if (missingFirmware) {
    return labels.firmwareIdentityRequired()
  }

  if (isTruckTimeoutError(error)) {
    return labels.truckTimeout()
  }

  return labels.failed()
}
