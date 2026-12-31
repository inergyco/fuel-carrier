import { useState } from "react";
import type { Car } from "@fuel-carrier/shared-types";
import { useI18nContext } from "@fuel-carrier/i18n/react";
import {
  CarCustodyActions,
  CarFuelingToggle,
  CarLiveStatusGroup,
  CarMqttCredentialsModals,
  CarOutputToggle,
  CarPricingModal,
  carDetailDriverChipClassName,
  useCarMqttCredentials,
  useCarPricingSave,
  type CarCustodyApi,
} from "@fuel-carrier/web-ui/cars";
import {
  Activity,
  Banknote,
  Droplets,
  KeyRound,
  User,
} from "@fuel-carrier/web-ui/icons";
import { useQueryClient } from "@fuel-carrier/web-ui/query";
import {
  Alert,
  ContextMenu,
  ContextMenuItem,
  contextMenuItemClassName,
  ICON_STROKE_WIDTH,
  iconSmClassName,
} from "@fuel-carrier/web-ui/ui";
import { Link } from "@tanstack/react-router";
import { carKeys, updateCarPricing } from "../../../lib/api/cars";
import { getCarCustodyActionsLabels } from "../carCustodyLabels";
import {
  getCarMqttModalsLabels,
  getCarMqttToastLabels,
} from "../carMqttCredentialsLabels";

interface CarDetailHeaderProps {
  car: Car;
  custody: CarCustodyApi;
  canManage: boolean;
}

export function CarDetailHeader({
  car,
  custody,
  canManage,
}: CarDetailHeaderProps) {
  const { LL } = useI18nContext();
  const mqtt = useCarMqttCredentials({
    labels: getCarMqttToastLabels(LL),
  });
  const queryClient = useQueryClient();
  const [pricingOpen, setPricingOpen] = useState(false);
  const driverName = custody.currentDriverName(car);
  const savePricing = useCarPricingSave({
    save: (dto) => updateCarPricing(car.id, dto),
    refresh: () => queryClient.invalidateQueries({ queryKey: carKeys.all }),
    savedMessage: LL.externalPanel.toast.pricingUpdated(),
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
            <span className="text-base-content/45">
              {LL.externalPanel.cars.driver()}:{" "}
            </span>
            <span className="font-medium">{driverName}</span>
          </span>
          <ContextMenu label={LL.common.moreActions()} className="shrink-0">
            {canManage ? (
              <>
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
                  {LL.externalPanel.cars.pricingAction()}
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
                    <KeyRound
                      className={iconSmClassName}
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden
                    />
                  }
                  onClick={handleOpenMqttCredentials}
                >
                  {LL.externalPanel.cars.mqttCredentialsAction()}
                </ContextMenuItem>
              </>
            ) : null}
            <Link
              to="/panel/cars/$carId/telemetry"
              params={{ carId: car.id }}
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
              to="/panel/cars/$carId/fuel-movements"
              params={{ carId: car.id }}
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

      {canManage ? (
        <>
          <CarPricingModal
            open={pricingOpen}
            car={car}
            onClose={handleClosePricing}
            savePricing={savePricing}
          />
          <CarMqttCredentialsModals
            target={mqtt.mqttTarget}
            credentials={mqtt.mqttCredentials}
            labels={getCarMqttModalsLabels(LL)}
            mutation={mqtt.mqttMutation}
            onCloseConfirm={mqtt.closeMqttConfirm}
            onCloseCredentials={mqtt.closeMqttCredentials}
          />
        </>
      ) : null}
    </div>
  );
}
