import { useI18nContext } from '@fuel-carrier/i18n/react'
import type { Car, Company } from '@fuel-carrier/shared-types'
import { useCompanyQuery } from '../companies/useCompanyQuery'
import { useCarQuery } from '../companies/detail/useCarQuery'

export type AppBarBack =
  | { to: '/companies'; label: string }
  | {
      to: '/companies/$companyId'
      companyId: string
      label: string
    }
  | {
      to: '/companies/$companyId/cars'
      companyId: string
      label: string
    }
  | {
      to: '/companies/$companyId/cars/$carId'
      companyId: string
      carId: string
      label: string
    }

export type AppBarHeading = {
  title: string
  subtitle?: string
  /** When set, the app bar shows this plate instead of `title`. */
  licensePlate?: string
  /** Keep `title` visible and show `licensePlate` with the plate component. */
  showTitleWithPlate?: boolean
  back?: AppBarBack
}

type LL = ReturnType<typeof useI18nContext>['LL']

type CompanyCarSection = 'detail' | 'telemetry' | 'fuel-movements'

const staticHeadings: Record<
  string,
  (LL: LL, firstName: string) => AppBarHeading
> = {
  '/': (LL, firstName) => ({
    title: LL.internalPanel.home.title(),
    subtitle: LL.internalPanel.home.welcome({ firstName }),
  }),
  '/companies': (LL) => ({
    title: LL.internalPanel.companies.title(),
    subtitle: LL.internalPanel.companies.subtitle(),
  }),
  '/companies/new': (LL) => ({
    title: LL.internalPanel.companies.createTitle(),
    subtitle: LL.internalPanel.companies.subtitle(),
    back: {
      to: '/companies',
      label: LL.internalPanel.companies.backToList(),
    },
  }),
  '/map': (LL) => ({
    title: LL.internalPanel.map.title(),
    subtitle: LL.internalPanel.map.subtitle(),
  }),
  '/notifications': (LL) => ({
    title: LL.internalPanel.notifications.title(),
    subtitle: LL.internalPanel.notifications.subtitle(),
  }),
  '/audit-logs': (LL) => ({
    title: LL.internalPanel.auditLogs.title(),
    subtitle: LL.internalPanel.auditLogs.subtitle(),
  }),
  '/settings': (LL) => ({
    title: LL.internalPanel.settings.title(),
    subtitle: LL.internalPanel.settings.subtitle(),
  }),
}

export function useAppBarHeading(
  pathname: string,
  firstName: string,
): AppBarHeading | undefined {
  const { LL } = useI18nContext()
  const carRoute = getCompanyCarDetailRoute(pathname)
  const companyId = carRoute?.companyId ?? getCompanyDetailId(pathname)
  const { companyQuery, isNotFound: isCompanyNotFound } = useCompanyQuery(
    companyId ?? '',
    { enabled: Boolean(companyId) },
  )
  const { carQuery, isNotFound: isCarNotFound } = useCarQuery(
    carRoute?.carId ?? '',
    { enabled: Boolean(carRoute) },
  )

  if (carRoute) {
    return getCarDetailAppBarHeading({
      car: carQuery.data,
      companyId: carRoute.companyId,
      carId: carRoute.carId,
      section: carRoute.section,
      isNotFound:
        isCarNotFound ||
        (carQuery.data != null &&
          carQuery.data.companyId !== carRoute.companyId),
      LL,
    })
  }

  if (companyId) {
    if (isCompanyEditPath(pathname)) {
      return getCompanyEditAppBarHeading({
        company: companyQuery.data,
        companyId,
        isNotFound: isCompanyNotFound,
        LL,
      })
    }

    return getCompanyDetailAppBarHeading({
      company: companyQuery.data,
      isNotFound: isCompanyNotFound,
      LL,
    })
  }

  return staticHeadings[pathname]?.(LL, firstName)
}

function getCompanyDetailId(pathname: string): string | undefined {
  if (!pathname.startsWith('/companies/')) return undefined

  const rest = pathname.slice('/companies/'.length)
  const companyId = rest.split('/')[0]
  if (!companyId || companyId === 'new') return undefined

  return companyId
}

function isCompanyEditPath(pathname: string): boolean {
  return /^\/companies\/[^/]+\/edit$/.test(pathname)
}

const parseCompanyCarSection = (
  segment: string | undefined,
): CompanyCarSection =>
  segment === 'telemetry' || segment === 'fuel-movements' ? segment : 'detail'

function getCompanyCarDetailRoute(pathname: string):
  | { companyId: string; carId: string; section: CompanyCarSection }
  | undefined {
  const match = pathname.match(
    /^\/companies\/([^/]+)\/cars\/([^/]+)(?:\/(telemetry|fuel-movements))?$/,
  )
  if (!match?.[1] || !match[2]) return undefined

  return {
    companyId: match[1],
    carId: match[2],
    section: parseCompanyCarSection(match[3]),
  }
}

function getCompanyDetailAppBarHeading({
  company,
  isNotFound,
  LL,
}: {
  company: Company | undefined
  isNotFound: boolean
  LL: LL
}): AppBarHeading {
  const back: AppBarBack = {
    to: '/companies',
    label: LL.internalPanel.companies.backToList(),
  }

  if (isNotFound) {
    return {
      title: LL.internalPanel.companies.notFound(),
      subtitle: LL.internalPanel.companies.notFoundDescription(),
      back,
    }
  }

  return {
    title: company?.name ?? LL.internalPanel.companies.loading(),
    subtitle: LL.internalPanel.companies.subtitle(),
    back,
  }
}

function getCompanyEditAppBarHeading({
  company,
  companyId,
  isNotFound,
  LL,
}: {
  company: Company | undefined
  companyId: string
  isNotFound: boolean
  LL: LL
}): AppBarHeading {
  const back: AppBarBack = {
    to: '/companies/$companyId',
    companyId,
    label: LL.internalPanel.companies.detail.overviewTitle(),
  }

  if (isNotFound) {
    return {
      title: LL.internalPanel.companies.notFound(),
      subtitle: LL.internalPanel.companies.notFoundDescription(),
      back: {
        to: '/companies',
        label: LL.internalPanel.companies.backToList(),
      },
    }
  }

  return {
    title: LL.internalPanel.companies.editTitle(),
    subtitle: company?.name ?? LL.internalPanel.companies.loading(),
    back,
  }
}

function getCarDetailAppBarHeading({
  car,
  companyId,
  carId,
  section,
  isNotFound,
  LL,
}: {
  car: Car | undefined
  companyId: string
  carId: string
  section: CompanyCarSection
  isNotFound: boolean
  LL: LL
}): AppBarHeading {
  const detail = LL.internalPanel.companies.detail
  const backToCars: AppBarBack = {
    to: '/companies/$companyId/cars',
    companyId,
    label: detail.backToCars(),
  }

  if (isNotFound) {
    return {
      title: detail.carNotFound(),
      subtitle: detail.carNotFoundDescription(),
      back: backToCars,
    }
  }

  const licensePlate = car?.licensePlate.trim()

  if (section === 'telemetry' || section === 'fuel-movements') {
    const labels =
      section === 'telemetry'
        ? LL.common.carTelemetry
        : LL.common.carFuelMovements

    return {
      title: labels.title(),
      subtitle: labels.subtitle(),
      licensePlate: licensePlate || undefined,
      showTitleWithPlate: Boolean(licensePlate),
      back: {
        to: '/companies/$companyId/cars/$carId',
        companyId,
        carId,
        label: labels.backToVehicle(),
      },
    }
  }

  return {
    title: licensePlate || detail.carDetailTitle(),
    licensePlate: licensePlate || undefined,
    subtitle: detail.carDetailSubtitle(),
    back: backToCars,
  }
}
