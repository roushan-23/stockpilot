import { Menu, Rocket } from 'lucide-react'
import { useState } from 'react'
import { NAV_ITEMS, Sidebar } from './components/Sidebar'
import { MarketDashboard } from './pages/MarketDashboard'

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard')
  const [mobileOpen, setMobileOpen] = useState<boolean>(false)

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab)

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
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

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="hidden sm:inline">Currency: INR (₹)</span>
            <span className="rounded-md border border-slate-800 bg-[#111827] px-2.5 py-1 font-medium text-emerald-400">
              NSE / BSE
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'dashboard' ? (
            <MarketDashboard />
          ) : (
            <div className="mx-auto mt-12 max-w-lg rounded-xl border border-slate-800 bg-[#111827] p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Rocket className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-white">{currentNav?.label}</h2>
              <p className="mt-2 text-sm text-slate-400">
                Scheduled for <span className="font-semibold text-emerald-400">Phase {currentNav?.phase}</span>.
                Phase 1 focuses on core architecture, database schema, and the live Market Dashboard.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="mt-6 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Back to Market Dashboard
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
