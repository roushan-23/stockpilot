import { motion } from 'framer-motion'
import { AlertTriangle, Radio, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { IndexCard } from '../components/IndexCard'
import { MarketChart } from '../components/MarketChart'
import { MoversTable } from '../components/MoversTable'
import { DashboardSkeleton } from '../components/Skeletons'
import { getMarketOverview, getStockHistory } from '../services/api'
import type { MarketOverviewResponse, StockHistoryResponse, Timeframe } from '../types/market'

export function MarketDashboard() {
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
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-400" />
        <h3 className="mt-2 text-base font-semibold text-white">Unable to connect to StockPilot API</h3>
        <p className="mt-1 text-sm text-slate-300">{error}</p>
        <button
          type="button"
          onClick={() => void loadOverview(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Indian Market Dashboard</h1>
          <p className="text-sm text-slate-400">
            Live NSE &amp; BSE indices, top movers, and daily OHLCV volume trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {overview && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                overview.is_demo_data
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
              }`}
            >
              {overview.is_demo_data ? 'DEMO DATA' : `Source: ${overview.data_source}`}
            </span>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoRefresh
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-[#111827] text-slate-400'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse text-emerald-400' : ''}`} />
            {autoRefresh ? 'Live 30s' : 'Paused'}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => void loadOverview(true)}
            disabled={loadingOverview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            Refresh
          </motion.button>
        </div>
      </div>

      {overview && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {overview.indices.map((idx, i) => (
              <IndexCard
                key={idx.symbol}
                index={idx}
                selected={selectedSymbol === idx.symbol}
                onSelect={setSelectedSymbol}
                delayMs={i * 60}
              />
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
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
            transition={{ duration: 0.36, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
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
