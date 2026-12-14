import type { Car, Driver } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import {
  CarFormModal as SharedCarFormModal,
  type CarFormModalMode,
} from '@fuel-carrier/web-ui/cars'
import { getCarFormModalLabels } from './carFormLabels'
import { useCarFormModal } from './useCarFormModal'

interface CarFormModalProps {
  mode: CarFormModalMode
  companyId: string
  drivers: Driver[]
  car?: Car
  onClose: () => void
  onSuccess: () => void
}

export function CarFormModal({
  mode,
  companyId,
  drivers,
  car,
  onClose,
  onSuccess,
}: CarFormModalProps) {
  const { LL } = useI18nContext()
  const { form, serverError, isSaving, title, confirmLabel, onSubmit, handleClose } =
    useCarFormModal({
      mode,
      companyId,
      car,
      onClose,
      onSuccess,
    })

  return (
    <SharedCarFormModal
      mode={mode}
      drivers={drivers}
      labels={getCarFormModalLabels(LL)}
      form={form}
      serverError={serverError}
      isSaving={isSaving}
      title={title}
      confirmLabel={confirmLabel}
      showFirmwareIdentity
      onSubmit={onSubmit}
      onClose={handleClose}
    />
  )
}
