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

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${isGainers ? 'bg-emerald-400' : 'bg-rose-400'}`}
          />
          <h3 className="text-sm font-semibold text-white">{title}</h3>
        </div>
        <span className="text-xs text-slate-400">NSE · Click row to chart</span>
      </div>

      {stocks.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">No stocks in this category.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <th className="pb-2.5">Symbol</th>
                <th className="pb-2.5">Sector</th>
                <th className="pb-2.5 text-right">Price (INR)</th>
                <th className="pb-2.5 text-right">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {stocks.map((stock) => {
                const positive = stock.change_percent >= 0
                const isSelected = selectedSymbol === stock.symbol
                return (
                  <tr
                    key={stock.symbol}
                    onClick={() => onSelectSymbol(stock.symbol)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-500/10' : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-white">{stock.symbol.replace('.NS', '')}</div>
                      <div className="max-w-[160px] truncate text-xs text-slate-400">{stock.name}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                        {stock.sector}
                      </span>
                    </td>
                    <td className="py-3 text-right font-medium text-slate-100 font-mono-num">
                      ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-xs font-semibold font-mono-num ${
                          positive
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {positive ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {positive ? '+' : ''}
                        {stock.change_percent.toFixed(2)}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
