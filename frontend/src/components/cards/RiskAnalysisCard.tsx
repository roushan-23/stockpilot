import { motion } from 'framer-motion'

export interface RiskCardData {
  symbol: string
  name: string
  risk_category: 'Low' | 'Medium' | 'High'
  volatility_pct: number
  max_drawdown_pct: number
  var_95_pct: number
  rules_evaluated?: { rule: string; observed: string; threshold: string }[]
}

export function RiskAnalysisCard({ data }: { data: RiskCardData }) {
  const badge =
    data.risk_category === 'Low'
      ? 'bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-[#38BDF8]/40'
      : data.risk_category === 'High'
        ? 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/40'
        : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/10 bg-[#0A1322] p-3.5"
    >
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            Risk Profile
          </span>
          <div className="text-xs font-bold text-white">
            {data.name} ({data.symbol})
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge}`}>
          {data.risk_category} Risk
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">Volatility (1Y)</div>
          <div className="font-bold text-white font-mono-num">{data.volatility_pct.toFixed(2)}%</div>
        </div>
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">Max Drawdown</div>
          <div className="font-bold text-rose-400 font-mono-num">{data.max_drawdown_pct.toFixed(2)}%</div>
        </div>
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">95% Daily VaR</div>
          <div className="font-bold text-amber-300 font-mono-num">{data.var_95_pct.toFixed(2)}%</div>
        </div>
      </div>

      {data.rules_evaluated && data.rules_evaluated.length > 0 && (
        <div className="mt-2 space-y-1 border-t border-white/[0.06] pt-2 text-[10px] text-slate-400">
          {data.rules_evaluated.map((r) => (
            <div key={r.rule} className="flex items-center justify-between">
              <span>{r.rule}</span>
              <span className="font-mono-num text-slate-200">{r.observed}</span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
