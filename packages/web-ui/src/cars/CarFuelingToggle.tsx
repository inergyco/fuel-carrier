import { useI18nContext } from '@fuel-carrier/i18n/react'
import { ConfirmModal, LicensePlate } from '../ui'
import { CarFuelingControls } from './CarFuelingControls'
import { useCarFuelingCommand } from './useCarFuelingCommand'

export type CarFuelingToggleProps = {
  carId: string
  licensePlate: string
  disabled?: boolean
  presentation?: 'toolbar' | 'menu'
}

/** Turn the truck fueling system on or off with an explicit confirmation step. */
export function CarFuelingToggle({
  carId,
  licensePlate,
  disabled = false,
  presentation = 'toolbar',
}: CarFuelingToggleProps) {
  const { LL } = useI18nContext()
  const fueling = useCarFuelingCommand()
  const labels = LL.common.carFueling
  const willDisable = fueling.willDisable

  function handleRequestToggle() {
    fueling.requestToggle(carId)
  }

  return (
    <>
      <CarFuelingControls
        active={fueling.active}
        pending={fueling.isPending}
        disabled={disabled}
        presentation={presentation}
        onToggle={handleRequestToggle}
      />
      <ConfirmModal
        open={fueling.confirmOpen}
        title={
          willDisable
            ? labels.disableConfirmTitle()
            : labels.enableConfirmTitle()
        }
        description={
          willDisable
            ? labels.disableConfirmDescription()
            : labels.enableConfirmDescription()
        }
        confirmLabel={willDisable ? labels.disable() : labels.enable()}
        cancelLabel={LL.common.cancel()}
        confirmVariant={willDisable ? 'danger' : 'primary'}
        loading={fueling.isPending}
        loadingLabel={willDisable ? labels.disabling() : labels.enabling()}
        onConfirm={fueling.confirmToggle}
        onCancel={fueling.cancelToggle}
      >
        <div className="flex justify-center">
          <LicensePlate value={licensePlate} size="md" />
        </div>
      </ConfirmModal>
    </>
  )
}
