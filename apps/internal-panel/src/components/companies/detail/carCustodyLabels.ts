import type { TranslationFunctions } from '@fuel-carrier/i18n'
import type {
  CarCustodyActionsLabels,
  CarCustodyPickerSessionLabels,
  CarCustodyToastLabels,
} from '@fuel-carrier/web-ui/cars'

export function getCarCustodyToastLabels(
  LL: TranslationFunctions,
): CarCustodyToastLabels {
  const detail = LL.internalPanel.companies.detail

  return {
    assigned: LL.internalPanel.toast.carDriverAssigned,
    changed: LL.internalPanel.toast.carDriverChanged,
    driverBusyConflict: detail.driverBusyConflict,
    custodyConflict: detail.custodyConflict,
    custodyFailed: detail.custodyFailed,
    noDriver: detail.noDriver,
  }
}

export function getCarCustodyActionsLabels(
  LL: TranslationFunctions,
): CarCustodyActionsLabels {
  return {
    changeDriver: LL.internalPanel.companies.detail.changeDriver,
  }
}

export function getCarCustodyPickerLabels(
  LL: TranslationFunctions,
): CarCustodyPickerSessionLabels {
  const detail = LL.internalPanel.companies.detail

  return {
    changeDriverTitle: detail.changeDriverTitle,
    assignDriverTitle: detail.assignDriverTitle,
    changeDriverDescription: detail.changeDriverDescription,
    assignDriverDescription: detail.assignDriverDescription,
    cancel: LL.internalPanel.nav.cancel,
    changeConfirm: detail.changeConfirm,
    assignConfirm: detail.assignConfirm,
    assigning: detail.assigning,
    driver: detail.driver,
    loading: LL.internalPanel.companies.loading,
    selectDriver: detail.selectDriver,
  }
}
