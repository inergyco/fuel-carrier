import type { Car } from '@fuel-carrier/shared-types'
import { UserRoundPen } from '../../icons'
import {
  Button,
  ContextMenuItem,
  ICON_STROKE_WIDTH,
  dataTableEditActionClassName,
  iconSmClassName,
} from '../../ui'
import { carDetailPrimaryActionClassName } from '../car-detail-action-class-name'
import type { CarCustodyApi } from './useCarCustody'

export type CarCustodyActionsLabels = {
  changeDriver: () => string
}

export type CarCustodyActionsProps = {
  car: Car
  custody: CarCustodyApi
  labels: CarCustodyActionsLabels
  layout?: 'header' | 'compact' | 'menu'
}

/** Cars always have a driver (required at create) — only change is offered. */
export function CarCustodyActions({
  car,
  custody,
  labels,
  layout = 'header',
}: CarCustodyActionsProps) {
  function handleChange() {
    custody.openChange(car)
  }

  const icon = (
    <UserRoundPen
      className={iconSmClassName}
      strokeWidth={ICON_STROKE_WIDTH}
      aria-hidden
    />
  )

  if (layout === 'menu') {
    return (
      <ContextMenuItem icon={icon} onClick={handleChange}>
        {labels.changeDriver()}
      </ContextMenuItem>
    )
  }

  if (layout === 'compact') {
    return (
      <Button
        type="button"
        variant="ghost"
        className={dataTableEditActionClassName()}
        onClick={handleChange}
        aria-label={labels.changeDriver()}
      >
        {icon}
      </Button>
    )
  }

  return (
    <Button
      type="button"
      className={carDetailPrimaryActionClassName}
      onClick={handleChange}
    >
      <span className="flex items-center justify-center gap-2 whitespace-nowrap">
        {icon}
        {labels.changeDriver()}
      </span>
    </Button>
  )
}
