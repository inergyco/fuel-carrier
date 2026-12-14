import { CompanyUserLevels } from '@fuel-carrier/shared-types'
import { COMPANY_USER_NATIONAL_ID_MAX_LENGTH } from '@fuel-carrier/shared-validation/company-user/create'
import { FormInput, FormSelect, ProfileImageUploader } from '../ui'
import type { CompanyUserFormModalMode } from './company-user-form.schema'

export type CompanyUserFormFieldsLabels = {
  firstName: () => string
  lastName: () => string
  username: () => string
  nationalId: () => string
  email: () => string
  level: () => string
  levelAdmin: () => string
  levelViewer: () => string
  password: () => string
  passwordOptional: () => string
  passwordMinLengthPlaceholder: () => string
}

export type CompanyUserFormFieldsProps = {
  mode: CompanyUserFormModalMode
  labels: CompanyUserFormFieldsLabels
  serverError: string | null
  imageUrl: string | null
  imageError?: string
  disabled?: boolean
  onUploadImage: (file: File) => Promise<void>
  onRemoveImage: () => Promise<void>
}

export function CompanyUserFormFields({
  mode,
  labels,
  serverError,
  imageUrl,
  imageError,
  disabled = false,
  onUploadImage,
  onRemoveImage,
}: CompanyUserFormFieldsProps) {
  return (
    <>
      <ProfileImageUploader
        imageUrl={imageUrl}
        error={imageError}
        disabled={disabled}
        onUploadFile={onUploadImage}
        onRemove={onRemoveImage}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          name="firstName"
          label={labels.firstName()}
          type="text"
          noDigits
          autoComplete="given-name"
        />
        <FormInput
          name="lastName"
          label={labels.lastName()}
          type="text"
          noDigits
          autoComplete="family-name"
        />
      </div>

      <FormInput
        name="username"
        label={labels.username()}
        type="text"
        autoComplete="username"
      />

      <FormInput
        name="nationalId"
        label={labels.nationalId()}
        type="text"
        digitsOnly
        maxLength={COMPANY_USER_NATIONAL_ID_MAX_LENGTH}
        autoComplete="off"
      />

      <FormInput
        name="email"
        label={labels.email()}
        type="email"
        autoComplete="email"
      />

      <FormSelect name="level" label={labels.level()}>
        <option value={CompanyUserLevels.ADMIN}>{labels.levelAdmin()}</option>
        <option value={CompanyUserLevels.VIEWER}>{labels.levelViewer()}</option>
      </FormSelect>

      <FormInput
        name="password"
        label={mode === 'edit' ? labels.passwordOptional() : labels.password()}
        type="password"
        autoComplete="new-password"
        placeholder={
          mode === 'edit' ? labels.passwordMinLengthPlaceholder() : undefined
        }
      />

      {serverError && (
        <div className="rounded-lg border border-error/20 bg-error/8 px-3 py-2 text-xs text-error">
          {serverError}
        </div>
      )}
    </>
  )
}
