import type { TranslationFunctions } from '@fuel-carrier/i18n'
import {
  CAR_TELEMETRY_HISTORY_MAX_RANGE_HOURS,
  isCarTelemetryHistoryRangeAllowed,
} from '@fuel-carrier/shared-types/car-telemetry'

type CarTelemetryHistoryRangeErrorOptions = {
  start: Date | null
  end: Date | null
  tooLong: TranslationFunctions['common']['dateRange']['tooLong']
}

export function carTelemetryHistoryRangeError(
  options: CarTelemetryHistoryRangeErrorOptions,
) {
  if (options.start == null || options.end == null) {
    return undefined
  }

  if (isCarTelemetryHistoryRangeAllowed(options.start, options.end)) {
    return undefined
  }

  return options.tooLong({
    hours: CAR_TELEMETRY_HISTORY_MAX_RANGE_HOURS,
  })
}
