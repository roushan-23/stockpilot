import { NewsSentimentCard, type NewsCardData } from './cards/NewsSentimentCard'
import { RiskAnalysisCard, type RiskCardData } from './cards/RiskAnalysisCard'
import { StockComparisonCard, type ComparisonStockRow } from './cards/StockComparisonCard'
import { StockPredictionCard, type PredictionCardData } from './cards/StockPredictionCard'
import { TechnicalAnalysisCard, type TechnicalCardData } from './cards/TechnicalAnalysisCard'

export function AIInlineArtifacts({
  metrics,
  symbol,
  onNavigateStock,
}: {
  metrics: Record<string, unknown>
  symbol?: string
  onNavigateStock?: (symbol: string, tabId: string) => void
}) {
  const forecast = metrics.forecast as PredictionCardData | undefined
  const technicalReport = metrics.technical_report as TechnicalCardData | undefined
  const comparison = metrics.comparison as { stocks?: ComparisonStockRow[] } | undefined
  const newsReport = metrics.news_report as NewsCardData | undefined
  const dataTimestamp = metrics.data_timestamp as string | undefined

  const riskEntries = Object.entries(metrics)
    .filter(([k]) => k.startsWith('risk_'))
    .map(([, v]) => v as RiskCardData)

  const hasAny = Boolean(
    forecast ||
      technicalReport ||
      (comparison?.stocks && comparison.stocks.length > 0) ||
      riskEntries.length > 0 ||
      newsReport,
  )
  if (!hasAny) return null

  return (
    <div className="mb-3.5 space-y-2.5">
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
        {forecast && <StockPredictionCard data={forecast} />}
        {technicalReport && <TechnicalAnalysisCard data={technicalReport} />}
        {riskEntries.map((r) => (
          <RiskAnalysisCard key={r.symbol} data={r} />
        ))}
        {comparison?.stocks && comparison.stocks.length > 0 && (
          <StockComparisonCard stocks={comparison.stocks} />
        )}
        {newsReport && <NewsSentimentCard data={newsReport} />}
      </div>

      {symbol && onNavigateStock && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2">
          <span className="text-[11px] font-semibold text-[var(--sp-text-muted)]">
            Quick Actions · <span className="font-mono-num text-[var(--sp-text)]">{symbol.replace('.NS', '')}</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigateStock(symbol, 'dashboard')}
              className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386] hover:text-[#00B386]"
            >
              Open Chart
            </button>
            <button
              type="button"
              onClick={() => onNavigateStock(symbol, 'prediction')}
              className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386] hover:text-[#00B386]"
            >
              ML Forecast
            </button>
            <button
              type="button"
              onClick={() => onNavigateStock(symbol, 'signals')}
              className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sp-text-secondary)] hover:border-[#00B386] hover:text-[#00B386]"
            >
              Signals
            </button>
            <button
              type="button"
              onClick={() => onNavigateStock(symbol, 'virtual')}
              className="rounded-lg bg-[#00B386] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#009973]"
            >
              Paper Trade
            </button>
          </div>
        </div>
      )}

      {dataTimestamp && (
        <div className="text-right text-[10px] text-slate-500 font-mono-num">
          Telemetry snapshot: {new Date(dataTimestamp).toLocaleString('en-IN')}
        </div>
      )}
    </div>
  )
}
