import { motion } from 'framer-motion'
import { Bookmark, ChevronLeft, ChevronRight, Filter, RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { runStockScreener } from '../services/api'
import type { ScreenerResponse } from '../types/phase6'

interface SavedPreset {
  name: string
  q: string
  sector: string
  minPrice: string
  maxPrice: string
  minMcap: string
  maxPe: string
  performance: string
  sortBy: string
  sortDir: string
}

const PRESETS_KEY = 'stockpilot_screener_presets'

export function StockScreener() {
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minMcap, setMinMcap] = useState('')
  const [maxPe, setMaxPe] = useState('')
  const [performance, setPerformance] = useState('all')
  const [sortBy, setSortBy] = useState('symbol')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const [presets, setPresets] = useState<SavedPreset[]>(() => {
    try {
      const raw = localStorage.getItem(PRESETS_KEY)
      return raw ? (JSON.parse(raw) as SavedPreset[]) : []
    } catch {
      return []
    }
  })

  const [data, setData] = useState<ScreenerResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchScreener = useCallback(
    async (targetPage = page) => {
      setLoading(true)
      try {
        const res = await runStockScreener({
          q: q.trim() || undefined,
          sector,
          min_price: minPrice,
          max_price: maxPrice,
          min_market_cap_cr: minMcap,
          max_pe: maxPe,
          performance,
          sort_by: sortBy,
          sort_dir: sortDir,
          page: targetPage,
          page_size: pageSize,
        })
        setData(res)
      } finally {
        setLoading(false)
      }
    },
    [q, sector, minPrice, maxPrice, minMcap, maxPe, performance, sortBy, sortDir, page],
  )

  useEffect(() => {
    void fetchScreener(page)
  }, [fetchScreener, page])

  const handleFilter = (e: FormEvent) => {
    e.preventDefault()
    setPage(1)
    void fetchScreener(1)
  }

  const handleReset = () => {
    setQ('')
    setSector('all')
    setMinPrice('')
    setMaxPrice('')
    setMinMcap('')
    setMaxPe('')
    setPerformance('all')
    setSortBy('symbol')
    setSortDir('asc')
    setPage(1)
  }

  const handleSavePreset = () => {
    const label = `${sector === 'all' ? 'All' : sector}${maxPe ? ` P/E≤${maxPe}` : ''}${
      performance !== 'all' ? ` ${performance}` : ''
    }`
    const next: SavedPreset = {
      name: label,
      q,
      sector,
      minPrice,
      maxPrice,
      minMcap,
      maxPe,
      performance,
      sortBy,
      sortDir,
    }
    const updated = [next, ...presets.filter((p) => p.name !== label)].slice(0, 5)
    setPresets(updated)
    localStorage.setItem(PRESETS_KEY, JSON.stringify(updated))
  }

  const applyPreset = (p: SavedPreset) => {
    setQ(p.q)
    setSector(p.sector)
    setMinPrice(p.minPrice)
    setMaxPrice(p.maxPrice)
    setMinMcap(p.minMcap)
    setMaxPe(p.maxPe)
    setPerformance(p.performance)
    setSortBy(p.sortBy)
    setSortDir(p.sortDir)
    setPage(1)
  }

  const totalPages = data?.total_pages ?? 1
  const totalCount = data?.total_count ?? data?.count ?? 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00B386] uppercase">
            Equity Discovery
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sp-text)]">
            Stock <span className="font-editorial font-normal italic text-[#00B386]">Screener</span>
          </h1>
          <p className="text-xs text-[var(--sp-text-muted)]">
            Search, filter, sort, and save presets across tracked NSE equities.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSavePreset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386]/40 hover:text-[#00B386]"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Save Preset
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-[var(--sp-text-muted)]">Saved Presets:</span>
          {presets.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => applyPreset(p)}
              className="rounded-full border border-[var(--sp-border)] bg-[var(--sp-surface)] px-3 py-1 text-xs font-medium text-[var(--sp-text-secondary)] hover:border-[#00B386]/50 hover:text-[#00B386]"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={handleFilter}
        className="atelier-panel grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8"
      >
        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[var(--sp-text-muted)]" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder="Symbol / Name"
              className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] py-2 pr-2.5 pl-8 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Sector</label>
          <select
            value={sector}
            onChange={(e) => {
              setSector(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-2 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
          >
            <option value="all">All Sectors</option>
            {(data?.sectors ?? ['Banking', 'Energy', 'FMCG', 'Financials', 'IT', 'Infrastructure', 'Telecom']).map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ),
            )}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Min Price (₹)</label>
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="0"
            className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-2 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Max Price (₹)</label>
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="15000"
            className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-2 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Min Mcap (Cr)</label>
          <input
            type="number"
            min="0"
            value={minMcap}
            onChange={(e) => setMinMcap(e.target.value)}
            placeholder="e.g. 100000"
            className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-2 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Max P/E</label>
          <input
            type="number"
            min="0"
            value={maxPe}
            onChange={(e) => setMaxPe(e.target.value)}
            placeholder="e.g. 30"
            className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-2 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-[var(--sp-text-muted)]">Sort / Trend</label>
          <div className="flex gap-1">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-2 text-xs text-[var(--sp-text)] focus:border-[#00B386] focus:outline-none"
            >
              <option value="symbol">Symbol</option>
              <option value="price">Price</option>
              <option value="change_percent">% Chg</option>
              <option value="volume">Volume</option>
              <option value="market_cap_cr">Mkt Cap</option>
              <option value="pe_ratio">P/E</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 text-xs font-bold text-[var(--sp-text)]"
              title="Toggle sort direction"
            >
              {sortDir === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>

        <div className="flex items-end">
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#00B386] px-4 py-2 text-xs font-bold text-white hover:bg-[#009973]"
          >
            <Filter className="h-3.5 w-3.5" />
            Apply
          </motion.button>
        </div>
      </form>

      <div className="atelier-panel rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--sp-text)]">
            Matching Companies ({totalCount})
          </h2>
          <div className="flex items-center gap-2">
            {data?.is_demo_data && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
                DEMO DATA
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--sp-text-muted)]">Screening NSE stocks...</p>
        ) : !data || data.stocks.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--sp-text-muted)]">
            No stocks match your current filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--sp-border)] text-[11px] font-semibold text-[var(--sp-text-muted)] uppercase">
                    <th className="pb-2.5">Symbol</th>
                    <th className="pb-2.5">Sector</th>
                    <th className="pb-2.5 text-right">Price (₹)</th>
                    <th className="pb-2.5 text-right">Change</th>
                    <th className="pb-2.5 text-right">Volume</th>
                    <th className="pb-2.5 text-right">Market Cap (Cr)</th>
                    <th className="pb-2.5 text-right">P/E</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sp-border)]">
                  {data.stocks.map((s) => (
                    <tr key={s.symbol} className="hover:bg-[var(--sp-surface-hover)]">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[var(--sp-text)]">{s.symbol.replace('.NS', '')}</div>
                        <div className="text-xs text-[var(--sp-text-muted)]">{s.name}</div>
                      </td>
                      <td className="py-3 pr-3 text-xs text-[var(--sp-text-secondary)]">{s.sector}</td>
                      <td className="py-3 text-right font-mono-num text-[var(--sp-text)]">
                        ₹{s.price.toFixed(2)}
                      </td>
                      <td
                        className={`py-3 text-right font-semibold font-mono-num ${
                          s.change_percent >= 0 ? 'text-[#00B386]' : 'text-[#EB5B3C]'
                        }`}
                      >
                        {s.change_percent >= 0 ? '+' : ''}
                        {s.change_percent.toFixed(2)}%
                      </td>
                      <td className="py-3 text-right text-xs font-mono-num text-[var(--sp-text-muted)]">
                        {s.volume.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 text-right font-mono-num text-[var(--sp-text)]">
                        {s.market_cap_cr ? `₹${s.market_cap_cr.toLocaleString('en-IN')}` : 'Unavailable'}
                      </td>
                      <td className="py-3 text-right font-mono-num text-[var(--sp-text)]">
                        {s.pe_ratio ? s.pe_ratio.toFixed(1) : 'Unavailable'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-[var(--sp-border)] pt-3 text-xs">
                <span className="text-[var(--sp-text-muted)] font-mono-num">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-1 font-semibold text-[var(--sp-text)] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-1 font-semibold text-[var(--sp-text)] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
