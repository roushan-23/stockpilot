import { LogIn, LogOut, Menu, Rocket, User as UserIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AuthModal } from './components/AuthModal'
import { NAV_ITEMS, Sidebar } from './components/Sidebar'
import { AIAnalyst } from './pages/AIAnalyst'
import { MarketDashboard } from './pages/MarketDashboard'
import { MarketHeatmap } from './pages/MarketHeatmap'
import { NewsSentiment } from './pages/NewsSentiment'
import { PortfolioManager } from './pages/PortfolioManager'
import { RiskAnalysis } from './pages/RiskAnalysis'
import { StockComparison } from './pages/StockComparison'
import { StockPrediction } from './pages/StockPrediction'
import { StockScreener } from './pages/StockScreener'
import { TechnicalSignals } from './pages/TechnicalSignals'
import { VirtualTrading } from './pages/VirtualTrading'
import { WatchlistAlerts } from './pages/WatchlistAlerts'
import { getCurrentUser } from './services/api'
import type { UserProfile } from './types/analysis'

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
    if (activeTab === 'heatmap') return <MarketHeatmap />

    return (
      <div className="mx-auto mt-12 max-w-lg rounded-xl border border-slate-800 bg-[#111827] p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <Rocket className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-white">{currentNav?.label}</h2>
        <p className="mt-2 text-sm text-slate-400">
          Scheduled for <span className="font-semibold text-emerald-400">Phase {currentNav?.phase}</span>.
          Phases 1–2 cover the Market Dashboard, Authentication, AI Stock Prediction, and Technical Signals.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="mt-6 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          Back to Market Dashboard
        </button>
      </div>
    )
  }

  return (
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
            <span className="text-sm font-semibold text-slate-200">
              {currentNav?.label ?? 'Market Dashboard'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden rounded-md border border-slate-800 bg-[#111827] px-2.5 py-1 font-medium text-emerald-400 sm:inline">
              NSE / BSE · INR (₹)
            </span>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-slate-200">
                  <UserIcon className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="max-w-[120px] truncate font-medium">{user.full_name}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
                  title="Log out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{renderContent()}</main>
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(profile) => setUser(profile)}
      />
    </div>
  )
}
