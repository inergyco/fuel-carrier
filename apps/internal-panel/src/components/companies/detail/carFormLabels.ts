import type { TranslationFunctions } from '@fuel-carrier/i18n'
import type { CarFormModalLabels } from '@fuel-carrier/web-ui/cars'

export function getCarFormModalLabels(
  LL: TranslationFunctions,
): CarFormModalLabels {
  const detail = LL.internalPanel.companies.detail

  return {
    licensePlate: detail.licensePlate,
    driver: detail.driver,
    selectDriver: detail.selectDriver,
    hasHighGrade: detail.hasHighGrade,
    tankCount: detail.tankCount,
    tankCapacityLiters: detail.tankCapacityLiters,
    tankCapacityHint: detail.tankCapacityHint,
    note: LL.internalPanel.companies.note,
    firmwareIdentityHint: detail.firmwareIdentityHint,
    firmwareCompanyId: detail.firmwareCompanyId,
    firmwareDeviceId: detail.firmwareDeviceId,
    cancel: LL.internalPanel.nav.cancel,
    updating: LL.internalPanel.companies.updating,
  }
}
