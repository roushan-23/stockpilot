export interface StockComparisonItem {
  symbol: string
  name: string
  sector: string
  current_price: number
  market_cap_cr: number | null
  pe_ratio: number | null
  revenue_cr: number | null
  net_profit_cr: number | null
  return_1y_percent: number
  volatility_percent?: number | null
  avg_volume?: number | null
  rsi_14?: number | null
  is_demo_data: boolean
}

export interface NormalizedComparisonPoint {
  date: string
  values: Record<string, number>
}

export interface StockComparisonResponse {
  symbols: string[]
  stocks: StockComparisonItem[]
  normalized_series: NormalizedComparisonPoint[]
  is_demo_data: boolean
  data_source: string
}

export interface DrawdownPoint {
  date: string
  drawdown_percent: number
  rolling_vol_percent: number
}

export interface RiskRuleEvaluation {
  rule: string
  observed: string
  threshold: string
}

export interface RiskAnalysisResponse {
  symbol: string
  name: string
  current_price: number
  annualized_volatility_percent: number
  max_drawdown_percent: number
  var_95_daily_percent: number
  annualized_return_percent: number
  risk_category: 'Low' | 'Medium' | 'High'
  rules_evaluated: RiskRuleEvaluation[]
  drawdown_series: DrawdownPoint[]
  is_demo_data: boolean
  data_source: string
}
