import { Flame } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getMarketHeatmap } from '../services/api'
import type { MarketHeatmapResponse } from '../types/phase6'

function tileColor(pct: number): string {
  if (pct >= 1.5) return 'border-emerald-500/50 bg-emerald-500/25 text-emerald-200'
  if (pct >= 0) return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300'
  if (pct <= -1.5) return 'border-rose-500/50 bg-rose-500/25 text-rose-200'
  return 'border-rose-500/30 bg-rose-500/12 text-rose-300'
}

export function MarketHeatmap() {
  const [data, setData] = useState<MarketHeatmapResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void getMarketHeatmap()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Market Heatmap</h1>
          <p className="text-sm text-slate-400">
            Sector-wise NSE performance highlighting gaining and declining stocks.
          </p>
        </div>
        {data?.is_demo_data && (
          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
            DEMO DATA
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-800 bg-[#111827]">
          <Flame className="h-7 w-7 animate-pulse text-emerald-400" />
        </div>
      ) : (
        data && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.sectors.map((sec) => {
              const secPos = sec.avg_change_percent >= 0
              return (
                <div
                  key={sec.sector}
                  className="rounded-xl border border-slate-800 bg-[#111827] p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                    <h2 className="text-sm font-semibold text-white">{sec.sector}</h2>
                    <span
                      className={`text-xs font-bold font-mono-num ${
                        secPos ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {secPos ? '+' : ''}
                      {sec.avg_change_percent.toFixed(2)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {sec.stocks.map((stk) => (
                      <div
                        key={stk.symbol}
                        className={`rounded-lg border p-3 transition-transform hover:scale-[1.01] ${tileColor(
                          stk.change_percent,
                        )}`}
                      >
                        <div className="text-xs font-bold text-white">
                          {stk.symbol.replace('.NS', '')}
                        </div>
                        <div className="mt-1 text-sm font-bold font-mono-num">
                          {stk.change_percent >= 0 ? '+' : ''}
                          {stk.change_percent.toFixed(2)}%
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-80 font-mono-num">
                          ₹{stk.price.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}
