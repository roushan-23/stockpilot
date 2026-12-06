import { motion } from 'framer-motion'
import { AlertTriangle, BookOpen, CheckCircle2, HelpCircle, Search } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { getStockFundamentals } from '../services/api'
import type { FundamentalAnalysisResponse } from '../types/analysis'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

export function FundamentalAnalysis({ initialSymbol = 'RELIANCE.NS' }: { initialSymbol?: string } = {}) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [symbolInput, setSymbolInput] = useState(safeInit)
  const [activeSymbol, setActiveSymbol] = useState(safeInit)
  const [data, setData] = useState<FundamentalAnalysisResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadFundamentals = useCallback(async (sym: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getStockFundamentals(sym)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch fundamental data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadFundamentals(activeSymbol)
  }, [activeSymbol, loadFundamentals])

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
            Equity Valuation &amp; Financials
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sp-text)]">
            Fundamental <span className="font-editorial font-normal italic text-[#00B386]">Research</span>
          </h1>
          <p className="text-xs text-[var(--sp-text-muted)]">
            Valuation ratios, profitability, and balance-sheet metrics retrieved from Yahoo Finance without fabricated figures.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-[var(--sp-text-muted)]" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. INFY.NS"
              className="w-56 rounded-full border border-[var(--sp-border)] bg-[var(--sp-surface)] py-2 pr-3.5 pl-9 text-sm text-[var(--sp-text)] placeholder-[var(--sp-text-muted)] focus:border-[#00B386] focus:outline-none"
            />
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-[#00B386] px-5 py-2 text-sm font-bold text-white hover:bg-[#009973]"
          >
            Inspect
          </motion.button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => {
              setSymbolInput(sym)
              setActiveSymbol(sym)
            }}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              activeSymbol === sym
                ? 'border-[#00B386] bg-[#00B386] text-white'
                : 'border-[var(--sp-border)] bg-[var(--sp-surface)] text-[var(--sp-text-secondary)] hover:border-[#00B386]/40'
            }`}
          >
            {sym.replace('.NS', '')}
          </button>
        ))}
      </div>

      {error && (
        <div className="atelier-panel flex items-center gap-2 rounded-2xl border-rose-500/30 p-4 text-sm text-[#EB5B3C]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="atelier-panel h-72 animate-pulse rounded-2xl" />
      ) : (
        data && (
          <>
            <div className="atelier-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold text-[var(--sp-text)]">{data.name}</span>
                  <span className="rounded-md bg-[var(--sp-surface-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--sp-text-muted)] font-mono-num">
                    {data.symbol}
                  </span>
                  {data.sector && (
                    <span className="rounded-md bg-[#00B386]/12 px-2 py-0.5 text-xs font-semibold text-[#00B386]">
                      {data.sector}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--sp-text-muted)]">
                  <span>Source: {data.data_source}</span>
                  {data.reporting_period && <span>· {data.reporting_period}</span>}
                  <span>· Unavailable metrics: {data.unavailable_count}</span>
                </div>
              </div>

              {data.current_price !== null && (
                <div className="text-left sm:text-right">
                  <div className="text-[11px] text-[var(--sp-text-muted)]">Last Retrieved Price</div>
                  <div className="text-2xl font-bold text-[var(--sp-text)] font-mono-num">
                    ₹{data.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.metrics.map((m) => (
                <div
                  key={m.key}
                  className="atelier-panel flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--sp-text-muted)]">{m.label}</span>
                      {m.available ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#00B386]" />
                      ) : (
                        <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[var(--sp-text-muted)]" />
                      )}
                    </div>
                    <div
                      className={`mt-2 text-lg font-bold font-mono-num ${
                        m.available ? 'text-[var(--sp-text)]' : 'text-[var(--sp-text-muted)]'
                      }`}
                    >
                      {m.formatted_value}
                    </div>
                  </div>
                  <p className="mt-2 border-t border-[var(--sp-border)] pt-2 text-[11px] leading-relaxed text-[var(--sp-text-muted)]">
                    {m.explanation}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-4 py-3 text-xs text-[var(--sp-text-muted)]">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#00B386]" />
              <span>{data.disclaimer}</span>
            </div>
          </>
        )
      )}
    </div>
  )
}
