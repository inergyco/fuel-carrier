import { useState } from 'react'
import type {
  CompanyUser,
  PaginatedResult,
  PaginationParams,
} from '@fuel-carrier/shared-types'
import type { EntityModalState } from '../utils'
import { useMutation, useQuery, useQueryClient } from '../query'
import { usePagination, useToast } from '../ui'
import { deleteCompanyUser } from './api'

const EMPTY_USERS: CompanyUser[] = []

export type CompanyUsersToastLabels = {
  deleted: () => string
  deleteFailed: () => string
}

export type UseCompanyUsersOptions = {
  usersQueryKey: (pagination: PaginationParams) => readonly unknown[]
  fetchUsers: (
    pagination: PaginationParams,
  ) => Promise<PaginatedResult<CompanyUser>>
  invalidateQueryKey: readonly unknown[]
  labels: CompanyUsersToastLabels
}

export function useCompanyUsers(options: UseCompanyUsersOptions) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const { pagination, handlePageChange, handleLimitChange } = usePagination()
  const [userModal, setUserModal] =
    useState<EntityModalState<CompanyUser>>(null)
  const [deleteTarget, setDeleteTarget] = useState<CompanyUser | null>(null)
  const { usersQueryKey, fetchUsers, invalidateQueryKey, labels } = options

  const usersQuery = useQuery({
    queryKey: usersQueryKey(pagination),
    queryFn: () => fetchUsers(pagination),
    placeholderData: (previous) => previous,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCompanyUser,
    onSuccess: async function onUserDeleted() {
      await queryClient.invalidateQueries({
        queryKey: invalidateQueryKey,
      })
      setDeleteTarget(null)
      toast.success(labels.deleted())
    },
    onError: function onUserDeleteError() {
      toast.error(labels.deleteFailed())
    },
  })

  async function handleChanged() {
    await queryClient.invalidateQueries({
      queryKey: invalidateQueryKey,
    })
  }

  return {
    usersQuery,
    items: usersQuery.data?.items ?? EMPTY_USERS,
    userModal,
    setUserModal,
    deleteTarget,
    setDeleteTarget,
    deleteMutation,
    handleChanged,
    handlePageChange,
    handleLimitChange,
  }
}
