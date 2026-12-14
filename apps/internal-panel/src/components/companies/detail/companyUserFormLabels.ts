import type { TranslationFunctions } from '@fuel-carrier/i18n'
import { PASSWORD_MIN_LENGTH } from '@fuel-carrier/shared-validation/password'
import type { CompanyUserFormModalLabels } from '@fuel-carrier/web-ui/company-users'

export function getCompanyUserFormModalLabels(
  LL: TranslationFunctions,
): CompanyUserFormModalLabels {
  const detail = LL.internalPanel.companies.detail

  return {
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
    cancel: LL.internalPanel.nav.cancel,
    updating: LL.internalPanel.companies.updating,
  }
}
