import type { TranslationFunctions } from '@fuel-carrier/i18n'
import type {
  CarMqttCredentialsModalsLabels,
  CarMqttCredentialsToastLabels,
} from '@fuel-carrier/web-ui/cars'

export function getCarMqttModalsLabels(
  LL: TranslationFunctions,
): CarMqttCredentialsModalsLabels {
  const cars = LL.externalPanel.cars

  return {
    confirmTitle: cars.mqttCredentialsConfirmTitle,
    confirmDescription: cars.mqttCredentialsConfirmDescription,
    confirm: cars.mqttCredentialsConfirm,
    cancel: LL.externalPanel.nav.cancel,
    provisioning: cars.mqttCredentialsProvisioning,
    rotatedTitle: cars.mqttCredentialsRotatedTitle,
    provisionedTitle: cars.mqttCredentialsProvisionedTitle,
    onceWarning: cars.mqttCredentialsOnceWarning,
    dismiss: cars.mqttCredentialsDismiss,
    username: cars.mqttCredentialsUsername,
    password: cars.mqttCredentialsPassword,
    topic: cars.mqttCredentialsTopic,
    subscribeTopic: cars.mqttCredentialsSubscribeTopic,
    commandTopic: cars.mqttCredentialsCommandTopic,
  }
}

export function getCarMqttToastLabels(
  LL: TranslationFunctions,
): CarMqttCredentialsToastLabels {
  return {
    rotated: LL.externalPanel.toast.carMqttCredentialsRotated,
    provisioned: LL.externalPanel.toast.carMqttCredentialsProvisioned,
    failed: LL.externalPanel.cars.mqttCredentialsFailed,
  }
}
