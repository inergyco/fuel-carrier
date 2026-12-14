import { useI18nContext } from '@fuel-carrier/i18n/react'
import {
  companyUserKeys,
  fetchCompanyUsers,
  useCompanyUsers as useSharedCompanyUsers,
} from '@fuel-carrier/web-ui/company-users'

export function useCompanyUsers(companyId: string) {
  const { LL } = useI18nContext()
  const users = useSharedCompanyUsers({
    usersQueryKey: (pagination) =>
      companyUserKeys.byCompany(companyId, pagination),
    fetchUsers: (pagination) =>
      fetchCompanyUsers({ companyId, ...pagination }),
    invalidateQueryKey: ['company-users', companyId],
    labels: {
      deleted: LL.internalPanel.toast.userDeleted,
      deleteFailed: LL.internalPanel.companies.detail.deleteFailed,
    },
  })

  return {
    ...users,
    companyUsers: users.items,
  }
}
