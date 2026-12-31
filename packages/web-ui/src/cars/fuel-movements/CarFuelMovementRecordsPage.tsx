import { useI18nContext } from '@fuel-carrier/i18n/react'
import { api } from '../../api'
import { useCarTelemetryLive } from '../../map/useCarTelemetryLive'
import {
  LocalizedDateTimeRangePicker,
  MEDIA_QUERIES,
  Pagination,
  QueryErrorState,
  useMediaQuery,
} from '../../ui'
import { CarLiveStatusGroup } from '../CarLiveStatusGroup'
import { useCarTelemetryRecordsSearch } from '../telemetry-records/useCarTelemetryRecordsSearch'
import { CarFuelMovementList } from './CarFuelMovementList'
import { CarFuelMovementListSkeleton } from './CarFuelMovementListSkeleton'
import { useCarFuelMovements } from './useCarFuelMovements'
import { useRefetchLiveFuelMovements } from './useRefetchLiveFuelMovements'

type CarFuelMovementRecordsPageProps = {
  carId: string
}

export function CarFuelMovementRecordsPage({
  carId,
}: CarFuelMovementRecordsPageProps) {
  const { LL } = useI18nContext()
  const labels = LL.common.carFuelMovements
  const isMdUp = useMediaQuery(MEDIA_QUERIES.mdUp)
  const liveTelemetryQuery = useCarTelemetryLive(api)
  const {
    page,
    limit,
    start,
    end,
    draftRange,
    handleRangeChange,
    handlePageChange,
    handleLimitChange,
  } = useCarTelemetryRecordsSearch()
  const isLivePage = (start == null || end == null) && page === 1
  const liveUpdatedAt = liveTelemetryQuery.data?.find(
    (marker) => marker.carId === carId,
  )?.updatedAt
  const movementsQuery = useCarFuelMovements({
    carId,
    page,
    limit,
    start,
    end,
    live: isLivePage,
  })
  useRefetchLiveFuelMovements({
    carId,
    enabled: isLivePage,
    updatedAt: liveUpdatedAt,
    page,
    limit,
  })
  const result = movementsQuery.data

  function renderBody() {
    if (movementsQuery.isLoading && !result) {
      return (
        <CarFuelMovementListSkeleton
          variant={isMdUp ? 'table' : 'cards'}
          label={labels.loading()}
        />
      )
    }

    if (movementsQuery.isError || !result) {
      return (
        <QueryErrorState
          onRetry={() => {
            void movementsQuery.refetch()
          }}
          labels={{
            loadFailed: LL.common.queryError.loadFailed(),
            retry: LL.common.queryError.retry(),
          }}
        />
      )
    }

    if (result.totalItems === 0) {
      return (
        <p className="text-sm text-base-content/50">
          {start && end ? labels.empty() : labels.emptyAll()}
        </p>
      )
    }

    return (
      <div
        className={
          movementsQuery.isFetching && movementsQuery.isPlaceholderData
            ? 'opacity-60 transition-opacity'
            : undefined
        }
      >
        <CarFuelMovementList
          movements={result.items}
          highlightNewest={isLivePage}
        />
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          totalItems={result.totalItems}
          limit={result.limit}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          labels={LL.common.pagination}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <CarLiveStatusGroup carId={carId} />
      <section className="rounded-2xl border border-base-content/8 bg-panel-card p-4 backdrop-blur-sm md:p-6">
        <div className="mb-4 w-full min-w-0 sm:max-w-md">
          <LocalizedDateTimeRangePicker
            label={LL.common.dateRange.label()}
            value={draftRange}
            onChange={handleRangeChange}
            placeholder={LL.common.dateRange.placeholder()}
            maxDate={new Date()}
          />
        </div>
        {renderBody()}
      </section>
    </div>
  )
}
