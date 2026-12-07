import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { StockMover } from '../types/market'

interface Hero3DMarketStageProps {
  stocks: StockMover[]
  selectedSymbol: string
  onSelectSymbol: (symbol: string) => void
}

const CYBER_CYAN_GLOBE_PALETTE = {
  latRgb: '6, 182, 212',
  lonRgb: '59, 130, 246',
  coreRgb: '6, 182, 212',
  reticle1: '34, 211, 238',
  reticle2: '99, 102, 241',
} as const

export function Hero3DMarketStage({
  stocks,
  selectedSymbol,
  onSelectSymbol,
}: Hero3DMarketStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rotRef = useRef({ yaw: 0.4, pitch: 0.28, dragging: false, lastX: 0, lastY: 0 })
  const hitNodesRef = useRef<Array<{ x: number; y: number; r: number; symbol: string }>>([])
  const [autoSpin, setAutoSpin] = useState(true)
  const autoSpinRef = useRef(true)

  useEffect(() => {
    autoSpinRef.current = autoSpin
  }, [autoSpin])

  const nodes = stocks.slice(0, 10)
  const activeNode = stocks.find((s) => s.symbol === selectedSymbol) ?? nodes[0]
  const nodesRef = useRef(nodes)
  const selectedRef = useRef(selectedSymbol)

  useEffect(() => {
    nodesRef.current = nodes
  }, [nodes])

  useEffect(() => {
    selectedRef.current = selectedSymbol
  }, [selectedSymbol])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let rafId = 0

    const render = () => {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth || 420
      const h = canvas.clientHeight || 270
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      if (!reducedMotion && autoSpinRef.current && !rotRef.current.dragging) {
        rotRef.current.yaw += 0.0055
      }

      const { yaw, pitch } = rotRef.current
      const cosY = Math.cos(yaw)
      const sinY = Math.sin(yaw)
      const cosP = Math.cos(pitch)
      const sinP = Math.sin(pitch)

      const minDim = Math.min(w, h)
      const globeR = Math.max(42, Math.min(74, minDim * 0.25))
      const orbitR = Math.max(72, Math.min(132, minDim * 0.42, w * 0.31))

      const project = (x: number, y: number, z: number) => {
        const x1 = x * cosY - z * sinY
        const z1 = x * sinY + z * cosY
        const y2 = y * cosP - z1 * sinP
        const z2 = y * sinP + z1 * cosP
        const fov = 340
        const scale = fov / Math.max(110, 300 + z2)
        return {
          sx: w / 2 + x1 * scale,
          sy: h / 2 + y2 * scale,
          depth: z2,
          scale,
        }
      }

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
      const pal = CYBER_CYAN_GLOBE_PALETTE

      // Outer subtle equatorial orbit ring
      ctx.beginPath()
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2
        const p = project(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR)
        if (i === 0) ctx.moveTo(p.sx, p.sy)
        else ctx.lineTo(p.sx, p.sy)
      }
      ctx.strokeStyle = `rgba(${pal.latRgb}, ${isDark ? 0.24 : 0.28})`
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      ctx.stroke()
      ctx.setLineDash([])

      // Draw 3D Wireframe Globe (latitude & longitude rings)
      ctx.lineWidth = 1.15
      const latAngles = [-0.85, -0.4, 0, 0.4, 0.85]
      for (const lat of latAngles) {
        const rRing = Math.cos(lat) * globeR
        const yRing = Math.sin(lat) * globeR
        ctx.beginPath()
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2
          const p = project(Math.cos(a) * rRing, yRing, Math.sin(a) * rRing)
          if (i === 0) ctx.moveTo(p.sx, p.sy)
          else ctx.lineTo(p.sx, p.sy)
        }
        ctx.strokeStyle = `rgba(${pal.latRgb}, ${isDark ? 0.44 : 0.50})`
        ctx.stroke()
      }

      for (let lon = 0; lon < 6; lon++) {
        const phi = (lon / 6) * Math.PI
        ctx.beginPath()
        for (let i = 0; i <= 40; i++) {
          const t = (i / 40) * Math.PI * 2
          const x = Math.cos(t) * Math.cos(phi) * globeR
          const y = Math.sin(t) * globeR
          const z = Math.cos(t) * Math.sin(phi) * globeR
          const p = project(x, y, z)
          if (i === 0) ctx.moveTo(p.sx, p.sy)
          else ctx.lineTo(p.sx, p.sy)
        }
        ctx.strokeStyle = `rgba(${pal.lonRgb}, ${isDark ? 0.36 : 0.42})`
        ctx.stroke()
      }

      // Draw inner 3D core glow
      const coreGrad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, globeR * 1.25)
      coreGrad.addColorStop(0, `rgba(${pal.coreRgb}, 0.42)`)
      coreGrad.addColorStop(0.58, `rgba(${pal.lonRgb}, 0.16)`)
      coreGrad.addColorStop(1, `rgba(${pal.coreRgb}, 0)`)
      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, globeR * 1.25, 0, Math.PI * 2)
      ctx.fill()

      // Rotating sci-fi HUD targeting reticles around the globe
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.lineWidth = 1.5
      ctx.strokeStyle = `rgba(${pal.reticle1}, ${isDark ? 0.52 : 0.56})`
      for (let seg = 0; seg < 4; seg++) {
        const startA = yaw * 1.1 + seg * (Math.PI / 2)
        ctx.beginPath()
        ctx.arc(0, 0, globeR * 1.32, startA, startA + 0.55)
        ctx.stroke()
      }
      ctx.strokeStyle = `rgba(${pal.reticle2}, ${isDark ? 0.42 : 0.44})`
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(0, 0, globeR * 1.46, -yaw * 0.8, -yaw * 0.8 + Math.PI * 1.4)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      // Orbiting 3D stock satellites
      const currentNodes = nodesRef.current
      const curSelected = selectedRef.current
      const projectedNodes = currentNodes.map((s, i) => {
        const theta = (i / Math.max(1, currentNodes.length)) * Math.PI * 2
        const yOff = Math.sin(i * 1.7) * (globeR * 0.58)
        const p = project(Math.cos(theta) * orbitR, yOff, Math.sin(theta) * orbitR)
        return { s, p }
      })

      projectedNodes.sort((a, b) => b.p.depth - a.p.depth)
      const hits: Array<{ x: number; y: number; r: number; symbol: string }> = []
      const labelQueue: Array<{
        symbol: string
        label: string
        sx: number
        sy: number
        depth: number
        scale: number
        radius: number
        depthAlpha: number
        isSel: boolean
      }> = []

      for (const { s, p } of projectedNodes) {
        const isSel = s.symbol === curSelected
        const pos = s.change_percent >= 0
        const color = isSel ? '#06B6D4' : pos ? '#00B386' : '#EB5B3C'
        const depthAlpha = Math.max(0.45, Math.min(1, 0.8 - p.depth / 220))
        const radius = (isSel ? 7.5 : 5.2) * p.scale

        // Tether line from globe center
        ctx.beginPath()
        ctx.moveTo(w / 2, h / 2)
        ctx.lineTo(p.sx, p.sy)
        ctx.strokeStyle = isSel
          ? 'rgba(6, 182, 212, 0.55)'
          : isDark
            ? 'rgba(255,255,255,0.09)'
            : 'rgba(15,23,42,0.09)'
        ctx.lineWidth = isSel ? 1.4 : 1
        ctx.stroke()

        // Selected halo ring
        if (isSel) {
          ctx.beginPath()
          ctx.arc(p.sx, p.sy, radius + 4, 0, Math.PI * 2)
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.55)'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }

        // 3D Sphere node
        ctx.save()
        ctx.globalAlpha = depthAlpha
        const grad = ctx.createRadialGradient(
          p.sx - radius * 0.3,
          p.sy - radius * 0.3,
          1,
          p.sx,
          p.sy,
          radius,
        )
        grad.addColorStop(0, '#ffffff')
        grad.addColorStop(0.4, color)
        grad.addColorStop(1, color)
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        labelQueue.push({
          symbol: s.symbol,
          label: s.symbol.replace('.NS', ''),
          sx: p.sx,
          sy: p.sy,
          depth: p.depth,
          scale: p.scale,
          radius,
          depthAlpha,
          isSel,
        })
        hits.push({ x: p.sx, y: p.sy, r: Math.max(15, radius + 9), symbol: s.symbol })
      }

      // Render ticker labels near-to-far (selected first) with 2D collision avoidance
      labelQueue.sort((a, b) => {
        if (a.isSel !== b.isSel) return a.isSel ? -1 : 1
        return a.depth - b.depth
      })
      const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
      const overlapsPlaced = (x1: number, y1: number, x2: number, y2: number) =>
        placedBoxes.some((b) => !(x2 < b.x1 || x1 > b.x2 || y2 < b.y1 || y1 > b.y2))

      for (const item of labelQueue) {
        const fontSize = Math.round(10 * Math.max(0.88, item.scale))
        ctx.font = `${item.isSel ? '700' : '600'} ${fontSize}px Inter, sans-serif`
        const textW = ctx.measureText(item.label).width
        const padX = 4
        const boxW = textW + padX * 2
        const boxH = fontSize + 4
        const labelX = Math.max(boxW / 2 + 4, Math.min(w - boxW / 2 - 4, item.sx))
        const candidates = [
          item.sy - item.radius - 10,
          item.sy + item.radius + 10,
        ]

        let chosenY: number | null = null
        for (const cy of candidates) {
          const clampedY = Math.max(boxH / 2 + 4, Math.min(h - boxH / 2 - 4, cy))
          const x1 = labelX - boxW / 2 - 2
          const y1 = clampedY - boxH / 2 - 2
          const x2 = labelX + boxW / 2 + 2
          const y2 = clampedY + boxH / 2 + 2
          if (item.isSel || !overlapsPlaced(x1, y1, x2, y2)) {
            chosenY = clampedY
            placedBoxes.push({ x1, y1, x2, y2 })
            break
          }
        }
        if (chosenY === null) continue

        ctx.save()
        ctx.globalAlpha = item.isSel ? 1 : item.depthAlpha
        ctx.fillStyle = isDark ? 'rgba(10, 14, 28, 0.72)' : 'rgba(255, 255, 255, 0.78)'
        ctx.beginPath()
        ctx.roundRect(labelX - boxW / 2, chosenY - boxH / 2, boxW, boxH, 4)
        ctx.fill()

        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = item.isSel ? '#06B6D4' : isDark ? '#F1F5F9' : '#1B1E28'
        ctx.fillText(item.label, labelX, chosenY)
        ctx.restore()
      }

      hitNodesRef.current = hits
      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  return (
    <div
      className="relative flex w-full flex-col overflow-hidden rounded-2xl border bg-[var(--sp-surface)]/80 backdrop-blur-md"
      style={{
        borderColor: 'color-mix(in srgb, var(--sp-ui) 36%, transparent)',
        boxShadow: '0 0 28px -6px var(--sp-ui-glow)',
      }}
    >
      {/* Sci-Fi Corner Reticles */}
      <span
        className="pointer-events-none absolute top-1.5 left-1.5 z-20 h-2.5 w-2.5 border-t-2 border-l-2"
        style={{ borderColor: 'var(--sp-ui)' }}
      />
      <span
        className="pointer-events-none absolute top-1.5 right-1.5 z-20 h-2.5 w-2.5 border-t-2 border-r-2"
        style={{ borderColor: 'var(--sp-ui)' }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 left-1.5 z-20 h-2.5 w-2.5 border-b-2 border-l-2"
        style={{ borderColor: 'var(--sp-ui-2)' }}
      />
      <span
        className="pointer-events-none absolute right-1.5 bottom-1.5 z-20 h-2.5 w-2.5 border-r-2 border-b-2"
        style={{ borderColor: 'var(--sp-ui-2)' }}
      />
      {/* Top Globe HUD */}
      <div className="flex items-center justify-between border-b border-[var(--sp-border)]/70 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--sp-ui)' }}
          />
          <span className="text-[11px] font-bold tracking-wider text-[var(--sp-text)] uppercase">
            3D Market Globe
          </span>
          <span
            className="hidden rounded px-1.5 py-0.5 text-[10px] font-semibold sm:inline-block"
            style={{ backgroundColor: 'var(--sp-ui-soft)', color: 'var(--sp-ui)' }}
          >
            {nodes.length} Orbiting Nodes
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoSpin((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1 text-[10px] font-semibold text-[var(--sp-text-secondary)] transition-colors hover:border-[var(--sp-ui)]/45 hover:text-[var(--sp-ui)]"
            title={autoSpin ? 'Pause globe rotation' : 'Resume globe rotation'}
          >
            {autoSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span className="hidden sm:inline">{autoSpin ? 'Auto' : 'Paused'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              rotRef.current.yaw = 0.4
              rotRef.current.pitch = 0.28
            }}
            className="inline-flex items-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-1 text-[var(--sp-text-muted)] transition-colors hover:border-[var(--sp-ui)]/45 hover:text-[var(--sp-ui)]"
            title="Reset globe orientation"
            aria-label="Reset globe orientation"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Canvas */}
      <div className="relative bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.10)_0%,rgba(99,102,241,0.05)_48%,transparent_75%)]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            rotRef.current.dragging = true
            rotRef.current.lastX = e.clientX
            rotRef.current.lastY = e.clientY
          }}
          onPointerMove={(e) => {
            if (!rotRef.current.dragging) return
            const dx = e.clientX - rotRef.current.lastX
            const dy = e.clientY - rotRef.current.lastY
            rotRef.current.lastX = e.clientX
            rotRef.current.lastY = e.clientY
            rotRef.current.yaw += dx * 0.01
            rotRef.current.pitch = Math.max(-0.8, Math.min(0.8, rotRef.current.pitch + dy * 0.008))
          }}
          onPointerUp={(e) => {
            rotRef.current.dragging = false
            const rect = e.currentTarget.getBoundingClientRect()
            const cx = e.clientX - rect.left
            const cy = e.clientY - rect.top
            const hit = hitNodesRef.current.find(
              (n) => Math.hypot(n.x - cx, n.y - cy) <= n.r,
            )
            if (hit) onSelectSymbol(hit.symbol)
          }}
          onPointerLeave={() => {
            rotRef.current.dragging = false
          }}
          className="h-56 w-full cursor-grab touch-none active:cursor-grabbing sm:h-64"
          title="Drag to spin 3D Market Globe · Click any stock node"
        />
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sp-border)]/70 bg-[var(--sp-surface-muted)]/60 px-3.5 py-2 text-[11px]">
        {activeNode ? (
          <div className="flex items-center gap-2 font-mono-num">
            <span className="font-bold text-[var(--sp-text)]">
              {activeNode.symbol.replace('.NS', '')}
            </span>
            <span className="text-[var(--sp-text-secondary)]">
              ₹{activeNode.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span
              className={`font-semibold ${
                activeNode.change_percent >= 0 ? 'text-[#00B386]' : 'text-[#EB5B3C]'
              }`}
            >
              {activeNode.change_percent >= 0 ? '+' : ''}
              {activeNode.change_percent.toFixed(2)}%
            </span>
          </div>
        ) : (
          <span className="text-[var(--sp-text-muted)]">Live Equity Nodes</span>
        )}
        <span className="text-[10px] font-medium text-[var(--sp-text-muted)]">
          Drag to orbit · Click node
        </span>
      </div>
    </div>
  )
}
