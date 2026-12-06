export interface IndexQuote {
  symbol: string
  name: string
  exchange: string
  price: number
  change: number
  change_percent: number
  previous_close: number
  day_high: number | null
  day_low: number | null
  volume: number | null
  sparkline?: number[]
  is_demo_data: boolean
}

export interface StockMover {
  symbol: string
  name: string
  sector: string
  exchange: string
  price: number
  change: number
  change_percent: number
  volume: number
  day_high: number | null
  day_low: number | null
  sparkline?: number[]
  is_demo_data: boolean
}

export interface HistoricalBar {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface StockHistoryResponse {
  symbol: string
  name: string
  timeframe: Timeframe
  currency: string
  is_demo_data: boolean
  is_cached?: boolean
  cache_status?: 'retrieved' | 'cached' | 'demo' | 'unavailable'
  data_source: string
  last_updated?: string | null
  bars: HistoricalBar[]
}

export interface MarketOverviewResponse {
  indices: IndexQuote[]
  top_gainers: StockMover[]
  top_losers: StockMover[]
  tracked_stocks: StockMover[]
  is_demo_data: boolean
  is_cached?: boolean
  cache_status?: 'retrieved' | 'cached' | 'demo' | 'unavailable'
  data_source: string
  last_updated: string
}

export type Timeframe = '1W' | '1M' | '3M' | '6M' | '1Y'
