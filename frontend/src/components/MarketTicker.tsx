import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getMarketOverview } from '../services/api'

interface TickerQuote {
  label: string
  symbol: string
  price: number
  change_percent: number
}

interface MarketTickerProps {
  onSelectSymbol?: (symbol: string) => void
}

export function MarketTicker({ onSelectSymbol }: MarketTickerProps) {
  const [quotes, setQuotes] = useState<TickerQuote[]>([])

  useEffect(() => {
    void getMarketOverview(false)
      .then((res) => {
        const items: TickerQuote[] = [
          ...res.indices.map((i) => ({
            label: i.name,
            symbol: i.symbol,
            price: i.price,
            change_percent: i.change_percent,
          })),
          ...res.tracked_stocks.slice(0, 12).map((s) => ({
            label: s.symbol.replace('.NS', ''),
            symbol: s.symbol,
            price: s.price,
            change_percent: s.change_percent,
          })),
        ]
        setQuotes(items)
      })
      .catch(() => {
        // Silent fail so ticker never blocks main UI
      })
  }, [])

  if (quotes.length === 0) return null

  const doubled = [...quotes, ...quotes]

  return (
    <div className="relative overflow-hidden border-b border-[var(--sp-border)] bg-[var(--sp-surface)] py-1.5">
      <div className="animate-ticker flex items-center gap-4 px-4">
        {doubled.map((q, idx) => {
          const pos = q.change_percent >= 0
          return (
            <button
              key={`${q.symbol}-${idx}`}
              type="button"
              onClick={() => onSelectSymbol?.(q.symbol)}
              className="flex shrink-0 items-center gap-2 rounded-md px-2 py-0.5 text-[11px] font-mono-num transition-colors hover:bg-[var(--sp-surface-hover)]"
              title={`Inspect ${q.label}`}
            >
              <span className="font-semibold text-[var(--sp-text)]">{q.label}</span>
              <span className="text-[var(--sp-text-secondary)]">
                ₹{q.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  pos ? 'text-[#00B386]' : 'text-[#EB5B3C]'
                }`}
              >
                {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {pos ? '+' : ''}
                {q.change_percent.toFixed(2)}%
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
