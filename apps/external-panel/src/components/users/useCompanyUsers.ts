import { useI18nContext } from '@fuel-carrier/i18n/react'
import {
  companyUserKeys,
  fetchCompanyUsers,
  useCompanyUsers as useSharedCompanyUsers,
} from '@fuel-carrier/web-ui/company-users'

export function useCompanyUsers() {
  const { LL } = useI18nContext()

  return useSharedCompanyUsers({
    usersQueryKey: (pagination) => companyUserKeys.list(pagination),
    fetchUsers: (pagination) => fetchCompanyUsers(pagination),
    invalidateQueryKey: companyUserKeys.all,
    labels: {
      deleted: LL.externalPanel.toast.userDeleted,
      deleteFailed: LL.externalPanel.users.deleteFailed,
    },
  })
}
