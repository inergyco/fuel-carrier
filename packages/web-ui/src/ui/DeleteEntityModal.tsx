import type { UseMutationResult } from '../query'
import { ConfirmModal } from './ConfirmModal'

export type DeleteEntityModalLabels<T> = {
  title: () => string
  description: (target: T) => string
  confirm: () => string
  cancel: () => string
  deleting: () => string
}

export type DeleteEntityModalProps<T extends { id: string }> = {
  target: T | null
  labels: DeleteEntityModalLabels<T>
  mutation: UseMutationResult<void, Error, string, unknown>
  onClose: () => void
}

export function DeleteEntityModal<T extends { id: string }>({
  target,
  labels,
  mutation,
  onClose,
}: DeleteEntityModalProps<T>) {
  return (
    <ConfirmModal
      open={target !== null}
      title={labels.title()}
      description={target ? labels.description(target) : ''}
      confirmLabel={labels.confirm()}
      cancelLabel={labels.cancel()}
      confirmVariant="danger"
      loading={mutation.isPending}
      loadingLabel={labels.deleting()}
      onConfirm={async function confirmDelete() {
        if (target) {
          await mutation.mutateAsync(target.id)
        }
      }}
      onCancel={function cancelDelete() {
        if (!mutation.isPending) {
          onClose()
        }
      }}
    />
  )
}
