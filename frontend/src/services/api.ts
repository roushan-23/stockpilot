import type {
  FundamentalAnalysisResponse,
  HorizonDays,
  ModelType,
  StockPredictionResponse,
  TechnicalAnalysisResponse,
  TokenResponse,
  UserProfile,
} from '../types/analysis'
import type { MarketOverviewResponse, StockHistoryResponse, Timeframe } from '../types/market'
import type { AnalystChatResponse, NewsSentimentResponse } from '../types/phase3'
import type {
  LeaderboardEntry,
  PortfolioSummaryResponse,
  VirtualSummaryResponse,
} from '../types/phase4'
import type { RiskAnalysisResponse, StockComparisonResponse } from '../types/phase5'
import type {
  AlertView,
  MarketHeatmapResponse,
  ScreenerResponse,
  WatchlistItemView,
} from '../types/phase6'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('stockpilot_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(init?.headers ?? {}),
    },
  })
  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`
    const text = await response.text()
    if (text) {
      try {
        const errBody = JSON.parse(text) as { detail?: unknown }
        if (typeof errBody?.detail === 'string') {
          detail = errBody.detail
        } else if (Array.isArray(errBody?.detail) && errBody.detail.length > 0) {
          detail = errBody.detail
            .map((item: { msg?: string }) => item.msg ?? JSON.stringify(item))
            .join('; ')
        } else if (errBody?.detail) {
          detail = JSON.stringify(errBody.detail)
        } else {
          detail = text
        }
      } catch {
        detail = text
      }
    }
    throw new Error(detail)
  }
  return response.json() as Promise<T>
}

export function getMarketOverview(refresh = false): Promise<MarketOverviewResponse> {
  const query = refresh ? '?refresh=true' : ''
  return fetchJson<MarketOverviewResponse>(`${API_BASE}/market/overview${query}`)
}

export interface StockQuoteDetail {
  symbol: string
  name: string
  sector: string
  price: number
  change: number
  change_percent: number
  volume?: number | null
  day_high?: number | null
  day_low?: number | null
  market_cap_cr?: number | null
  pe_ratio?: number | null
  data_source?: string
}

export function getStockQuote(symbol: string): Promise<StockQuoteDetail> {
  return fetchJson<StockQuoteDetail>(`${API_BASE}/market/quote/${encodeURIComponent(symbol)}`)
}

export function getStockHistory(symbol: string, timeframe: Timeframe): Promise<StockHistoryResponse> {
  const encoded = encodeURIComponent(symbol)
  return fetchJson<StockHistoryResponse>(`${API_BASE}/market/stocks/${encoded}/history?timeframe=${timeframe}`)
}

export function registerUser(email: string, full_name: string, password: string): Promise<TokenResponse> {
  return fetchJson<TokenResponse>(`${API_BASE}/auth/register`, {
    method: 'POST',
    body: JSON.stringify({ email, full_name, password }),
  })
}

export function loginUser(email: string, password: string): Promise<TokenResponse> {
  return fetchJson<TokenResponse>(`${API_BASE}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function loginDemoUser(): Promise<TokenResponse> {
  return fetchJson<TokenResponse>(`${API_BASE}/auth/demo`, {
    method: 'POST',
  })
}

export function getCurrentUser(): Promise<UserProfile> {
  return fetchJson<UserProfile>(`${API_BASE}/auth/me`)
}

export function getStockPrediction(
  symbol: string,
  model: ModelType,
  horizon: HorizonDays,
): Promise<StockPredictionResponse> {
  const encoded = encodeURIComponent(symbol)
  return fetchJson<StockPredictionResponse>(
    `${API_BASE}/analysis/predict/${encoded}?model=${model}&horizon=${horizon}`,
  )
}

export function getTechnicalSignals(
  symbol: string,
  periods?: {
    rsi_period?: number
    sma_short?: number
    sma_long?: number
    bb_period?: number
    atr_period?: number
    stoch_period?: number
  },
): Promise<TechnicalAnalysisResponse> {
  const encoded = encodeURIComponent(symbol)
  const qs = new URLSearchParams()
  if (periods?.rsi_period) qs.set('rsi_period', String(periods.rsi_period))
  if (periods?.sma_short) qs.set('sma_short', String(periods.sma_short))
  if (periods?.sma_long) qs.set('sma_long', String(periods.sma_long))
  if (periods?.bb_period) qs.set('bb_period', String(periods.bb_period))
  if (periods?.atr_period) qs.set('atr_period', String(periods.atr_period))
  if (periods?.stoch_period) qs.set('stoch_period', String(periods.stoch_period))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return fetchJson<TechnicalAnalysisResponse>(`${API_BASE}/analysis/signals/${encoded}${suffix}`)
}

export function getStockFundamentals(symbol: string): Promise<FundamentalAnalysisResponse> {
  return fetchJson<FundamentalAnalysisResponse>(`${API_BASE}/analysis/fundamentals/${encodeURIComponent(symbol)}`)
}

export function getNewsSentiment(symbol: string): Promise<NewsSentimentResponse> {
  const encoded = encodeURIComponent(symbol)
  return fetchJson<NewsSentimentResponse>(`${API_BASE}/news/sentiment?symbol=${encoded}`)
}

export function askStockAnalyst(
  symbol: string,
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
): Promise<AnalystChatResponse> {
  return fetchJson<AnalystChatResponse>(`${API_BASE}/analyst/chat`, {
    method: 'POST',
    body: JSON.stringify({ symbol, question, history }),
  })
}

export async function askStockAnalystStream(
  symbol: string,
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  onTimeline?: (timeline: import('../types/phase3').ExecutionStepRecord[]) => void,
): Promise<AnalystChatResponse> {
  const token = localStorage.getItem('stockpilot_token')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}/analyst/chat/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ symbol, question, history }),
  })
  if (!res.ok || !res.body) {
    return askStockAnalyst(symbol, question, history)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finalResult: AnalystChatResponse | null = null

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''
    for (const part of parts) {
      const line = part.trim()
      if (!line.startsWith('data:')) continue
      try {
        const evt = JSON.parse(line.slice(5).trim()) as {
          type: 'timeline' | 'result' | 'error'
          timeline?: import('../types/phase3').ExecutionStepRecord[]
          data?: AnalystChatResponse
          detail?: string
        }
        if (evt.type === 'timeline' && evt.timeline && onTimeline) {
          onTimeline(evt.timeline)
        } else if (evt.type === 'result' && evt.data) {
          finalResult = evt.data
        } else if (evt.type === 'error') {
          throw new Error(evt.detail || 'Stream error')
        }
      } catch (err) {
        if (err instanceof Error && err.message !== 'Unexpected end of JSON input') {
          // ignore partial parse, rethrow real stream errors
        }
      }
    }
  }

  if (finalResult) return finalResult
  return askStockAnalyst(symbol, question, history)
}

export function getPortfolioSummary(): Promise<PortfolioSummaryResponse> {
  return fetchJson<PortfolioSummaryResponse>(`${API_BASE}/portfolio`)
}

export function addPortfolioHolding(
  symbol: string,
  quantity: number,
  buy_price: number,
): Promise<PortfolioSummaryResponse> {
  return fetchJson<PortfolioSummaryResponse>(`${API_BASE}/portfolio/holdings`, {
    method: 'POST',
    body: JSON.stringify({ symbol, quantity, buy_price }),
  })
}

export function removePortfolioHolding(symbol: string): Promise<PortfolioSummaryResponse> {
  return fetchJson<PortfolioSummaryResponse>(
    `${API_BASE}/portfolio/holdings/${encodeURIComponent(symbol)}`,
    { method: 'DELETE' },
  )
}

export function getVirtualSummary(): Promise<VirtualSummaryResponse> {
  return fetchJson<VirtualSummaryResponse>(`${API_BASE}/virtual/summary`)
}

export function submitVirtualTrade(
  symbol: string,
  side: 'BUY' | 'SELL',
  quantity: number,
): Promise<VirtualSummaryResponse> {
  return fetchJson<VirtualSummaryResponse>(`${API_BASE}/virtual/trade`, {
    method: 'POST',
    body: JSON.stringify({ symbol, side, quantity }),
  })
}

export function getVirtualLeaderboard(): Promise<LeaderboardEntry[]> {
  return fetchJson<LeaderboardEntry[]>(`${API_BASE}/virtual/leaderboard`)
}

export function resetVirtualAccount(): Promise<VirtualSummaryResponse> {
  return fetchJson<VirtualSummaryResponse>(`${API_BASE}/virtual/reset`, {
    method: 'POST',
  })
}

export function getTriggeredAlerts(): Promise<AlertView[]> {
  return fetchJson<AlertView[]>(`${API_BASE}/alerts/triggered`)
}

export function compareStocks(symbols: string[]): Promise<StockComparisonResponse> {
  const joined = encodeURIComponent(symbols.join(','))
  return fetchJson<StockComparisonResponse>(`${API_BASE}/compare?symbols=${joined}`)
}

export function getRiskAnalysis(symbol: string): Promise<RiskAnalysisResponse> {
  return fetchJson<RiskAnalysisResponse>(`${API_BASE}/risk/${encodeURIComponent(symbol)}`)
}

export function runStockScreener(params: {
  q?: string
  sector?: string
  min_price?: string
  max_price?: string
  min_market_cap_cr?: string
  max_pe?: string
  min_volume?: string
  performance?: string
  sort_by?: string
  sort_dir?: string
  page?: number
  page_size?: number
}): Promise<ScreenerResponse> {
  const qs = new URLSearchParams()
  if (params.q) qs.set('q', params.q)
  if (params.sector && params.sector !== 'all') qs.set('sector', params.sector)
  if (params.min_price) qs.set('min_price', params.min_price)
  if (params.max_price) qs.set('max_price', params.max_price)
  if (params.min_market_cap_cr) qs.set('min_market_cap_cr', params.min_market_cap_cr)
  if (params.max_pe) qs.set('max_pe', params.max_pe)
  if (params.min_volume) qs.set('min_volume', params.min_volume)
  if (params.performance && params.performance !== 'all') qs.set('performance', params.performance)
  if (params.sort_by) qs.set('sort_by', params.sort_by)
  if (params.sort_dir) qs.set('sort_dir', params.sort_dir)
  if (params.page) qs.set('page', String(params.page))
  if (params.page_size) qs.set('page_size', String(params.page_size))
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return fetchJson<ScreenerResponse>(`${API_BASE}/screener${suffix}`)
}

export function getWatchlist(): Promise<WatchlistItemView[]> {
  return fetchJson<WatchlistItemView[]>(`${API_BASE}/watchlist`)
}

export function addToWatchlist(symbol: string, notes?: string): Promise<WatchlistItemView[]> {
  return fetchJson<WatchlistItemView[]>(`${API_BASE}/watchlist`, {
    method: 'POST',
    body: JSON.stringify({ symbol, notes: notes || null }),
  })
}

export function removeFromWatchlist(symbol: string): Promise<WatchlistItemView[]> {
  return fetchJson<WatchlistItemView[]>(`${API_BASE}/watchlist/${encodeURIComponent(symbol)}`, {
    method: 'DELETE',
  })
}

export function getAlerts(): Promise<AlertView[]> {
  return fetchJson<AlertView[]>(`${API_BASE}/alerts`)
}

export function createAlert(
  symbol: string,
  condition: 'ABOVE' | 'BELOW',
  target_price: number,
): Promise<AlertView[]> {
  return fetchJson<AlertView[]>(`${API_BASE}/alerts`, {
    method: 'POST',
    body: JSON.stringify({ symbol, condition, target_price }),
  })
}

export function deleteAlert(alertId: number): Promise<AlertView[]> {
  return fetchJson<AlertView[]>(`${API_BASE}/alerts/${alertId}`, { method: 'DELETE' })
}

export function getMarketHeatmap(): Promise<MarketHeatmapResponse> {
  return fetchJson<MarketHeatmapResponse>(`${API_BASE}/heatmap`)
}
