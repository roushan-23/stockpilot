import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { StockHistoryResponse, Timeframe } from '../types/market'

interface MarketChartProps {
  history: StockHistoryResponse | null
  timeframe: Timeframe
  onTimeframeChange: (tf: Timeframe) => void
  loading: boolean
}

const TIMEFRAMES: Timeframe[] = ['1W', '1M', '3M', '6M', '1Y']

export function MarketChart({ history, timeframe, onTimeframeChange, loading }: MarketChartProps) {
  const bars = history?.bars ?? []
  const firstClose = bars.length > 0 ? bars[0].close : 0
  const lastClose = bars.length > 0 ? bars[bars.length - 1].close : 0
  const periodChange = lastClose - firstClose
  const periodChangePct = firstClose > 0 ? (periodChange / firstClose) * 100 : 0
  const isPositive = periodChange >= 0

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-white">
              {history ? history.name : 'Market Trend'}
            </h2>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300 font-mono-num">
              {history?.symbol ?? '—'}
            </span>
            {history?.is_demo_data && (
              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                DEMO DATA
              </span>
            )}
          </div>
          {bars.length > 0 && (
            <div className="mt-1.5 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-white font-mono-num">
                ₹{lastClose.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span
                className={`text-xs font-semibold font-mono-num ${
                  isPositive ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isPositive ? '+' : ''}
                {periodChange.toFixed(2)} ({isPositive ? '+' : ''}
                {periodChangePct.toFixed(2)}%) · {timeframe}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B1120] p-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => onTimeframeChange(tf)}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                timeframe === tf
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 flex h-72 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        </div>
      ) : bars.length === 0 ? (
        <div className="mt-6 flex h-72 items-center justify-center text-sm text-slate-400">
          No historical price bars available for this symbol.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bars} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isPositive ? '#10B981' : '#F43F5E'}
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor={isPositive ? '#10B981' : '#F43F5E'}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                  formatter={(value: number) => [
                    `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
                    'Close',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="close"
                  stroke={isPositive ? '#10B981' : '#F43F5E'}
                  strokeWidth={2}
                  fill="url(#priceFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Trading Volume
            </p>
            <div className="h-24 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bars} margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="date" hide />
                  <YAxis
                    stroke="#64748B"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    width={68}
                    tickFormatter={(v: number) =>
                      v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1_000).toFixed(0)}K`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                    formatter={(value: number) => [Number(value).toLocaleString('en-IN'), 'Volume']}
                  />
                  <Bar dataKey="volume" fill="#10B981" fillOpacity={0.55} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
