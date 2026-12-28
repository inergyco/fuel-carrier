import { MEDIA_QUERIES } from './breakpoints'
import { useMediaQuery } from './useMediaQuery'

export type DeviceSize = {
  /** Below the `md` breakpoint. */
  isMobile: boolean
  /** From `md` up to, but not including, `lg`. */
  isTablet: boolean
  /** `lg` and wider. */
  isDesktop: boolean
}

/** Current viewport band, using the shared Tailwind breakpoints. */
export function useDeviceSize(): DeviceSize {
  const isMdUp = useMediaQuery(MEDIA_QUERIES.mdUp)
  const isLgUp = useMediaQuery(MEDIA_QUERIES.lgUp)

  return {
    isMobile: !isMdUp,
    isTablet: isMdUp && !isLgUp,
    isDesktop: isLgUp,
  }
}
