import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { IndexQuote } from '../types/market'
import { AnimatedNumber } from './AnimatedNumber'
import { Sparkline } from './Sparkline'
import { Tilt3DCard } from './Tilt3DCard'

interface IndexCardProps {
  index: IndexQuote
  selected: boolean
  onSelect: (symbol: string) => void
  delayMs?: number
}

export function IndexCard({ index, selected, onSelect, delayMs = 0 }: IndexCardProps) {
  const isPositive = index.change >= 0
  const low = index.day_low ?? index.price
  const high = index.day_high ?? index.price
  const range = high - low
  const rangePct = range > 0 ? Math.min(100, Math.max(0, ((index.price - low) / range) * 100)) : 50

  return (
    <Tilt3DCard maxTilt={6}>
      <motion.button
        type="button"
        onClick={() => onSelect(index.symbol)}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: delayMs / 1000, ease: [0.16, 1, 0.3, 1] }}
        whileTap={{ scale: 0.985 }}
        className={`relative h-full w-full overflow-hidden rounded-xl border p-4 text-left transition-colors ${
          selected
            ? 'border-[#00B386] bg-[var(--sp-surface)] shadow-md ring-1 ring-[#00B386]/25'
            : 'border-[var(--sp-border)] bg-[var(--sp-surface)] shadow-sm hover:border-[#00B386]/40 hover:shadow-md'
        }`}
      >
      {selected && (
        <motion.div
          layoutId="selectedIndexGlow"
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-[#00B386]"
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-[var(--sp-text-muted)] uppercase">
            {index.exchange}
          </span>
          <h3 className="text-sm font-bold text-[var(--sp-text)]">{index.name}</h3>
        </div>
        <span
          className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-xs font-semibold font-mono-num ${
            isPositive ? 'bg-[#00B386]/12 text-[#00B386]' : 'bg-[#EB5B3C]/12 text-[#EB5B3C]'
          }`}
        >
          {isPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {isPositive ? '+' : ''}
          {index.change_percent.toFixed(2)}%
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <AnimatedNumber value={index.price} className="text-xl font-bold text-[var(--sp-text)]" />
          <div className={`text-xs font-semibold font-mono-num ${isPositive ? 'text-[#00B386]' : 'text-[#EB5B3C]'}`}>
            {isPositive ? '+' : ''}
            {index.change.toFixed(2)}
          </div>
        </div>
        <Sparkline
          changePct={index.change_percent}
          points={index.sparkline}
          seed={Math.round(index.price)}
          className="h-8 w-20 shrink-0"
        />
      </div>

      {index.day_low !== null && index.day_high !== null && (
        <div className="mt-3 border-t border-[var(--sp-border)] pt-2.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sp-surface-muted)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${rangePct}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.15 + delayMs / 1000 }}
              className={`h-full rounded-full ${isPositive ? 'bg-[#00B386]' : 'bg-[#EB5B3C]'}`}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--sp-text-muted)] font-mono-num">
            <span>L: {index.day_low.toLocaleString('en-IN')}</span>
            <span>H: {index.day_high.toLocaleString('en-IN')}</span>
          </div>
        </div>
      )}
      </motion.button>
    </Tilt3DCard>
  )
}
