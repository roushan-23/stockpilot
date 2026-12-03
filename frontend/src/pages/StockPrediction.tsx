import { motion } from 'framer-motion'
import { AlertTriangle, BrainCircuit, Info, Search } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { getStockPrediction } from '../services/api'
import type { HorizonDays, ModelType, StockPredictionResponse } from '../types/analysis'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']
const MODELS: { id: ModelType; label: string }[] = [
  { id: 'random_forest', label: 'Random Forest' },
  { id: 'xgboost', label: 'XGBoost' },
  { id: 'lstm', label: 'LSTM (Keras)' },
]
const HORIZONS: HorizonDays[] = [7, 15, 30]

export function StockPrediction({ initialSymbol = 'RELIANCE.NS' }: { initialSymbol?: string } = {}) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [symbolInput, setSymbolInput] = useState(safeInit)
  const [activeSymbol, setActiveSymbol] = useState(safeInit)
  const [model, setModel] = useState<ModelType>('random_forest')
  const [horizon, setHorizon] = useState<HorizonDays>(15)
  const [data, setData] = useState<StockPredictionResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const runPrediction = useCallback(async (sym: string, mdl: ModelType, h: HorizonDays) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getStockPrediction(sym, mdl, h)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate prediction.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void runPrediction(activeSymbol, model, horizon)
  }, [activeSymbol, model, horizon, runPrediction])

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = symbolInput.trim().toUpperCase()
    if (!trimmed) return
    const normalized = trimmed.includes('.') || trimmed.startsWith('^') ? trimmed : `${trimmed}.NS`
    setSymbolInput(normalized)
    setActiveSymbol(normalized)
  }

  const combinedSeries = data
    ? [
        ...data.historical_tail.map((pt) => ({
          date: pt.date,
          historical: pt.actual_price,
          forecast: null as number | null,
          lower: null as number | null,
          upper: null as number | null,
        })),
        ...data.forecast.map((fp) => ({
          date: fp.date,
          historical: null as number | null,
          forecast: fp.predicted_price,
          lower: fp.confidence_lower,
          upper: fp.confidence_upper,
        })),
      ]
    : []

  const isUp = (data?.expected_change_percent ?? 0) >= 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00B386] uppercase">
            ML Forecast Engine
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            AI Stock <span className="font-editorial font-normal italic text-[#00B386]">Prediction</span>
          </h1>
          <p className="text-xs text-slate-400">
            Chronological ML forecasting (7 / 15 / 30 days) with out-of-sample evaluation.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. RELIANCE.NS or TCS"
              className="w-56 rounded-full border border-white/10 bg-[#16171E] py-2 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#00B386] focus:outline-none"
            />
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-[#00B386] px-5 py-2 text-sm font-bold text-white hover:bg-[#00C493]"
          >
            Forecast
          </motion.button>
        </form>
      </div>

      <div className="atelier-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => {
                setSymbolInput(sym)
                setActiveSymbol(sym)
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                activeSymbol === sym
                  ? 'bg-[#00B386]/20 text-[#00B386] ring-1 ring-[#00B386]/40'
                  : 'bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              {sym.replace('.NS', '')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#0D0E12] p-1">
            {MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModel(m.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  model === m.id ? 'bg-[#00B386] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#0D0E12] p-1">
            {HORIZONS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  horizon === h ? 'bg-[#00B386] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {h}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="atelier-panel flex h-80 flex-col items-center justify-center rounded-2xl p-8">
          <BrainCircuit className="h-8 w-8 animate-pulse text-[#00B386]" />
          <p className="mt-3 text-sm font-medium text-slate-300">
            Training {MODELS.find((m) => m.id === model)?.label} on {activeSymbol} chronological split...
          </p>
        </div>
      ) : error ? (
        <div className="atelier-panel rounded-2xl border-rose-500/30 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
          <p className="mt-2 text-sm text-rose-200">{error}</p>
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Current Market Price</span>
                <div className="mt-2 text-xl font-bold text-white">
                  <AnimatedNumber value={data.current_price} prefix="₹" />
                </div>
                <span className="mt-1 block text-[11px] text-slate-400">{data.symbol}</span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">{data.horizon_days}-Day Forecast Target</span>
                <div className="mt-2 text-xl font-bold text-white">
                  <AnimatedNumber value={data.predicted_end_price} prefix="₹" />
                </div>
                <span
                  className={`mt-1 block text-xs font-semibold font-mono-num ${
                    isUp ? 'text-[#00B386]' : 'text-rose-400'
                  }`}
                >
                  {isUp ? '+' : ''}
                  {data.expected_change_percent.toFixed(2)}% projected
                </span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Model Confidence</span>
                <div className="mt-2 text-xl font-bold text-[#00B386]">
                  <AnimatedNumber value={data.confidence_score} decimals={1} suffix="%" />
                </div>
                <span className="mt-1 block text-[11px] text-slate-400">{data.model_label}</span>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Test Split Metrics (MAE / RMSE / MAPE)</span>
                <div className="mt-2 text-sm font-bold text-white font-mono-num">
                  ₹{data.metrics.mae} / ₹{data.metrics.rmse} / {data.metrics.mape}%
                </div>
                <span className="mt-1 block text-[11px] text-slate-400">
                  Train: {data.metrics.train_samples} · Test: {data.metrics.test_samples} bars
                </span>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="atelier-panel rounded-2xl p-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">
                    Historical Prices vs. {data.horizon_days}-Day ML Forecast
                  </h2>
                  <p className="text-xs text-slate-400">
                    Real market closes (solid mint) are strictly separated from model projections (dashed amber).
                  </p>
                </div>
                {data.is_demo_data && (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30">
                    DEMO DATA
                  </span>
                )}
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={combinedSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="date" stroke="#7c7e8c" fontSize={11} minTickGap={26} />
                    <YAxis
                      domain={['auto', 'auto']}
                      stroke="#7c7e8c"
                      fontSize={11}
                      width={68}
                      tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0F1C',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="historical"
                      name="Actual Close (INR)"
                      stroke="#00B386"
                      strokeWidth={2.2}
                      dot={false}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="forecast"
                      name="Predicted Price (INR)"
                      stroke="#FFB020"
                      strokeWidth={2.2}
                      strokeDasharray="5 5"
                      dot={false}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="upper"
                      name="Upper 95% Band"
                      stroke="#475569"
                      strokeWidth={1}
                      strokeDasharray="2 3"
                      dot={false}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="lower"
                      name="Lower 95% Band"
                      stroke="#475569"
                      strokeWidth={1}
                      strokeDasharray="2 3"
                      dot={false}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="atelier-panel rounded-2xl p-5">
                <h3 className="mb-3 text-sm font-bold text-white">
                  Out-of-Sample Test Split: Actual vs. Predicted
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.test_comparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="date" stroke="#7c7e8c" fontSize={10} minTickGap={20} />
                      <YAxis domain={['auto', 'auto']} stroke="#7c7e8c" fontSize={10} width={60} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0A0F1C',
                          borderColor: 'rgba(255,255,255,0.12)',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="actual_price" name="Actual" stroke="#00B386" dot={false} />
                      <Line type="monotone" dataKey="predicted_price" name="Predicted" stroke="#00B386" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Info className="h-4 w-4 text-[#00B386]" />
                  Model Limitations &amp; Disclosure
                </div>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
                  {data.limitations.map((lim, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-[#00B386]">•</span>
                      <span>{lim}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                  {data.disclaimer}
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
