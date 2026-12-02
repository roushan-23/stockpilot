import { motion } from 'framer-motion'
import { Activity, BarChart3, Bot, Briefcase, Sparkles, TrendingUp } from 'lucide-react'
import { useState, type ComponentType } from 'react'

export type PromptCategory =
  | 'Stock Prediction'
  | 'Technical Analysis'
  | 'AI Research'
  | 'Portfolio Intelligence'
  | 'Market Intelligence'

interface CategoryConfig {
  id: PromptCategory
  icon: ComponentType<{ className?: string }>
  prompts: { title: string; query: string }[]
}

const PROMPT_CATEGORIES: CategoryConfig[] = [
  {
    id: 'AI Research',
    icon: Bot,
    prompts: [
      {
        title: 'Full 30D Deep Research',
        query: 'Analyze Infosys for the next 30 days.',
      },
      {
        title: 'Multi-Stock Risk & Comparison',
        query: 'Compare Reliance and TCS and assess their risk profiles.',
      },
    ],
  },
  {
    id: 'Stock Prediction',
    icon: TrendingUp,
    prompts: [
      {
        title: 'XGBoost 30D Forecast',
        query: 'Forecast Infosys for 30 days using XGBoost and check news sentiment.',
      },
      {
        title: 'Random Forest 15D Target',
        query: 'Predict Reliance Industries for 15 days using Random Forest.',
      },
    ],
  },
  {
    id: 'Technical Analysis',
    icon: Activity,
    prompts: [
      {
        title: 'RSI, MACD & Signal Consensus',
        query: 'What is the RSI, MACD, and buy/sell signal for HDFC Bank?',
      },
      {
        title: 'Moving Averages & Volume',
        query: 'Explain moving averages and volume activity for State Bank of India.',
      },
    ],
  },
  {
    id: 'Portfolio Intelligence',
    icon: Briefcase,
    prompts: [
      {
        title: 'Volatility & Drawdown Check',
        query: 'Evaluate volatility and maximum drawdown risk for ICICI Bank.',
      },
      {
        title: 'IT Peers Comparison',
        query: 'Compare TCS, Infosys, and Wipro on valuation and 1-year return.',
      },
    ],
  },
  {
    id: 'Market Intelligence',
    icon: BarChart3,
    prompts: [
      {
        title: 'NIFTY 50 & Top Movers',
        query: 'Show NIFTY 50 and SENSEX market overview with top gainers today.',
      },
      {
        title: 'IT Sector Screener',
        query: 'Screen IT sector stocks and highlight top gainers.',
      },
    ],
  },
]

interface SmartPromptBarProps {
  onSelectPrompt: (query: string) => void
  compact?: boolean
}

export function SmartPromptBar({ onSelectPrompt, compact = false }: SmartPromptBarProps) {
  const [activeCat, setActiveCat] = useState<PromptCategory>('AI Research')
  const current = PROMPT_CATEGORIES.find((c) => c.id === activeCat) ?? PROMPT_CATEGORIES[0]

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {PROMPT_CATEGORIES.map((cat) => {
          const Icon = cat.icon
          const active = cat.id === activeCat
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCat(cat.id)}
              className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-slate-950' : 'border border-white/10 bg-[#0D1322] text-slate-300 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="smartPromptCategoryPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#00E59B]"
                />
              )}
              <Icon className="relative z-10 h-3 w-3" />
              <span className="relative z-10">{cat.id}</span>
            </button>
          )
        })}
      </div>

      {!compact && (
        <div className="grid w-full max-w-2xl mx-auto grid-cols-1 gap-2.5 sm:grid-cols-2">
          {current.prompts.map((item) => (
            <motion.button
              key={item.query}
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectPrompt(item.query)}
              className="rounded-xl border border-white/[0.08] bg-[#070B14]/85 p-3.5 text-left transition-colors hover:border-[#00E59B]/40 hover:bg-[#0B1220]"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#00E59B]">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{item.title}</span>
              </div>
              <div className="mt-1 text-xs leading-relaxed text-slate-300">{item.query}</div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  )
}
