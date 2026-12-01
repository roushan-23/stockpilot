import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getMarketOverview } from '../services/api'

interface TickerQuote {
  symbol: string
  price: number
  change_percent: number
}

export function MarketTicker() {
  const [quotes, setQuotes] = useState<TickerQuote[]>([])

  useEffect(() => {
    void getMarketOverview(false)
      .then((res) => {
        const items: TickerQuote[] = [
          ...res.indices.map((i) => ({
            symbol: i.name,
            price: i.price,
            change_percent: i.change_percent,
          })),
          ...res.tracked_stocks.slice(0, 12).map((s) => ({
            symbol: s.symbol.replace('.NS', ''),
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
    <div className="relative overflow-hidden border-b border-slate-800/80 bg-[#090E1A] py-1.5">
      <div className="animate-ticker flex items-center gap-6 px-4">
        {doubled.map((q, idx) => {
          const pos = q.change_percent >= 0
          return (
            <div
              key={`${q.symbol}-${idx}`}
              className="flex shrink-0 items-center gap-2 text-[11px] font-mono-num"
            >
              <span className="font-semibold text-slate-300">{q.symbol}</span>
              <span className="text-slate-100">
                ₹{q.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  pos ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {pos ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {pos ? '+' : ''}
                {q.change_percent.toFixed(2)}%
              </span>
              <span className="ml-3 text-slate-700">|</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
