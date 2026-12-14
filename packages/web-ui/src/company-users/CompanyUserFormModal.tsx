import {
  Form,
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn,
} from '../form'
import { Modal, ModalActions } from '../ui'
import {
  CompanyUserFormFields,
  type CompanyUserFormFieldsLabels,
  type CompanyUserFormFieldsProps,
} from './CompanyUserFormFields'
import type { CompanyUserFormModalMode } from './company-user-form.schema'

export type CompanyUserFormModalLabels = CompanyUserFormFieldsLabels & {
  cancel: () => string
  updating: () => string
}

export type CompanyUserFormModalProps<
  TInput extends FieldValues,
  TOutput extends FieldValues,
> = {
  mode: CompanyUserFormModalMode
  labels: CompanyUserFormModalLabels
  form: UseFormReturn<TInput, unknown, TOutput>
  serverError: string | null
  isSaving: boolean
  title: string
  confirmLabel: string
  imageUrl: string | null
  imageError?: string
  onUploadImage: CompanyUserFormFieldsProps['onUploadImage']
  onRemoveImage: CompanyUserFormFieldsProps['onRemoveImage']
  onSubmit: SubmitHandler<TOutput>
  onClose: () => void
}

export function CompanyUserFormModal<
  TInput extends FieldValues,
  TOutput extends FieldValues,
>({
  mode,
  labels,
  form,
  serverError,
  isSaving,
  title,
  confirmLabel,
  imageUrl,
  imageError,
  onUploadImage,
  onRemoveImage,
  onSubmit,
  onClose,
}: CompanyUserFormModalProps<TInput, TOutput>) {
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
          confirmForm="company-user-form"
          loading={isSaving}
          loadingLabel={labels.updating()}
          onCancel={onClose}
          cancelDisabled={isSaving}
        />
      }
    >
      <Form
        form={form}
        id="company-user-form"
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <CompanyUserFormFields
          mode={mode}
          labels={labels}
          serverError={serverError}
          imageUrl={imageUrl}
          imageError={imageError}
          disabled={isSaving}
          onUploadImage={onUploadImage}
          onRemoveImage={onRemoveImage}
        />
      </Form>
    </Modal>
  )
}
