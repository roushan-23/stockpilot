import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Bot, Search, TrendingUp, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MODULES } from '../navigation/modules'
import { getMarketOverview } from '../services/api'
import type { StockMover } from '../types/market'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onSelectTab: (id: string) => void
  onSelectStock?: (symbol: string, targetTab?: string) => void
  onAskAI?: (prompt: string) => void
}

export function CommandPalette({
  open,
  onClose,
  onSelectTab,
  onSelectStock,
  onAskAI,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [stocks, setStocks] = useState<StockMover[]>([])

  useEffect(() => {
    if (!open || stocks.length > 0) return
    void getMarketOverview(false)
      .then((data) => setStocks(data.tracked_stocks ?? []))
      .catch(() => {})
  }, [open, stocks.length])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open) onClose()
      } else if (e.key === 'Escape' && open) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const q = query.trim().toLowerCase()
  const filteredModules = MODULES.filter(
    (m) =>
      m.label.toLowerCase().includes(q) ||
      m.tagline.toLowerCase().includes(q) ||
      m.hub.toLowerCase().includes(q),
  )

  const filteredStocks = q
    ? stocks
        .filter(
          (s) =>
            s.symbol.toLowerCase().includes(q) ||
            s.name.toLowerCase().includes(q) ||
            s.sector.toLowerCase().includes(q),
        )
        .slice(0, 6)
    : stocks.slice(0, 4)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="atelier-panel w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--sp-border)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[#00B386]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search NSE stocks (INFY, TCS, HDFC...) or jump to a tool..."
                className="flex-1 bg-transparent text-sm text-[var(--sp-text)] placeholder-[var(--sp-text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-1 text-[var(--sp-text-muted)] hover:bg-[var(--sp-surface-hover)] hover:text-[var(--sp-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 space-y-3 overflow-y-auto p-3">
              {/* Stock Results */}
              {filteredStocks.length > 0 && (
                <div>
                  <div className="mb-1 px-2 text-[10px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                    Stocks ({q ? 'Matches' : 'Popular on NSE'})
                  </div>
                  <div className="space-y-1">
                    {filteredStocks.map((s) => {
                      const pos = s.change_percent >= 0
                      return (
                        <div
                          key={s.symbol}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-[var(--sp-surface-hover)]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectStock?.(s.symbol, 'dashboard')
                              setQuery('')
                              onClose()
                            }}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#00B386]/12 text-xs font-bold text-[#00B386]">
                              {s.symbol.replace('.NS', '').slice(0, 2)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[var(--sp-text)]">
                                  {s.symbol.replace('.NS', '')}
                                </span>
                                <span className="truncate text-xs text-[var(--sp-text-muted)]">
                                  {s.name}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono-num text-[var(--sp-text-secondary)]">
                                ₹{s.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                                <span className={pos ? 'text-[#00B386]' : 'text-[#EB5B3C]'}>
                                  ({pos ? '+' : ''}
                                  {s.change_percent.toFixed(2)}%)
                                </span>
                              </div>
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectStock?.(s.symbol, 'prediction')
                                setQuery('')
                                onClose()
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386] hover:text-[#00B386]"
                            >
                              <TrendingUp className="h-3 w-3" />
                              Forecast
                            </button>
                            {onAskAI && (
                              <button
                                type="button"
                                onClick={() => {
                                  onAskAI(`Analyze ${s.symbol} for the next 30 days.`)
                                  setQuery('')
                                  onClose()
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#00B386] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#009973]"
                              >
                                <Bot className="h-3 w-3" />
                                Ask AI
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Module Results */}
              <div>
                <div className="mb-1 px-2 text-[10px] font-bold tracking-wider text-[var(--sp-text-muted)] uppercase">
                  Modules
                </div>
                {filteredModules.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--sp-text-muted)]">
                    No matching modules found.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {filteredModules.map((mod) => {
                      const Icon = mod.icon
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => {
                            onSelectTab(mod.id)
                            setQuery('')
                            onClose()
                          }}
                          className="group flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#00B386]/10"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[#00B386]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-[var(--sp-text)] group-hover:text-[#00B386]">
                                {mod.label}
                              </div>
                              <div className="text-xs text-[var(--sp-text-muted)]">{mod.tagline}</div>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[var(--sp-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[#00B386]" />
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
