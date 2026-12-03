import { motion } from 'framer-motion'
import { AlertTriangle, Search, ShieldAlert } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { getRiskAnalysis } from '../services/api'
import type { RiskAnalysisResponse } from '../types/phase5'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

function riskBadge(cat: 'Low' | 'Medium' | 'High'): string {
  if (cat === 'Low') return 'bg-[#00B386]/15 text-[#00B386] ring-1 ring-[#00B386]/40'
  if (cat === 'High') return 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/40'
  return 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
}

export function RiskAnalysis({ initialSymbol = 'RELIANCE.NS' }: { initialSymbol?: string } = {}) {
  const safeInit = initialSymbol.startsWith('^') ? 'RELIANCE.NS' : initialSymbol
  const [symbolInput, setSymbolInput] = useState(safeInit)
  const [activeSymbol, setActiveSymbol] = useState(safeInit)
  const [data, setData] = useState<RiskAnalysisResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadRisk = useCallback(async (sym: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getRiskAnalysis(sym)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze risk.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadRisk(activeSymbol)
  }, [activeSymbol, loadRisk])

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = symbolInput.trim().toUpperCase()
    if (!trimmed) return
    const normalized = trimmed.includes('.') || trimmed.startsWith('^') ? trimmed : `${trimmed}.NS`
    setSymbolInput(normalized)
    setActiveSymbol(normalized)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#00B386] uppercase">
            Volatility &amp; Drawdown
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
            Risk <span className="font-editorial font-normal italic text-[#00B386]">Analysis</span>
          </h1>
          <p className="text-xs text-slate-400">
            Volatility, maximum drawdown, 95% daily VaR, and transparent Low/Medium/High rules.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. SBIN.NS"
              className="w-56 rounded-full border border-white/10 bg-[#16171E] py-2 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#00B386] focus:outline-none"
            />
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-[#00B386] px-5 py-2 text-sm font-bold text-white hover:bg-[#00C493]"
          >
            Assess Risk
          </motion.button>
        </form>
      </div>

      <div className="atelier-panel flex flex-wrap items-center gap-1.5 rounded-2xl p-3">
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

      {loading ? (
        <div className="atelier-panel flex h-64 items-center justify-center rounded-2xl">
          <ShieldAlert className="h-7 w-7 animate-pulse text-[#00B386]" />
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
                <span className="text-xs text-slate-400">Risk Category</span>
                <div className="mt-2">
                  <span
                    className={`inline-block rounded-full px-3.5 py-1 text-sm font-bold ${riskBadge(
                      data.risk_category,
                    )}`}
                  >
                    {data.risk_category} Risk
                  </span>
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Annualized Volatility</span>
                <div className="mt-2 text-xl font-bold text-white">
                  <AnimatedNumber value={data.annualized_volatility_percent} suffix="%" />
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Maximum Drawdown (1Y)</span>
                <div className="mt-2 text-xl font-bold text-rose-400">
                  <AnimatedNumber value={data.max_drawdown_percent} suffix="%" />
                </div>
              </div>

              <div className="atelier-panel rounded-2xl p-4">
                <span className="text-xs text-slate-400">Daily 95% VaR</span>
                <div className="mt-2 text-xl font-bold text-amber-300">
                  <AnimatedNumber value={data.var_95_daily_percent} suffix="%" />
                </div>
              </div>
            </div>

            <div className="atelier-panel rounded-2xl p-5">
              <h2 className="mb-3 text-sm font-bold text-white">
                1-Year Historical Drawdown (%) — {data.name}
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.drawdown_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="date" stroke="#7c7e8c" fontSize={10} minTickGap={26} />
                    <YAxis stroke="#7c7e8c" fontSize={10} width={52} tickFormatter={(v: number) => `${v}%`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0F1C',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      formatter={(v: number) => [`${v}%`, 'Drawdown']}
                    />
                    <Area
                      type="monotone"
                      dataKey="drawdown_percent"
                      stroke="#FF4D6D"
                      fill="#FF4D6D"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="atelier-panel rounded-2xl p-5">
              <h2 className="mb-3 text-sm font-bold text-white">Transparent Risk Classification Rules</h2>
              <div className="space-y-2.5">
                {data.rules_evaluated.map((r) => (
                  <div
                    key={r.rule}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0D0E12]/80 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{r.rule}</div>
                      <div className="text-xs text-slate-400">Rule: {r.threshold}</div>
                    </div>
                    <span className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-bold text-[#00B386] font-mono-num">
                      {r.observed}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
