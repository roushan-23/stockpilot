import { motion } from 'framer-motion'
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
        <span className="text-[11px] font-semibold tracking-widest text-[#38BDF8] uppercase">
          Equity Discovery
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Stock <span className="font-editorial font-normal italic text-[#38BDF8]">Screener</span>
        </h1>
        <p className="text-xs text-slate-400">
          Filter NIFTY 50 stocks by sector, price range, P/E ratio, and daily momentum.
        </p>
      </div>

      <form
        onSubmit={handleFilter}
        className="atelier-panel grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Sector</label>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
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
            className="w-full rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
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
            className="w-full rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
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
            className="w-full rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-slate-400">Performance</label>
          <select
            value={performance}
            onChange={(e) => setPerformance(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
          >
            <option value="all">All</option>
            <option value="gainers">Gainers Only</option>
            <option value="losers">Losers Only</option>
          </select>
        </div>

        <div className="flex items-end">
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#38BDF8] px-4 py-2 text-sm font-bold text-slate-950 hover:bg-[#7DD3FC]"
          >
            <Filter className="h-4 w-4" />
            Apply
          </motion.button>
        </div>
      </form>

      <div className="atelier-panel rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Matching Companies ({data?.count ?? 0})</h2>
          {data?.is_demo_data && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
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
                <tr className="border-b border-white/10 text-[11px] font-semibold text-slate-400 uppercase">
                  <th className="pb-2.5">Symbol</th>
                  <th className="pb-2.5">Sector</th>
                  <th className="pb-2.5 text-right">Price (₹)</th>
                  <th className="pb-2.5 text-right">Change</th>
                  <th className="pb-2.5 text-right">Market Cap (Cr)</th>
                  <th className="pb-2.5 text-right">P/E</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {data.stocks.map((s) => (
                  <tr key={s.symbol} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{s.symbol.replace('.NS', '')}</div>
                      <div className="text-xs text-slate-400">{s.name}</div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-slate-300">{s.sector}</td>
                    <td className="py-3 text-right font-mono-num">₹{s.price.toFixed(2)}</td>
                    <td
                      className={`py-3 text-right font-semibold font-mono-num ${
                        s.change_percent >= 0 ? 'text-[#38BDF8]' : 'text-rose-400'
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
