import { useState } from "react";
import type { Car } from "@fuel-carrier/shared-types";
import { useI18nContext } from "@fuel-carrier/i18n/react";
import {
  CarCustodyActions,
  CarFirmwareIdentityModal,
  CarFuelingToggle,
  CarLiveStatusGroup,
  CarMqttCredentialsModals,
  CarOutputToggle,
  CarPricingModal,
  carDetailDriverChipClassName,
  useCarMqttCredentials,
  useCarPricingSave,
} from "@fuel-carrier/web-ui/cars";
import {
  Activity,
  Banknote,
  Cpu,
  Droplets,
  KeyRound,
  User,
} from "@fuel-carrier/web-ui/icons";
import { useQueryClient } from "@fuel-carrier/web-ui/query";
import {
  Alert,
  ConfirmModal,
  ContextMenu,
  ContextMenuItem,
  contextMenuItemClassName,
  ICON_STROKE_WIDTH,
  iconSmClassName,
} from "@fuel-carrier/web-ui/ui";
import { Link } from "@tanstack/react-router";
import type { CompanyCarCustodyApi } from "./custody/useCompanyCarCustody";
import { carKeys, updateCarPricing } from "../../../lib/api/cars";
import { getCarCustodyActionsLabels } from "./carCustodyLabels";
import {
  getCarMqttModalsLabels,
  getCarMqttToastLabels,
} from "./carMqttCredentialsLabels";
import { useCompanyCarFirmwareIdentity } from "./useCompanyCarFirmwareIdentity";

type CompanyCarDetailHeaderProps = {
  car: Car;
  custody: CompanyCarCustodyApi;
};

export function CompanyCarDetailHeader({
  car,
  custody,
}: CompanyCarDetailHeaderProps) {
  const { LL } = useI18nContext();
  const mqtt = useCarMqttCredentials({
    labels: getCarMqttToastLabels(LL),
  });
  const firmware = useCompanyCarFirmwareIdentity(car);
  const queryClient = useQueryClient();
  const [pricingOpen, setPricingOpen] = useState(false);
  const detail = LL.internalPanel.companies.detail;
  const driverName = custody.currentDriverName(car);
  const savePricing = useCarPricingSave({
    save: (dto) => updateCarPricing(car.id, dto),
    refresh: () => queryClient.invalidateQueries({ queryKey: carKeys.all }),
    savedMessage: LL.internalPanel.toast.pricingUpdated(),
    sentMessage: LL.common.companyPricing.sentToTruck(),
  });

  function handleOpenMqttCredentials() {
    mqtt.openMqttCredentials(car);
  }

  function handleOpenPricing() {
    setPricingOpen(true);
  }

  function handleClosePricing() {
    setPricingOpen(false);
  }

  const emptyFirmwareLabel = LL.internalPanel.companies.emptyCell();

  return (
    <div className="mb-6 flex flex-col gap-4">
      <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-3">
        <div className={carDetailDriverChipClassName}>
          <User
            className={iconSmClassName}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden
          />
          <span className="min-w-0 truncate">
            <span className="text-base-content/45">{detail.driver()}: </span>
            <span className="font-medium">{driverName}</span>
          </span>
          <ContextMenu label={LL.common.moreActions()} className="shrink-0">
            <CarCustodyActions
              car={car}
              custody={custody}
              labels={getCarCustodyActionsLabels(LL)}
              layout="menu"
            />
            <ContextMenuItem
              icon={
                <Banknote
                  className={iconSmClassName}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden
                />
              }
              onClick={handleOpenPricing}
            >
              {detail.pricingAction()}
            </ContextMenuItem>
            <CarOutputToggle
              carId={car.id}
              licensePlate={car.licensePlate}
              presentation="menu"
            />
            <CarFuelingToggle
              carId={car.id}
              licensePlate={car.licensePlate}
              presentation="menu"
            />
            <ContextMenuItem
              icon={
                <Cpu
                  className={iconSmClassName}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden
                />
              }
              onClick={firmware.openModal}
            >
              {detail.firmwareIdentityAction()}
            </ContextMenuItem>
            <ContextMenuItem
              icon={
                <KeyRound
                  className={iconSmClassName}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden
                />
              }
              onClick={handleOpenMqttCredentials}
            >
              {detail.mqttCredentialsAction()}
            </ContextMenuItem>
            <Link
              to="/companies/$companyId/cars/$carId/telemetry"
              params={(current) => ({
                ...current,
                companyId: car.companyId,
                carId: car.id,
              })}
              role="menuitem"
              tabIndex={-1}
              className={contextMenuItemClassName()}
            >
              <Activity
                className={iconSmClassName}
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden
              />
              <span className="min-w-0 truncate">
                {LL.common.carTelemetry.action()}
              </span>
            </Link>
            <Link
              to="/companies/$companyId/cars/$carId/fuel-movements"
              params={(current) => ({
                ...current,
                companyId: car.companyId,
                carId: car.id,
              })}
              role="menuitem"
              tabIndex={-1}
              className={contextMenuItemClassName()}
            >
              <Droplets
                className={iconSmClassName}
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden
              />
              <span className="min-w-0 truncate">
                {LL.common.carFuelMovements.action()}
              </span>
            </Link>
          </ContextMenu>
        </div>
        <div className="max-sm:w-full sm:ms-auto">
          <CarLiveStatusGroup carId={car.id} />
        </div>
      </div>

      {car.pendingPricing ? (
        <Alert>{LL.common.companyPricing.pendingNotice()}</Alert>
      ) : null}

      <CarPricingModal
        open={pricingOpen}
        car={car}
        onClose={handleClosePricing}
        savePricing={savePricing}
      />

      <CarFirmwareIdentityModal
        open={firmware.open}
        car={car}
        mode={firmware.mode}
        draft={firmware.draft}
        continueDisabled={firmware.continueDisabled}
        labels={{
          title: detail.firmwareIdentityTitle,
          description: detail.firmwareIdentityDescription,
          editDescription: detail.firmwareIdentityEditDescription,
          firmwareCompanyId: detail.firmwareCompanyId,
          firmwareDeviceId: detail.firmwareDeviceId,
          empty: LL.internalPanel.companies.emptyCell,
          dismiss: detail.firmwareIdentityDismiss,
          edit: detail.firmwareIdentityEdit,
          cancel: LL.internalPanel.nav.cancel,
          continue: detail.firmwareIdentityContinue,
        }}
        onClose={firmware.closeModal}
        onEdit={firmware.startEdit}
        onCancelEdit={firmware.cancelEdit}
        onDraftChange={firmware.setDraft}
        onContinue={firmware.continueToConfirm}
      />

      <ConfirmModal
        open={firmware.confirmOpen}
        title={detail.firmwareIdentityConfirmTitle()}
        description={detail.firmwareIdentityConfirmDescription({
          licensePlate: car.licensePlate,
          firmwareCompanyId:
            firmware.draft.firmwareCompanyId.trim() || emptyFirmwareLabel,
          firmwareDeviceId:
            firmware.draft.firmwareDeviceId.trim() || emptyFirmwareLabel,
        })}
        confirmLabel={detail.firmwareIdentityConfirm()}
        cancelLabel={LL.internalPanel.nav.cancel()}
        loading={firmware.isPending}
        loadingLabel={detail.firmwareIdentityUpdating()}
        onConfirm={firmware.confirmSave}
        onCancel={firmware.cancelConfirm}
      />

      <CarMqttCredentialsModals
        target={mqtt.mqttTarget}
        credentials={mqtt.mqttCredentials}
        labels={getCarMqttModalsLabels(LL)}
        mutation={mqtt.mqttMutation}
        onCloseConfirm={mqtt.closeMqttConfirm}
        onCloseCredentials={mqtt.closeMqttCredentials}
      />
    </div>
  );
}
