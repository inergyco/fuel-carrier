import { CarCustodyPickerSession } from './CarCustodyPickerSession'
import type { CarCustodyPickerSessionLabels } from './CarCustodyPickerSession'
import type { CarCustodyApi } from './useCarCustody'

export type CarCustodyModalsProps = {
  custody: CarCustodyApi
  labels: CarCustodyPickerSessionLabels
}

export function CarCustodyModals({ custody, labels }: CarCustodyModalsProps) {
  const target = custody.target
  const pickerTarget =
    target !== null && (target.mode === 'assign' || target.mode === 'change')
      ? { car: target.car, mode: target.mode }
      : null

  if (!pickerTarget) {
    return null
  }

  return (
    <CarCustodyPickerSession
      key={`${pickerTarget.car.id}-${pickerTarget.mode}`}
      car={pickerTarget.car}
      mode={pickerTarget.mode}
      custody={custody}
      labels={labels}
    />
  )
}
