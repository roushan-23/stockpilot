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
import { getRiskAnalysis } from '../services/api'
import type { RiskAnalysisResponse } from '../types/phase5'

const QUICK_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'SBIN.NS']

function riskBadge(cat: 'Low' | 'Medium' | 'High'): string {
  if (cat === 'Low') return 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/40'
  if (cat === 'High') return 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/40'
  return 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
}

export function RiskAnalysis() {
  const [symbolInput, setSymbolInput] = useState('RELIANCE.NS')
  const [activeSymbol, setActiveSymbol] = useState('RELIANCE.NS')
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
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">Risk Analysis</h1>
          <p className="text-sm text-slate-400">
            Volatility, maximum drawdown, 95% daily VaR, and transparent Low/Medium/High rules.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value)}
              placeholder="e.g. SBIN.NS"
              className="w-56 rounded-lg border border-slate-700 bg-[#111827] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Assess Risk
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/90 bg-[#111827] p-3">
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => {
              setSymbolInput(sym)
              setActiveSymbol(sym)
            }}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              activeSymbol === sym
                ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40'
                : 'bg-[#0B1120] text-slate-400 hover:text-white'
            }`}
          >
            {sym.replace('.NS', '')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-800 bg-[#111827]">
          <ShieldAlert className="h-7 w-7 animate-pulse text-emerald-400" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
          <p className="mt-2 text-sm text-rose-200">{error}</p>
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Risk Category</span>
                <div className="mt-2">
                  <span
                    className={`inline-block rounded-lg px-3 py-1 text-base font-bold ${riskBadge(
                      data.risk_category,
                    )}`}
                  >
                    {data.risk_category} Risk
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Annualized Volatility</span>
                <div className="mt-2 text-xl font-bold text-white font-mono-num">
                  {data.annualized_volatility_percent.toFixed(2)}%
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Maximum Drawdown (1Y)</span>
                <div className="mt-2 text-xl font-bold text-rose-400 font-mono-num">
                  {data.max_drawdown_percent.toFixed(2)}%
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                <span className="text-xs text-slate-400">Daily 95% VaR</span>
                <div className="mt-2 text-xl font-bold text-amber-300 font-mono-num">
                  {data.var_95_daily_percent.toFixed(2)}%
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
              <h2 className="mb-3 text-sm font-semibold text-white">
                1-Year Historical Drawdown (%) — {data.name}
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.drawdown_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748B" fontSize={10} minTickGap={26} />
                    <YAxis stroke="#64748B" fontSize={10} width={52} tickFormatter={(v: number) => `${v}%`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                      }}
                      formatter={(v: number) => [`${v}%`, 'Drawdown']}
                    />
                    <Area
                      type="monotone"
                      dataKey="drawdown_percent"
                      stroke="#F43F5E"
                      fill="#F43F5E"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
              <h2 className="mb-3 text-sm font-semibold text-white">Transparent Risk Classification Rules</h2>
              <div className="space-y-2.5">
                {data.rules_evaluated.map((r) => (
                  <div
                    key={r.rule}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{r.rule}</div>
                      <div className="text-xs text-slate-400">Rule: {r.threshold}</div>
                    </div>
                    <span className="rounded bg-slate-800 px-3 py-1 text-xs font-bold text-emerald-400 font-mono-num">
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
