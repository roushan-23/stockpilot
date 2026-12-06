import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { HUBS, MODULES } from '../navigation/modules'

interface WorkspaceSidebarProps {
  activeTab: string
  onSelectTab: (id: string) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  onOpenPalette: () => void
}

export function WorkspaceSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenPalette,
}: WorkspaceSidebarProps) {
  const renderNavContent = (isCompact: boolean, isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-[var(--sp-border)] px-3.5">
        <button
          type="button"
          onClick={() => {
            onSelectTab('dashboard')
            if (isMobile) onCloseMobile()
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00B386] text-white shadow-sm">
            <BarChart3 className="h-5 w-5" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-bold tracking-tight text-[var(--sp-text)]">
                  StockPilot
                </span>
                <span className="rounded bg-[#00B386]/12 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#00B386] uppercase">
                  PRO
                </span>
              </div>
              <span className="block truncate text-[10px] font-medium tracking-wider text-[var(--sp-text-muted)] uppercase">
                Alpha Equity
              </span>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[var(--sp-text-muted)] hover:bg-[var(--sp-surface-hover)] hover:text-[var(--sp-text)]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-[var(--sp-text-muted)] transition-colors hover:bg-[var(--sp-surface-hover)] hover:text-[var(--sp-text)] lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Quick Search Trigger */}
      <div className="px-3 pt-3 pb-1">
        <button
          type="button"
          onClick={() => {
            onOpenPalette()
            if (isMobile) onCloseMobile()
          }}
          className={`flex w-full items-center gap-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2.5 py-2 text-xs text-[var(--sp-text-muted)] transition-colors hover:border-[#00B386]/40 hover:text-[var(--sp-text)] ${
            isCompact ? 'justify-center' : 'justify-between'
          }`}
          title="Quick Jump (Ctrl + K)"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#00B386]" />
            {!isCompact && <span>Quick Jump...</span>}
          </span>
          {!isCompact && (
            <kbd className="rounded border border-[var(--sp-border)] bg-[var(--sp-surface)] px-1.5 py-0.5 text-[10px] font-mono-num">
              Ctrl K
            </kbd>
          )}
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3" aria-label="Workspace navigation">
        {HUBS.map((hub) => {
          const hubModules = MODULES.filter((m) => m.hub === hub.id)
          return (
            <div key={hub.id}>
              {!isCompact && (
                <div className="mb-1.5 px-2.5 text-[10px] font-bold tracking-widest text-[var(--sp-text-muted)] uppercase">
                  {hub.label}
                </div>
              )}
              <div className="space-y-0.5">
                {hubModules.map((mod) => {
                  const Icon = mod.icon
                  const active = mod.id === activeTab
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(mod.id)
                        if (isMobile) onCloseMobile()
                      }}
                      title={isCompact ? mod.label : undefined}
                      className={`group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-xs font-medium transition-all ${
                        isCompact ? 'justify-center' : ''
                      } ${
                        active
                          ? 'bg-[#00B386] font-semibold text-white shadow-sm'
                          : 'text-[var(--sp-text-secondary)] hover:bg-[var(--sp-surface-hover)] hover:text-[var(--sp-text)]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active
                            ? 'text-white'
                            : 'text-[var(--sp-text-muted)] group-hover:text-[#00B386]'
                        }`}
                      />
                      {!isCompact && <span className="truncate">{mod.label}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Market Status Footer */}
      {!isCompact && (
        <div className="border-t border-[var(--sp-border)] p-3">
          <div className="flex items-center justify-between rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="animate-live-dot h-2 w-2 rounded-full bg-[#00B386]" />
              <span className="text-[11px] font-semibold text-[var(--sp-text)]">NSE · BSE</span>
            </div>
            <span className="text-[10px] font-medium text-[var(--sp-text-muted)]">Yahoo Feed</span>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--sp-border)] bg-[var(--sp-surface)] backdrop-blur-xl transition-all duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-[72px]' : 'w-[244px]'
        }`}
      >
        {renderNavContent(collapsed, false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 z-10 w-[256px] border-r border-[var(--sp-border)] bg-[var(--sp-surface)] shadow-2xl"
            >
              {renderNavContent(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
