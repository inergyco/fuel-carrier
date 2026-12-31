import type { CarFuelMovement } from '@fuel-carrier/shared-types'
import { MEDIA_QUERIES, useMediaQuery } from '../../ui'
import { CarFuelMovementCards } from './CarFuelMovementCards'
import { CarFuelMovementTable } from './CarFuelMovementTable'
import { useJustArrivedFuelMovement } from './useJustArrivedFuelMovement'

type CarFuelMovementListProps = {
  movements: CarFuelMovement[]
  highlightNewest?: boolean
}

export function CarFuelMovementList({
  movements,
  highlightNewest = false,
}: CarFuelMovementListProps) {
  const isMdUp = useMediaQuery(MEDIA_QUERIES.mdUp)
  const justArrivedId = useJustArrivedFuelMovement({
    newestId: movements[0]?.id,
    enabled: highlightNewest,
  })

  if (!isMdUp) {
    return (
      <CarFuelMovementCards
        movements={movements}
        justArrivedId={justArrivedId}
      />
    )
  }

  return (
    <CarFuelMovementTable
      movements={movements}
      justArrivedId={justArrivedId}
    />
  )
}
