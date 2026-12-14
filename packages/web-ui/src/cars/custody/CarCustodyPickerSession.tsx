import { useState } from 'react'
import type { Car } from '@fuel-carrier/shared-types'
import { Modal, ModalActions } from '../../ui'
import { CarCustodyDriverSelect } from './CarCustodyDriverSelect'
import type { CarCustodyApi, CarCustodyPickerMode } from './useCarCustody'

export type CarCustodyPickerSessionLabels = {
  changeDriverTitle: () => string
  assignDriverTitle: () => string
  changeDriverDescription: () => string
  assignDriverDescription: () => string
  cancel: () => string
  changeConfirm: () => string
  assignConfirm: () => string
  assigning: () => string
  driver: () => string
  loading: () => string
  selectDriver: () => string
}

export type CarCustodyPickerSessionProps = {
  car: Car
  mode: CarCustodyPickerMode
  custody: CarCustodyApi
  labels: CarCustodyPickerSessionLabels
}

export function CarCustodyPickerSession({
  car,
  mode,
  custody,
  labels,
}: CarCustodyPickerSessionProps) {
  const [selectedDriverId, setSelectedDriverId] = useState(() =>
    mode === 'change' ? (car.driverId ?? '') : '',
  )

  const selectedDriver =
    custody.drivers.find((driver) => driver.id === selectedDriverId) ?? null

  async function handlePickerConfirm() {
    if (!selectedDriver) {
      return
    }

    if (mode === 'change' && selectedDriver.id === car.driverId) {
      custody.close()
      return
    }

    await custody.mutation.mutateAsync({
      carId: car.id,
      driverId: selectedDriver.id,
      expectedDriverId: car.driverId,
      mode,
    })
  }

  return (
    <Modal
      open
      size="sm"
      title={
        mode === 'change'
          ? labels.changeDriverTitle()
          : labels.assignDriverTitle()
      }
      description={
        mode === 'change'
          ? labels.changeDriverDescription()
          : labels.assignDriverDescription()
      }
      onClose={custody.close}
      closeDisabled={custody.mutation.isPending}
      footer={
        <ModalActions
          cancelLabel={labels.cancel()}
          confirmLabel={
            mode === 'change' ? labels.changeConfirm() : labels.assignConfirm()
          }
          onCancel={custody.close}
          onConfirm={handlePickerConfirm}
          loading={custody.mutation.isPending}
          loadingLabel={labels.assigning()}
          confirmDisabled={!selectedDriverId || custody.driversLoading}
        />
      }
    >
      <CarCustodyDriverSelect
        car={car}
        custody={custody}
        labels={{
          driver: labels.driver,
          loading: labels.loading,
          selectDriver: labels.selectDriver,
        }}
        selectedDriverId={selectedDriverId}
        onChange={setSelectedDriverId}
      />
    </Modal>
  )
}
