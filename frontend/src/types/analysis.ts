export interface UserProfile {
  id: number
  email: string
  full_name: string
  role: string
  is_active: boolean
  virtual_cash_balance: number
  created_at: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: UserProfile
}

export type ModelType = 'random_forest' | 'xgboost' | 'lstm'
export type HorizonDays = 7 | 15 | 30

export interface ModelMetricsSummary {
  mae: number
  rmse: number
  mape: number
  train_samples: number
  val_samples: number
  test_samples: number
}

export interface ForecastPoint {
  date: string
  predicted_price: number
  confidence_lower: number
  confidence_upper: number
  is_forecast: boolean
}

export interface TestComparisonPoint {
  date: string
  actual_price: number
  predicted_price: number
}

export interface StockPredictionResponse {
  symbol: string
  name: string
  model: ModelType
  model_label: string
  horizon_days: number
  current_price: number
  predicted_end_price: number
  expected_change_percent: number
  confidence_score: number
  is_demo_data: boolean
  data_source: string
  metrics: ModelMetricsSummary
  historical_tail: TestComparisonPoint[]
  test_comparison: TestComparisonPoint[]
  forecast: ForecastPoint[]
  limitations: string[]
  disclaimer: string
}

export interface IndicatorSignalDetail {
  indicator: string
  value: string
  signal: 'BUY' | 'SELL' | 'HOLD'
  explanation: string
}

export interface TechnicalAnalysisResponse {
  symbol: string
  name: string
  current_price: number
  overall_signal: 'BUY' | 'SELL' | 'HOLD'
  signal_score: number
  confidence_percent: number
  rsi_14: number
  macd: number
  macd_signal: number
  macd_histogram: number
  sma_20: number
  sma_50: number
  ema_20: number
  volume_ratio: number
  is_demo_data: boolean
  data_source: string
  indicators: IndicatorSignalDetail[]
  disclaimer: string
}
