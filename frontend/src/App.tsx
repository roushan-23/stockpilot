import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { LogIn, LogOut, Menu, User as UserIcon } from 'lucide-react'
import { Suspense, lazy, useEffect, useState } from 'react'
import { AuthModal } from './components/AuthModal'
import { MarketTicker } from './components/MarketTicker'
import { NAV_ITEMS, Sidebar } from './components/Sidebar'
import { DashboardSkeleton } from './components/Skeletons'
import { getCurrentUser } from './services/api'
import type { UserProfile } from './types/analysis'

const MarketDashboard = lazy(() =>
  import('./pages/MarketDashboard').then((m) => ({ default: m.MarketDashboard })),
)
const StockPrediction = lazy(() =>
  import('./pages/StockPrediction').then((m) => ({ default: m.StockPrediction })),
)
const TechnicalSignals = lazy(() =>
  import('./pages/TechnicalSignals').then((m) => ({ default: m.TechnicalSignals })),
)
const AIAnalyst = lazy(() => import('./pages/AIAnalyst').then((m) => ({ default: m.AIAnalyst })))
const NewsSentiment = lazy(() =>
  import('./pages/NewsSentiment').then((m) => ({ default: m.NewsSentiment })),
)
const PortfolioManager = lazy(() =>
  import('./pages/PortfolioManager').then((m) => ({ default: m.PortfolioManager })),
)
const VirtualTrading = lazy(() =>
  import('./pages/VirtualTrading').then((m) => ({ default: m.VirtualTrading })),
)
const StockComparison = lazy(() =>
  import('./pages/StockComparison').then((m) => ({ default: m.StockComparison })),
)
const RiskAnalysis = lazy(() =>
  import('./pages/RiskAnalysis').then((m) => ({ default: m.RiskAnalysis })),
)
const StockScreener = lazy(() =>
  import('./pages/StockScreener').then((m) => ({ default: m.StockScreener })),
)
const WatchlistAlerts = lazy(() =>
  import('./pages/WatchlistAlerts').then((m) => ({ default: m.WatchlistAlerts })),
)
const MarketHeatmap = lazy(() =>
  import('./pages/MarketHeatmap').then((m) => ({ default: m.MarketHeatmap })),
)

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard')
  const [mobileOpen, setMobileOpen] = useState<boolean>(false)
  const [authOpen, setAuthOpen] = useState<boolean>(false)
  const [user, setUser] = useState<UserProfile | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('stockpilot_token')
    if (!token) return
    void getCurrentUser()
      .then((profile) => setUser(profile))
      .catch(() => localStorage.removeItem('stockpilot_token'))
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('stockpilot_token')
    setUser(null)
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab)

  const renderContent = () => {
    if (activeTab === 'dashboard') return <MarketDashboard />
    if (activeTab === 'prediction') return <StockPrediction />
    if (activeTab === 'signals') return <TechnicalSignals />
    if (activeTab === 'analyst') return <AIAnalyst />
    if (activeTab === 'sentiment') return <NewsSentiment />
    if (activeTab === 'portfolio') {
      return <PortfolioManager user={user} onOpenAuth={() => setAuthOpen(true)} />
    }
    if (activeTab === 'virtual') {
      return <VirtualTrading user={user} onOpenAuth={() => setAuthOpen(true)} />
    }
    if (activeTab === 'compare') return <StockComparison />
    if (activeTab === 'risk') return <RiskAnalysis />
    if (activeTab === 'screener') return <StockScreener />
    if (activeTab === 'watchlist') {
      return <WatchlistAlerts user={user} onOpenAuth={() => setAuthOpen(true)} />
    }
    if (activeTab === 'heatmap') return <MarketHeatmap onNavigate={setActiveTab} />
    return <MarketDashboard />
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#0B1120]/90 px-4 backdrop-blur-md sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-800 bg-[#111827] p-2 text-slate-300 hover:text-white lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <motion.span
                key={activeTab}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22 }}
                className="text-sm font-semibold text-slate-200"
              >
                {currentNav?.label ?? 'Market Dashboard'}
              </motion.span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="hidden items-center gap-1.5 rounded-md border border-slate-800 bg-[#111827] px-2.5 py-1 font-medium text-emerald-400 sm:inline-flex">
                <span className="animate-live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                NSE / BSE · INR (₹)
              </span>
              {user ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-slate-200">
                    <UserIcon className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="max-w-[120px] truncate font-medium">{user.full_name}</span>
                  </span>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
                    title="Log out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Logout</span>
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setAuthOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </motion.button>
              )}
            </div>
          </header>

          <MarketTicker />

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <Suspense fallback={<DashboardSkeleton />}>{renderContent()}</Suspense>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSuccess={(profile) => setUser(profile)}
        />
      </div>
    </MotionConfig>
  )
}
