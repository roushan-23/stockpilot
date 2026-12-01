import { ArrowDownRight, ArrowUpRight, Flame } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getMarketHeatmap } from '../services/api'
import type { MarketHeatmapResponse } from '../types/phase6'

function tileColor(pct: number): string {
  if (pct >= 1.5) return 'border-emerald-500/50 bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35'
  if (pct >= 0) return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/22'
  if (pct <= -1.5) return 'border-rose-500/50 bg-rose-500/25 text-rose-200 hover:bg-rose-500/35'
  return 'border-rose-500/30 bg-rose-500/12 text-rose-300 hover:bg-rose-500/22'
}

export function MarketHeatmap() {
  const [data, setData] = useState<MarketHeatmapResponse | null>(null)
  const [filter, setFilter] = useState<'all' | 'gainers' | 'losers'>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void getMarketHeatmap()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  const allStocks = data?.sectors.flatMap((s) => s.stocks) ?? []
  const advancers = allStocks.filter((s) => s.change_percent >= 0).length
  const decliners = allStocks.length - advancers

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Market Heatmap</h1>
          <p className="text-sm text-slate-400">
            Sector-wise NIFTY 50 performance highlighting advancing and declining stocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!loading && allStocks.length > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs font-mono-num">
              <span className="text-emerald-400">▲ {advancers} Advancing</span>
              <span className="text-slate-700">|</span>
              <span className="text-rose-400">▼ {decliners} Declining</span>
            </div>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#111827] p-1">
            {(['all', 'gainers', 'losers'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilter(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                  filter === mode
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          {data?.is_demo_data && (
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
              DEMO DATA
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-800 bg-[#111827]">
          <Flame className="h-7 w-7 animate-pulse text-emerald-400" />
        </div>
      ) : (
        data && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.sectors.map((sec, secIdx) => {
              const visibleStocks = sec.stocks.filter((stk) => {
                if (filter === 'gainers') return stk.change_percent >= 0
                if (filter === 'losers') return stk.change_percent < 0
                return true
              })
              if (visibleStocks.length === 0) return null
              const secPos = sec.avg_change_percent >= 0

              return (
                <div
                  key={sec.sector}
                  style={{ animationDelay: `${secIdx * 55}ms` }}
                  className="fintech-card animate-fade-up rounded-xl border border-slate-800 bg-[#111827] p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          secPos ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                      />
                      <h2 className="text-sm font-semibold text-white">{sec.sector}</h2>
                    </div>
                    <span
                      className={`inline-flex items-center gap-0.5 text-xs font-bold font-mono-num ${
                        secPos ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {secPos ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowDownRight className="h-3.5 w-3.5" />
                      )}
                      {secPos ? '+' : ''}
                      {sec.avg_change_percent.toFixed(2)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {visibleStocks.map((stk) => (
                      <div
                        key={stk.symbol}
                        className={`cursor-default rounded-lg border p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${tileColor(
                          stk.change_percent,
                        )}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">
                            {stk.symbol.replace('.NS', '')}
                          </span>
                          <span className="text-[10px] opacity-75 font-mono-num">
                            ₹{(stk.market_cap_cr / 1000).toFixed(0)}K Cr
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-bold font-mono-num">
                          {stk.change_percent >= 0 ? '+' : ''}
                          {stk.change_percent.toFixed(2)}%
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-80 font-mono-num">
                          ₹{stk.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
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
