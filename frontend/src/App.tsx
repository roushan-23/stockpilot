import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { BarChart3, Command, LogIn, LogOut, User as UserIcon } from 'lucide-react'
import { Suspense, lazy, useEffect, useState } from 'react'
import { AuthModal } from './components/AuthModal'
import { CommandPalette } from './components/CommandPalette'
import { FloatingCopilot } from './components/FloatingCopilot'
import { MarketTicker } from './components/MarketTicker'
import { DashboardSkeleton } from './components/Skeletons'
import { SpatialBottomDock, SpatialSubRibbon } from './components/SpatialDock'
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
  const [authOpen, setAuthOpen] = useState<boolean>(false)
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false)
  const [user, setUser] = useState<UserProfile | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('stockpilot_token')
    if (!token) return
    void getCurrentUser()
      .then((profile) => setUser(profile))
      .catch(() => localStorage.removeItem('stockpilot_token'))
  }, [])

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('stockpilot_token')
    setUser(null)
  }

  const renderContent = () => {
    if (activeTab === 'dashboard') return <MarketDashboard onNavigate={setActiveTab} />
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
    return <MarketDashboard onNavigate={setActiveTab} />
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="quant-grid-bg flex min-h-screen flex-col text-slate-100">
        {/* Editorial Masthead */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.07] bg-[#050A14]/85 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="group flex items-center gap-2.5 text-left"
            >
              <motion.div
                whileHover={{ rotate: 8, scale: 1.06 }}
                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#38BDF8]"
              >
                <BarChart3 className="h-5 w-5" />
              </motion.div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-base font-bold tracking-tight text-white">
                    StockPilot
                  </span>
                  <span className="rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#38BDF8] uppercase">
                    PRO
                  </span>
                </div>
                <span className="block text-[10px] font-medium tracking-widest text-slate-500 uppercase">
                  Alpha Equity Terminal
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B1324] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-[#38BDF8]/40 hover:text-white md:inline-flex"
            >
              <Command className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Quick Jump</span>
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono-num text-slate-300">
                Ctrl K
              </kbd>
            </motion.button>

            <span className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B1324] px-2.5 py-1.5 text-[11px] font-semibold text-[#38BDF8] sm:inline-flex">
              <span className="animate-live-dot h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              NSE · BSE
            </span>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B1324] px-3 py-1.5 text-xs text-slate-200">
                  <UserIcon className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span className="max-w-[110px] truncate font-medium">{user.full_name}</span>
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1324] px-3 py-1.5 text-xs text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </motion.button>
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setAuthOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#38BDF8] px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-[#7DD3FC]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </motion.button>
            )}
          </div>
        </header>

        <MarketTicker />
        <SpatialSubRibbon activeTab={activeTab} onSelectTab={setActiveTab} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-28 sm:px-8">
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

        <SpatialBottomDock activeTab={activeTab} onSelectTab={setActiveTab} />
        <FloatingCopilot onOpenFullAnalyst={() => setActiveTab('analyst')} />

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onSelectTab={setActiveTab}
        />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSuccess={(profile) => setUser(profile)}
        />
      </div>
    </MotionConfig>
  )
}
