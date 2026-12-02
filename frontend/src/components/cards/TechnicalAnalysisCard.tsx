import { motion } from 'framer-motion'

export interface TechnicalCardData {
  symbol: string
  name: string
  current_price: number
  overall_signal: 'BUY' | 'SELL' | 'HOLD'
  confidence_percent: number
  rsi_14: number
  macd: number
  macd_signal: number
  sma_20: number
  sma_50: number
  volume_ratio: number
  indicators?: { indicator: string; value: string; signal: string; explanation: string }[]
}

export function TechnicalAnalysisCard({ data }: { data: TechnicalCardData }) {
  const badgeClass =
    data.overall_signal === 'BUY'
      ? 'bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-[#38BDF8]/40'
      : data.overall_signal === 'SELL'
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
            Technical Analysis
          </span>
          <div className="text-xs font-bold text-white">
            {data.name} ({data.symbol})
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}>
          {data.overall_signal}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">RSI (14)</div>
          <div className="font-bold text-white font-mono-num">{data.rsi_14.toFixed(2)}</div>
        </div>
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">MACD</div>
          <div className="font-bold text-white font-mono-num">{data.macd.toFixed(2)}</div>
        </div>
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">SMA 20 / 50</div>
          <div className="font-bold text-white font-mono-num">
            {data.sma_20.toFixed(0)} / {data.sma_50.toFixed(0)}
          </div>
        </div>
        <div className="rounded-lg bg-[#050A14] p-2">
          <div className="text-[10px] text-slate-400">Volume Ratio</div>
          <div className="font-bold text-white font-mono-num">{data.volume_ratio.toFixed(2)}x</div>
        </div>
      </div>

      {data.indicators && data.indicators.length > 0 && (
        <div className="mt-2.5 space-y-1 border-t border-white/[0.06] pt-2">
          {data.indicators.map((ind) => (
            <div key={ind.indicator} className="text-[10px] leading-snug text-slate-300">
              <span className="font-semibold text-white">{ind.indicator}:</span> {ind.explanation}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
