import { useEffect, useRef, useState } from 'react'

/** Lab samples arrive every 5s; real devices every 30s. Finish before the next lab row. */
const JUST_ARRIVED_MS = 3200

type UseJustArrivedFuelMovementOptions = {
  newestId: string | undefined
  enabled: boolean
}

/** Marks the newest live row for a short highlight after it first appears. */
export function useJustArrivedFuelMovement({
  newestId,
  enabled,
}: UseJustArrivedFuelMovementOptions) {
  const [justArrivedId, setJustArrivedId] = useState<string | null>(null)
  const previousIdRef = useRef<string | undefined>(undefined)

  useEffect(
    function markJustArrivedMovement() {
      if (!enabled) {
        previousIdRef.current = undefined
        setJustArrivedId(null)
        return
      }

      const previousId = previousIdRef.current
      previousIdRef.current = newestId

      if (previousId == null || newestId == null || previousId === newestId) {
        return
      }

      setJustArrivedId(newestId)
      const timeoutId = window.setTimeout(
        () => setJustArrivedId(null),
        JUST_ARRIVED_MS,
      )

      return function clearJustArrivedTimer() {
        window.clearTimeout(timeoutId)
      }
    },
    [enabled, newestId],
  )

  return justArrivedId
}
