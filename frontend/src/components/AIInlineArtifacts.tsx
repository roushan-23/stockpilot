interface ForecastMetrics {
  symbol: string
  horizon_days: number
  current_price: number
  predicted_end_price: number
  expected_change_percent: number
  confidence_score: number
  mape: number
}

interface ComparisonStock {
  symbol: string
  current_price: number
  pe_ratio?: number | null
  return_1y_percent: number
}

export function AIInlineArtifacts({ metrics }: { metrics: Record<string, unknown> }) {
  const forecast = metrics.forecast as ForecastMetrics | undefined
  const signal = metrics.overall_signal as string | undefined
  const rsi = metrics.rsi_14 as number | undefined
  const macd = metrics.macd as number | undefined
  const currentPrice = metrics.current_price as number | undefined
  const newsSent = metrics.news_sentiment as string | undefined
  const comparison = metrics.comparison as { stocks?: ComparisonStock[] } | undefined

  const hasCards = Boolean(forecast || signal || comparison?.stocks?.length)
  if (!hasCards) return null

  return (
    <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {forecast && (
        <div className="rounded-xl border border-[#00E59B]/25 bg-[#0A1322] p-3">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-[#00E59B] uppercase">
            <span>{forecast.horizon_days}D ML Target</span>
            <span className="font-mono-num">{forecast.confidence_score.toFixed(0)}% conf</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-base font-bold text-white font-mono-num">
              ₹{forecast.predicted_end_price.toLocaleString('en-IN')}
            </span>
            <span
              className={`text-xs font-bold font-mono-num ${
                forecast.expected_change_percent >= 0 ? 'text-[#00E59B]' : 'text-rose-400'
              }`}
            >
              {forecast.expected_change_percent >= 0 ? '+' : ''}
              {forecast.expected_change_percent.toFixed(2)}%
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-400 font-mono-num">
            Spot: ₹{forecast.current_price.toLocaleString('en-IN')} · MAPE {forecast.mape.toFixed(2)}%
          </div>
        </div>
      )}

      {signal && (
        <div className="rounded-xl border border-white/10 bg-[#0A1322] p-3">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            <span>Technical Consensus</span>
            {newsSent && <span className="text-slate-300">News: {newsSent.toUpperCase()}</span>}
          </div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                signal === 'BUY'
                  ? 'bg-[#00E59B]/15 text-[#00E59B]'
                  : signal === 'SELL'
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {signal}
            </span>
            {currentPrice !== undefined && (
              <span className="text-xs font-semibold text-white font-mono-num">
                ₹{currentPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>
          <div className="mt-1 text-[10px] text-slate-400 font-mono-num">
            RSI {rsi?.toFixed(1) ?? '—'} · MACD {macd?.toFixed(2) ?? '—'}
          </div>
        </div>
      )}

      {comparison?.stocks && comparison.stocks.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#0A1322] p-3 sm:col-span-2">
          <div className="mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            Live Comparison Matrix
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {comparison.stocks.map((s) => (
              <div key={s.symbol} className="rounded-lg border border-white/[0.06] bg-[#06090F] px-2.5 py-1.5">
                <div className="text-[11px] font-bold text-white">{s.symbol.replace('.NS', '')}</div>
                <div className="text-xs font-mono-num text-slate-200">₹{s.current_price.toFixed(2)}</div>
                <div
                  className={`text-[10px] font-semibold font-mono-num ${
                    s.return_1y_percent >= 0 ? 'text-[#00E59B]' : 'text-rose-400'
                  }`}
                >
                  1Y: {s.return_1y_percent >= 0 ? '+' : ''}
                  {s.return_1y_percent.toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
