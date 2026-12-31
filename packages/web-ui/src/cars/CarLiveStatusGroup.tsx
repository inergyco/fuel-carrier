import { useI18nContext } from "@fuel-carrier/i18n/react";
import { api } from "../api";
import { useTelemetryLiveness } from "../map/telemetry-liveness";
import {
  carTelemetryKeys,
  fetchCarTelemetry,
} from "../map/useCarTelemetryLive";
import { useQuery } from "../query";
import {
  CarLivenessStatusPill,
  CarLivenessStatusSkeleton,
} from "./CarLivenessStatus";
import { CarModeStatus, CarModeStatusSkeleton } from "./CarModeStatus";

export type CarLiveStatusGroupProps = {
  carId: string;
};

export function CarLiveStatusGroup({ carId }: CarLiveStatusGroupProps) {
  const { LL } = useI18nContext();
  const telemetryQuery = useQuery({
    queryKey: carTelemetryKeys.all,
    queryFn: function loadCarTelemetry() {
      return fetchCarTelemetry(api);
    },
  });
  const telemetry = telemetryQuery.data?.find(
    (marker) => marker.carId === carId,
  );
  const ingestedAt = telemetry?.createdAt ?? telemetry?.updatedAt ?? null;
  const liveness = useTelemetryLiveness(ingestedAt);
  const isLive = liveness === "live";

  if (telemetryQuery.isPending) {
    return <CarLiveStatusGroupSkeleton />;
  }

  return (
    <div className="inline-flex max-w-full flex-wrap items-center gap-2">
      {telemetry ? (
        <CarModeStatus mode={telemetry.mode} isLive={isLive} />
      ) : null}
      <CarLivenessStatusPill
        isLive={isLive}
        ingestedAt={ingestedAt}
        onlineLabel={LL.common.carStatus.online()}
        offlineLabel={LL.common.carStatus.offline()}
      />
    </div>
  );
}

export const CarLiveStatusGroupSkeleton = () => (
  <span
    aria-hidden
    className="inline-flex max-w-full flex-wrap items-center gap-2"
  >
    <CarModeStatusSkeleton />
    <CarLivenessStatusSkeleton />
  </span>
);
