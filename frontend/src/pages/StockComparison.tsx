import { AlertTriangle, GitCompare } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { compareStocks } from '../services/api'
import type { StockComparisonResponse } from '../types/phase5'

const ALL_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']
const LINE_COLORS = ['#10B981', '#38BDF8', '#F59E0B', '#A855F7', '#F43F5E']

export function StockComparison() {
  const [selected, setSelected] = useState<string[]>(['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS'])
  const [data, setData] = useState<StockComparisonResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadComparison = useCallback(async (syms: string[]) => {
    if (syms.length < 2) return
    setLoading(true)
    setError(null)
    try {
      const res = await compareStocks(syms)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compare stocks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadComparison(selected)
  }, [selected, loadComparison])

  const toggleSymbol = (sym: string) => {
    setSelected((prev) => {
      if (prev.includes(sym)) {
        return prev.length > 2 ? prev.filter((s) => s !== sym) : prev
      }
      return prev.length < 5 ? [...prev, sym] : prev
    })
  }

  const chartData =
    data?.normalized_series.map((pt) => ({
      date: pt.date,
      ...pt.values,
    })) ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">Stock Comparison</h1>
        <p className="text-sm text-slate-400">
          Compare 2 to 5 NSE stocks on Market Cap, P/E Ratio, Revenue, Net Profit, and 1Y normalized performance.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#111827] p-4">
        <span className="mr-2 text-xs font-medium text-slate-400">Select 2–5 stocks:</span>
        {ALL_SYMBOLS.map((sym) => {
          const active = selected.includes(sym)
          return (
            <button
              key={sym}
              type="button"
              onClick={() => toggleSymbol(sym)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-500'
              }`}
            >
              {sym.replace('.NS', '')}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="flex h-72 items-center justify-center rounded-xl border border-slate-800 bg-[#111827]">
          <GitCompare className="h-7 w-7 animate-pulse text-emerald-400" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
          <p className="mt-2 text-sm text-rose-200">{error}</p>
        </div>
      ) : (
        data && (
          <>
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Normalized 1-Year Performance (Base = 100)
                  </h2>
                  <p className="text-xs text-slate-400">Relative growth comparison across selected equities</p>
                </div>
                {data.is_demo_data && (
                  <span className="rounded bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                    INCLUDES DEMO FUNDAMENTALS
                  </span>
                )}
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748B" fontSize={11} minTickGap={26} />
                    <YAxis domain={['auto', 'auto']} stroke="#64748B" fontSize={11} width={50} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                    {data.symbols.map((sym, idx) => (
                      <Line
                        key={sym}
                        type="monotone"
                        dataKey={sym}
                        name={sym.replace('.NS', '')}
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
              <h2 className="mb-4 text-sm font-semibold text-white">Fundamental &amp; Return Comparison</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                      <th className="pb-2.5">Company</th>
                      <th className="pb-2.5">Sector</th>
                      <th className="pb-2.5 text-right">Price (₹)</th>
                      <th className="pb-2.5 text-right">Market Cap (Cr)</th>
                      <th className="pb-2.5 text-right">P/E Ratio</th>
                      <th className="pb-2.5 text-right">Revenue (Cr)</th>
                      <th className="pb-2.5 text-right">Net Profit (Cr)</th>
                      <th className="pb-2.5 text-right">1Y Return</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {data.stocks.map((stk) => {
                      const pos = stk.return_1y_percent >= 0
                      return (
                        <tr key={stk.symbol} className="hover:bg-slate-800/40">
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-white">{stk.symbol.replace('.NS', '')}</div>
                            <div className="max-w-[160px] truncate text-xs text-slate-400">{stk.name}</div>
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-300">{stk.sector}</td>
                          <td className="py-3 text-right font-mono-num">₹{stk.current_price.toFixed(2)}</td>
                          <td className="py-3 text-right font-mono-num">
                            {stk.market_cap_cr ? `₹${stk.market_cap_cr.toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="py-3 text-right font-mono-num">
                            {stk.pe_ratio ? stk.pe_ratio.toFixed(2) : '—'}
                          </td>
                          <td className="py-3 text-right font-mono-num">
                            {stk.revenue_cr ? `₹${stk.revenue_cr.toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td className="py-3 text-right font-mono-num">
                            {stk.net_profit_cr ? `₹${stk.net_profit_cr.toLocaleString('en-IN')}` : '—'}
                          </td>
                          <td
                            className={`py-3 text-right font-semibold font-mono-num ${
                              pos ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {pos ? '+' : ''}
                            {stk.return_1y_percent.toFixed(2)}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
