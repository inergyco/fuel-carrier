import type { TelemetryLiveness } from "../../map/telemetry-liveness";
import { cn } from "../../utils";
import { formatFillPercent, getCarCardFuelColor } from "./car-card-utils";

type CarCardWatermarkProps = {
  fillPercent: number | null;
  remainFuel: number | null;
  totalCapacityLiters: number;
  liveness: TelemetryLiveness;
};

export function CarCardWatermark({
  fillPercent,
  remainFuel,
  totalCapacityLiters,
  liveness,
}: CarCardWatermarkProps) {
  const isLive = liveness === "live";

  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute end-4 top-1/3 z-0 -translate-y-1/2 select-none text-[5rem] font-semibold leading-none tracking-tighter tabular-nums transition-opacity duration-300",
        isLive ? "opacity-30" : "opacity-20",
      )}
      style={{
        color: getCarCardFuelColor({
          liveness,
          remainFuel,
          totalCapacityLiters,
        }),
      }}
    >
      {fillPercent != null ? formatFillPercent(fillPercent) : "?"}
    </span>
  );
}
