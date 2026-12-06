import {
  Activity,
  Bell,
  Bot,
  Briefcase,
  Compass,
  Cpu,
  Filter,
  Flame,
  Gamepad2,
  GitCompare,
  LayoutDashboard,
  Newspaper,
  ShieldAlert,
  TrendingUp,
  Wallet,
  FlaskConical,
} from 'lucide-react'
import type { ComponentType } from 'react'

export type HubId = 'pulse' | 'intelligence' | 'capital' | 'quant'

export interface ModuleDefinition {
  id: string
  label: string
  shortLabel: string
  tagline: string
  hub: HubId
  icon: ComponentType<{ className?: string }>
}

export interface HubDefinition {
  id: HubId
  label: string
  icon: ComponentType<{ className?: string }>
}

export const HUBS: HubDefinition[] = [
  { id: 'pulse', label: 'Pulse', icon: Compass },
  { id: 'intelligence', label: 'AI Desk', icon: Cpu },
  { id: 'capital', label: 'Capital', icon: Wallet },
  { id: 'quant', label: 'Quant Lab', icon: FlaskConical },
]

export const MODULES: ModuleDefinition[] = [
  {
    id: 'dashboard',
    label: 'Market Dashboard',
    shortLabel: 'Cockpit',
    tagline: 'NSE/BSE live telemetry, breadth radar & price flow',
    hub: 'pulse',
    icon: LayoutDashboard,
  },
  {
    id: 'heatmap',
    label: 'Market Heatmap',
    shortLabel: 'Heatmap',
    tagline: 'Proportional NIFTY 50 sector momentum matrix',
    hub: 'pulse',
    icon: Flame,
  },
  {
    id: 'screener',
    label: 'Stock Screener',
    shortLabel: 'Screener',
    tagline: 'Multi-factor filter across NIFTY 50 equities',
    hub: 'pulse',
    icon: Filter,
  },
  {
    id: 'prediction',
    label: 'AI Stock Prediction',
    shortLabel: 'Forecasts',
    tagline: 'Random Forest, XGBoost & Keras LSTM trajectories',
    hub: 'intelligence',
    icon: TrendingUp,
  },
  {
    id: 'signals',
    label: 'Buy / Sell / Hold',
    shortLabel: 'Signals',
    tagline: 'Explainable RSI, MACD, Bollinger, ATR, Stoch & VWAP analysis',
    hub: 'intelligence',
    icon: Activity,
  },
  {
    id: 'fundamentals',
    label: 'Fundamentals',
    shortLabel: 'Fundamentals',
    tagline: 'Valuation ratios, profitability & balance-sheet research',
    hub: 'intelligence',
    icon: ShieldAlert,
  },
  {
    id: 'analyst',
    label: 'AI Stock Analyst',
    shortLabel: 'Analyst',
    tagline: 'Conversational equity research & indicator decoder',
    hub: 'intelligence',
    icon: Bot,
  },
  {
    id: 'sentiment',
    label: 'News Sentiment',
    shortLabel: 'Sentiment',
    tagline: 'Real-time financial headline polarity scoring',
    hub: 'intelligence',
    icon: Newspaper,
  },
  {
    id: 'portfolio',
    label: 'Portfolio Manager',
    shortLabel: 'Portfolio',
    tagline: 'Holdings, cost basis, allocation & equity curve',
    hub: 'capital',
    icon: Briefcase,
  },
  {
    id: 'virtual',
    label: 'Virtual Trading',
    shortLabel: 'Paper Desk',
    tagline: '₹1,00,000 simulated execution & leaderboard',
    hub: 'capital',
    icon: Gamepad2,
  },
  {
    id: 'watchlist',
    label: 'Watchlist & Alerts',
    shortLabel: 'Alerts',
    tagline: 'Saved equities & live price trigger monitors',
    hub: 'capital',
    icon: Bell,
  },
  {
    id: 'compare',
    label: 'Stock Comparison',
    shortLabel: 'Compare',
    tagline: 'Side-by-side fundamentals & normalized 1Y alpha',
    hub: 'quant',
    icon: GitCompare,
  },
  {
    id: 'risk',
    label: 'Risk Analysis',
    shortLabel: 'Risk Lab',
    tagline: 'Annualized volatility, max drawdown & 95% VaR',
    hub: 'quant',
    icon: ShieldAlert,
  },
]
