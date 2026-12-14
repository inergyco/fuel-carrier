import type { Car, CarMqttCredentials } from '@fuel-carrier/shared-types'
import type { UseMutationResult } from '../query'
import { Button, ConfirmModal, CopyableCredentialField, Modal } from '../ui'

export type CarMqttCredentialsModalsLabels = {
  confirmTitle: () => string
  confirmDescription: (options: { licensePlate: string }) => string
  confirm: () => string
  cancel: () => string
  provisioning: () => string
  rotatedTitle: () => string
  provisionedTitle: () => string
  onceWarning: () => string
  dismiss: () => string
  username: () => string
  password: () => string
  topic: () => string
  subscribeTopic: () => string
  commandTopic: () => string
}

export type CarMqttCredentialsModalsProps = {
  target: Car | null
  credentials: CarMqttCredentials | null
  labels: CarMqttCredentialsModalsLabels
  mutation: UseMutationResult<CarMqttCredentials, Error, string, unknown>
  onCloseConfirm: () => void
  onCloseCredentials: () => void
}

export function CarMqttCredentialsModals({
  target,
  credentials,
  labels,
  mutation,
  onCloseConfirm,
  onCloseCredentials,
}: CarMqttCredentialsModalsProps) {
  return (
    <>
      <ConfirmModal
        open={target !== null && credentials === null}
        title={labels.confirmTitle()}
        description={
          target
            ? labels.confirmDescription({
                licensePlate: target.licensePlate,
              })
            : ''
        }
        confirmLabel={labels.confirm()}
        cancelLabel={labels.cancel()}
        loading={mutation.isPending}
        loadingLabel={labels.provisioning()}
        onConfirm={async function confirmProvision() {
          if (target) {
            await mutation.mutateAsync(target.id)
          }
        }}
        onCancel={function cancelProvision() {
          if (!mutation.isPending) {
            onCloseConfirm()
          }
        }}
      />

      <Modal
        open={credentials !== null}
        title={
          credentials?.rotated
            ? labels.rotatedTitle()
            : labels.provisionedTitle()
        }
        description={labels.onceWarning()}
        onClose={onCloseCredentials}
        footer={
          <Button
            type="button"
            className="h-10 w-full sm:w-auto sm:px-6"
            onClick={onCloseCredentials}
          >
            {labels.dismiss()}
          </Button>
        }
      >
        {credentials ? (
          <div className="flex flex-col gap-4">
            <CopyableCredentialField
              label={labels.username()}
              value={credentials.username}
            />
            <CopyableCredentialField
              label={labels.password()}
              value={credentials.password}
              type="password"
            />
            <CopyableCredentialField
              label={labels.topic()}
              value={credentials.publishTopic}
            />
            <CopyableCredentialField
              label={labels.subscribeTopic()}
              value={credentials.subscribeTopic}
            />
            <CopyableCredentialField
              label={labels.commandTopic()}
              value={credentials.commandSubscribeTopic}
            />
          </div>
        ) : null}
      </Modal>
    </>
  )
}
