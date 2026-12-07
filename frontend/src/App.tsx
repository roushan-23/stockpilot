import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  BarChart3,
  Bell,
  Command,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Sun,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Suspense, lazy, useEffect, useState } from 'react'
import { AuthModal } from './components/AuthModal'
import { Cinematic3DBackdrop } from './components/Cinematic3DBackdrop'
import { CommandPalette } from './components/CommandPalette'
import { FloatingCopilot } from './components/FloatingCopilot'
import { MarketTicker } from './components/MarketTicker'
import { DashboardSkeleton } from './components/Skeletons'
import { SpatialBottomDock, SpatialSubRibbon } from './components/SpatialDock'
import { WorkspaceSidebar } from './components/WorkspaceSidebar'
import { HUBS, MODULES } from './navigation/modules'
import { getCurrentUser, getTriggeredAlerts } from './services/api'
import type { UserProfile } from './types/analysis'
import type { AlertView } from './types/phase6'
import { playHudSfx } from './utils/gameAudio'

function isNseMarketOpenIST(): boolean {
  try {
    const now = new Date()
    const istStr = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    const ist = new Date(istStr)
    const day = ist.getDay()
    if (day === 0 || day === 6) return false
    const mins = ist.getHours() * 60 + ist.getMinutes()
    return mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30
  } catch {
    return false
  }
}

const MarketDashboard = lazy(() =>
  import('./pages/MarketDashboard').then((m) => ({ default: m.MarketDashboard })),
)
const StockPrediction = lazy(() =>
  import('./pages/StockPrediction').then((m) => ({ default: m.StockPrediction })),
)
const TechnicalSignals = lazy(() =>
  import('./pages/TechnicalSignals').then((m) => ({ default: m.TechnicalSignals })),
)
const FundamentalAnalysis = lazy(() =>
  import('./pages/FundamentalAnalysis').then((m) => ({ default: m.FundamentalAnalysis })),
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
  const [activeTab, setActiveTabState] = useState<string>(() => {
    const hash = window.location.hash.replace('#', '')
    return MODULES.some((m) => m.id === hash) ? hash : 'dashboard'
  })
  const [activeSymbol, setActiveSymbol] = useState<string>('RELIANCE.NS')
  const [dashboardSymbol, setDashboardSymbol] = useState<string>('^NSEI')
  const [authOpen, setAuthOpen] = useState<boolean>(false)
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [aiQueuedPrompt, setAiQueuedPrompt] = useState<string | null>(null)
  const [triggeredAlerts, setTriggeredAlerts] = useState<AlertView[]>([])
  const [alertDismissed, setAlertDismissed] = useState<boolean>(false)
  const [nseOpen] = useState<boolean>(() => isNseMarketOpenIST())
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('stockpilot_theme')
    return saved === 'light' ? 'light' : 'dark'
  })
  const [uiColor, setUiColor] = useState<'violet' | 'cyan' | 'gold' | 'emerald' | 'crimson' | 'synthwave'>(() => {
    const saved = localStorage.getItem('stockpilot_ui_color')
    return saved === 'cyan' ||
      saved === 'gold' ||
      saved === 'emerald' ||
      saved === 'crimson' ||
      saved === 'synthwave'
      ? saved
      : 'violet'
  })
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true)

  const setActiveTab = (tabId: string) => {
    playHudSfx('switch', sfxEnabled)
    setActiveTabState(tabId)
    if (window.location.hash !== `#${tabId}`) {
      window.history.pushState(null, '', `#${tabId}`)
    }
  }

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '')
      if (MODULES.some((m) => m.id === hash)) {
        setActiveTabState(hash)
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('stockpilot_theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-ui-color', uiColor)
    localStorage.setItem('stockpilot_ui_color', uiColor)
  }, [uiColor])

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

  useEffect(() => {
    if (!user) {
      setTriggeredAlerts([])
      return
    }
    const check = () => {
      void getTriggeredAlerts()
        .then((list) => {
          setTriggeredAlerts(list)
          if (list.length > 0) setAlertDismissed(false)
        })
        .catch(() => {})
    }
    check()
    const timer = window.setInterval(check, 30_000)
    return () => window.clearInterval(timer)
  }, [user])

  const handleLogout = () => {
    localStorage.removeItem('stockpilot_token')
    setUser(null)
  }

  const handleAskAI = (prompt: string) => {
    setAiQueuedPrompt(prompt)
    setActiveTab('analyst')
  }

  const currentModule = MODULES.find((m) => m.id === activeTab) ?? MODULES[0]
  const currentHub = HUBS.find((h) => h.id === currentModule.hub)

  const handleSelectStock = (sym: string, targetTab = 'dashboard') => {
    setDashboardSymbol(sym)
    if (!sym.startsWith('^')) {
      setActiveSymbol(sym)
    }
    setActiveTab(targetTab)
  }

  const renderContent = () => {
    if (activeTab === 'dashboard') {
      return (
        <MarketDashboard
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          onNavigate={setActiveTab}
          onAskAI={handleAskAI}
          selectedSymbol={dashboardSymbol}
          onSelectSymbol={(sym) => {
            setDashboardSymbol(sym)
            if (!sym.startsWith('^')) setActiveSymbol(sym)
          }}
        />
      )
    }
    if (activeTab === 'prediction') return <StockPrediction initialSymbol={activeSymbol} />
    if (activeTab === 'signals') return <TechnicalSignals initialSymbol={activeSymbol} />
    if (activeTab === 'fundamentals') return <FundamentalAnalysis initialSymbol={activeSymbol} />
    if (activeTab === 'analyst') {
      return (
        <AIAnalyst
          queuedPrompt={aiQueuedPrompt}
          onConsumeQueuedPrompt={() => setAiQueuedPrompt(null)}
          onNavigateStock={handleSelectStock}
        />
      )
    }
    if (activeTab === 'sentiment') return <NewsSentiment initialSymbol={activeSymbol} />
    if (activeTab === 'portfolio') {
      return <PortfolioManager user={user} onOpenAuth={() => setAuthOpen(true)} />
    }
    if (activeTab === 'virtual') {
      return (
        <VirtualTrading
          user={user}
          onOpenAuth={() => setAuthOpen(true)}
          initialSymbol={activeSymbol}
        />
      )
    }
    if (activeTab === 'compare') return <StockComparison />
    if (activeTab === 'risk') return <RiskAnalysis initialSymbol={activeSymbol} />
    if (activeTab === 'screener') return <StockScreener />
    if (activeTab === 'watchlist') {
      return <WatchlistAlerts user={user} onOpenAuth={() => setAuthOpen(true)} />
    }
    if (activeTab === 'heatmap') return <MarketHeatmap onNavigate={setActiveTab} />
    return (
      <MarketDashboard
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onNavigate={setActiveTab}
        onAskAI={handleAskAI}
        selectedSymbol={dashboardSymbol}
        onSelectSymbol={(sym) => {
          setDashboardSymbol(sym)
          if (!sym.startsWith('^')) setActiveSymbol(sym)
        }}
      />
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen text-[var(--sp-text)]">
        <Cinematic3DBackdrop />
        <div className="relative z-10 flex min-h-screen">
        <WorkspaceSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenPalette={() => setPaletteOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Tactical Game HUD Header */}
          <header
            className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-[var(--sp-surface)]/80 px-3 backdrop-blur-xl sm:px-6"
            style={{
              borderColor: 'color-mix(in srgb, var(--sp-ui) 35%, transparent)',
              boxShadow: '0 8px 28px -8px var(--sp-ui-glow)',
            }}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playHudSfx('click', sfxEnabled)
                  setMobileMenuOpen(true)
                }}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-[var(--sp-surface-muted)] text-[var(--sp-text)] transition-colors"
                style={{ borderColor: 'color-mix(in srgb, var(--sp-ui) 38%, transparent)' }}
                aria-label="Open navigation drawer"
                title="All 13 Modules"
              >
                <Menu className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="flex min-w-0 items-center gap-2 text-left"
              >
                <div className="ui-btn-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display truncate text-sm font-bold tracking-tight text-[var(--sp-text)]">
                      StockPilot
                    </span>
                    <span
                      className="hidden shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase sm:inline-block"
                      style={{ backgroundColor: 'var(--sp-ui-soft)', color: 'var(--sp-ui)' }}
                    >
                      3D HUD
                    </span>
                  </div>
                  <div className="hidden items-center gap-1 truncate text-[10px] font-medium text-[var(--sp-text-muted)] lg:flex">
                    <span>{currentHub?.label}</span>
                    <span>/</span>
                    <span className="truncate font-semibold text-[var(--sp-text)]">{currentModule.label}</span>
                  </div>
                </div>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {/* 1-Click UI Accent Color Switcher */}
              <div
                className="flex items-center gap-1 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1.5"
                title="Change UI Theme Color"
              >
                {(
                  [
                    { id: 'violet', globe: 'violet', label: 'Violet Plasma', hex: '#8b5cf6' },
                    { id: 'cyan', globe: 'cyber', label: 'Cyber Cyan', hex: '#06b6d4' },
                    { id: 'gold', globe: 'gold', label: 'Solar Gold', hex: '#f59e0b' },
                    { id: 'emerald', globe: 'emerald', label: 'Emerald Mint', hex: '#00b386' },
                    { id: 'crimson', globe: 'crimson', label: 'Crimson Striker', hex: '#ff3366' },
                    { id: 'synthwave', globe: 'synthwave', label: 'Synthwave Sunset', hex: '#ec4899' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      playHudSfx('click', sfxEnabled)
                      setUiColor(c.id)
                      window.dispatchEvent(new CustomEvent('stockpilot-globe-sync', { detail: c.globe }))
                    }}
                    aria-label={`UI Color: ${c.label}`}
                    title={`Theme: ${c.label}`}
                    style={{ backgroundColor: c.hex }}
                    className={`h-3.5 w-3.5 rounded-full transition-transform ${
                      uiColor === c.id ? 'scale-125 ring-2 ring-white/85' : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSfxEnabled((prev) => !prev)}
                className={`hidden items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:inline-flex ${
                  sfxEnabled
                    ? 'border-[#00B386]/40 bg-[#00B386]/12 text-[#00B386]'
                    : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
                }`}
                title="Toggle Futuristic HUD Sound FX"
              >
                {sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span>{sfxEnabled ? 'SFX' : 'Muted'}</span>
              </button>

              <span
                className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold lg:inline-flex ${
                  nseOpen
                    ? 'border-[#00B386]/40 bg-[#00B386]/10 text-[#00B386]'
                    : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
                }`}
                title="NSE Regular Session: 09:15–15:30 IST (Mon–Fri)"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${nseOpen ? 'animate-pulse bg-[#00B386]' : 'bg-slate-400'}`}
                />
                {nseOpen ? 'NSE Open' : 'After Hours'}
              </span>

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--sp-text-secondary)] transition-colors hover:border-[#00B386]/40 hover:text-[#00B386]"
                title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#00B386]" />
                    <span className="hidden sm:inline">Dark</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Light</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden items-center gap-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--sp-text-secondary)] transition-colors hover:border-[#00B386]/40 hover:text-[var(--sp-text)] md:inline-flex"
              >
                <Command className="h-3.5 w-3.5 text-[#00B386]" />
                <span>Jump</span>
                <kbd className="rounded border border-[var(--sp-border)] bg-[var(--sp-surface)] px-1.5 py-0.5 text-[10px] font-mono-num">
                  Ctrl K
                </kbd>
              </button>

              {user ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-1.5 text-xs text-[var(--sp-text)]">
                    <UserIcon className="h-3.5 w-3.5 text-[#00B386]" />
                    <span className="max-w-[110px] truncate font-semibold">{user.full_name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--sp-text-secondary)] hover:border-rose-500/40 hover:text-rose-500"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="ui-btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
              )}
            </div>
          </header>

          <MarketTicker onSelectSymbol={(sym) => handleSelectStock(sym, 'dashboard')} />
          <SpatialSubRibbon activeTab={activeTab} onSelectTab={setActiveTab} />

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-24 sm:px-6" style={{ perspective: '1400px' }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 18, scale: 0.975, rotateX: 3.5 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                exit={{ opacity: 0, y: -12, scale: 0.985, rotateX: -2 }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
              >
                <Suspense fallback={<DashboardSkeleton />}>{renderContent()}</Suspense>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {activeTab !== 'analyst' && (
          <FloatingCopilot
            activeSymbol={activeSymbol}
            onOpenFullAnalyst={() => setActiveTab('analyst')}
          />
        )}

        {triggeredAlerts.length > 0 && !alertDismissed && (
          <div className="fixed bottom-5 left-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-amber-400/50 bg-[var(--sp-surface)] px-4 py-3 shadow-xl">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-500">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[var(--sp-text)]">
                {triggeredAlerts.length} Price Alert{triggeredAlerts.length > 1 ? 's' : ''} Triggered
              </div>
              <div className="truncate text-[11px] text-[var(--sp-text-muted)]">
                {triggeredAlerts[0].symbol.replace('.NS', '')} {triggeredAlerts[0].condition} ₹
                {triggeredAlerts[0].target_price.toLocaleString('en-IN')}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAlertDismissed(true)
                setActiveTab('watchlist')
              }}
              className="rounded-lg bg-[#00B386] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#009973]"
            >
              View
            </button>
            <button
              type="button"
              onClick={() => setAlertDismissed(true)}
              className="rounded p-1 text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]"
              aria-label="Dismiss alert"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onSelectTab={setActiveTab}
          onSelectStock={handleSelectStock}
          onAskAI={handleAskAI}
        />

        <SpatialBottomDock activeTab={activeTab} onSelectTab={setActiveTab} />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSuccess={(profile) => setUser(profile)}
        />
        </div>
      </div>
    </MotionConfig>
  )
}
