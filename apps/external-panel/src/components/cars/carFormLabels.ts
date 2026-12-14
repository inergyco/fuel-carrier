import type { TranslationFunctions } from '@fuel-carrier/i18n'
import type { CarFormModalLabels } from '@fuel-carrier/web-ui/cars'

export function getCarFormModalLabels(
  LL: TranslationFunctions,
): CarFormModalLabels {
  const cars = LL.externalPanel.cars

  return {
    licensePlate: cars.licensePlate,
    driver: cars.driver,
    selectDriver: cars.selectDriver,
    hasHighGrade: cars.hasHighGrade,
    tankCount: cars.tankCount,
    tankCapacityLiters: cars.tankCapacityLiters,
    tankCapacityHint: cars.tankCapacityHint,
    note: cars.note,
    cancel: LL.externalPanel.nav.cancel,
    updating: cars.updating,
  }
}
