import { useEffect, useState } from 'react'
import { useNavigatorOnline } from '../ui/useNavigatorOnline'

/** Server ingest older than this is treated as offline (not live). */
export const TELEMETRY_LIVE_MAX_AGE_MS = 90_000

export type TelemetryLiveness = 'live' | 'offline'

/**
 * "Live" means the browser is online and server ingest time is within
 * TELEMETRY_LIVE_MAX_AGE_MS. A tick forces a re-render when that window
 * ends, when the tab wakes, and when the browser goes offline or online.
 */
export function useTelemetryLiveness(
  ingestedAt: string | null,
): TelemetryLiveness {
  const isBrowserOnline = useNavigatorOnline()
  const [, setTick] = useState(0)

  useEffect(
    function watchLivenessClock() {
      function syncNow() {
        setTick((tick) => tick + 1)
      }

      const expiresAtMs = getExpiresAtMs(ingestedAt)
      const timeoutId =
        expiresAtMs == null
          ? null
          : window.setTimeout(syncNow, Math.max(0, expiresAtMs - Date.now()))

      document.addEventListener('visibilitychange', syncNow)
      window.addEventListener('focus', syncNow)
      window.addEventListener('online', syncNow)
      window.addEventListener('offline', syncNow)

      return function stopWatchingLivenessClock() {
        if (timeoutId != null) {
          window.clearTimeout(timeoutId)
        }

        document.removeEventListener('visibilitychange', syncNow)
        window.removeEventListener('focus', syncNow)
        window.removeEventListener('online', syncNow)
        window.removeEventListener('offline', syncNow)
      }
    },
    [ingestedAt],
  )

  if (!isBrowserOnline) {
    return 'offline'
  }

  return isTelemetryLive(ingestedAt) ? 'live' : 'offline'
}

function getExpiresAtMs(ingestedAt: string | null): number | null {
  if (ingestedAt == null) {
    return null
  }

  const ingestedAtMs = Date.parse(ingestedAt)
  if (!Number.isFinite(ingestedAtMs)) {
    return null
  }

  return ingestedAtMs + TELEMETRY_LIVE_MAX_AGE_MS
}

function isTelemetryLive(ingestedAt: string | null): boolean {
  const expiresAtMs = getExpiresAtMs(ingestedAt)
  if (expiresAtMs == null) {
    return false
  }

  return Date.now() <= expiresAtMs
}
