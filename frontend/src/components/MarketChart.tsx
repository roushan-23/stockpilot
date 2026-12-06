import { useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { HistoricalBar, StockHistoryResponse, Timeframe } from '../types/market'
import { AnimatedNumber } from './AnimatedNumber'

interface MarketChartProps {
  history: StockHistoryResponse | null
  timeframe: Timeframe
  onTimeframeChange: (tf: Timeframe) => void
  loading: boolean
}

const TIMEFRAMES: Timeframe[] = ['1W', '1M', '3M', '6M', '1Y']

interface CandleShapeProps {
  x?: number
  y?: number
  width?: number
  height?: number
  payload?: HistoricalBar & { candleRange?: [number, number] }
}

function CandlestickShape({ x = 0, y = 0, width = 8, height = 0, payload }: CandleShapeProps) {
  if (!payload) return null
  const { open, high, low, close } = payload
  const isUp = close >= open
  const color = isUp ? '#00B386' : '#EB5B3C'
  const range = high - low || 1
  const toY = (val: number) => y + ((high - val) / range) * Math.max(1, height)
  const openY = toY(open)
  const closeY = toY(close)
  const bodyTop = Math.min(openY, closeY)
  const bodyH = Math.max(2, Math.abs(closeY - openY))
  const cx = x + width / 2
  const bodyW = Math.max(3, Math.min(12, width * 0.72))

  return (
    <g>
      <line x1={cx} y1={y} x2={cx} y2={y + Math.max(1, height)} stroke={color} strokeWidth={1.3} />
      <rect
        x={cx - bodyW / 2}
        y={bodyTop}
        width={bodyW}
        height={bodyH}
        rx={1}
        fill={color}
      />
    </g>
  )
}

export function MarketChart({ history, timeframe, onTimeframeChange, loading }: MarketChartProps) {
  const [chartMode, setChartMode] = useState<'area' | 'candle'>('area')
  const bars = history?.bars ?? []
  const candleBars = bars.map((b) => ({
    ...b,
    candleRange: [b.low, b.high] as [number, number],
  }))
  const firstClose = bars.length > 0 ? bars[0].close : 0
  const lastClose = bars.length > 0 ? bars[bars.length - 1].close : 0
  const periodChange = lastClose - firstClose
  const periodChangePct = firstClose > 0 ? (periodChange / firstClose) * 100 : 0
  const isPositive = periodChange >= 0
  const strokeColor = isPositive ? '#00B386' : '#EB5B3C'
  const periodHigh = bars.length > 0 ? Math.max(...bars.map((b) => b.high ?? b.close)) : 0
  const periodLow = bars.length > 0 ? Math.min(...bars.map((b) => b.low ?? b.close)) : 0
  const avgVol =
    bars.length > 0 ? bars.reduce((acc, b) => acc + (b.volume ?? 0), 0) / bars.length : 0

  return (
    <div className="atelier-panel rounded-2xl p-5">
      <div className="flex flex-col gap-4 border-b border-[var(--sp-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-[var(--sp-text)]">{history ? history.name : 'Market Trend'}</h2>
            <span className="rounded-full border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--sp-text-secondary)] font-mono-num">
              {history?.symbol ?? '—'}
            </span>
            {history?.is_demo_data && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 ring-1 ring-amber-500/30">
                DEMO DATA
              </span>
            )}
          </div>
          {bars.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <AnimatedNumber value={lastClose} prefix="₹" className="text-2xl font-bold text-[var(--sp-text)]" />
              <span
                className={`text-xs font-semibold font-mono-num ${
                  isPositive ? 'text-[#00B386]' : 'text-[#EB5B3C]'
                }`}
              >
                {isPositive ? '+' : ''}
                {periodChange.toFixed(2)} ({isPositive ? '+' : ''}
                {periodChangePct.toFixed(2)}%) · {timeframe}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num text-[var(--sp-text-muted)]">
                <span className="rounded-md border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-0.5">
                  H: ₹{periodHigh.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
                <span className="rounded-md border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-0.5">
                  L: ₹{periodLow.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
                {avgVol > 0 && (
                  <span className="rounded-md border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-0.5">
                    Avg Vol: {(avgVol / 1e6).toFixed(2)}M
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-1">
            {(['area', 'candle'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMode(m)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  chartMode === m
                    ? 'bg-[#00B386] text-white'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                }`}
              >
                {m === 'area' ? 'Area' : 'Candles'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  timeframe === tf ? 'bg-[#00B386] text-white' : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 flex h-72 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#00B386] border-t-transparent" />
        </div>
      ) : bars.length === 0 ? (
        <div className="mt-6 flex h-72 items-center justify-center text-sm text-[var(--sp-text-muted)]">
          No historical price bars available for this symbol.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'area' ? (
                <AreaChart data={bars} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="atelierPriceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={strokeColor} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--sp-border)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="var(--sp-text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    stroke="var(--sp-text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={68}
                    tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--sp-surface)',
                      borderColor: 'var(--sp-border)',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: 'var(--sp-text)',
                    }}
                    formatter={(value: number) => [
                      `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
                      'Close',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke={strokeColor}
                    strokeWidth={2.2}
                    fill="url(#atelierPriceFill)"
                  />
                </AreaChart>
              ) : (
                <ComposedChart data={candleBars} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--sp-border)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="var(--sp-text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    stroke="var(--sp-text-muted)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    width={68}
                    tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--sp-surface)',
                      borderColor: 'var(--sp-border)',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      color: 'var(--sp-text)',
                    }}
                    formatter={(_val: unknown, _name: string, item: { payload?: HistoricalBar }) => {
                      const b = item?.payload
                      if (!b) return ['', '']
                      return [
                        `O: ₹${b.open.toFixed(2)} · H: ₹${b.high.toFixed(2)} · L: ₹${b.low.toFixed(2)} · C: ₹${b.close.toFixed(2)}`,
                        'OHLC',
                      ]
                    }}
                  />
                  <Bar
                    dataKey="candleRange"
                    shape={<CandlestickShape />}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>

          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-widest text-[var(--sp-text-muted)] uppercase">
              Volume Telemetry
            </p>
            <div className="h-20 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bars} margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--sp-border)" vertical={false} />
                  <XAxis dataKey="date" hide />
                  <YAxis
                    stroke="#7c7e8c"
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
                      backgroundColor: 'var(--sp-surface)',
                      borderColor: 'var(--sp-border)',
                      borderRadius: '0.75rem',
                      fontSize: '11px',
                      color: 'var(--sp-text)',
                    }}
                    formatter={(v: number) => [Number(v).toLocaleString('en-IN'), 'Volume']}
                  />
                  <Bar dataKey="volume" fill="#00B386" fillOpacity={0.45} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
