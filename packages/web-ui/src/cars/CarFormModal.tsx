import type { Driver } from '@fuel-carrier/shared-types'
import {
  Form,
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn,
} from '../form'
import { Modal, ModalActions } from '../ui'
import {
  CarFormFields,
  type CarFormFieldsLabels,
  type CarFormModalMode,
} from './CarFormFields'

export type CarFormModalLabels = CarFormFieldsLabels & {
  cancel: () => string
  updating: () => string
}

export type CarFormModalProps<
  TInput extends FieldValues,
  TOutput extends FieldValues,
> = {
  mode: CarFormModalMode
  drivers: Driver[]
  labels: CarFormModalLabels
  form: UseFormReturn<TInput, unknown, TOutput>
  serverError: string | null
  isSaving: boolean
  title: string
  confirmLabel: string
  showFirmwareIdentity?: boolean
  onSubmit: SubmitHandler<TOutput>
  onClose: () => void
}

export function CarFormModal<
  TInput extends FieldValues,
  TOutput extends FieldValues,
>({
  mode,
  drivers,
  labels,
  form,
  serverError,
  isSaving,
  title,
  confirmLabel,
  showFirmwareIdentity = false,
  onSubmit,
  onClose,
}: CarFormModalProps<TInput, TOutput>) {
  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      closeDisabled={isSaving}
      footer={
        <ModalActions
          cancelLabel={labels.cancel()}
          confirmLabel={confirmLabel}
          confirmType="submit"
          confirmForm="car-form"
          loading={isSaving}
          loadingLabel={labels.updating()}
          onCancel={onClose}
          cancelDisabled={isSaving}
        />
      }
    >
      <Form
        form={form}
        id="car-form"
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <CarFormFields
          mode={mode}
          drivers={drivers}
          labels={labels}
          serverError={serverError}
          showFirmwareIdentity={showFirmwareIdentity}
        />
      </Form>
    </Modal>
  )
}
