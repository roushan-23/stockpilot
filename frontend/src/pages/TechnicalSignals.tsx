import { motion } from 'framer-motion'
import { Activity, AlertTriangle, Search } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { getTechnicalSignals } from '../services/api'
import type { TechnicalAnalysisResponse } from '../types/analysis'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

function signalBadgeClass(signal: 'BUY' | 'SELL' | 'HOLD'): string {
  if (signal === 'BUY') return 'bg-[#00B386]/15 text-[#00B386] ring-1 ring-[#00B386]/40'
  if (signal === 'SELL') return 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/40'
  return 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
}

export function TechnicalSignals({ initialSymbol = 'RELIANCE.NS' }: { initialSymbol?: string } = {}) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [symbolInput, setSymbolInput] = useState(safeInit)
  const [activeSymbol, setActiveSymbol] = useState(safeInit)
  const [data, setData] = useState<TechnicalAnalysisResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSignals = useCallback(async (sym: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getTechnicalSignals(sym)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compute technical signals.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSignals(activeSymbol)
  }, [activeSymbol, loadSignals])

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = symbolInput.trim().toUpperCase()
    if (!trimmed) return
    const normalized = trimmed.includes('.') || trimmed.startsWith('^') ? trimmed : `${trimmed}.NS`
    setSymbolInput(normalized)
    setActiveSymbol(normalized)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00B386] uppercase">
            Technical Consensus
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Buy / Sell / <span className="font-editorial font-normal italic text-[#00B386]">Hold</span>
          </h1>
          <p className="text-xs text-slate-400">
            Explainable signals powered by RSI(14), MACD, Moving Averages, and Volume.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. TCS.NS"
              className="w-56 rounded-full border border-white/10 bg-[#16171E] py-2 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#00B386] focus:outline-none"
            />
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-[#00B386] px-5 py-2 text-sm font-bold text-white hover:bg-[#00C493]"
          >
            Analyze
          </motion.button>
        </form>
      </div>

      <div className="atelier-panel flex flex-wrap items-center gap-1.5 rounded-2xl p-3">
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => {
              setSymbolInput(sym)
              setActiveSymbol(sym)
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              activeSymbol === sym
                ? 'bg-[#00B386]/20 text-[#00B386] ring-1 ring-[#00B386]/40'
                : 'bg-white/[0.04] text-slate-400 hover:text-white'
            }`}
          >
            {sym.replace('.NS', '')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="atelier-panel flex h-64 items-center justify-center rounded-2xl">
          <Activity className="h-7 w-7 animate-pulse text-[#00B386]" />
        </div>
      ) : error ? (
        <div className="atelier-panel rounded-2xl border-rose-500/30 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
          <p className="mt-2 text-sm text-rose-200">{error}</p>
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Overall Analytical Signal</span>
                <div className="mt-2 flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-3.5 py-1 text-sm font-bold ${signalBadgeClass(
                      data.overall_signal,
                    )}`}
                  >
                    {data.overall_signal}
                  </span>
                  <span className="text-xs text-slate-400 font-mono-num">
                    {data.confidence_percent}% conf.
                  </span>
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">RSI (14) &amp; MACD</span>
                <div className="mt-2 text-lg font-bold text-white font-mono-num">
                  {data.rsi_14.toFixed(2)} <span className="text-xs text-slate-400">/ {data.macd}</span>
                </div>
                <span className="mt-1 block text-[11px] text-slate-400 font-mono-num">
                  Signal: {data.macd_signal} · Hist: {data.macd_histogram}
                </span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">SMA-20 / SMA-50</span>
                <div className="mt-2 text-lg font-bold text-white font-mono-num">
                  ₹{data.sma_20.toLocaleString('en-IN')} / ₹{data.sma_50.toLocaleString('en-IN')}
                </div>
                <span className="mt-1 block text-[11px] text-slate-400 font-mono-num">
                  Current: ₹{data.current_price.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Volume vs 20D Avg</span>
                <div className="mt-2 text-lg font-bold text-white font-mono-num">
                  {data.volume_ratio.toFixed(2)}x
                </div>
                <span className="mt-1 block text-[11px] text-slate-400">
                  {data.is_demo_data ? 'DEMO DATA' : data.data_source}
                </span>
              </div>
            </div>

            <div className="atelier-panel rounded-2xl p-5">
              <h2 className="mb-4 text-sm font-bold text-white">Explainable Indicator Breakdown</h2>
              <div className="space-y-3">
                {data.indicators.map((ind, idx) => (
                  <motion.div
                    key={ind.indicator}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0D0E12]/80 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-semibold text-white">{ind.indicator}</span>
                        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs text-slate-300 font-mono-num">
                          {ind.value}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{ind.explanation}</p>
                    </div>
                    <span
                      className={`shrink-0 self-start rounded-full px-3 py-1 text-xs font-bold sm:self-center ${signalBadgeClass(
                        ind.signal,
                      )}`}
                    >
                      {ind.signal}
                    </span>
                  </motion.div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                {data.disclaimer}
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
