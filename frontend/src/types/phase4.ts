export interface HoldingView {
  symbol: string
  name: string
  sector: string
  quantity: number
  avg_buy_price: number
  current_price: number
  invested_value: number
  current_value: number
  pnl: number
  pnl_percent: number
  allocation_percent: number
}

export interface PortfolioPerformancePoint {
  date: string
  portfolio_value: number
}

export interface PortfolioSummaryResponse {
  portfolio_name: string
  total_invested: number
  current_value: number
  total_pnl: number
  total_pnl_percent: number
  holdings: HoldingView[]
  performance_history: PortfolioPerformancePoint[]
}

export interface VirtualTransactionView {
  id: number
  symbol: string
  side: 'BUY' | 'SELL'
  quantity: number
  price: number
  total_amount: number
  executed_at: string
}

export interface VirtualSummaryResponse {
  starting_capital: number
  cash_balance: number
  holdings_value: number
  total_equity: number
  total_pnl: number
  total_pnl_percent: number
  holdings: HoldingView[]
  transactions: VirtualTransactionView[]
}

export interface LeaderboardEntry {
  rank: number
  full_name: string
  total_equity: number
  cash_balance: number
  return_percent: number
}
