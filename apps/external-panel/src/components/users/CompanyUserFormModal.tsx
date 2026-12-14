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
  user?: CompanyUser
  onClose: () => void
  onSuccess: () => void
}

export function CompanyUserFormModal({
  mode,
  user,
  onClose,
  onSuccess,
}: CompanyUserFormModalProps) {
  const { LL } = useI18nContext()
  const users = LL.externalPanel.users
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
          cancelLabel={LL.externalPanel.nav.cancel()}
          confirmLabel={confirmLabel}
          confirmType="submit"
          confirmForm="company-user-form"
          loading={isSaving}
          loadingLabel={users.updating()}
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
            firstName: users.firstName,
            lastName: users.lastName,
            username: users.username,
            nationalId: users.nationalId,
            email: users.email,
            level: LL.common.companyUserLevel.label,
            levelAdmin: LL.common.companyUserLevel.admin,
            levelViewer: LL.common.companyUserLevel.viewer,
            password: users.password,
            passwordOptional: users.passwordOptional,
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
