import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, Flame, Radio, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { IndexCard } from '../components/IndexCard'
import { MarketChart } from '../components/MarketChart'
import { MoversTable } from '../components/MoversTable'
import { DashboardSkeleton } from '../components/Skeletons'
import { Sparkline } from '../components/Sparkline'
import { getMarketOverview, getStockHistory } from '../services/api'
import type { MarketOverviewResponse, StockHistoryResponse, Timeframe } from '../types/market'

interface MarketDashboardProps {
  onNavigate?: (tabId: string) => void
  onAskAI?: (prompt: string) => void
  selectedSymbol?: string
  onSelectSymbol?: (symbol: string) => void
}

export function MarketDashboard({
  onNavigate,
  onAskAI,
  selectedSymbol: controlledSymbol,
  onSelectSymbol,
}: MarketDashboardProps) {
  const [overview, setOverview] = useState<MarketOverviewResponse | null>(null)
  const [internalSymbol, setInternalSymbol] = useState<string>('^NSEI')
  const selectedSymbol = controlledSymbol ?? internalSymbol
  const setSelectedSymbol = (sym: string) => {
    setInternalSymbol(sym)
    onSelectSymbol?.(sym)
  }
  const [timeframe, setTimeframe] = useState<Timeframe>('1M')
  const [history, setHistory] = useState<StockHistoryResponse | null>(null)
  const [loadingOverview, setLoadingOverview] = useState<boolean>(true)
  const [loadingChart, setLoadingChart] = useState<boolean>(true)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [researchHorizon, setResearchHorizon] = useState<'7' | '30' | '90'>('30')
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
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#00B386] px-5 py-2 text-sm font-semibold text-white"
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
      {/* Groww-Style Hero Market Banner */}
      <div className="atelier-panel relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#00B386]/[0.07] via-[var(--sp-surface)] to-[#00B386]/[0.03] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00B386]/12 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#00B386] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00B386]" />
                Live NSE · BSE
              </span>
              {stocks.length > 0 && (
                <span className="text-xs font-medium text-[var(--sp-text-muted)]">
                  Breadth: <strong className="text-[#00B386]">{advancers}↑</strong> ·{' '}
                  <strong className="text-[#EB5B3C]">{decliners}↓</strong>
                </span>
              )}
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--sp-text)] sm:text-3xl">
              Alpha Equity <span className="text-[#00B386]">Overview</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {overview && (
              <span
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  overview.is_demo_data
                    ? 'bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/30'
                    : 'bg-[#00B386]/10 text-[#00B386] ring-1 ring-[#00B386]/30'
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
                  ? 'border-[#00B386]/40 bg-[#00B386]/10 text-[#00B386]'
                  : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse text-[#00B386]' : ''}`} />
            {autoRefresh ? 'Live 30s' : 'Paused'}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => void loadOverview(true)}
            disabled={loadingOverview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sp-text)] transition-colors hover:border-[#00B386]/40 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            Sync
          </motion.button>
        </div>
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

          {/* Groww-Style Popular Stocks Grid */}
          {stocks.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--sp-text)]">Most Active on NSE</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {stocks.slice(4, 9).map((s) => {
                    const active = selectedSymbol === s.symbol
                    return (
                      <button
                        key={s.symbol}
                        type="button"
                        onClick={() => setSelectedSymbol(s.symbol)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-[#00B386] bg-[#00B386] text-white'
                            : 'border-[var(--sp-border)] bg-[var(--sp-surface)] text-[var(--sp-text-secondary)] hover:border-[#00B386]/50'
                        }`}
                      >
                        {s.symbol.replace('.NS', '')}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                {stocks.slice(0, 4).map((s) => {
                  const active = selectedSymbol === s.symbol
                  const pos = s.change_percent >= 0
                  const shortSym = s.symbol.replace('.NS', '')
                  return (
                    <button
                      key={s.symbol}
                      type="button"
                      onClick={() => setSelectedSymbol(s.symbol)}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-[#00B386] bg-[var(--sp-surface)] shadow-sm ring-1 ring-[#00B386]/30'
                          : 'border-[var(--sp-border)] bg-[var(--sp-surface)] hover:border-[#00B386]/50 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00B386]/12 text-xs font-bold text-[#00B386]">
                          {shortSym.slice(0, 2)}
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold font-mono-num ${
                            pos ? 'bg-[#00B386]/12 text-[#00B386]' : 'bg-[#EB5B3C]/12 text-[#EB5B3C]'
                          }`}
                        >
                          {pos ? '+' : ''}
                          {s.change_percent.toFixed(2)}%
                        </span>
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[var(--sp-text)]">
                            {s.name}
                          </div>
                          <div className="mt-0.5 flex items-baseline gap-2">
                            <span className="text-base font-bold text-[var(--sp-text)] font-mono-num">
                              ₹{s.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[11px] font-medium text-[var(--sp-text-muted)]">
                              {shortSym}
                            </span>
                          </div>
                        </div>
                        <Sparkline
                          changePct={s.change_percent}
                          seed={Math.round(s.price)}
                          className="h-8 w-16 shrink-0"
                        />
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Asymmetric 12-Col Bento: Market Chart + Groww Action Panel & Breadth */}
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

            <div className="space-y-5 xl:col-span-4">
              {/* Groww-Style Sticky Action Card */}
              <div className="atelier-panel rounded-2xl p-5">
                <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-3">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-[var(--sp-text-muted)] uppercase">
                      Quick Desk
                    </span>
                    <h3 className="text-base font-bold text-[var(--sp-text)]">
                      {selectedSymbol.replace('.NS', '').replace('^NSEI', 'NIFTY 50').replace('^BSESN', 'BSE SENSEX')}
                    </h3>
                  </div>
                  <span className="rounded-lg bg-[#00B386]/12 px-2.5 py-1 text-xs font-bold text-[#00B386] font-mono-num">
                    NSE
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <span className="text-[11px] font-semibold text-[var(--sp-text-muted)]">
                      AI Research Horizon
                    </span>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      {(['7', '30', '90'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setResearchHorizon(d)}
                          className={`rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
                            researchHorizon === d
                              ? 'border-[#00B386] bg-[#00B386]/12 text-[#00B386]'
                              : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-secondary)] hover:border-[#00B386]/40'
                          }`}
                        >
                          {d} Days
                        </button>
                      ))}
                    </div>
                  </div>

                  {onAskAI && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(
                          `Analyze ${selectedSymbol.replace('^NSEI', 'NIFTY 50').replace('^BSESN', 'BSE SENSEX')} for the next ${researchHorizon} days.`,
                        )
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00B386] py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#009973]"
                    >
                      Analyze with AI ({researchHorizon}D)
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  {onNavigate && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('prediction')}
                        className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] py-2 text-xs font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386]/40 hover:text-[#00B386]"
                      >
                        ML Forecast
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('virtual')}
                        className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] py-2 text-xs font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386]/40 hover:text-[#00B386]"
                      >
                        Paper Trade
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.2 }}
                className="atelier-panel flex flex-col justify-between rounded-2xl p-5"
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
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#00B386] hover:border-[#00B386]/40"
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
                        stroke="#00B386"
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
                      <div className="text-lg font-bold text-[#00B386] font-mono-num">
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
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00B386] text-white"
                      aria-label="Go to AI Stock Prediction"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>
              )}
            </motion.div>
            </div>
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
