import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Radio,
  RefreshCw,
  Search,
  Star,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { Hero3DMarketStage } from '../components/Hero3DMarketStage'
import { IndexCard } from '../components/IndexCard'
import { Market3DWidget } from '../components/Market3DWidget'
import { MarketChart } from '../components/MarketChart'
import { MoversTable } from '../components/MoversTable'
import { DashboardSkeleton } from '../components/Skeletons'
import { Sparkline } from '../components/Sparkline'
import { Tilt3DCard } from '../components/Tilt3DCard'
import {
  addToWatchlist,
  getMarketOverview,
  getStockHistory,
  getStockPrediction,
  getStockQuote,
  getVirtualSummary,
  getWatchlist,
  removeFromWatchlist,
  submitVirtualTrade,
  type StockQuoteDetail,
} from '../services/api'
import type { StockPredictionResponse, UserProfile } from '../types/analysis'
import type { MarketOverviewResponse, StockHistoryResponse, Timeframe } from '../types/market'
import type { VirtualSummaryResponse } from '../types/phase4'
import type { WatchlistItemView } from '../types/phase6'
import { playHudSfx } from '../utils/gameAudio'

interface MarketDashboardProps {
  user?: UserProfile | null
  onOpenAuth?: () => void
  onNavigate?: (tabId: string) => void
  onAskAI?: (prompt: string) => void
  selectedSymbol?: string
  onSelectSymbol?: (symbol: string) => void
}

export function MarketDashboard({
  user,
  onOpenAuth,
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
  const [deskTab, setDeskTab] = useState<'research' | 'trade'>('research')
  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY')
  const [orderMode, setOrderMode] = useState<'amount' | 'shares'>('amount')
  const [investAmount, setInvestAmount] = useState<string>('10000')
  const [orderQty, setOrderQty] = useState<string>('5')
  const [cashBalance, setCashBalance] = useState<number | null>(null)
  const [virtualSummary, setVirtualSummary] = useState<VirtualSummaryResponse | null>(null)
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItemView[]>([])
  const [confirmingOrder, setConfirmingOrder] = useState<boolean>(false)
  const [tradeStatus, setTradeStatus] = useState<{ ok: boolean; msg: string } | null>(null)
  const [submittingTrade, setSubmittingTrade] = useState<boolean>(false)
  const [watchedSymbols, setWatchedSymbols] = useState<Set<string>>(new Set())
  const [stockQuery, setStockQuery] = useState<string>('')
  const [sectorFilter, setSectorFilter] = useState<string>('All')
  const [sortBy, setSortBy] = useState<'default' | 'gainers' | 'losers'>('default')
  const [showAllStocks, setShowAllStocks] = useState<boolean>(false)
  const [quoteDetail, setQuoteDetail] = useState<StockQuoteDetail | null>(null)
  const [mlSummary, setMlSummary] = useState<StockPredictionResponse | null>(null)
  const [loadingMl, setLoadingMl] = useState<boolean>(false)
  const [mlError, setMlError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      setWatchedSymbols(new Set())
      setWatchlistItems([])
      setCashBalance(null)
      setVirtualSummary(null)
      return
    }
    void getWatchlist()
      .then((items) => {
        setWatchlistItems(items)
        setWatchedSymbols(new Set(items.map((w) => w.symbol)))
      })
      .catch(() => {})
    void getVirtualSummary()
      .then((sum) => {
        setVirtualSummary(sum)
        setCashBalance(sum.cash_balance)
      })
      .catch(() => {})
  }, [user])

  const handleToggleWatch = async (sym: string) => {
    if (!user) {
      onOpenAuth?.()
      return
    }
    try {
      const updated = watchedSymbols.has(sym)
        ? await removeFromWatchlist(sym)
        : await addToWatchlist(sym)
      setWatchlistItems(updated)
      setWatchedSymbols(new Set(updated.map((w) => w.symbol)))
    } catch {
      // ignore transient error
    }
  }

  const activeStockPrice =
    quoteDetail && quoteDetail.symbol === selectedSymbol
      ? quoteDetail.price
      : overview?.tracked_stocks.find((s) => s.symbol === selectedSymbol)?.price ?? 0

  const effectiveOrderQty =
    orderMode === 'amount'
      ? activeStockPrice > 0
        ? Math.floor((parseFloat(investAmount) || 0) / activeStockPrice)
        : 0
      : Math.max(0, parseInt(orderQty, 10) || 0)

  const handlePlacePaperOrder = async () => {
    if (!user) {
      onOpenAuth?.()
      return
    }
    const tradeSym = selectedSymbol.startsWith('^') ? 'RELIANCE.NS' : selectedSymbol
    const qty = effectiveOrderQty
    if (qty < 1) {
      setTradeStatus({
        ok: false,
        msg: 'Enter an amount at least equal to 1 share price.',
      })
      return
    }
    setSubmittingTrade(true)
    setTradeStatus(null)
    try {
      const updated = await submitVirtualTrade(tradeSym, orderSide, qty)
      setVirtualSummary(updated)
      setCashBalance(updated.cash_balance)
      setConfirmingOrder(false)
      setTradeStatus({
        ok: true,
        msg: `${orderSide} ${qty} × ${tradeSym.replace('.NS', '')} (₹${(qty * activeStockPrice).toLocaleString('en-IN', { maximumFractionDigits: 0 })}) executed`,
      })
    } catch (err) {
      setTradeStatus({
        ok: false,
        msg: err instanceof Error ? err.message : 'Order failed.',
      })
    } finally {
      setSubmittingTrade(false)
    }
  }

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
    const es = new EventSource('/api/v1/market/stream?interval_sec=5')
    es.onmessage = (ev) => {
      try {
        const next = JSON.parse(ev.data) as MarketOverviewResponse
        if (next && Array.isArray(next.indices)) {
          setOverview(next)
        }
      } catch {
        // ignore malformed frame
      }
    }
    return () => {
      es.close()
    }
  }, [autoRefresh])

  useEffect(() => {
    void loadHistory(selectedSymbol, timeframe)
    setMlSummary(null)
    setMlError(null)
    void getStockQuote(selectedSymbol)
      .then((q) => setQuoteDetail(q))
      .catch(() => setQuoteDetail(null))
  }, [selectedSymbol, timeframe, loadHistory])

  const handleLoadMlSummary = async () => {
    setLoadingMl(true)
    setMlError(null)
    try {
      const res = await getStockPrediction(selectedSymbol, 'random_forest', 15)
      setMlSummary(res)
    } catch (err) {
      setMlError(err instanceof Error ? err.message : 'Forecast unavailable.')
    } finally {
      setLoadingMl(false)
    }
  }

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
  const sectors = ['All', ...Array.from(new Set(stocks.map((s) => s.sector)))]
  const filteredStocks = stocks.filter((s) => {
    const matchesSector = sectorFilter === 'All' || s.sector === sectorFilter
    const q = stockQuery.trim().toLowerCase()
    const matchesQuery =
      !q ||
      s.symbol.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.sector.toLowerCase().includes(q)
    return matchesSector && matchesQuery
  })
  const sortedStocks =
    sortBy === 'gainers'
      ? [...filteredStocks].sort((a, b) => b.change_percent - a.change_percent)
      : sortBy === 'losers'
        ? [...filteredStocks].sort((a, b) => a.change_percent - b.change_percent)
        : filteredStocks

  const visibleCards = showAllStocks
    ? sortedStocks
    : stockQuery.trim() || sectorFilter !== 'All' || sortBy !== 'default'
      ? sortedStocks.slice(0, 8)
      : sortedStocks.slice(0, 4)
  const advancers = stocks.filter((s) => s.change_percent >= 0).length
  const decliners = stocks.length - advancers
  const advancePct = stocks.length > 0 ? Math.round((advancers / stocks.length) * 100) : 50
  const circumference = 2 * Math.PI * 44
  const dashOffset = circumference - (advancePct / 100) * circumference

  return (
    <div className="space-y-6">
      {/* Hero Market Command Center with Central 3D Market Globe */}
      <div
        className="atelier-panel relative overflow-hidden rounded-2xl p-5 sm:p-6"
        style={{
          backgroundImage:
            'linear-gradient(135deg, color-mix(in srgb, var(--sp-ui) 14%, transparent), var(--sp-surface), color-mix(in srgb, var(--sp-ui-2) 12%, transparent))',
        }}
      >
        <span
          className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t-2 border-r-2"
          style={{ borderColor: 'var(--sp-ui)' }}
        />
        <span
          className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2"
          style={{ borderColor: 'var(--sp-ui-2)' }}
        />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
          <div className="space-y-4 md:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase"
                style={{
                  backgroundColor: 'var(--sp-ui-soft)',
                  color: 'var(--sp-ui)',
                  border: '1px solid color-mix(in srgb, var(--sp-ui) 40%, transparent)',
                }}
              >
                <span
                  className="h-1.5 w-1.5 animate-pulse rounded-full"
                  style={{ backgroundColor: 'var(--sp-ui)' }}
                />
                COCKPIT ONLINE · NSE/BSE
              </span>
              {overview && (
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    overview.is_demo_data
                      ? 'bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/30'
                      : 'bg-[#00B386]/10 text-[#00B386] ring-1 ring-[#00B386]/25'
                  }`}
                >
                  {overview.is_demo_data
                    ? 'DEMO DATA'
                    : `${overview.is_cached || overview.cache_status === 'cached' ? 'Cached · ' : 'Retrieved · '}${overview.data_source}`}
                </span>
              )}
              {overview?.last_updated && (
                <span className="text-[11px] font-medium text-[var(--sp-text-muted)] font-mono-num">
                  Updated:{' '}
                  {new Date(overview.last_updated).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>

            <div>
              <span
                className="text-[10px] font-bold tracking-[0.22em] uppercase"
                style={{ color: 'var(--sp-ui)' }}
              >
                Command Deck // Mission Control
              </span>
              <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-[var(--sp-text)] sm:text-3xl">
                Alpha Equity <span style={{ color: 'var(--sp-ui)' }}>3D Terminal</span>
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[var(--sp-text-muted)] sm:text-sm">
                Interactive 3D holographic equity orbit, market telemetry, and simulated paper execution.
              </p>
            </div>

            {/* Real-Data Game HUD Telemetry Strip */}
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-num">
              <div className="hud-chamfer border border-[#00B386]/30 bg-[var(--sp-surface-muted)]/90 px-3 py-2">
                <div className="text-[9px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                  Radar Nodes
                </div>
                <div className="mt-0.5 text-sm font-bold text-[var(--sp-text)]">{stocks.length}</div>
              </div>
              <div className="hud-chamfer border border-[#00B386]/30 bg-[var(--sp-surface-muted)]/90 px-3 py-2">
                <div className="text-[9px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                  Advancers
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#00B386]">▲ {advancers}</div>
              </div>
              <div className="hud-chamfer border border-[#2563EB]/30 bg-[var(--sp-surface-muted)]/90 px-3 py-2">
                <div className="text-[9px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                  {user ? 'Virtual Cash' : 'Sandbox'}
                </div>
                <div className="mt-0.5 truncate text-sm font-bold text-[#00B386]">
                  {cashBalance !== null
                    ? `₹${cashBalance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
                    : '₹1,00,000'}
                </div>
              </div>
            </div>

            {/* NIFTY 50 & SENSEX Quick Snapshot Pills */}
            {overview && overview.indices.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {overview.indices.slice(0, 2).map((idx) => {
                  const pos = idx.change >= 0
                  const active = selectedSymbol === idx.symbol
                  return (
                    <button
                      key={idx.symbol}
                      type="button"
                      onClick={() => setSelectedSymbol(idx.symbol)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        active
                          ? 'border-[#00B386] bg-[#00B386]/10 shadow-xs'
                          : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)]/75 hover:border-[#00B386]/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[10px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                          {idx.name}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-[var(--sp-text)] font-mono-num">
                          {idx.price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold font-mono-num ${
                          pos ? 'bg-[#00B386]/15 text-[#00B386]' : 'bg-[#EB5B3C]/15 text-[#EB5B3C]'
                        }`}
                      >
                        {pos ? '+' : ''}
                        {idx.change_percent.toFixed(2)}%
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Market Breadth Bar + Live Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {stocks.length > 0 && (
                <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--sp-text-muted)]">
                  <span>
                    Breadth: <strong className="text-[#00B386]">{advancers}↑</strong> ·{' '}
                    <strong className="text-[#EB5B3C]">{decliners}↓</strong>
                  </span>
                  <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-[#EB5B3C]/25 sm:block">
                    <div
                      className="h-full rounded-full bg-[#00B386] transition-all duration-500"
                      style={{ width: `${advancePct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setAutoRefresh((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    autoRefresh
                      ? 'border-[#00B386]/40 bg-[#00B386]/10 text-[#00B386]'
                      : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
                  }`}
                >
                  <Radio className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse text-[#00B386]' : ''}`} />
                  {autoRefresh ? 'Auto-Poll' : 'Paused'}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => void loadOverview(true)}
                  disabled={loadingOverview}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--sp-text)] transition-colors hover:border-[#00B386]/40 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
                  Sync
                </motion.button>
              </div>
            </div>
          </div>

          <div className="md:col-span-7">
            <Hero3DMarketStage
              stocks={stocks}
              selectedSymbol={selectedSymbol}
              onSelectSymbol={(sym) => {
                playHudSfx('lock', true)
                setSelectedSymbol(sym)
              }}
            />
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

          {/* Sector Performance Summary (computed from actual tracked_stocks) */}
          {stocks.length > 0 && (
            <div className="atelier-panel rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold tracking-wider text-[var(--sp-text-muted)] uppercase">
                    Sector Performance
                  </span>
                  <h2 className="text-base font-bold text-[var(--sp-text)]">
                    NSE Sector Breadth (Click to Filter)
                  </h2>
                </div>
                {sectorFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setSectorFilter('All')}
                    className="text-xs font-semibold text-[#00B386] hover:underline"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {sectors
                  .filter((sec) => sec !== 'All')
                  .map((sec) => {
                    const secStocks = stocks.filter((s) => s.sector === sec)
                    const avgPct =
                      secStocks.length > 0
                        ? secStocks.reduce((acc, s) => acc + s.change_percent, 0) / secStocks.length
                        : 0
                    const pos = avgPct >= 0
                    const active = sectorFilter === sec
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSectorFilter(active ? 'All' : sec)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                          active
                            ? 'border-[#00B386] bg-[#00B386]/10'
                            : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)]/60 hover:border-[#00B386]/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[var(--sp-text)]">{sec}</div>
                          <div className="text-[10px] text-[var(--sp-text-muted)] font-mono-num">
                            {secStocks.length} stocks
                          </div>
                        </div>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold font-mono-num ${
                            pos ? 'bg-[#00B386]/15 text-[#00B386]' : 'bg-[#EB5B3C]/15 text-[#EB5B3C]'
                          }`}
                        >
                          {pos ? '+' : ''}
                          {avgPct.toFixed(2)}%
                        </span>
                      </button>
                    )
                  })}
              </div>
            </div>
          )}

          {/* Groww-Style Popular Stocks Grid + Live Search & Sector Filters */}
          {stocks.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-[var(--sp-text)]">Explore NSE Stocks</h2>
                  <span className="rounded-md bg-[var(--sp-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sp-text-muted)] font-mono-num">
                    {filteredStocks.length}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] p-0.5 text-[11px] font-semibold">
                    {(
                      [
                        { id: 'default', label: 'Popular' },
                        { id: 'gainers', label: 'Top Gainers' },
                        { id: 'losers', label: 'Top Losers' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortBy(opt.id)}
                        className={`rounded-md px-2.5 py-1 transition-colors ${
                          sortBy === opt.id
                            ? 'bg-[#00B386] text-white'
                            : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sp-text-muted)]" />
                    <input
                      type="text"
                      value={stockQuery}
                      onChange={(e) => setStockQuery(e.target.value)}
                      placeholder="Filter symbol or sector..."
                      className="w-48 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--sp-text)] placeholder-[var(--sp-text-muted)] focus:border-[#00B386] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Sector Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {sectors.map((sec) => {
                  const active = sectorFilter === sec
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSectorFilter(sec)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#00B386] bg-[#00B386] text-white'
                          : 'border-[var(--sp-border)] bg-[var(--sp-surface)] text-[var(--sp-text-secondary)] hover:border-[#00B386]/50'
                      }`}
                    >
                      {sec}
                    </button>
                  )
                })}
              </div>

              {visibleCards.length === 0 ? (
                <div className="atelier-panel rounded-2xl p-6 text-center text-xs text-[var(--sp-text-muted)]">
                  No stocks match "{stockQuery}".
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                  {visibleCards.map((s) => {
                  const active = selectedSymbol === s.symbol
                  const pos = s.change_percent >= 0
                  const shortSym = s.symbol.replace('.NS', '')
                  return (
                    <Tilt3DCard key={s.symbol} maxTilt={7}>
                      <button
                        type="button"
                        onClick={() => setSelectedSymbol(s.symbol)}
                        className={`group flex h-full w-full flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? 'border-[#00B386] bg-[var(--sp-surface)] shadow-md ring-1 ring-[#00B386]/30'
                            : 'border-[var(--sp-border)] bg-[var(--sp-surface)] shadow-sm hover:border-[#00B386]/50 hover:shadow-md'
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
                          points={s.sparkline}
                          seed={Math.round(s.price)}
                          className="h-8 w-16 shrink-0"
                        />
                      </div>
                    </button>
                    </Tilt3DCard>
                  )
                })}
                </div>
              )}

              {sortedStocks.length > 4 && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllStocks((prev) => !prev)}
                    className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] px-4 py-1.5 text-xs font-semibold text-[#00B386] transition-colors hover:border-[#00B386]/50 hover:bg-[#00B386]/10"
                  >
                    {showAllStocks
                      ? 'Show Less'
                      : `Show All ${sortedStocks.length} Groww / NSE Stocks`}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Asymmetric 12-Col Bento: Market Chart + Movers (8 cols) & Quick Desk + 3D Momentum + Sentiment (4 cols) */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-8">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.14 }}
              >
                <MarketChart
                  history={history}
                  timeframe={timeframe}
                  onTimeframeChange={setTimeframe}
                  loading={loadingChart}
                />
              </motion.div>

              {/* Gainers & Losers */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.2 }}
                className="grid grid-cols-1 gap-5 md:grid-cols-2"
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
            </div>

            <div className="space-y-5 xl:col-span-4">
              {/* Groww-Style Sticky Action & Order Card */}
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
                  <div className="flex items-center gap-1.5">
                    {!selectedSymbol.startsWith('^') && (
                      <button
                        type="button"
                        onClick={() => void handleToggleWatch(selectedSymbol)}
                        title={watchedSymbols.has(selectedSymbol) ? 'Remove from Watchlist' : 'Add to Watchlist'}
                        className={`rounded-lg border p-1.5 transition-colors ${
                          watchedSymbols.has(selectedSymbol)
                            ? 'border-amber-400/50 bg-amber-400/15 text-amber-500'
                            : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)] hover:text-amber-500'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${watchedSymbols.has(selectedSymbol) ? 'fill-amber-400' : ''}`} />
                      </button>
                    )}
                    <span className="rounded-lg bg-[#00B386]/12 px-2.5 py-1 text-xs font-bold text-[#00B386] font-mono-num">
                      NSE
                    </span>
                  </div>
                </div>

                {quoteDetail && (quoteDetail.market_cap_cr || quoteDetail.pe_ratio) && (
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2 text-[11px] font-mono-num">
                    <div>
                      <span className="text-[var(--sp-text-muted)]">Mkt Cap: </span>
                      <strong className="text-[var(--sp-text)]">
                        {quoteDetail.market_cap_cr ? `₹${(quoteDetail.market_cap_cr / 1000).toFixed(0)}K Cr` : '—'}
                      </strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[var(--sp-text-muted)]">P/E: </span>
                      <strong className="text-[var(--sp-text)]">
                        {quoteDetail.pe_ratio ? quoteDetail.pe_ratio.toFixed(1) : '—'}
                      </strong>
                    </div>
                  </div>
                )}

                {/* Desk Mode Tabs */}
                <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-1">
                  <button
                    type="button"
                    onClick={() => setDeskTab('research')}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      deskTab === 'research'
                        ? 'bg-[var(--sp-surface)] text-[#00B386] shadow-xs'
                        : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                    }`}
                  >
                    AI Research
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeskTab('trade')
                      setTradeStatus(null)
                    }}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      deskTab === 'trade'
                        ? 'bg-[var(--sp-surface)] text-[#00B386] shadow-xs'
                        : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                    }`}
                  >
                    Order Ticket
                  </button>
                </div>

                {deskTab === 'research' ? (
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
                          onClick={() => onNavigate('signals')}
                          className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] py-2 text-xs font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386]/40 hover:text-[#00B386]"
                        >
                          Signals
                        </button>
                      </div>
                    )}

                    {/* On-Demand ML Prediction Summary */}
                    <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[var(--sp-text)]">
                          15D ML Forecast Summary
                        </span>
                        <button
                          type="button"
                          disabled={loadingMl}
                          onClick={() => void handleLoadMlSummary()}
                          className="rounded-lg border border-[#00B386]/40 bg-[#00B386]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00B386] hover:bg-[#00B386]/20 disabled:opacity-50"
                        >
                          {loadingMl ? 'Running...' : mlSummary ? 'Refresh' : 'Load RF'}
                        </button>
                      </div>
                      {mlError && (
                        <p className="mt-1.5 text-[10px] text-[#EB5B3C]">{mlError}</p>
                      )}
                      {mlSummary ? (
                        <div className="mt-2 space-y-1 text-[11px] font-mono-num">
                          <div className="flex items-center justify-between">
                            <span className="text-[var(--sp-text-muted)]">15D Target</span>
                            <span className="font-bold text-[var(--sp-text)]">
                              ₹{mlSummary.predicted_end_price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}{' '}
                              <span
                                className={
                                  mlSummary.expected_change_percent >= 0 ? 'text-[#00B386]' : 'text-[#EB5B3C]'
                                }
                              >
                                ({mlSummary.expected_change_percent >= 0 ? '+' : ''}
                                {mlSummary.expected_change_percent.toFixed(2)}%)
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-[var(--sp-text-muted)]">
                            <span>MAPE: {mlSummary.metrics.mape.toFixed(2)}%</span>
                            <span>RMSE: {mlSummary.metrics.rmse.toFixed(1)}</span>
                          </div>
                          <p className="pt-1 font-sans text-[9px] leading-snug text-[var(--sp-text-muted)]">
                            Statistical estimate only; not guaranteed future price.
                          </p>
                        </div>
                      ) : (
                        !mlError && (
                          <p className="mt-1 text-[10px] text-[var(--sp-text-muted)]">
                            Click Load RF to compute chronological Random Forest projection &amp; error metrics.
                          </p>
                        )
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setOrderSide('BUY')}
                        className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                          orderSide === 'BUY'
                            ? 'bg-[#00B386] text-white'
                            : 'border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
                        }`}
                      >
                        BUY
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrderSide('SELL')}
                        className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                          orderSide === 'SELL'
                            ? 'bg-rose-600 text-white'
                            : 'border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
                        }`}
                      >
                        SELL
                      </button>
                    </div>

                    {/* Invest by Amount (₹) vs Shares (Qty) */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--sp-text-muted)]">
                        Order By
                      </span>
                      <div className="flex rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-0.5 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setOrderMode('amount')}
                          className={`rounded-md px-2.5 py-0.5 transition-colors ${
                            orderMode === 'amount'
                              ? 'bg-[#00B386] text-white'
                              : 'text-[var(--sp-text-muted)]'
                          }`}
                        >
                          Amount (₹)
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderMode('shares')}
                          className={`rounded-md px-2.5 py-0.5 transition-colors ${
                            orderMode === 'shares'
                              ? 'bg-[#00B386] text-white'
                              : 'text-[var(--sp-text-muted)]'
                          }`}
                        >
                          Shares
                        </button>
                      </div>
                    </div>

                    {orderMode === 'amount' ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2">
                          <span className="text-sm font-bold text-[var(--sp-text-muted)]">₹</span>
                          <input
                            type="number"
                            min={100}
                            step={1}
                            value={investAmount}
                            onChange={(e) => setInvestAmount(e.target.value)}
                            aria-label="Investment amount in INR"
                            className="w-full bg-transparent text-right text-sm font-bold text-[var(--sp-text)] font-mono-num focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {(['5000', '10000', '25000', '50000'] as const).map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setInvestAmount(amt)}
                              className={`rounded-lg border py-1 text-[10px] font-semibold font-mono-num transition-colors ${
                                investAmount === amt
                                  ? 'border-[#00B386] bg-[#00B386]/12 text-[#00B386]'
                                  : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-secondary)] hover:border-[#00B386]/40'
                              }`}
                            >
                              ₹{Number(amt) / 1000}K
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-medium text-[var(--sp-text-muted)]">Qty</label>
                        <input
                          type="number"
                          min={1}
                          value={orderQty}
                          onChange={(e) => setOrderQty(e.target.value)}
                          className="w-24 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-1.5 text-right text-sm font-semibold text-[var(--sp-text)] font-mono-num focus:border-[#00B386] focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="space-y-1 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2 text-[11px] font-mono-num">
                      <div className="flex justify-between">
                        <span className="text-[var(--sp-text-muted)]">Shares ({effectiveOrderQty})</span>
                        <span className="font-semibold text-[var(--sp-text)]">
                          ₹{(effectiveOrderQty * activeStockPrice).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      {cashBalance !== null && (
                        <div className="flex justify-between">
                          <span className="text-[var(--sp-text-muted)]">Available Cash</span>
                          <span className="font-semibold text-[#00B386]">
                            ₹{cashBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      )}
                    </div>

                    {confirmingOrder && user ? (
                      <div className="space-y-2 rounded-xl border border-amber-400/50 bg-amber-400/10 p-3">
                        <div className="text-[11px] font-bold text-[var(--sp-text)]">
                          Confirm Virtual {orderSide} · {effectiveOrderQty} ×{' '}
                          {selectedSymbol.replace('.NS', '')}
                        </div>
                        <div className="text-[10px] text-[var(--sp-text-muted)]">
                          Est. ₹{(effectiveOrderQty * activeStockPrice).toLocaleString('en-IN', { maximumFractionDigits: 2 })} · Simulated paper order (no real money)
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={submittingTrade}
                            onClick={() => void handlePlacePaperOrder()}
                            className={`rounded-lg py-1.5 text-xs font-bold text-white ${
                              orderSide === 'BUY' ? 'bg-[#00B386] hover:bg-[#009973]' : 'bg-rose-600 hover:bg-rose-700'
                            }`}
                          >
                            {submittingTrade ? 'Executing...' : `Confirm ${orderSide}`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingOrder(false)}
                            className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] py-1.5 text-xs font-semibold text-[var(--sp-text-secondary)]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={submittingTrade || effectiveOrderQty < 1}
                        onClick={() => {
                          if (!user) {
                            onOpenAuth?.()
                            return
                          }
                          setTradeStatus(null)
                          setConfirmingOrder(true)
                        }}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-50 ${
                          orderSide === 'BUY'
                            ? 'bg-[#00B386] hover:bg-[#009973]'
                            : 'bg-rose-600 hover:bg-rose-700'
                        }`}
                      >
                        {user
                          ? orderSide === 'BUY'
                            ? `Invest ₹${(effectiveOrderQty * activeStockPrice).toLocaleString('en-IN', { maximumFractionDigits: 0 })} (${effectiveOrderQty} sh)`
                            : `Sell ${effectiveOrderQty} Shares`
                          : `Sign In to Invest`}
                      </button>
                    )}

                    {tradeStatus && (
                      <div
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                          tradeStatus.ok
                            ? 'bg-[#00B386]/12 text-[#00B386]'
                            : 'bg-rose-500/12 text-rose-500'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{tradeStatus.msg}</span>
                      </div>
                    )}

                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('virtual')}
                        className="w-full text-center text-[11px] font-semibold text-[#00B386] hover:underline"
                      >
                        Open Full Virtual Trading Desk →
                      </button>
                    )}
                  </div>
                )}
              </div>

              <Market3DWidget
                stocks={filteredStocks.length > 0 ? filteredStocks : stocks}
                selectedSymbol={selectedSymbol}
                onSelectSymbol={setSelectedSymbol}
              />

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.2 }}
                className="atelier-panel flex flex-col justify-between rounded-2xl p-5"
              >
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold tracking-widest text-[var(--sp-text-muted)] uppercase">
                      NIFTY 50 Breadth
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-[var(--sp-text)]">Market Sentiment Ring</h2>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('heatmap')}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[#00B386] transition-colors hover:border-[#00B386]/40"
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
                        stroke="rgba(235,91,60,0.24)"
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
                        className="text-xl font-bold text-[var(--sp-text)]"
                      />
                      <span className="text-[10px] tracking-wider text-[var(--sp-text-muted)] uppercase">
                        Advancing
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-[var(--sp-text-muted)]">Gainers</div>
                      <div className="text-lg font-bold text-[#00B386] font-mono-num">
                        ▲ {advancers}
                      </div>
                    </div>
                    <div>
                      <div className="text-[var(--sp-text-muted)]">Decliners</div>
                      <div className="text-lg font-bold text-[#EB5B3C] font-mono-num">
                        ▼ {decliners}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick AI Desk Jump Card */}
              {onNavigate && (
                <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[var(--sp-text)]">Run Quant Forecast</div>
                      <div className="text-[11px] text-[var(--sp-text-muted)]">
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

          {/* Portfolio Summary, Watchlist & Recent Activity */}
          {user && virtualSummary ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Portfolio Summary */}
              <div className="atelier-panel rounded-2xl p-5">
                <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-3">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-[#00B386] uppercase">
                      Virtual Paper Portfolio
                    </span>
                    <h3 className="text-base font-bold text-[var(--sp-text)]">Account Summary</h3>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('virtual')}
                      className="text-xs font-semibold text-[#00B386] hover:underline"
                    >
                      Virtual Desk →
                    </button>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-mono-num">
                  <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3">
                    <div className="text-[10px] text-[var(--sp-text-muted)]">Total Equity</div>
                    <div className="mt-1 text-sm font-bold text-[var(--sp-text)]">
                      ₹{virtualSummary.total_equity.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3">
                    <div className="text-[10px] text-[var(--sp-text-muted)]">Available Cash</div>
                    <div className="mt-1 text-sm font-bold text-[#00B386]">
                      ₹{virtualSummary.cash_balance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3">
                    <div className="text-[10px] text-[var(--sp-text-muted)]">Net P&amp;L</div>
                    <div
                      className={`mt-1 text-sm font-bold ${
                        virtualSummary.total_pnl >= 0 ? 'text-[#00B386]' : 'text-[#EB5B3C]'
                      }`}
                    >
                      {virtualSummary.total_pnl >= 0 ? '+' : ''}₹
                      {virtualSummary.total_pnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-3">
                    <div className="text-[10px] text-[var(--sp-text-muted)]">Open Positions</div>
                    <div className="mt-1 text-sm font-bold text-[var(--sp-text)]">
                      {virtualSummary.holdings.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Saved Watchlist */}
              <div className="atelier-panel rounded-2xl p-5">
                <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-3">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-[#00B386] uppercase">
                      Saved Watchlist
                    </span>
                    <h3 className="text-base font-bold text-[var(--sp-text)]">
                      Tracked Stocks ({watchlistItems.length})
                    </h3>
                  </div>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('watchlist')}
                      className="text-xs font-semibold text-[#00B386] hover:underline"
                    >
                      Manage Alerts →
                    </button>
                  )}
                </div>
                {watchlistItems.length === 0 ? (
                  <p className="mt-4 text-xs leading-relaxed text-[var(--sp-text-muted)]">
                    Click the Star icon in Quick Desk to track your favorite NSE stocks here.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {watchlistItems.slice(0, 4).map((w) => {
                      const pos = w.change_percent >= 0
                      return (
                        <button
                          key={w.symbol}
                          type="button"
                          onClick={() => setSelectedSymbol(w.symbol)}
                          className="flex w-full items-center justify-between rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2 text-xs font-mono-num transition-colors hover:border-[#00B386]/50"
                        >
                          <span className="font-bold text-[var(--sp-text)]">
                            {w.symbol.replace('.NS', '')}
                          </span>
                          <div className="flex items-center gap-2.5">
                            <span className="text-[var(--sp-text-secondary)]">
                              ₹{w.price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                            </span>
                            <span className={pos ? 'font-semibold text-[#00B386]' : 'font-semibold text-[#EB5B3C]'}>
                              {pos ? '+' : ''}
                              {w.change_percent.toFixed(2)}%
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Recent Activity */}
              <div className="atelier-panel rounded-2xl p-5">
                <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-3">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-[#00B386] uppercase">
                      Paper Execution Log
                    </span>
                    <h3 className="text-base font-bold text-[var(--sp-text)]">Recent Activity</h3>
                  </div>
                  <Activity className="h-4 w-4 text-[#00B386]" />
                </div>
                {virtualSummary.transactions.length === 0 ? (
                  <p className="mt-4 text-xs leading-relaxed text-[var(--sp-text-muted)]">
                    No virtual trades executed yet. Use Order Ticket in Quick Desk to place your first simulated order.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {virtualSummary.transactions.slice(0, 4).map((tx) => {
                      const isBuy = tx.side === 'BUY'
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => setSelectedSymbol(tx.symbol)}
                          className="flex w-full items-center justify-between rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2 text-left text-xs transition-colors hover:border-[#00B386]/40"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                isBuy ? 'bg-[#00B386]/15 text-[#00B386]' : 'bg-[#EB5B3C]/15 text-[#EB5B3C]'
                              }`}
                            >
                              {tx.side}
                            </span>
                            <div>
                              <div className="font-bold text-[var(--sp-text)]">
                                {tx.symbol.replace('.NS', '')}
                              </div>
                              <div className="text-[10px] text-[var(--sp-text-muted)] font-mono-num">
                                {tx.quantity} sh · ₹{tx.price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-mono-num">
                            <div className="font-semibold text-[var(--sp-text)]">
                              ₹{tx.total_amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="atelier-panel flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00B386]/12 text-[#00B386]">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--sp-text)]">
                    Virtual Paper Portfolio, Watchlist &amp; Activity Log
                  </h3>
                  <p className="text-xs text-[var(--sp-text-muted)]">
                    Sign in or launch the isolated Demo Investor sandbox to track virtual positions, watchlist alerts, and recent paper trades.
                  </p>
                </div>
              </div>
              {onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="shrink-0 rounded-xl bg-[#00B386] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#009973]"
                >
                  Sign In / Demo Sandbox
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
