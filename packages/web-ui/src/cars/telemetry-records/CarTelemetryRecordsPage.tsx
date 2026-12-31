import { getTotalTankCapacityLiters } from '@fuel-carrier/shared-types'
import { useI18nContext } from '@fuel-carrier/i18n/react'
import { api } from '../../api'
import { carTelemetryHistoryRangeError } from '../../map/car-telemetry-history-range-error'
import { useCarTelemetryHistory } from '../../map/useCarTelemetryHistory'
import { useCarTelemetryLive } from '../../map/useCarTelemetryLive'
import {
  LocalizedDateTimeRangePicker,
  MEDIA_QUERIES,
  Pagination,
  QueryErrorState,
  ResourceListSkeleton,
  useMediaQuery,
} from '../../ui'
import { CarLiveStatusGroup } from '../CarLiveStatusGroup'
import { CarTelemetryRecordList } from './CarTelemetryRecordList'
import { useCarTelemetryRecordsSearch } from './useCarTelemetryRecordsSearch'
import { useRefetchLiveTelemetryHistory } from './useRefetchLiveTelemetryHistory'

type CarTelemetryRecordsPageProps = {
  carId: string
  tankCount: number
  tankCapacityLiters: number
}

export function CarTelemetryRecordsPage({
  carId,
  tankCount,
  tankCapacityLiters,
}: CarTelemetryRecordsPageProps) {
  const { LL } = useI18nContext()
  const labels = LL.common.carTelemetry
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
  } = useCarTelemetryRecordsSearch({ limitToTelemetryWindow: true })
  const isLiveRange = start == null || end == null
  const isLivePage = isLiveRange && page === 1
  const liveUpdatedAt = liveTelemetryQuery.data?.find(
    (marker) => marker.carId === carId,
  )?.updatedAt
  const historyQuery = useCarTelemetryHistory(api, {
    carId,
    start,
    end,
    view: 'records',
    page,
    limit,
    live: isLiveRange,
  })
  useRefetchLiveTelemetryHistory({
    carId,
    enabled: isLivePage,
    updatedAt: liveUpdatedAt,
    page,
    limit,
  })
  const pageResult = historyQuery.data
  const rangeError = carTelemetryHistoryRangeError({
    start: draftRange.start,
    end: draftRange.end,
    tooLong: LL.common.dateRange.tooLong,
  })

  function renderBody() {
    if (rangeError) {
      return null
    }

    if (historyQuery.isLoading && !pageResult) {
      return (
        <ResourceListSkeleton
          variant={isMdUp ? 'table' : 'cards'}
          columns={isMdUp ? 7 : 4}
          label={labels.loading()}
        />
      )
    }

    if (historyQuery.isError) {
      return (
        <QueryErrorState
          onRetry={() => {
            void historyQuery.refetch()
          }}
          labels={{
            loadFailed: LL.common.queryError.loadFailed(),
            retry: LL.common.queryError.retry(),
          }}
        />
      )
    }

    if (!pageResult || pageResult.items.length === 0) {
      return (
        <p className="text-sm text-base-content/50">
          {start && end ? labels.empty() : labels.emptyAll()}
        </p>
      )
    }

    return (
      <div
        className={
          historyQuery.isFetching && historyQuery.isPlaceholderData
            ? 'opacity-60 transition-opacity'
            : undefined
        }
      >
        <CarTelemetryRecordList
          records={pageResult.items}
          highlightNewest={isLivePage}
          totalCapacityLiters={getTotalTankCapacityLiters(
            tankCount,
            tankCapacityLiters,
          )}
        />
        <Pagination
          page={pageResult.page}
          totalPages={pageResult.totalPages}
          totalItems={pageResult.totalItems}
          limit={pageResult.limit}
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
            error={rangeError}
          />
        </div>
        {renderBody()}
      </section>
    </div>
  )
}
