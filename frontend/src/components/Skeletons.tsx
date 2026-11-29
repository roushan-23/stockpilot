export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-xl border border-slate-800 bg-[#111827] p-4">
            <div className="h-3 w-16 rounded bg-slate-800" />
            <div className="mt-2 h-4 w-28 rounded bg-slate-800" />
            <div className="mt-5 h-6 w-32 rounded bg-slate-800" />
          </div>
        ))}
      </div>
      <div className="h-96 rounded-xl border border-slate-800 bg-[#111827] p-5" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-xl border border-slate-800 bg-[#111827]" />
        <div className="h-72 rounded-xl border border-slate-800 bg-[#111827]" />
      </div>
    </div>
  )
}
