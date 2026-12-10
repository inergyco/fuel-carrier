/** Fueling-system on/off action sent to a truck over MQTT. */
export const CarFuelingActions = {
  ENABLE: 'enable',
  DISABLE: 'disable',
} as const;

export type CarFuelingAction =
  (typeof CarFuelingActions)[keyof typeof CarFuelingActions];

/** Enable and disable always use this id. The sample command is `45`. */
export const CAR_FUELING_COMMAND_ID = 45;

export type CarFuelingCommandRequest = {
  action: CarFuelingAction;
};

/** Live GPIO22 level reported by the truck. `true` means the pin is active. */
export type CarFuelingPins = {
  gpio22: boolean;
};

/** Result after the truck replies on `telemetry/<uuid>/fueling-ack`. */
export type CarFuelingCommandResult = {
  success: boolean;
  action: CarFuelingAction;
  commandId: number;
  message: string;
  pins?: CarFuelingPins;
  deviceTime?: string;
};
