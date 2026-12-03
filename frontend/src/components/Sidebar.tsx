import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  ChevronRight,
  Filter,
  Flame,
  Gamepad2,
  GitCompare,
  LayoutDashboard,
  Newspaper,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react'
import type { ComponentType } from 'react'

export interface NavItem {
  id: string
  label: string
  icon: ComponentType<{ className?: string }>
  phase: number
  available: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Market Dashboard', icon: LayoutDashboard, phase: 1, available: true },
  { id: 'prediction', label: 'AI Stock Prediction', icon: TrendingUp, phase: 2, available: true },
  { id: 'signals', label: 'Buy / Sell / Hold', icon: Activity, phase: 2, available: true },
  { id: 'analyst', label: 'AI Stock Analyst', icon: Bot, phase: 3, available: true },
  { id: 'sentiment', label: 'News Sentiment', icon: Newspaper, phase: 3, available: true },
  { id: 'portfolio', label: 'Portfolio Manager', icon: Briefcase, phase: 4, available: true },
  { id: 'virtual', label: 'Virtual Trading', icon: Gamepad2, phase: 4, available: true },
  { id: 'compare', label: 'Stock Comparison', icon: GitCompare, phase: 5, available: true },
  { id: 'risk', label: 'Risk Analysis', icon: ShieldAlert, phase: 5, available: true },
  { id: 'screener', label: 'Stock Screener', icon: Filter, phase: 6, available: true },
  { id: 'watchlist', label: 'Watchlist & Alerts', icon: Bell, phase: 6, available: true },
  { id: 'heatmap', label: 'Market Heatmap', icon: Flame, phase: 6, available: true },
]

interface SidebarProps {
  activeTab: string
  onSelectTab: (id: string) => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({ activeTab, onSelectTab, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
            onClick={onCloseMobile}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/80 bg-[#1b1e28]/95 backdrop-blur-md transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <div className="flex items-center gap-2.5">
            <motion.div
              whileHover={{ rotate: 6, scale: 1.06 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
            >
              <BarChart3 className="h-5 w-5" />
            </motion.div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">StockPilot</span>
              <span className="block text-[11px] font-medium text-emerald-400">NSE / BSE Intel</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Platform Modules
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  onSelectTab(item.id)
                  onCloseMobile()
                }}
                className={`group relative flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-emerald-400'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeSidebarPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-emerald-500/15 shadow-sm shadow-emerald-500/10 ring-1 ring-emerald-500/35"
                  />
                )}
                {!isActive && (
                  <span className="absolute inset-0 rounded-lg bg-transparent transition-colors group-hover:bg-slate-800/60" />
                )}

                <span className="relative z-10 flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? 'text-emerald-400' : ''
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {isActive && <ChevronRight className="relative z-10 h-4 w-4 shrink-0 text-emerald-400" />}
              </motion.button>
            )
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-lg border border-slate-800 bg-[#111827] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">All 12 Modules Live</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="animate-live-dot h-2 w-2 rounded-full bg-emerald-400" />
                v1.0 Ready
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              Full StockPilot platform: Dashboard, AI, Portfolios, Risk, Screener &amp; Heatmap.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
