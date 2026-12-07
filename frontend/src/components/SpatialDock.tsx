import { motion } from 'framer-motion'
import { HUBS, MODULES, type HubId } from '../navigation/modules'

interface SpatialDockProps {
  activeTab: string
  onSelectTab: (id: string) => void
}

export function SpatialSubRibbon({ activeTab, onSelectTab }: SpatialDockProps) {
  const currentModule = MODULES.find((m) => m.id === activeTab) ?? MODULES[0]
  const hubModules = MODULES.filter((m) => m.hub === currentModule.hub)

  return (
    <div className="border-b border-[var(--sp-border)] bg-[var(--sp-surface)]/75 px-4 py-2.5 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase"
            style={{
              backgroundColor: 'var(--sp-ui-soft)',
              color: 'var(--sp-ui)',
              border: '1px solid color-mix(in srgb, var(--sp-ui) 35%, transparent)',
            }}
          >
            SECTOR // {HUBS.find((h) => h.id === currentModule.hub)?.label}
          </span>
          <p className="truncate text-xs text-[var(--sp-text-muted)]">{currentModule.tagline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-muted)]/85 p-1">
          {hubModules.map((mod) => {
            const Icon = mod.icon
            const active = mod.id === activeTab
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onSelectTab(mod.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active ? 'text-white' : 'text-[var(--sp-text-secondary)] hover:text-[var(--sp-text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="subRibbonActivePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="ui-btn-accent absolute inset-0 rounded-lg"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{mod.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function SpatialBottomDock({ activeTab, onSelectTab }: SpatialDockProps) {
  const currentModule = MODULES.find((m) => m.id === activeTab) ?? MODULES[0]

  const switchHub = (hubId: HubId) => {
    if (currentModule.hub === hubId) return
    const first = MODULES.find((m) => m.hub === hubId)
    if (first) onSelectTab(first.id)
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <motion.nav
        initial={{ y: 28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        aria-label="Spatial hub navigation"
        className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border bg-[var(--sp-surface)]/90 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
        style={{ borderColor: 'color-mix(in srgb, var(--sp-ui) 40%, transparent)' }}
      >
        {HUBS.map((hub) => {
          const Icon = hub.icon
          const active = currentModule.hub === hub.id
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => switchHub(hub.id)}
              style={active ? { color: 'var(--sp-ui)' } : undefined}
              className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold tracking-wide uppercase transition-all ${
                active
                  ? ''
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottomDockActiveHub"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-xl"
                  style={{
                    backgroundColor: 'var(--sp-ui-soft)',
                    border: '1px solid color-mix(in srgb, var(--sp-ui) 55%, transparent)',
                  }}
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10 hidden sm:inline">{hub.label}</span>
            </button>
          )
        })}
      </motion.nav>
    </div>
  )
}
