import { Briefcase, Lock, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { addPortfolioHolding, getPortfolioSummary, removePortfolioHolding } from '../services/api'
import type { UserProfile } from '../types/analysis'
import type { PortfolioSummaryResponse } from '../types/phase4'

const ALLOC_COLORS = ['#10B981', '#38BDF8', '#F59E0B', '#A855F7', '#F43F5E', '#14B8A6']

interface PortfolioManagerProps {
  user: UserProfile | null
  onOpenAuth: () => void
}

export function PortfolioManager({ user, onOpenAuth }: PortfolioManagerProps) {
  const [data, setData] = useState<PortfolioSummaryResponse | null>(null)
  const [symbol, setSymbol] = useState('RELIANCE.NS')
  const [quantity, setQuantity] = useState('10')
  const [buyPrice, setBuyPrice] = useState('1300')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadPortfolio = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const res = await getPortfolioSummary()
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load portfolio.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadPortfolio()
  }, [loadPortfolio])

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    const qty = Number(quantity)
    const price = Number(buyPrice)
    if (!symbol.trim() || qty <= 0 || price <= 0) return

    setSubmitting(true)
    setError(null)
    try {
      const updated = await addPortfolioHolding(symbol.trim().toUpperCase(), qty, price)
      setData(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add holding.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemove = async (sym: string) => {
    setError(null)
    try {
      const updated = await removePortfolioHolding(sym)
      setData(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove holding.')
    }
  }

  if (!user) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-xl border border-slate-800 bg-[#111827] p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-white">Sign in to Manage Your Portfolio</h2>
        <p className="mt-2 text-sm text-slate-400">
          Your portfolio holdings, P&amp;L, and allocation charts are private to your account.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-6 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          Sign In / Register
        </button>
      </div>
    )
  }

  const isPositive = (data?.total_pnl ?? 0) >= 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">Portfolio Manager</h1>
        <p className="text-sm text-slate-400">
          Track your NSE/BSE holdings, cost basis, live P&amp;L, and asset allocation.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-[#111827] p-4 sm:grid-cols-4"
      >
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">Stock Symbol</label>
          <input
            type="text"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="RELIANCE.NS"
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">Quantity</label>
          <input
            type="number"
            min="0.01"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-medium text-slate-400">Buy Price (₹)</label>
          <input
            type="number"
            min="0.01"
            step="any"
            value={buyPrice}
            onChange={(e) => setBuyPrice(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {submitting ? 'Adding...' : 'Add Holding'}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-slate-800 bg-[#111827]">
          <Briefcase className="h-7 w-7 animate-pulse text-emerald-400" />
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Total Invested</span>
                <div className="mt-2 text-xl font-bold text-white font-mono-num">
                  ₹{data.total_invested.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Current Portfolio Value</span>
                <div className="mt-2 text-xl font-bold text-white font-mono-num">
                  ₹{data.current_value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Total Profit &amp; Loss</span>
                <div
                  className={`mt-2 text-xl font-bold font-mono-num ${
                    isPositive ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isPositive ? '+' : ''}₹{data.total_pnl.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (
                  {isPositive ? '+' : ''}
                  {data.total_pnl_percent.toFixed(2)}%)
                </div>
              </div>
            </div>

            {data.holdings.length > 0 && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
                  <h2 className="mb-3 text-sm font-semibold text-white">Portfolio Allocation</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.holdings}
                          dataKey="current_value"
                          nameKey="symbol"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={88}
                          paddingAngle={3}
                        >
                          {data.holdings.map((_, idx) => (
                            <Cell key={idx} fill={ALLOC_COLORS[idx % ALLOC_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#334155',
                            borderRadius: '0.5rem',
                            fontSize: '12px',
                          }}
                          formatter={(v: number) => `₹${Number(v).toLocaleString('en-IN')}`}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
                  <h2 className="mb-3 text-sm font-semibold text-white">1-Month Portfolio Value</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.performance_history}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                        <XAxis dataKey="date" stroke="#64748B" fontSize={10} minTickGap={22} />
                        <YAxis domain={['auto', 'auto']} stroke="#64748B" fontSize={10} width={64} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#334155',
                            borderRadius: '0.5rem',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="portfolio_value"
                          name="Value (INR)"
                          stroke="#10B981"
                          fill="#10B981"
                          fillOpacity={0.2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
              <h2 className="mb-4 text-sm font-semibold text-white">Holdings</h2>
              {data.holdings.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No holdings yet. Add your first NSE/BSE stock above.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                        <th className="pb-2.5">Symbol</th>
                        <th className="pb-2.5 text-right">Qty</th>
                        <th className="pb-2.5 text-right">Avg Buy</th>
                        <th className="pb-2.5 text-right">LTP</th>
                        <th className="pb-2.5 text-right">Value</th>
                        <th className="pb-2.5 text-right">P&amp;L</th>
                        <th className="pb-2.5 text-right">Alloc</th>
                        <th className="pb-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {data.holdings.map((h) => {
                        const pos = h.pnl >= 0
                        return (
                          <tr key={h.symbol} className="hover:bg-slate-800/40">
                            <td className="py-3 font-semibold text-white">{h.symbol.replace('.NS', '')}</td>
                            <td className="py-3 text-right font-mono-num">{h.quantity}</td>
                            <td className="py-3 text-right font-mono-num">₹{h.avg_buy_price.toFixed(2)}</td>
                            <td className="py-3 text-right font-mono-num">₹{h.current_price.toFixed(2)}</td>
                            <td className="py-3 text-right font-mono-num">
                              ₹{h.current_value.toLocaleString('en-IN')}
                            </td>
                            <td
                              className={`py-3 text-right font-semibold font-mono-num ${
                                pos ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {pos ? '+' : ''}₹{h.pnl.toFixed(2)} ({pos ? '+' : ''}
                              {h.pnl_percent.toFixed(2)}%)
                            </td>
                            <td className="py-3 text-right font-mono-num text-slate-300">
                              {h.allocation_percent.toFixed(1)}%
                            </td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() => void handleRemove(h.symbol)}
                                className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                                title="Remove holding"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  )
}
