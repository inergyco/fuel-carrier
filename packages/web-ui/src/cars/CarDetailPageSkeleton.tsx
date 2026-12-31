import { Skeleton } from '../ui'
import { cn } from '../utils'
import { carDetailDriverChipClassName } from './car-detail-action-class-name'
import { CarLiveStatusGroupSkeleton } from './CarLiveStatusGroup'

export type CarDetailPageSkeletonProps = {
  label: string
  /** Internal panel overview includes the firmware identity row. */
  showFirmwareIdentity?: boolean
}

export function CarDetailPageSkeleton({
  label,
  showFirmwareIdentity = false,
}: CarDetailPageSkeletonProps) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <div className="mb-6 flex w-full flex-wrap items-center gap-x-4 gap-y-3">
        <div className={carDetailDriverChipClassName}>
          <Skeleton className="size-4 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-12 shrink-0" />
          <Skeleton className="h-4 w-24 shrink-0" />
          <Skeleton className="size-11 shrink-0 rounded-lg" />
        </div>
        <div className="max-sm:w-full sm:ms-auto">
          <CarLiveStatusGroupSkeleton />
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <TruckDiagramSkeleton />
        <OverviewSkeleton showFirmwareIdentity={showFirmwareIdentity} />
        <HistorySkeleton />
      </div>
    </div>
  )
}

function TruckDiagramSkeleton() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-b from-primary/8 via-panel-wash-muted/50 to-panel-wash-muted/20 p-2 shadow-[0_0_40px_-18px] shadow-primary/40 sm:p-4 md:p-5">
      <div className="relative flex flex-col gap-3 xl:grid xl:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)_minmax(0,11.5rem)] xl:items-center xl:gap-4">
        <div className="order-2 xl:order-none">
          <MetricColumnSkeleton />
        </div>
        <div className="order-1 min-w-0 xl:order-none">
          <Skeleton className="mx-auto aspect-[1006/392] w-full max-w-3xl rounded-xl" />
        </div>
        <div className="order-3 xl:order-none">
          <MetricColumnSkeleton />
        </div>
      </div>
    </div>
  )
}

function MetricColumnSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
      <Skeleton className="min-h-16 rounded-lg lg:min-h-[4.5rem]" />
      <Skeleton className="min-h-16 rounded-lg lg:min-h-[4.5rem]" />
      <Skeleton className="min-h-16 rounded-lg lg:min-h-[4.5rem]" />
    </div>
  )
}

function OverviewSkeleton({
  showFirmwareIdentity,
}: {
  showFirmwareIdentity: boolean
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-base-content/8 bg-panel-card backdrop-blur-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <OverviewPairSkeleton bordered />
        <OverviewPairSkeleton iconClassName="rounded-lg" />
      </div>
      {showFirmwareIdentity ? (
        <div className="grid grid-cols-1 border-t border-base-content/8 sm:grid-cols-2">
          <div className="border-b border-base-content/8 px-4 py-3 sm:border-e sm:border-b-0">
            <TextBlockSkeleton />
          </div>
          <div className="px-4 py-3">
            <TextBlockSkeleton />
          </div>
        </div>
      ) : null}
      <div className="border-t border-base-content/8 px-4 py-3">
        <TextBlockSkeleton wide />
      </div>
    </section>
  )
}

function OverviewPairSkeleton({
  bordered = false,
  iconClassName = 'rounded-full',
}: {
  bordered?: boolean
  iconClassName?: string
}) {
  return (
    <div
      className={
        bordered
          ? 'flex items-center gap-3 border-b border-base-content/8 px-4 py-3 sm:border-e sm:border-b-0'
          : 'flex items-center gap-3 px-4 py-3'
      }
    >
      <Skeleton className={cn('size-9 shrink-0', iconClassName)} />
      <TextBlockSkeleton />
    </div>
  )
}

function TextBlockSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <div>
      <Skeleton className="h-3 w-16" />
      <Skeleton className={wide ? 'mt-2 h-4 w-full max-w-md' : 'mt-2 h-4 w-28'} />
    </div>
  )
}

function HistorySkeleton() {
  return (
    <section className="rounded-2xl border border-base-content/8 bg-panel-card p-5 backdrop-blur-sm md:p-6">
      <div className="mb-5 space-y-2">
        <Skeleton className="h-6 w-48 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex flex-col gap-3">
        <HistoryRowSkeleton />
        <HistoryRowSkeleton />
      </div>
    </section>
  )
}

export function CarDriverAssignmentHistoryListSkeleton({
  label,
}: {
  label: string
}) {
  return (
    <div
      className="flex flex-col gap-3"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <HistoryRowSkeleton />
      <HistoryRowSkeleton />
    </div>
  )
}

function HistoryRowSkeleton() {
  return (
    <div className="flex gap-3 sm:gap-4">
      <Skeleton className="mt-5 size-3.5 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 rounded-xl border border-base-content/6 bg-panel-wash/20 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-5 w-36" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextBlockSkeleton />
              <TextBlockSkeleton />
              <div className="sm:col-span-2">
                <Skeleton className="h-3 w-16" />
                <div className="mt-2 flex items-center gap-2.5">
                  <Skeleton className="size-9 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
