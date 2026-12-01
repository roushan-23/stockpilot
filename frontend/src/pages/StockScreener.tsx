import { Filter } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { runStockScreener } from '../services/api'
import type { ScreenerResponse } from '../types/phase6'

export function StockScreener() {
  const [sector, setSector] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [maxPe, setMaxPe] = useState('')
  const [performance, setPerformance] = useState('all')
  const [data, setData] = useState<ScreenerResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchScreener = useCallback(async () => {
    setLoading(true)
    try {
      const res = await runStockScreener({
        sector,
        min_price: minPrice,
        max_price: maxPrice,
        max_pe: maxPe,
        performance,
      })
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [sector, minPrice, maxPrice, maxPe, performance])

  useEffect(() => {
    void fetchScreener()
  }, [fetchScreener])

  const handleFilter = (e: FormEvent) => {
    e.preventDefault()
    void fetchScreener()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">Stock Screener</h1>
        <p className="text-sm text-slate-400">
          Filter NSE stocks by sector, price range, P/E ratio, and daily performance.
        </p>
      </div>

      <form
        onSubmit={handleFilter}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-[#111827] p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Sector</label>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white"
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
          <label className="mb-1 block text-[11px] text-slate-400">Min Price (₹)</label>
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="0"
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Max Price (₹)</label>
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="10000"
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Max P/E Ratio</label>
          <input
            type="number"
            min="0"
            value={maxPe}
            onChange={(e) => setMaxPe(e.target.value)}
            placeholder="e.g. 30"
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Performance</label>
          <select
            value={performance}
            onChange={(e) => setPerformance(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white"
          >
            <option value="all">All</option>
            <option value="gainers">Gainers Only</option>
            <option value="losers">Losers Only</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Filter className="h-4 w-4" />
            Apply
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Matching Companies ({data?.count ?? 0})</h2>
          {data?.is_demo_data && (
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
              DEMO DATA
            </span>
          )}
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">Screening NSE stocks...</p>
        ) : !data || data.stocks.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">No stocks match your current filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                  <th className="pb-2.5">Symbol</th>
                  <th className="pb-2.5">Sector</th>
                  <th className="pb-2.5 text-right">Price (₹)</th>
                  <th className="pb-2.5 text-right">Change</th>
                  <th className="pb-2.5 text-right">Market Cap (Cr)</th>
                  <th className="pb-2.5 text-right">P/E</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.stocks.map((s) => (
                  <tr key={s.symbol} className="hover:bg-slate-800/40">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{s.symbol.replace('.NS', '')}</div>
                      <div className="text-xs text-slate-400">{s.name}</div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-300">{s.sector}</td>
                    <td className="py-3 text-right font-mono-num">₹{s.price.toFixed(2)}</td>
                    <td
                      className={`py-3 text-right font-semibold font-mono-num ${
                        s.change_percent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {s.change_percent >= 0 ? '+' : ''}
                      {s.change_percent.toFixed(2)}%
                    </td>
                    <td className="py-3 text-right font-mono-num">
                      {s.market_cap_cr ? `₹${s.market_cap_cr.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="py-3 text-right font-mono-num">{s.pe_ratio ? s.pe_ratio.toFixed(1) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
