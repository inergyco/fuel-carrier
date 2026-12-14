import type { Driver } from '@fuel-carrier/shared-types'
import {
  CarTankFields,
  FormCheckbox,
  FormInput,
  FormLicensePlatePicker,
  FormSelect,
  FormTextarea,
} from '../ui'

export type CarFormModalMode = 'create' | 'edit'

export type CarFormFieldsLabels = {
  licensePlate: () => string
  driver: () => string
  selectDriver: () => string
  hasHighGrade: () => string
  tankCount: () => string
  tankCapacityLiters: () => string
  tankCapacityHint: () => string
  note: () => string
  firmwareIdentityHint?: () => string
  firmwareCompanyId?: () => string
  firmwareDeviceId?: () => string
}

export type CarFormFieldsProps = {
  mode: CarFormModalMode
  drivers: Driver[]
  labels: CarFormFieldsLabels
  serverError: string | null
  showFirmwareIdentity?: boolean
}

export function CarFormFields({
  mode,
  drivers,
  labels,
  serverError,
  showFirmwareIdentity = false,
}: CarFormFieldsProps) {
  const freeDrivers = drivers.filter((driver) => !driver.car)

  return (
    <>
      <FormLicensePlatePicker
        name="licensePlate"
        label={labels.licensePlate()}
      />

      {mode === 'create' ? (
        <FormSelect name="driverId" label={labels.driver()}>
          <option value="">{labels.selectDriver()}</option>
          {freeDrivers.map((driver) => (
            <option key={driver.id} value={driver.id}>
              {driver.firstName} {driver.lastName}
            </option>
          ))}
        </FormSelect>
      ) : null}

      <FormCheckbox name="hasHighGrade" label={labels.hasHighGrade()} />

      <CarTankFields
        tankCountLabel={labels.tankCount()}
        tankCapacityLabel={labels.tankCapacityLiters()}
        tankCapacityHint={labels.tankCapacityHint()}
      />

      {showFirmwareIdentity ? (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-base-content/45">
            {labels.firmwareIdentityHint?.()}
          </p>
          <FormInput
            name="firmwareCompanyId"
            label={labels.firmwareCompanyId?.() ?? ''}
            dir="ltr"
          />
          <FormInput
            name="firmwareDeviceId"
            label={labels.firmwareDeviceId?.() ?? ''}
            dir="ltr"
          />
        </div>
      ) : null}

      <FormTextarea name="note" label={labels.note()} rows={3} />

      {serverError ? (
        <div className="rounded-lg border border-error/20 bg-error/8 px-3 py-2 text-xs text-error">
          {serverError}
        </div>
      ) : null}
    </>
  )
}
