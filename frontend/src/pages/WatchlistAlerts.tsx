import { motion } from 'framer-motion'
import { Bell, BookmarkPlus, Lock, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  addToWatchlist,
  createAlert,
  deleteAlert,
  getAlerts,
  getWatchlist,
  removeFromWatchlist,
} from '../services/api'
import type { UserProfile } from '../types/analysis'
import type { AlertView, WatchlistItemView } from '../types/phase6'

interface WatchlistAlertsProps {
  user: UserProfile | null
  onOpenAuth: () => void
}

export function WatchlistAlerts({ user, onOpenAuth }: WatchlistAlertsProps) {
  const [watchlist, setWatchlist] = useState<WatchlistItemView[]>([])
  const [alerts, setAlerts] = useState<AlertView[]>([])
  const [watchSymbol, setWatchSymbol] = useState('RELIANCE.NS')
  const [alertSymbol, setAlertSymbol] = useState('TCS.NS')
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE')
  const [targetPrice, setTargetPrice] = useState('4200')
  const [error, setError] = useState<string | null>(null)

  const loadAll = useCallback(async () => {
    if (!user) return
    try {
      const [wl, al] = await Promise.all([getWatchlist(), getAlerts()])
      setWatchlist(wl)
      setAlerts(al)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load watchlist and alerts.')
    }
  }, [user])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  if (!user) {
    return (
      <div className="atelier-panel mx-auto mt-12 max-w-md rounded-2xl p-8 text-center">
        <Lock className="mx-auto h-8 w-8 text-[#38BDF8]" />
        <h2 className="mt-4 text-lg font-bold text-white">Sign in for Watchlist &amp; Alerts</h2>
        <p className="mt-2 text-sm text-slate-400">
          Save favorite NSE/BSE stocks and configure price trigger alerts.
        </p>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onOpenAuth}
          className="mt-6 rounded-full bg-[#38BDF8] px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#7DD3FC]"
        >
          Sign In / Register
        </motion.button>
      </div>
    )
  }

  const handleAddWatch = async (e: FormEvent) => {
    e.preventDefault()
    if (!watchSymbol.trim()) return
    setError(null)
    try {
      setWatchlist(await addToWatchlist(watchSymbol.trim().toUpperCase()))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add to watchlist.')
    }
  }

  const handleCreateAlert = async (e: FormEvent) => {
    e.preventDefault()
    const price = Number(targetPrice)
    if (!alertSymbol.trim() || price <= 0) return
    setError(null)
    try {
      setAlerts(await createAlert(alertSymbol.trim().toUpperCase(), condition, price))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create alert.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-semibold tracking-widest text-[#38BDF8] uppercase">
          Trigger Monitors
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          Watchlist &amp; <span className="font-editorial font-normal italic text-[#38BDF8]">Alerts</span>
        </h1>
        <p className="text-xs text-slate-400">Monitor favorite stocks and trigger alerts on target prices.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="atelier-panel rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-bold text-white">Saved Watchlist</h2>
          <form onSubmit={handleAddWatch} className="mb-4 flex gap-2">
            <input
              type="text"
              value={watchSymbol}
              onChange={(e) => setWatchSymbol(e.target.value)}
              placeholder="e.g. RELIANCE.NS"
              className="flex-1 rounded-full border border-white/10 bg-[#070B14] px-4 py-2 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-[#7DD3FC]"
            >
              <BookmarkPlus className="h-4 w-4" />
              Save
            </motion.button>
          </form>

          {watchlist.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">Your watchlist is empty.</p>
          ) : (
            <div className="space-y-2">
              {watchlist.map((w) => (
                <div
                  key={w.symbol}
                  className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#070B14]/80 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{w.symbol.replace('.NS', '')}</div>
                    <div className="text-slate-400">{w.name}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right font-mono-num">
                      <div className="font-semibold text-white">₹{w.price.toFixed(2)}</div>
                      <div className={w.change_percent >= 0 ? 'text-[#38BDF8]' : 'text-rose-400'}>
                        {w.change_percent >= 0 ? '+' : ''}
                        {w.change_percent.toFixed(2)}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeFromWatchlist(w.symbol).then(setWatchlist)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="atelier-panel rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-bold text-white">Price Alerts</h2>
          <form onSubmit={handleCreateAlert} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={alertSymbol}
              onChange={(e) => setAlertSymbol(e.target.value)}
              placeholder="TCS.NS"
              className="rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
            />
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as 'ABOVE' | 'BELOW')}
              className="rounded-xl border border-white/10 bg-[#070B14] px-2.5 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="ABOVE">ABOVE</option>
              <option value="BELOW">BELOW</option>
            </select>
            <input
              type="number"
              min="1"
              step="any"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B14] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              className="inline-flex items-center justify-center gap-1 rounded-full bg-[#38BDF8] px-3 py-2 text-xs font-bold text-slate-950 hover:bg-[#7DD3FC]"
            >
              <Bell className="h-3.5 w-3.5" />
              Set Alert
            </motion.button>
          </form>

          {alerts.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">No active price alerts.</p>
          ) : (
            <div className="space-y-2">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#070B14]/80 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{a.symbol.replace('.NS', '')}</span>{' '}
                    <span className="text-slate-400">
                      {a.condition} ₹{a.target_price.toFixed(2)}
                    </span>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      LTP: ₹{a.current_price.toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        a.is_triggered
                          ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                          : 'bg-white/[0.08] text-slate-300'
                      }`}
                    >
                      {a.is_triggered ? 'TRIGGERED' : 'ACTIVE'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void deleteAlert(a.id).then(setAlerts)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
