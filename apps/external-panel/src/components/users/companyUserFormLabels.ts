import type { TranslationFunctions } from '@fuel-carrier/i18n'
import { PASSWORD_MIN_LENGTH } from '@fuel-carrier/shared-validation/password'
import type { CompanyUserFormModalLabels } from '@fuel-carrier/web-ui/company-users'

export function getCompanyUserFormModalLabels(
  LL: TranslationFunctions,
): CompanyUserFormModalLabels {
  const users = LL.externalPanel.users

  return {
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
    cancel: LL.externalPanel.nav.cancel,
    updating: users.updating,
  }
}
