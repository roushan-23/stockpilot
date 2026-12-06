export interface ScreenerStockItem {
  symbol: string
  name: string
  sector: string
  price: number
  change_percent: number
  volume: number
  market_cap_cr: number | null
  pe_ratio: number | null
  is_demo_data: boolean
}

export interface ScreenerResponse {
  count: number
  total_count?: number
  page?: number
  page_size?: number
  total_pages?: number
  sectors: string[]
  stocks: ScreenerStockItem[]
  is_demo_data: boolean
}

export interface WatchlistItemView {
  symbol: string
  name: string
  sector: string
  price: number
  change_percent: number
  notes: string | null
}

export interface AlertView {
  id: number
  symbol: string
  condition: 'ABOVE' | 'BELOW'
  target_price: number
  current_price: number
  is_triggered: boolean
  created_at: string
}

export interface HeatmapStockTile {
  symbol: string
  name: string
  price: number
  change_percent: number
  market_cap_cr: number
}

export interface HeatmapSectorGroup {
  sector: string
  avg_change_percent: number
  stocks: HeatmapStockTile[]
}

export interface MarketHeatmapResponse {
  sectors: HeatmapSectorGroup[]
  is_demo_data: boolean
  data_source: string
}
