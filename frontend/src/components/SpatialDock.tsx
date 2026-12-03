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
    <div className="flex flex-col gap-3 border-b border-white/[0.06] bg-[#080C15]/75 px-4 py-3 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between sm:px-8">
      <div className="flex items-center gap-3">
        <span className="hidden text-[11px] font-semibold tracking-widest text-slate-500 uppercase sm:inline">
          {HUBS.find((h) => h.id === currentModule.hub)?.label}
        </span>
        <span className="hidden text-slate-700 sm:inline">/</span>
        <p className="text-xs text-slate-400">{currentModule.tagline}</p>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#111217] p-1">
        {hubModules.map((mod) => {
          const Icon = mod.icon
          const active = mod.id === activeTab
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectTab(mod.id)}
              className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="subRibbonActivePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-[#2563EB]"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{mod.label}</span>
            </button>
          )
        })}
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
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      <motion.nav
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        aria-label="Spatial hub navigation"
        className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/10 bg-[#111217]/95 p-1.5 shadow-xl shadow-black/60 backdrop-blur-xl"
      >
        {HUBS.map((hub) => {
          const Icon = hub.icon
          const active = currentModule.hub === hub.id
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => switchHub(hub.id)}
              className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active ? 'text-[#2563EB]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="bottomDockActiveHub"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-lg bg-[#2563EB]/12 ring-1 ring-[#2563EB]/35"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{hub.label}</span>
            </button>
          )
        })}
      </motion.nav>
    </div>
  )
}
