import { createFileRoute } from '@tanstack/react-router'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import { isCompanyUserAdmin } from '@fuel-carrier/shared-types'
import {
  DeleteEntityModal,
  Pagination,
  parseResourceListSearch,
  ResourceListToolbar,
} from '@fuel-carrier/web-ui/ui'
import { DriverFormModal } from '../../components/drivers/DriverFormModal'
import { getDriverColumns } from '../../components/drivers/driverColumns.tsx'
import { useDrivers } from '../../components/drivers/useDrivers'
import { ResourceSection } from '../../components/users/ResourceSection'

const DRIVER_CARD_GRID_CLASS_NAME =
  'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'

export const Route = createFileRoute('/panel/drivers')({
  validateSearch: parseResourceListSearch,
  component: DriversPage,
})

function DriversPage() {
  const { LL } = useI18nContext()
  const { user } = Route.useRouteContext()
  const canManage = isCompanyUserAdmin(user)
  const drivers = useDrivers()
  const emptyCell = LL.externalPanel.drivers.emptyCell()
  const result = drivers.driversQuery.data

  return (
    <div>
      <ResourceSection
        layout="cards"
        listClassName={DRIVER_CARD_GRID_CLASS_NAME}
        addLabel={LL.externalPanel.drivers.addDriver()}
        emptyLabel={
          drivers.hasActiveFilters
            ? LL.externalPanel.drivers.emptyFiltered()
            : LL.externalPanel.drivers.empty()
        }
        loading={drivers.driversQuery.isLoading && !result}
        isError={drivers.driversQuery.isError}
        onRetry={() => {
          void drivers.driversQuery.refetch()
        }}
        errorLabels={{
          loadFailed: LL.common.queryError.loadFailed(),
          retry: LL.common.queryError.retry(),
        }}
        items={drivers.items}
        columns={getDriverColumns({ LL, emptyCell })}
        actionLabels={{
          loading: LL.externalPanel.drivers.loading(),
          edit: LL.externalPanel.drivers.edit(),
          delete: LL.externalPanel.drivers.delete(),
          operations: LL.externalPanel.drivers.operations(),
        }}
        onAdd={function openCreateDriver() {
          drivers.setDriverModal({ mode: 'create' })
        }}
        onEdit={function openEditDriver(driver) {
          drivers.setDriverModal({ mode: 'edit', item: driver })
        }}
        onDelete={drivers.setDeleteTarget}
        readOnly={!canManage}
        toolbar={
          <ResourceListToolbar
            searchPlaceholder={LL.externalPanel.drivers.searchPlaceholder()}
            searchText={drivers.draftSearchText}
            onSearchTextChange={drivers.setDraftSearchText}
          />
        }
        footer={
          result ? (
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              totalItems={result.totalItems}
              limit={result.limit}
              onPageChange={drivers.handlePageChange}
              onLimitChange={drivers.handleLimitChange}
              labels={LL.common.pagination}
            />
          ) : null
        }
      />

      {canManage && drivers.driverModal ? (
        <DriverFormModal
          key={
            drivers.driverModal.mode === 'edit'
              ? `driver-edit-${drivers.driverModal.item.id}`
              : 'driver-create'
          }
          mode={drivers.driverModal.mode}
          driver={
            drivers.driverModal.mode === 'edit'
              ? drivers.driverModal.item
              : undefined
          }
          onClose={function closeDriverModal() {
            drivers.setDriverModal(null)
          }}
          onSuccess={drivers.handleChanged}
        />
      ) : null}

      {canManage ? (
        <DeleteEntityModal
          target={drivers.deleteTarget}
          mutation={drivers.deleteMutation}
          labels={{
            title: LL.externalPanel.drivers.deleteTitle,
            description: (driver) =>
              LL.externalPanel.drivers.deleteDescription({
                name: `${driver.firstName} ${driver.lastName}`,
              }),
            confirm: LL.externalPanel.drivers.deleteConfirm,
            cancel: LL.externalPanel.nav.cancel,
            deleting: LL.externalPanel.drivers.deleting,
          }}
          onClose={function closeDeleteModal() {
            drivers.setDeleteTarget(null)
          }}
        />
      ) : null}
    </div>
  )
}
