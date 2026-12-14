import { useI18nContext } from '@fuel-carrier/i18n/react'
import { DeleteEntityModal, Pagination } from '@fuel-carrier/web-ui/ui'
import { getUserColumns } from './companyResourceColumns.tsx'
import { CompanyUserFormModal } from './CompanyUserFormModal'
import { ResourceSection } from './ResourceSection'
import { useCompanyUsers } from './useCompanyUsers'

const USER_CARD_GRID_CLASS_NAME =
  'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'

interface CompanyUsersSectionProps {
  companyId: string
}

export function CompanyUsersSection({ companyId }: CompanyUsersSectionProps) {
  const { LL } = useI18nContext()
  const users = useCompanyUsers(companyId)
  const emptyCell = LL.internalPanel.companies.emptyCell()
  const result = users.usersQuery.data

  return (
    <>
      <ResourceSection
        layout="cards"
        listClassName={USER_CARD_GRID_CLASS_NAME}
        addLabel={LL.internalPanel.companies.detail.addUser()}
        emptyLabel={LL.internalPanel.companies.detail.usersEmpty()}
        loading={users.usersQuery.isLoading && !result}
        isError={users.usersQuery.isError}
        onRetry={() => {
          void users.usersQuery.refetch()
        }}
        errorLabels={{
          loadFailed: LL.common.queryError.loadFailed(),
          retry: LL.common.queryError.retry(),
        }}
        items={users.companyUsers}
        columns={getUserColumns({ LL, emptyCell })}
        onAdd={function openCreateUser() {
          users.setUserModal({ mode: 'create' })
        }}
        onEdit={function openEditUser(user) {
          users.setUserModal({ mode: 'edit', item: user })
        }}
        onDelete={users.setDeleteTarget}
        footer={
          result ? (
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              totalItems={result.totalItems}
              limit={result.limit}
              onPageChange={users.handlePageChange}
              onLimitChange={users.handleLimitChange}
              labels={LL.common.pagination}
            />
          ) : null
        }
      />

      {users.userModal && (
        <CompanyUserFormModal
          key={
            users.userModal.mode === 'edit'
              ? `user-edit-${users.userModal.item.id}`
              : 'user-create'
          }
          mode={users.userModal.mode}
          companyId={companyId}
          user={users.userModal.mode === 'edit' ? users.userModal.item : undefined}
          onClose={function closeUserModal() {
            users.setUserModal(null)
          }}
          onSuccess={users.handleChanged}
        />
      )}

      <DeleteEntityModal
        target={users.deleteTarget}
        mutation={users.deleteMutation}
        labels={{
          title: LL.internalPanel.companies.detail.deleteUserTitle,
          description: (user) =>
            LL.internalPanel.companies.detail.deleteUserDescription({
              name: `${user.firstName} ${user.lastName}`,
            }),
          confirm: LL.internalPanel.companies.detail.deleteUserConfirm,
          cancel: LL.internalPanel.nav.cancel,
          deleting: LL.internalPanel.companies.detail.deleteUserDeleting,
        }}
        onClose={function closeDeleteModal() {
          users.setDeleteTarget(null)
        }}
      />
    </>
  )
}
