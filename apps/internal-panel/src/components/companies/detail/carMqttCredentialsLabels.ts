import type { TranslationFunctions } from '@fuel-carrier/i18n'
import type {
  CarMqttCredentialsModalsLabels,
  CarMqttCredentialsToastLabels,
} from '@fuel-carrier/web-ui/cars'

export function getCarMqttModalsLabels(
  LL: TranslationFunctions,
): CarMqttCredentialsModalsLabels {
  const detail = LL.internalPanel.companies.detail

  return {
    confirmTitle: detail.mqttCredentialsConfirmTitle,
    confirmDescription: detail.mqttCredentialsConfirmDescription,
    confirm: detail.mqttCredentialsConfirm,
    cancel: LL.internalPanel.nav.cancel,
    provisioning: detail.mqttCredentialsProvisioning,
    rotatedTitle: detail.mqttCredentialsRotatedTitle,
    provisionedTitle: detail.mqttCredentialsProvisionedTitle,
    onceWarning: detail.mqttCredentialsOnceWarning,
    dismiss: detail.mqttCredentialsDismiss,
    username: detail.mqttCredentialsUsername,
    password: detail.mqttCredentialsPassword,
    topic: detail.mqttCredentialsTopic,
    subscribeTopic: detail.mqttCredentialsSubscribeTopic,
    commandTopic: detail.mqttCredentialsCommandTopic,
  }
}

export function getCarMqttToastLabels(
  LL: TranslationFunctions,
): CarMqttCredentialsToastLabels {
  return {
    rotated: LL.internalPanel.toast.carMqttCredentialsRotated,
    provisioned: LL.internalPanel.toast.carMqttCredentialsProvisioned,
    failed: LL.internalPanel.companies.detail.mqttCredentialsFailed,
  }
}
