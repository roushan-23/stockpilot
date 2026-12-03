import { AnimatePresence, motion } from 'framer-motion'
import { Activity, ArrowDownRight, ArrowUpRight, Flame, TrendingUp, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { getMarketHeatmap } from '../services/api'
import type { HeatmapStockTile, MarketHeatmapResponse } from '../types/phase6'

function tileColor(pct: number): string {
  if (pct >= 1.5) return 'border-emerald-500/50 bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35'
  if (pct >= 0) return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/22'
  if (pct <= -1.5) return 'border-rose-500/50 bg-rose-500/25 text-rose-200 hover:bg-rose-500/35'
  return 'border-rose-500/30 bg-rose-500/12 text-rose-300 hover:bg-rose-500/22'
}

interface MarketHeatmapProps {
  onNavigate?: (tabId: string) => void
}

export function MarketHeatmap({ onNavigate }: MarketHeatmapProps) {
  const [data, setData] = useState<MarketHeatmapResponse | null>(null)
  const [filter, setFilter] = useState<'all' | 'gainers' | 'losers'>('all')
  const [selectedStock, setSelectedStock] = useState<(HeatmapStockTile & { sector: string }) | null>(null)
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#2563EB] uppercase">
            Sector Matrix
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Market <span className="font-editorial font-normal italic text-[#2563EB]">Heatmap</span>
          </h1>
          <p className="text-xs text-slate-400">
            Interactive NIFTY 50 sector momentum — click any tile for live spotlight telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!loading && allStocks.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-3 rounded-lg border border-slate-800 bg-[#111827] px-3 py-1.5 text-xs font-mono-num"
            >
              <span className="text-emerald-400">
                ▲ <AnimatedNumber value={advancers} decimals={0} /> Advancing
              </span>
              <span className="text-slate-700">|</span>
              <span className="text-rose-400">
                ▼ <AnimatedNumber value={decliners} decimals={0} /> Declining
              </span>
            </motion.div>
          )}

          <div className="relative flex items-center gap-1 rounded-lg border border-slate-800 bg-[#111827] p-1">
            {(['all', 'gainers', 'losers'] as const).map((mode) => {
              const active = filter === mode
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilter(mode)}
                  className={`relative rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                    active ? 'text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="heatmapFilterPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-emerald-500"
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              )
            })}
          </div>

          {data?.is_demo_data && (
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
              DEMO DATA
            </span>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedStock && (
          <motion.div
            key={selectedStock.symbol}
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-500/40 bg-[#131E32] p-4 shadow-lg shadow-emerald-500/10 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  {selectedStock.sector}
                </span>
                <h3 className="text-base font-bold text-white">{selectedStock.name}</h3>
                <span className="text-xs text-slate-400 font-mono-num">({selectedStock.symbol})</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs">
                <AnimatedNumber
                  value={selectedStock.price}
                  prefix="₹"
                  className="text-lg font-bold text-white"
                />
                <span
                  className={`font-semibold font-mono-num ${
                    selectedStock.change_percent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {selectedStock.change_percent >= 0 ? '+' : ''}
                  {selectedStock.change_percent.toFixed(2)}% today
                </span>
                <span className="text-slate-400 font-mono-num">
                  Market Cap: ₹{selectedStock.market_cap_cr.toLocaleString('en-IN')} Cr
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onNavigate && (
                <>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate('prediction')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    AI Forecast
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate('signals')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-500/40"
                  >
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    Signals
                  </motion.button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedStock(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close spotlight"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-800 bg-[#111827]">
          <Flame className="h-7 w-7 animate-pulse text-emerald-400" />
        </div>
      ) : (
        data && (
          <motion.div layout className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {data.sectors.map((sec, secIdx) => {
                const visibleStocks = sec.stocks.filter((stk) => {
                  if (filter === 'gainers') return stk.change_percent >= 0
                  if (filter === 'losers') return stk.change_percent < 0
                  return true
                })
                if (visibleStocks.length === 0) return null
                const secPos = sec.avg_change_percent >= 0

                return (
                  <motion.div
                    layout
                    key={sec.sector}
                    initial={{ opacity: 0, y: 16, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      duration: 0.32,
                      delay: Math.min(secIdx * 0.04, 0.35),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="rounded-xl border border-slate-800 bg-[#111827] p-4 transition-colors hover:border-slate-700"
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
                      {visibleStocks.map((stk) => {
                        const isPicked = selectedStock?.symbol === stk.symbol
                        return (
                          <motion.button
                            layout
                            key={stk.symbol}
                            type="button"
                            onClick={() => setSelectedStock({ ...stk, sector: sec.sector })}
                            whileHover={{ scale: 1.035, y: -2 }}
                            whileTap={{ scale: 0.97 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            className={`rounded-lg border p-3 text-left transition-colors ${tileColor(
                              stk.change_percent,
                            )} ${isPicked ? 'ring-2 ring-emerald-400' : ''}`}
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
                          </motion.button>
                        )
                      })}
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </motion.div>
        )
      )}
    </div>
  )
}
