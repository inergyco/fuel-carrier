import type { TranslationFunctions } from '@fuel-carrier/i18n'
import type {
  CarCustodyActionsLabels,
  CarCustodyPickerSessionLabels,
  CarCustodyToastLabels,
} from '@fuel-carrier/web-ui/cars'

export function getCarCustodyToastLabels(
  LL: TranslationFunctions,
): CarCustodyToastLabels {
  const cars = LL.externalPanel.cars

  return {
    assigned: LL.externalPanel.toast.carDriverAssigned,
    changed: LL.externalPanel.toast.carDriverChanged,
    driverBusyConflict: cars.driverBusyConflict,
    custodyConflict: cars.custodyConflict,
    custodyFailed: cars.custodyFailed,
    noDriver: cars.noDriver,
  }
}

export function getCarCustodyActionsLabels(
  LL: TranslationFunctions,
): CarCustodyActionsLabels {
  return {
    changeDriver: LL.externalPanel.cars.changeDriver,
  }
}

export function getCarCustodyPickerLabels(
  LL: TranslationFunctions,
): CarCustodyPickerSessionLabels {
  const cars = LL.externalPanel.cars

  return {
    changeDriverTitle: cars.changeDriverTitle,
    assignDriverTitle: cars.assignDriverTitle,
    changeDriverDescription: cars.changeDriverDescription,
    assignDriverDescription: cars.assignDriverDescription,
    cancel: LL.externalPanel.nav.cancel,
    changeConfirm: cars.changeConfirm,
    assignConfirm: cars.assignConfirm,
    assigning: cars.assigning,
    driver: cars.driver,
    loading: cars.loading,
    selectDriver: cars.selectDriver,
  }
}
