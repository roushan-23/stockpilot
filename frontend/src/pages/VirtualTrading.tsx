import { motion } from 'framer-motion'
import { Gamepad2, Lock, RotateCcw, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AnimatedNumber } from '../components/AnimatedNumber'
import {
  getMarketOverview,
  getStockQuote,
  getVirtualLeaderboard,
  getVirtualSummary,
  resetVirtualAccount,
  submitVirtualTrade,
} from '../services/api'
import type { UserProfile } from '../types/analysis'
import type { LeaderboardEntry, VirtualSummaryResponse } from '../types/phase4'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

interface VirtualTradingProps {
  user: UserProfile | null
  onOpenAuth: () => void
  initialSymbol?: string
}

export function VirtualTrading({ user, onOpenAuth, initialSymbol = 'RELIANCE.NS' }: VirtualTradingProps) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [summary, setSummary] = useState<VirtualSummaryResponse | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [symbol, setSymbol] = useState(safeInit)
  const [availableSymbols, setAvailableSymbols] = useState<string[]>(QUICK_SYMBOLS)
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY')
  const [orderMode, setOrderMode] = useState<'amount' | 'shares'>('amount')
  const [investAmount, setInvestAmount] = useState('10000')
  const [quantity, setQuantity] = useState('5')
  const [livePrice, setLivePrice] = useState<number>(0)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void getMarketOverview(false)
      .then((ov) => {
        if (ov.tracked_stocks.length > 0) {
          setAvailableSymbols(ov.tracked_stocks.map((s) => s.symbol))
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    void getStockQuote(symbol)
      .then((q) => setLivePrice(q.price))
      .catch(() => setLivePrice(0))
  }, [symbol])

  const effectiveQty =
    orderMode === 'amount'
      ? livePrice > 0
        ? Math.floor((parseFloat(investAmount) || 0) / livePrice)
        : 0
      : Math.max(0, Number(quantity) || 0)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const lb = await getVirtualLeaderboard()
      setLeaderboard(lb)
      if (user) {
        const sum = await getVirtualSummary()
        setSummary(sum)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load virtual trading data.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleTrade = async (e: FormEvent) => {
    e.preventDefault()
    const qty = effectiveQty
    if (!symbol.trim() || qty <= 0) {
      setError('Enter an amount at least equal to 1 share price.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const updated = await submitVirtualTrade(symbol.trim().toUpperCase(), side, qty)
      setSummary(updated)
      const lb = await getVirtualLeaderboard()
      setLeaderboard(lb)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order execution failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetWallet = async () => {
    setResetting(true)
    setError(null)
    try {
      const updated = await resetVirtualAccount()
      setSummary(updated)
      const lb = await getVirtualLeaderboard()
      setLeaderboard(lb)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset virtual account.')
    } finally {
      setResetting(false)
    }
  }

  const isPositive = (summary?.total_pnl ?? 0) >= 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00B386] uppercase">
            Paper Execution Desk
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Virtual <span className="font-editorial font-normal italic text-[#00B386]">Trading</span>
          </h1>
          <p className="text-xs text-slate-400">
            Practice NSE execution with ₹1,00,000 virtual capital and compete on the leaderboard.
          </p>
        </div>

        {user && summary && (
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleResetWallet()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--sp-text-secondary)] transition-colors hover:border-rose-500/40 hover:text-rose-500 disabled:opacity-50"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
            {resetting ? 'Resetting...' : 'Reset ₹1,00,000 Capital'}
          </button>
        )}
      </div>

      {!user ? (
        <div className="atelier-panel rounded-2xl p-8 text-center">
          <Lock className="mx-auto h-7 w-7 text-[#00B386]" />
          <h2 className="mt-3 text-base font-bold text-white">Sign in to Start Paper Trading</h2>
          <p className="mt-1 text-xs text-slate-400">
            New accounts receive ₹1,00,000 virtual starting capital automatically.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onOpenAuth}
            className="mt-4 rounded-full bg-[#00B386] px-6 py-2 text-sm font-bold text-white hover:bg-[#00C493]"
          >
            Sign In / Register
          </motion.button>
        </div>
      ) : loading && !summary ? (
        <div className="atelier-panel flex h-40 items-center justify-center rounded-2xl">
          <Gamepad2 className="h-7 w-7 animate-pulse text-[#00B386]" />
        </div>
      ) : (
        summary && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Virtual Cash Balance</span>
                <div className="mt-2 text-xl font-bold text-white">
                  <AnimatedNumber value={summary.cash_balance} prefix="₹" />
                </div>
              </div>
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Holdings Value</span>
                <div className="mt-2 text-xl font-bold text-white">
                  <AnimatedNumber value={summary.holdings_value} prefix="₹" />
                </div>
              </div>
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Total Virtual Equity</span>
                <div className="mt-2 text-xl font-bold text-[#00B386]">
                  <AnimatedNumber value={summary.total_equity} prefix="₹" />
                </div>
              </div>
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Net P&amp;L (vs ₹1,00,000)</span>
                <div
                  className={`mt-2 text-xl font-bold font-mono-num ${
                    isPositive ? 'text-[#00B386]' : 'text-rose-400'
                  }`}
                >
                  {isPositive ? '+' : ''}₹{summary.total_pnl.toFixed(2)} ({isPositive ? '+' : ''}
                  {summary.total_pnl_percent.toFixed(2)}%)
                </div>
              </div>
            </div>

            <form
              onSubmit={handleTrade}
              className="atelier-panel grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">Symbol</label>
                <select
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0D0E12] px-3 py-2 text-sm text-white focus:border-[#00B386] focus:outline-none"
                >
                  {availableSymbols.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('.NS', '')} ({s})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">Side</label>
                <div className="grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-[#0D0E12] p-1">
                  <button
                    type="button"
                    onClick={() => setSide('BUY')}
                    className={`rounded-full py-1 text-xs font-bold ${
                      side === 'BUY' ? 'bg-[#00B386] text-white' : 'text-slate-400'
                    }`}
                  >
                    BUY
                  </button>
                  <button
                    type="button"
                    onClick={() => setSide('SELL')}
                    className={`rounded-full py-1 text-xs font-bold ${
                      side === 'SELL' ? 'bg-rose-500 text-white' : 'text-slate-400'
                    }`}
                  >
                    SELL
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-medium text-slate-400">
                    {orderMode === 'amount' ? 'Amount (₹)' : 'Quantity'}
                  </label>
                  <div className="flex gap-1 text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setOrderMode('amount')}
                      className={`rounded px-1.5 py-0.5 ${
                        orderMode === 'amount' ? 'bg-[#00B386] text-white' : 'text-slate-400'
                      }`}
                    >
                      ₹
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderMode('shares')}
                      className={`rounded px-1.5 py-0.5 ${
                        orderMode === 'shares' ? 'bg-[#00B386] text-white' : 'text-slate-400'
                      }`}
                    >
                      Qty
                    </button>
                  </div>
                </div>
                {orderMode === 'amount' ? (
                  <div className="space-y-1.5">
                    <input
                      type="number"
                      min="100"
                      step="1"
                      value={investAmount}
                      onChange={(e) => setInvestAmount(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0D0E12] px-3 py-2 text-sm text-white font-mono-num focus:border-[#00B386] focus:outline-none"
                    />
                    <div className="flex gap-1">
                      {(['5000', '10000', '25000', '50000'] as const).map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setInvestAmount(amt)}
                          className={`flex-1 rounded border py-0.5 text-[10px] font-mono-num ${
                            investAmount === amt
                              ? 'border-[#00B386] bg-[#00B386]/15 text-[#00B386]'
                              : 'border-[var(--sp-border)] text-[var(--sp-text-muted)]'
                          }`}
                        >
                          ₹{Number(amt) / 1000}K
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0D0E12] px-3 py-2 text-sm text-white focus:border-[#00B386] focus:outline-none"
                  />
                )}
              </div>

              <div className="flex flex-col justify-end gap-1">
                {livePrice > 0 && (
                  <span className="text-right text-[10px] font-mono-num text-[var(--sp-text-muted)]">
                    LTP ₹{livePrice.toLocaleString('en-IN')} · {effectiveQty} sh
                  </span>
                )}
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.96 }}
                  disabled={submitting || effectiveQty < 1}
                  className={`w-full rounded-full px-4 py-2 text-sm font-bold transition-colors disabled:opacity-50 ${
                    side === 'BUY'
                      ? 'bg-[#00B386] text-white hover:bg-[#00C493]'
                      : 'bg-rose-500 text-white hover:bg-rose-400'
                  }`}
                >
                  {submitting ? 'Executing...' : `${side} ${effectiveQty} sh`}
                </motion.button>
              </div>
            </form>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="atelier-panel rounded-2xl p-5">
                <h2 className="mb-3 text-sm font-bold text-white">Virtual Positions</h2>
                {summary.holdings.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No open virtual positions yet.</p>
                ) : (
                  <div className="space-y-2">
                    {summary.holdings.map((h) => (
                      <div
                        key={h.symbol}
                        className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0D0E12]/80 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-white">{h.symbol.replace('.NS', '')}</span>
                          <span className="ml-2 text-slate-400">
                            {h.quantity} @ ₹{h.avg_buy_price.toFixed(2)}
                          </span>
                        </div>
                        <div className="text-right font-mono-num">
                          <div className="font-semibold text-white">₹{h.current_value.toLocaleString('en-IN')}</div>
                          <div className={h.pnl >= 0 ? 'text-[#00B386]' : 'text-rose-400'}>
                            {h.pnl >= 0 ? '+' : ''}₹{h.pnl.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="atelier-panel rounded-2xl p-5">
                <h2 className="mb-3 text-sm font-bold text-white">Recent Virtual Orders</h2>
                {summary.transactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No simulated trades executed yet.</p>
                ) : (
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {summary.transactions.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0D0E12]/80 px-3.5 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              t.side === 'BUY'
                                ? 'bg-[#00B386]/15 text-[#00B386]'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {t.side}
                          </span>
                          <span className="font-semibold text-white">{t.symbol.replace('.NS', '')}</span>
                          <span className="text-slate-400">× {t.quantity}</span>
                        </div>
                        <span className="font-mono-num text-slate-200">
                          ₹{t.total_amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )
      )}

      <div className="atelier-panel rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-white">Virtual Trading Leaderboard</h2>
        </div>
        {leaderboard.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            Register an account to appear on the leaderboard.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase">
                  <th className="pb-2">Rank</th>
                  <th className="pb-2">Trader</th>
                  <th className="pb-2 text-right">Total Equity</th>
                  <th className="pb-2 text-right">Return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {leaderboard.map((row) => (
                  <tr key={`${row.rank}-${row.full_name}`}>
                    <td className="py-2.5 font-bold text-amber-400">#{row.rank}</td>
                    <td className="py-2.5 font-medium text-white">{row.full_name}</td>
                    <td className="py-2.5 text-right font-mono-num text-slate-200">
                      ₹{row.total_equity.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td
                      className={`py-2.5 text-right font-semibold font-mono-num ${
                        row.return_percent >= 0 ? 'text-[#00B386]' : 'text-rose-400'
                      }`}
                    >
                      {row.return_percent >= 0 ? '+' : ''}
                      {row.return_percent.toFixed(2)}%
                    </td>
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
