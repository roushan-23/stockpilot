import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { StockMover } from '../types/market'

interface MoversTableProps {
  title: string
  stocks: StockMover[]
  selectedSymbol: string
  onSelectSymbol: (symbol: string) => void
  variant: 'gainers' | 'losers'
}

export function MoversTable({
  title,
  stocks,
  selectedSymbol,
  onSelectSymbol,
  variant,
}: MoversTableProps) {
  const isGainers = variant === 'gainers'
  const maxAbs = Math.max(1, ...stocks.map((s) => Math.abs(s.change_percent)))

  return (
    <div className="atelier-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--sp-border)] pb-3">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${isGainers ? 'bg-[#00B386]' : 'bg-[#EB5B3C]'}`} />
          <h3 className="text-sm font-bold text-[var(--sp-text)]">{title}</h3>
        </div>
        <span className="text-[11px] font-medium text-[var(--sp-text-muted)]">Click row to plot</span>
      </div>

      {stocks.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--sp-text-muted)]">No stocks in this category.</div>
      ) : (
        <div className="space-y-2">
          {stocks.map((stock) => {
            const positive = stock.change_percent >= 0
            const isSelected = selectedSymbol === stock.symbol
            const barWidth = Math.min(100, (Math.abs(stock.change_percent) / maxAbs) * 100)

            return (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => onSelectSymbol(stock.symbol)}
                className={`relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#00B386] bg-[#00B386]/10 ring-1 ring-[#00B386]/20'
                    : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)]/60 hover:border-[#00B386]/40 hover:bg-[var(--sp-surface-hover)]'
                }`}
              >
                <div
                  className={`pointer-events-none absolute inset-y-0 left-0 opacity-12 transition-all duration-500 ${
                    positive ? 'bg-[#00B386]' : 'bg-[#EB5B3C]'
                  }`}
                  style={{ width: `${barWidth}%` }}
                />

                <div className="relative z-10 min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--sp-text)]">{stock.symbol.replace('.NS', '')}</span>
                    <span className="rounded bg-[var(--sp-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--sp-text-muted)]">
                      {stock.sector}
                    </span>
                  </div>
                  <div className="max-w-[180px] truncate text-[11px] text-[var(--sp-text-muted)]">{stock.name}</div>
                </div>

                <div className="relative z-10 flex items-center gap-3">
                  <span className="text-xs font-semibold text-[var(--sp-text)] font-mono-num">
                    ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] font-bold font-mono-num ${
                      positive ? 'bg-[#00B386]/15 text-[#00B386]' : 'bg-[#EB5B3C]/15 text-[#EB5B3C]'
                    }`}
                  >
                    {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {positive ? '+' : ''}
                    {stock.change_percent.toFixed(2)}%
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
