import { motion } from 'framer-motion'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface PredictionCardData {
  symbol: string
  name: string
  model: string
  horizon_days: number
  current_price: number
  predicted_end_price: number
  expected_change_percent: number
  confidence_score: number
  mae?: number
  rmse?: number
  mape: number
  historical_tail?: { date: string; actual_price: number }[]
  forecast?: { date: string; predicted_price: number; confidence_lower: number; confidence_upper: number }[]
  limitations?: string[]
  is_demo_data?: boolean
  data_source?: string
}

export function StockPredictionCard({ data }: { data: PredictionCardData }) {
  const isUp = data.expected_change_percent >= 0
  const chartData = [
    ...(data.historical_tail ?? []).map((pt) => ({
      date: pt.date,
      actual: pt.actual_price,
      forecast: null as number | null,
    })),
    ...(data.forecast ?? []).map((fp) => ({
      date: fp.date,
      actual: null as number | null,
      forecast: fp.predicted_price,
    })),
  ]

  const lastBand = data.forecast && data.forecast.length > 0 ? data.forecast[data.forecast.length - 1] : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-[#2563EB]/25 bg-[#0A1322] p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-semibold tracking-wider text-[#2563EB] uppercase">
            {data.horizon_days}D ML Forecast · {data.model}
          </span>
          <div className="text-xs font-bold text-white">
            {data.name} ({data.symbol})
          </div>
        </div>
        <span className="rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#2563EB] font-mono-num">
          {data.is_demo_data ? 'DEMO DATA' : data.data_source ?? 'Yahoo Finance'}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-lg bg-[#09090B] p-2">
          <div className="text-[10px] text-slate-400">Actual Spot</div>
          <div className="font-bold text-white font-mono-num">
            ₹{data.current_price.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-lg bg-[#09090B] p-2">
          <div className="text-[10px] text-slate-400">{data.horizon_days}D Target</div>
          <div className="font-bold text-amber-300 font-mono-num">
            ₹{data.predicted_end_price.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-lg bg-[#09090B] p-2">
          <div className="text-[10px] text-slate-400">Projected</div>
          <div className={`font-bold font-mono-num ${isUp ? 'text-[#2563EB]' : 'text-rose-400'}`}>
            {isUp ? '+' : ''}
            {data.expected_change_percent.toFixed(2)}%
          </div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="mt-3 h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="date" hide />
              <YAxis domain={['auto', 'auto']} hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#09090B',
                  borderColor: 'rgba(255,255,255,0.12)',
                  borderRadius: '0.5rem',
                  fontSize: '11px',
                }}
              />
              <Line type="monotone" dataKey="actual" name="Actual" stroke="#2563EB" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="forecast" name="Forecast" stroke="#D97706" strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[10px] text-slate-400 font-mono-num">
        <span>
          MAE ₹{data.mae?.toFixed(2) ?? '—'} · RMSE ₹{data.rmse?.toFixed(2) ?? '—'} · MAPE {data.mape.toFixed(2)}%
        </span>
        {lastBand && (
          <span>
            95% Band: ₹{lastBand.confidence_lower.toLocaleString('en-IN')} – ₹{lastBand.confidence_upper.toLocaleString('en-IN')}
          </span>
        )}
      </div>
    </motion.div>
  )
}
