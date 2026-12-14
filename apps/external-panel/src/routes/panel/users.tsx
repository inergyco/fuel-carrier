import { createFileRoute, redirect } from "@tanstack/react-router";
import { useI18nContext } from "@fuel-carrier/i18n/react";
import { isCompanyUserAdmin } from "@fuel-carrier/shared-types";
import {
  DeleteEntityModal,
  Pagination,
  parsePaginationSearch,
} from "@fuel-carrier/web-ui/ui";
import { CompanyUserFormModal } from "../../components/users/CompanyUserFormModal";
import { ResourceSection } from "../../components/users/ResourceSection";
import { getUserColumns } from "../../components/users/userColumns";
import { useCompanyUsers } from "../../components/users/useCompanyUsers";

const USER_CARD_GRID_CLASS_NAME =
  "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

export const Route = createFileRoute("/panel/users")({
  validateSearch: parsePaginationSearch,
  beforeLoad: function requireCompanyAdmin({ context }) {
    if (!isCompanyUserAdmin(context.user)) {
      throw redirect({ to: "/panel" });
    }
  },
  component: CompanyUsersPage,
});

function CompanyUsersPage() {
  const { LL } = useI18nContext();
  const users = useCompanyUsers();
  const emptyCell = LL.externalPanel.users.emptyCell();
  const result = users.usersQuery.data;

  return (
    <div>
      <ResourceSection
        layout="cards"
        listClassName={USER_CARD_GRID_CLASS_NAME}
        addLabel={LL.externalPanel.users.addUser()}
        emptyLabel={LL.externalPanel.users.empty()}
        loading={users.usersQuery.isLoading && !result}
        isError={users.usersQuery.isError}
        onRetry={() => {
          void users.usersQuery.refetch();
        }}
        errorLabels={{
          loadFailed: LL.common.queryError.loadFailed(),
          retry: LL.common.queryError.retry(),
        }}
        items={users.items}
        columns={getUserColumns({ LL, emptyCell })}
        actionLabels={{
          loading: LL.externalPanel.users.loading(),
          edit: LL.externalPanel.users.edit(),
          delete: LL.externalPanel.users.delete(),
          operations: LL.externalPanel.users.operations(),
        }}
        onAdd={function openCreateUser() {
          users.setUserModal({ mode: "create" });
        }}
        onEdit={function openEditUser(user) {
          users.setUserModal({ mode: "edit", item: user });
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

      {users.userModal ? (
        <CompanyUserFormModal
          key={
            users.userModal.mode === "edit"
              ? `user-edit-${users.userModal.item.id}`
              : "user-create"
          }
          mode={users.userModal.mode}
          user={
            users.userModal.mode === "edit" ? users.userModal.item : undefined
          }
          onClose={function closeUserModal() {
            users.setUserModal(null);
          }}
          onSuccess={users.handleChanged}
        />
      ) : null}

      <DeleteEntityModal
        target={users.deleteTarget}
        mutation={users.deleteMutation}
        labels={{
          title: LL.externalPanel.users.deleteTitle,
          description: (user) =>
            LL.externalPanel.users.deleteDescription({
              name: `${user.firstName} ${user.lastName}`,
            }),
          confirm: LL.externalPanel.users.deleteConfirm,
          cancel: LL.externalPanel.nav.cancel,
          deleting: LL.externalPanel.users.deleting,
        }}
        onClose={function closeDeleteModal() {
          users.setDeleteTarget(null);
        }}
      />
    </div>
  );
}
