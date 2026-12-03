interface SparklineProps {
  changePct: number
  points?: number[]
  seed?: number
  className?: string
}

export function Sparkline({
  changePct,
  points,
  seed = 1,
  className = 'h-8 w-20',
}: SparklineProps) {
  const isUp = changePct >= 0
  const stroke = isUp ? '#00B386' : '#EB5B3C'
  const w = 80
  const h = 32

  const raw =
    points && points.length >= 2
      ? points
      : Array.from({ length: 8 }, (_, i) => {
          const t = i / 7
          const wave =
            Math.sin((i + 1) * 1.45 + seed * 0.9) * 0.18 + Math.cos(i * 2.1 + seed) * 0.08
          const trend = isUp ? t * 0.65 : (1 - t) * 0.65
          return Math.max(0.08, Math.min(0.95, 0.18 + trend + wave * 0.45))
        })

  const min = Math.min(...raw)
  const max = Math.max(...raw)
  const span = max - min || 1

  const pts = raw.map((v, i) => {
    const x = (i / (raw.length - 1)) * w
    const y = h - 4 - ((v - min) / span) * (h - 8)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const linePath = `M ${pts.join(' L ')}`
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`
  const gradId = `spark-${isUp ? 'up' : 'dn'}-${Math.abs(seed)}`

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
