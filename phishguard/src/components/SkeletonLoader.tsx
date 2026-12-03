export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard data">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-slate-200/80 border border-slate-200" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-xl bg-slate-200/80 border border-slate-200" />
        <div className="h-72 rounded-xl bg-slate-200/80 border border-slate-200" />
      </div>
      <div className="h-64 rounded-xl bg-slate-200/80 border border-slate-200" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 overflow-hidden animate-pulse">
      <div className="h-11 bg-slate-100 border-b border-slate-200" />
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-14 px-4 flex items-center gap-4">
            <div className="h-3.5 w-1/4 bg-slate-200 rounded" />
            <div className="h-3.5 w-1/5 bg-slate-200 rounded" />
            <div className="h-3.5 w-1/6 bg-slate-200 rounded" />
            <div className="h-3.5 w-1/6 bg-slate-200 rounded ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
