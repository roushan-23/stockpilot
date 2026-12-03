import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, Flame, Radio, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { IndexCard } from '../components/IndexCard'
import { MarketChart } from '../components/MarketChart'
import { MoversTable } from '../components/MoversTable'
import { DashboardSkeleton } from '../components/Skeletons'
import { getMarketOverview, getStockHistory } from '../services/api'
import type { MarketOverviewResponse, StockHistoryResponse, Timeframe } from '../types/market'

interface MarketDashboardProps {
  onNavigate?: (tabId: string) => void
  onAskAI?: (prompt: string) => void
}

export function MarketDashboard({ onNavigate, onAskAI }: MarketDashboardProps) {
  const [overview, setOverview] = useState<MarketOverviewResponse | null>(null)
  const [selectedSymbol, setSelectedSymbol] = useState<string>('^NSEI')
  const [timeframe, setTimeframe] = useState<Timeframe>('1M')
  const [history, setHistory] = useState<StockHistoryResponse | null>(null)
  const [loadingOverview, setLoadingOverview] = useState<boolean>(true)
  const [loadingChart, setLoadingChart] = useState<boolean>(true)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const loadOverview = useCallback(async (refresh = false) => {
    setLoadingOverview(true)
    setError(null)
    try {
      const data = await getMarketOverview(refresh)
      setOverview(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load market overview.')
    } finally {
      setLoadingOverview(false)
    }
  }, [])

  const loadHistory = useCallback(async (symbol: string, tf: Timeframe) => {
    setLoadingChart(true)
    try {
      const data = await getStockHistory(symbol, tf)
      setHistory(data)
    } catch {
      setHistory(null)
    } finally {
      setLoadingChart(false)
    }
  }, [])

  useEffect(() => {
    void loadOverview(false)
  }, [loadOverview])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      void loadOverview(true)
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, loadOverview])

  useEffect(() => {
    void loadHistory(selectedSymbol, timeframe)
  }, [selectedSymbol, timeframe, loadHistory])

  if (loadingOverview && !overview) {
    return <DashboardSkeleton />
  }

  if (error && !overview) {
    return (
      <div className="atelier-panel rounded-2xl border-rose-500/30 p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-400" />
        <h3 className="mt-2 text-base font-semibold text-white">Unable to connect to StockPilot API</h3>
        <p className="mt-1 text-sm text-slate-300">{error}</p>
        <button
          type="button"
          onClick={() => void loadOverview(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-5 py-2 text-sm font-semibold text-slate-950"
        >
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>
      </div>
    )
  }

  const stocks = overview?.tracked_stocks ?? []
  const advancers = stocks.filter((s) => s.change_percent >= 0).length
  const decliners = stocks.length - advancers
  const advancePct = stocks.length > 0 ? Math.round((advancers / stocks.length) * 100) : 50
  const circumference = 2 * Math.PI * 44
  const dashOffset = circumference - (advancePct / 100) * circumference

  return (
    <div className="space-y-6">
      {/* Editorial Cockpit Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#2563EB] uppercase">
            Live Market Telemetry
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Alpha Equity <span className="text-[#2563EB]">Overview</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {overview && (
            <span
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                overview.is_demo_data
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                  : 'bg-[#2563EB]/10 text-[#2563EB] ring-1 ring-[#2563EB]/30'
              }`}
            >
              {overview.is_demo_data ? 'DEMO DATA' : `Feed: ${overview.data_source}`}
            </span>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              autoRefresh
                ? 'border-[#2563EB]/40 bg-[#2563EB]/10 text-[#2563EB]'
                : 'border-white/10 bg-[#16171E] text-slate-400'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse text-[#2563EB]' : ''}`} />
            {autoRefresh ? 'Live 30s' : 'Paused'}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => void loadOverview(true)}
            disabled={loadingOverview}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#16171E] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#2563EB]/40 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            Sync
          </motion.button>
        </div>
      </div>

      {overview && (
        <>
          {/* Benchmark Index Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {overview.indices.map((idx, i) => (
              <IndexCard
                key={idx.symbol}
                index={idx}
                selected={selectedSymbol === idx.symbol}
                onSelect={setSelectedSymbol}
                delayMs={i * 55}
              />
            ))}
          </div>

          {/* Interactive Quick-Pick Stock Strip */}
          {stocks.length > 0 && (
            <div className="atelier-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                  Quick Inspect:
                </span>
                {stocks.slice(0, 8).map((s) => {
                  const active = selectedSymbol === s.symbol
                  const pos = s.change_percent >= 0
                  return (
                    <button
                      key={s.symbol}
                      type="button"
                      onClick={() => setSelectedSymbol(s.symbol)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                        active
                          ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                          : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-secondary)] hover:border-[#2563EB]/40 hover:text-[var(--sp-text)]'
                      }`}
                    >
                      <span className="font-mono-num font-semibold">
                        {s.symbol.replace('.NS', '')}
                      </span>
                      <span
                        className={`font-mono-num text-[10px] ${
                          active
                            ? 'text-blue-100'
                            : pos
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {pos ? '+' : ''}
                        {s.change_percent.toFixed(2)}%
                      </span>
                    </button>
                  )
                })}
              </div>

              {onAskAI && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAI(
                        `Analyze ${selectedSymbol.replace('^NSEI', 'NIFTY 50').replace('^BSESN', 'BSE SENSEX')} for the next 30 days.`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
                  >
                    Ask AI: {selectedSymbol.replace('.NS', '').replace('^NSEI', 'NIFTY 50').replace('^BSESN', 'SENSEX')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('prediction')}
                      className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sp-text-secondary)] hover:border-[#2563EB]/40 hover:text-[#2563EB]"
                    >
                      ML Forecast
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Asymmetric 12-Col Bento: Market Chart + Breadth Radar */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.14 }}
              className="xl:col-span-8"
            >
              <MarketChart
                history={history}
                timeframe={timeframe}
                onTimeframeChange={setTimeframe}
                loading={loadingChart}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.2 }}
              className="atelier-panel flex flex-col justify-between rounded-2xl p-5 xl:col-span-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                      NIFTY 50 Breadth
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-white">Market Sentiment Ring</h2>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('heatmap')}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:border-[#2563EB]/40"
                    >
                      <Flame className="h-3 w-3" />
                      Heatmap
                    </button>
                  )}
                </div>

                {/* Animated Circular Breadth Gauge */}
                <div className="my-6 flex items-center justify-center gap-6">
                  <div className="relative h-28 w-28 shrink-0">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle
                        cx="50"
                        cy="50"
                        r="44"
                        fill="none"
                        stroke="rgba(255,77,109,0.28)"
                        strokeWidth="8"
                      />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="44"
                        fill="none"
                        stroke="#2563EB"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={{ strokeDashoffset: circumference }}
                        animate={{ strokeDashoffset: dashOffset }}
                        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <AnimatedNumber
                        value={advancePct}
                        decimals={0}
                        suffix="%"
                        className="text-xl font-bold text-white"
                      />
                      <span className="text-[10px] tracking-wider text-slate-400 uppercase">
                        Advancing
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-slate-400">Gainers</div>
                      <div className="text-lg font-bold text-[#2563EB] font-mono-num">
                        ▲ {advancers}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Decliners</div>
                      <div className="text-lg font-bold text-rose-400 font-mono-num">
                        ▼ {decliners}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick AI Desk Jump Card */}
              {onNavigate && (
                <div className="rounded-xl border border-white/[0.08] bg-[#0D0E12]/80 p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-white">Run Quant Forecast</div>
                      <div className="text-[11px] text-slate-400">
                        RF · XGBoost · Keras LSTM (7/15/30D)
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onNavigate('prediction')}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2563EB] text-slate-950"
                      aria-label="Go to AI Stock Prediction"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>

          {/* Gainers & Losers */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.26 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <MoversTable
              title="Top Gainers"
              stocks={overview.top_gainers}
              selectedSymbol={selectedSymbol}
              onSelectSymbol={setSelectedSymbol}
              variant="gainers"
            />
            <MoversTable
              title="Top Losers"
              stocks={overview.top_losers}
              selectedSymbol={selectedSymbol}
              onSelectSymbol={setSelectedSymbol}
              variant="losers"
            />
          </motion.div>
        </>
      )}
    </div>
  )
}
