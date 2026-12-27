export function DashboardSkeleton() {
  return (
    <div
      className="space-y-6 dp-fade-in"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading GitHub profile analytics"
    >
      <span className="sr-only">Loading GitHub profile analytics…</span>

      {/* Profile Overview Skeleton */}
      <div className="dp-surface p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="dp-skeleton h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="dp-skeleton h-7 w-48" />
              <div className="dp-skeleton h-5 w-20 rounded-full" />
            </div>
            <div className="dp-skeleton h-4 w-32" />
            <div className="dp-skeleton h-4 w-full max-w-xl" />
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="dp-skeleton h-6 w-28 rounded-full" />
              <div className="dp-skeleton h-6 w-32 rounded-full" />
              <div className="dp-skeleton h-6 w-24 rounded-full" />
            </div>
          </div>
          <div className="dp-skeleton h-9 w-36 rounded-lg shrink-0" />
        </div>
      </div>

      {/* KPI Grid Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className={`dp-surface p-4 space-y-2.5 ${idx === 4 ? 'col-span-2 md:col-span-1' : ''}`}
          >
            <div className="dp-skeleton h-4 w-24" />
            <div className="dp-skeleton h-8 w-20" />
            <div className="dp-skeleton h-3.5 w-28" />
          </div>
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="dp-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="dp-skeleton h-5 w-44" />
            <div className="dp-skeleton h-7 w-32 rounded-lg" />
          </div>
          <div className="dp-skeleton h-64 w-full rounded-xl" />
        </div>
        <div className="dp-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="dp-skeleton h-5 w-40" />
            <div className="dp-skeleton h-7 w-36 rounded-lg" />
          </div>
          <div className="dp-skeleton h-64 w-full rounded-xl" />
        </div>
      </div>

      {/* Activity + Health Skeleton */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="dp-surface p-5 space-y-4 xl:col-span-7">
          <div className="dp-skeleton h-5 w-48" />
          <div className="dp-skeleton h-56 w-full rounded-xl" />
        </div>
        <div className="dp-surface p-5 space-y-4 xl:col-span-5">
          <div className="dp-skeleton h-5 w-44" />
          <div className="dp-skeleton h-40 w-full rounded-xl" />
          <div className="space-y-2.5">
            <div className="dp-skeleton h-4 w-full" />
            <div className="dp-skeleton h-4 w-5/6" />
          </div>
        </div>
      </div>
    </div>
  );
}
