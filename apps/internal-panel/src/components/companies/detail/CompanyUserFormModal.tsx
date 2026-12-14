import type { CompanyUser } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import {
  CompanyUserFormModal as SharedCompanyUserFormModal,
  type CompanyUserFormModalMode,
} from '@fuel-carrier/web-ui/company-users'
import { getCompanyUserFormModalLabels } from './companyUserFormLabels'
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
    <SharedCompanyUserFormModal
      mode={mode}
      labels={getCompanyUserFormModalLabels(LL)}
      form={form}
      serverError={serverError}
      isSaving={isSaving}
      title={title}
      confirmLabel={confirmLabel}
      imageUrl={imageUrl}
      imageError={imageError}
      onUploadImage={onUploadImage}
      onRemoveImage={onRemoveImage}
      onSubmit={onSubmit}
      onClose={handleClose}
    />
  )
}
