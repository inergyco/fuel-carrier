import { useEffect, useRef, useState } from 'react'

/** Lab samples arrive every 5s; real devices every 30s. Finish before the next lab row. */
const JUST_ARRIVED_MS = 3200

type UseJustArrivedTelemetryRecordOptions = {
  newestUpdatedAt: string | undefined
  enabled: boolean
}

/** Marks the newest live row for a short highlight after it first appears. */
export function useJustArrivedTelemetryRecord({
  newestUpdatedAt,
  enabled,
}: UseJustArrivedTelemetryRecordOptions) {
  const [justArrivedId, setJustArrivedId] = useState<string | null>(null)
  const previousUpdatedAtRef = useRef<string | undefined>(undefined)

  useEffect(
    function markJustArrivedRecord() {
      if (!enabled) {
        previousUpdatedAtRef.current = undefined
        setJustArrivedId(null)
        return
      }

      const previousUpdatedAt = previousUpdatedAtRef.current
      previousUpdatedAtRef.current = newestUpdatedAt

      if (
        previousUpdatedAt == null ||
        newestUpdatedAt == null ||
        previousUpdatedAt === newestUpdatedAt
      ) {
        return
      }

      setJustArrivedId(newestUpdatedAt)
      const timeoutId = window.setTimeout(
        () => setJustArrivedId(null),
        JUST_ARRIVED_MS,
      )

      return function clearJustArrivedTimer() {
        window.clearTimeout(timeoutId)
      }
    },
    [enabled, newestUpdatedAt],
  )

  return justArrivedId
}
