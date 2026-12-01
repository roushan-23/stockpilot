import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { IndexQuote } from '../types/market'

interface IndexCardProps {
  index: IndexQuote
  selected: boolean
  onSelect: (symbol: string) => void
  delayMs?: number
}

export function IndexCard({ index, selected, onSelect, delayMs = 0 }: IndexCardProps) {
  const isPositive = index.change >= 0
  const low = index.day_low ?? index.price
  const high = index.day_high ?? index.price
  const range = high - low
  const rangePct = range > 0 ? Math.min(100, Math.max(0, ((index.price - low) / range) * 100)) : 50

  return (
    <button
      type="button"
      onClick={() => onSelect(index.symbol)}
      style={{ animationDelay: `${delayMs}ms` }}
      className={`fintech-card animate-fade-up w-full rounded-xl border p-4 text-left ${
        selected
          ? 'border-emerald-500/60 bg-[#131E32] shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/30'
          : 'border-slate-800/90 bg-[#111827] hover:border-slate-700 hover:bg-[#131C2E]'
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {index.exchange}
          </span>
          <h3 className="text-sm font-semibold text-white">{index.name}</h3>
        </div>
        <span
          className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-xs font-semibold font-mono-num transition-transform duration-200 ${
            isPositive
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'bg-rose-500/15 text-rose-400'
          }`}
        >
          {isPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {isPositive ? '+' : ''}
          {index.change_percent.toFixed(2)}%
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <span className="text-xl font-bold text-white font-mono-num">
          {index.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span
          className={`text-xs font-medium font-mono-num ${
            isPositive ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {isPositive ? '+' : ''}
          {index.change.toFixed(2)}
        </span>
      </div>

      {index.day_low !== null && index.day_high !== null && (
        <div className="mt-3 border-t border-slate-800/70 pt-2.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isPositive ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${rangePct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 font-mono-num">
            <span>L: {index.day_low.toLocaleString('en-IN')}</span>
            <span>H: {index.day_high.toLocaleString('en-IN')}</span>
          </div>
        </div>
      )}
    </button>
  )
}
