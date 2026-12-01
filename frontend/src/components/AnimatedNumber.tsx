import { useEffect, useRef, useState } from 'react'

interface AnimatedNumberProps {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  durationMs?: number
  className?: string
}

export function AnimatedNumber({
  value,
  decimals = 2,
  prefix = '',
  suffix = '',
  durationMs = 650,
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState<number>(value)
  const prevRef = useRef<number>(value)

  useEffect(() => {
    const startVal = prevRef.current
    const diff = value - startVal
    if (Math.abs(diff) < 1e-6) {
      setDisplay(value)
      return
    }

    let rafId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)
      // Cubic ease-out for crisp fintech number roll
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(startVal + diff * eased)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = value
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value, durationMs])

  const formatted = display.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span className={`font-mono-num ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
