import type { MarketOverviewResponse, StockHistoryResponse, Timeframe } from '../types/market'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) {
    const detail = await response.text()
    throw new Error(detail || `Request failed with status ${response.status}`)
  }
  return response.json() as Promise<T>
}

export function getMarketOverview(refresh = false): Promise<MarketOverviewResponse> {
  const query = refresh ? '?refresh=true' : ''
  return fetchJson<MarketOverviewResponse>(`${API_BASE}/market/overview${query}`)
}

export function getStockHistory(symbol: string, timeframe: Timeframe): Promise<StockHistoryResponse> {
  const encoded = encodeURIComponent(symbol)
  return fetchJson<StockHistoryResponse>(`${API_BASE}/market/stocks/${encoded}/history?timeframe=${timeframe}`)
}
