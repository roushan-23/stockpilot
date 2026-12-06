import { motion } from 'framer-motion'
import { Activity, AlertTriangle, Search, SlidersHorizontal } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getTechnicalSignals } from '../services/api'
import type { TechnicalAnalysisResponse } from '../types/analysis'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

function signalBadgeClass(signal: 'BUY' | 'SELL' | 'HOLD'): string {
  if (signal === 'BUY') return 'bg-[#00B386]/15 text-[#00B386] ring-1 ring-[#00B386]/40'
  if (signal === 'SELL') return 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/40'
  return 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/40'
}

export function TechnicalSignals({ initialSymbol = 'RELIANCE.NS' }: { initialSymbol?: string } = {}) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [symbolInput, setSymbolInput] = useState(safeInit)
  const [activeSymbol, setActiveSymbol] = useState(safeInit)
  const [rsiPeriod, setRsiPeriod] = useState(14)
  const [smaShort, setSmaShort] = useState(20)
  const [smaLong, setSmaLong] = useState(50)
  const [bbPeriod, setBbPeriod] = useState(20)
  const [data, setData] = useState<TechnicalAnalysisResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSignals = useCallback(
    async (sym: string) => {
      setLoading(true)
      setError(null)
      try {
        const res = await getTechnicalSignals(sym, {
          rsi_period: rsiPeriod,
          sma_short: smaShort,
          sma_long: smaLong,
          bb_period: bbPeriod,
        })
        setData(res)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to compute technical signals.')
      } finally {
        setLoading(false)
      }
    },
    [rsiPeriod, smaShort, smaLong, bbPeriod],
  )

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
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sp-text)]">
            Technical <span className="font-editorial font-normal italic text-[#00B386]">Analysis</span>
          </h1>
          <p className="text-xs text-[var(--sp-text-muted)]">
            Configurable RSI, MACD, Moving Averages, Bollinger Bands, ATR, Stochastic, OBV, VWAP &amp; Support/Resistance.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-[var(--sp-text-muted)]" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. TCS.NS"
              className="w-56 rounded-full border border-[var(--sp-border)] bg-[var(--sp-surface)] py-2 pr-3.5 pl-9 text-sm text-[var(--sp-text)] placeholder-[var(--sp-text-muted)] focus:border-[#00B386] focus:outline-none"
            />
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-[#00B386] px-5 py-2 text-sm font-bold text-white hover:bg-[#009973]"
          >
            Analyze
          </motion.button>
        </form>
      </div>

      {/* Quick Symbols & Configurable Indicator Periods */}
      <div className="atelier-panel flex flex-col justify-between gap-3 rounded-2xl p-3.5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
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
                  ? 'bg-[#00B386] text-white'
                  : 'bg-[var(--sp-surface-muted)] text-[var(--sp-text-secondary)] hover:text-[var(--sp-text)]'
              }`}
            >
              {sym.replace('.NS', '')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--sp-text-muted)]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00B386]" />
            Periods:
          </span>
          <label className="flex items-center gap-1 text-[11px] text-[var(--sp-text-muted)]">
            RSI
            <input
              type="number"
              min={5}
              max={50}
              value={rsiPeriod}
              onChange={(e) => setRsiPeriod(Math.max(5, Math.min(50, Number(e.target.value) || 14)))}
              className="w-14 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1 text-center font-mono-num text-[var(--sp-text)]"
            />
          </label>
          <label className="flex items-center gap-1 text-[11px] text-[var(--sp-text-muted)]">
            SMA
            <input
              type="number"
              min={5}
              max={60}
              value={smaShort}
              onChange={(e) => setSmaShort(Math.max(5, Math.min(60, Number(e.target.value) || 20)))}
              className="w-14 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1 text-center font-mono-num text-[var(--sp-text)]"
            />
            /
            <input
              type="number"
              min={15}
              max={200}
              value={smaLong}
              onChange={(e) => setSmaLong(Math.max(15, Math.min(200, Number(e.target.value) || 50)))}
              className="w-14 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1 text-center font-mono-num text-[var(--sp-text)]"
            />
          </label>
          <label className="flex items-center gap-1 text-[11px] text-[var(--sp-text-muted)]">
            BB
            <input
              type="number"
              min={10}
              max={60}
              value={bbPeriod}
              onChange={(e) => setBbPeriod(Math.max(10, Math.min(60, Number(e.target.value) || 20)))}
              className="w-14 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1 text-center font-mono-num text-[var(--sp-text)]"
            />
          </label>
        </div>
      </div>

      {loading ? (
        <div className="atelier-panel flex h-64 items-center justify-center rounded-2xl">
          <Activity className="h-7 w-7 animate-pulse text-[#00B386]" />
        </div>
      ) : error ? (
        <div className="atelier-panel rounded-2xl border-rose-500/30 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-[#EB5B3C]" />
          <p className="mt-2 text-sm text-[#EB5B3C]">{error}</p>
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-[var(--sp-text-muted)]">Overall Analytical Signal</span>
                <div className="mt-2 flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-3.5 py-1 text-sm font-bold ${signalBadgeClass(
                      data.overall_signal,
                    )}`}
                  >
                    {data.overall_signal}
                  </span>
                  <span className="text-xs text-[var(--sp-text-muted)] font-mono-num">
                    {data.confidence_percent}% conf.
                  </span>
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-[var(--sp-text-muted)]">RSI ({rsiPeriod}) &amp; MACD</span>
                <div className="mt-2 text-lg font-bold text-[var(--sp-text)] font-mono-num">
                  {data.rsi_14.toFixed(2)} <span className="text-xs text-[var(--sp-text-muted)]">/ {data.macd}</span>
                </div>
                <span className="mt-1 block text-[11px] text-[var(--sp-text-muted)] font-mono-num">
                  Signal: {data.macd_signal} · Hist: {data.macd_histogram}
                </span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-[var(--sp-text-muted)]">
                  SMA-{smaShort} / SMA-{smaLong}
                </span>
                <div className="mt-2 text-lg font-bold text-[var(--sp-text)] font-mono-num">
                  ₹{data.sma_20.toLocaleString('en-IN')} / ₹{data.sma_50.toLocaleString('en-IN')}
                </div>
                <span className="mt-1 block text-[11px] text-[var(--sp-text-muted)] font-mono-num">
                  VWAP(20D): {data.vwap ? `₹${data.vwap.toLocaleString('en-IN')}` : 'Unavailable'}
                </span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-[var(--sp-text-muted)]">ATR ({14}) &amp; Stoch (%K/%D)</span>
                <div className="mt-2 text-lg font-bold text-[var(--sp-text)] font-mono-num">
                  {data.atr_14 !== null && data.atr_14 !== undefined ? `₹${data.atr_14}` : '—'}{' '}
                  <span className="text-xs text-[var(--sp-text-muted)]">
                    · {data.stochastic_k ?? '—'}% / {data.stochastic_d ?? '—'}%
                  </span>
                </div>
                <span className="mt-1 block text-[11px] text-[var(--sp-text-muted)] font-mono-num">
                  S: ₹{data.support_level?.toLocaleString('en-IN') ?? '—'} · R: ₹
                  {data.resistance_level?.toLocaleString('en-IN') ?? '—'}
                </span>
              </div>
            </div>

            {/* Interactive Price + SMA + Bollinger Bands + Support/Resistance Chart */}
            {data.chart_series && data.chart_series.length > 0 && (
              <div className="atelier-panel rounded-2xl p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--sp-text)]">
                      Price Overlay: SMA ({smaShort}/{smaLong}) &amp; Bollinger Bands ({bbPeriod})
                    </h2>
                    <p className="text-[11px] text-[var(--sp-text-muted)]">
                      {data.is_demo_data ? 'DEMO DATA' : data.data_source} · OBV:{' '}
                      {data.obv !== null && data.obv !== undefined ? data.obv.toLocaleString('en-IN') : '—'}
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.chart_series}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={24} />
                      <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} width={64} />
                      <Tooltip />
                      {data.support_level && (
                        <ReferenceLine
                          y={data.support_level}
                          stroke="#00B386"
                          strokeDasharray="4 4"
                          label={{ value: 'Support', position: 'insideBottomLeft', fontSize: 10 }}
                        />
                      )}
                      {data.resistance_level && (
                        <ReferenceLine
                          y={data.resistance_level}
                          stroke="#EB5B3C"
                          strokeDasharray="4 4"
                          label={{ value: 'Resistance', position: 'insideTopLeft', fontSize: 10 }}
                        />
                      )}
                      <Line type="monotone" dataKey="bb_upper" name="BB Upper" stroke="#94a3b8" dot={false} strokeDasharray="3 3" />
                      <Line type="monotone" dataKey="bb_lower" name="BB Lower" stroke="#94a3b8" dot={false} strokeDasharray="3 3" />
                      <Line type="monotone" dataKey="sma_short" name={`SMA-${smaShort}`} stroke="#2563EB" dot={false} strokeWidth={1.5} />
                      <Line type="monotone" dataKey="sma_long" name={`SMA-${smaLong}`} stroke="#F59E0B" dot={false} strokeWidth={1.5} />
                      <Line type="monotone" dataKey="close" name="Close" stroke="#00B386" dot={false} strokeWidth={2.2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="atelier-panel rounded-2xl p-5">
              <h2 className="mb-4 text-sm font-bold text-[var(--sp-text)]">Explainable Indicator Breakdown</h2>
              <div className="space-y-3">
                {data.indicators.map((ind, idx) => (
                  <motion.div
                    key={ind.indicator}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-semibold text-[var(--sp-text)]">{ind.indicator}</span>
                        <span className="rounded-full bg-[var(--sp-surface)] px-2.5 py-0.5 text-xs text-[var(--sp-text-secondary)] font-mono-num">
                          {ind.value}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--sp-text-muted)]">{ind.explanation}</p>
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

              <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-600">
                {data.disclaimer}
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
