import type { CompanyUser } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import { PASSWORD_MIN_LENGTH } from '@fuel-carrier/shared-validation/password'
import {
  CompanyUserFormFields,
  type CompanyUserFormModalMode,
} from '@fuel-carrier/web-ui/company-users'
import { Form } from '@fuel-carrier/web-ui/form'
import { Modal, ModalActions } from '@fuel-carrier/web-ui/ui'
import { useCompanyUserFormModal } from './useCompanyUserFormModal'

interface CompanyUserFormModalProps {
  mode: CompanyUserFormModalMode
  companyId: string
  user?: CompanyUser
  onClose: () => void
  onSuccess: () => void
}

export function CompanyUserFormModal({
  mode,
  companyId,
  user,
  onClose,
  onSuccess,
}: CompanyUserFormModalProps) {
  const { LL } = useI18nContext()
  const detail = LL.internalPanel.companies.detail
  const {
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
    handleClose,
  } = useCompanyUserFormModal({
    mode,
    companyId,
    user,
    onClose,
    onSuccess,
  })

  return (
    <Modal
      open
      title={title}
      onClose={handleClose}
      closeDisabled={isSaving}
      footer={
        <ModalActions
          cancelLabel={LL.internalPanel.nav.cancel()}
          confirmLabel={confirmLabel}
          confirmType="submit"
          confirmForm="company-user-form"
          loading={isSaving}
          loadingLabel={LL.internalPanel.companies.updating()}
          onCancel={handleClose}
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
          labels={{
            firstName: detail.firstName,
            lastName: detail.lastName,
            username: detail.username,
            nationalId: LL.internalPanel.companies.nationalId,
            email: detail.email,
            level: LL.common.companyUserLevel.label,
            levelAdmin: LL.common.companyUserLevel.admin,
            levelViewer: LL.common.companyUserLevel.viewer,
            password: detail.password,
            passwordOptional: detail.passwordOptional,
            passwordMinLengthPlaceholder: () =>
              LL.validation.passwordMinLength({ min: PASSWORD_MIN_LENGTH }),
          }}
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
