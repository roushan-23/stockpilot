import { motion } from 'framer-motion'

export interface ComparisonStockRow {
  symbol: string
  name?: string
  sector?: string
  current_price: number
  market_cap_cr?: number | null
  pe_ratio?: number | null
  revenue_cr?: number | null
  net_profit_cr?: number | null
  return_1y_percent: number
}

export function StockComparisonCard({ stocks }: { stocks: ComparisonStockRow[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/10 bg-[#0A1322] p-3.5 lg:col-span-2"
    >
      <div className="mb-2 text-[10px] font-semibold tracking-wider text-[#38BDF8] uppercase">
        Multi-Company Comparison Matrix
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[11px]">
          <thead>
            <tr className="border-b border-white/10 text-[10px] text-slate-400 uppercase">
              <th className="pb-1.5">Symbol</th>
              <th className="pb-1.5 text-right">Price</th>
              <th className="pb-1.5 text-right">Mkt Cap (Cr)</th>
              <th className="pb-1.5 text-right">P/E</th>
              <th className="pb-1.5 text-right">1Y Return</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {stocks.map((s) => (
              <tr key={s.symbol}>
                <td className="py-1.5 font-bold text-white">{s.symbol.replace('.NS', '')}</td>
                <td className="py-1.5 text-right font-mono-num text-slate-200">₹{s.current_price.toFixed(2)}</td>
                <td className="py-1.5 text-right font-mono-num text-slate-300">
                  {s.market_cap_cr ? `₹${s.market_cap_cr.toLocaleString('en-IN')}` : '—'}
                </td>
                <td className="py-1.5 text-right font-mono-num text-slate-300">
                  {s.pe_ratio ? s.pe_ratio.toFixed(1) : '—'}
                </td>
                <td
                  className={`py-1.5 text-right font-bold font-mono-num ${
                    s.return_1y_percent >= 0 ? 'text-[#38BDF8]' : 'text-rose-400'
                  }`}
                >
                  {s.return_1y_percent >= 0 ? '+' : ''}
                  {s.return_1y_percent.toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}
