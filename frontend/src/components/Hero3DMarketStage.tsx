import { useEffect, useRef } from 'react'
import type { StockMover } from '../types/market'

interface Hero3DMarketStageProps {
  stocks: StockMover[]
  selectedSymbol: string
  onSelectSymbol: (symbol: string) => void
}

export function Hero3DMarketStage({
  stocks,
  selectedSymbol,
  onSelectSymbol,
}: Hero3DMarketStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rotRef = useRef({ yaw: 0.4, pitch: 0.28, dragging: false, lastX: 0, lastY: 0 })
  const hitNodesRef = useRef<Array<{ x: number; y: number; r: number; symbol: string }>>([])

  const nodes = stocks.slice(0, 8)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0

    const render = () => {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth || 340
      const h = canvas.clientHeight || 200
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      if (!rotRef.current.dragging) {
        rotRef.current.yaw += 0.0055
      }

      const { yaw, pitch } = rotRef.current
      const cosY = Math.cos(yaw)
      const sinY = Math.sin(yaw)
      const cosP = Math.cos(pitch)
      const sinP = Math.sin(pitch)

      const project = (x: number, y: number, z: number) => {
        const x1 = x * cosY - z * sinY
        const z1 = x * sinY + z * cosY
        const y2 = y * cosP - z1 * sinP
        const z2 = y * sinP + z1 * cosP
        const fov = 320
        const scale = fov / Math.max(100, 290 + z2)
        return {
          sx: w / 2 + x1 * scale,
          sy: h / 2 + y2 * scale,
          depth: z2,
          scale,
        }
      }

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
      const globeR = 54

      // Draw 3D Wireframe Globe (latitude & longitude rings)
      ctx.lineWidth = 1
      const latAngles = [-0.85, -0.4, 0, 0.4, 0.85]
      for (const lat of latAngles) {
        const rRing = Math.cos(lat) * globeR
        const yRing = Math.sin(lat) * globeR
        ctx.beginPath()
        for (let i = 0; i <= 36; i++) {
          const a = (i / 36) * Math.PI * 2
          const p = project(Math.cos(a) * rRing, yRing, Math.sin(a) * rRing)
          if (i === 0) ctx.moveTo(p.sx, p.sy)
          else ctx.lineTo(p.sx, p.sy)
        }
        ctx.strokeStyle = isDark ? 'rgba(0, 179, 134, 0.25)' : 'rgba(0, 179, 134, 0.30)'
        ctx.stroke()
      }

      for (let lon = 0; lon < 6; lon++) {
        const phi = (lon / 6) * Math.PI
        ctx.beginPath()
        for (let i = 0; i <= 36; i++) {
          const t = (i / 36) * Math.PI * 2
          const x = Math.cos(t) * Math.cos(phi) * globeR
          const y = Math.sin(t) * globeR
          const z = Math.cos(t) * Math.sin(phi) * globeR
          const p = project(x, y, z)
          if (i === 0) ctx.moveTo(p.sx, p.sy)
          else ctx.lineTo(p.sx, p.sy)
        }
        ctx.strokeStyle = isDark ? 'rgba(37, 99, 235, 0.22)' : 'rgba(37, 99, 235, 0.20)'
        ctx.stroke()
      }

      // Draw inner 3D core glow
      const coreGrad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, globeR * 1.1)
      coreGrad.addColorStop(0, 'rgba(0, 179, 134, 0.24)')
      coreGrad.addColorStop(1, 'rgba(0, 179, 134, 0)')
      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, globeR * 1.1, 0, Math.PI * 2)
      ctx.fill()

      // Orbiting 3D stock satellites
      const orbitR = 92
      const projectedNodes = nodes.map((s, i) => {
        const theta = (i / Math.max(1, nodes.length)) * Math.PI * 2
        const yOff = Math.sin(i * 1.7) * 32
        const p = project(Math.cos(theta) * orbitR, yOff, Math.sin(theta) * orbitR)
        return { s, p }
      })

      projectedNodes.sort((a, b) => b.p.depth - a.p.depth)
      const hits: Array<{ x: number; y: number; r: number; symbol: string }> = []

      for (const { s, p } of projectedNodes) {
        const isSel = s.symbol === selectedSymbol
        const pos = s.change_percent >= 0
        const color = isSel ? '#2563EB' : pos ? '#00B386' : '#EB5B3C'
        const depthAlpha = Math.max(0.45, Math.min(1, 0.78 - p.depth / 220))
        const radius = (isSel ? 7 : 5) * p.scale

        // Tether line from globe center
        ctx.beginPath()
        ctx.moveTo(w / 2, h / 2)
        ctx.lineTo(p.sx, p.sy)
        ctx.strokeStyle = isSel
          ? 'rgba(37, 99, 235, 0.45)'
          : isDark
            ? 'rgba(255,255,255,0.08)'
            : 'rgba(15,23,42,0.08)'
        ctx.lineWidth = 1
        ctx.stroke()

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

        // Floating ticker label
        ctx.font = `${isSel ? '700' : '600'} ${Math.round(9.5 * Math.max(0.85, p.scale))}px Inter, sans-serif`
        ctx.textAlign = 'center'
        ctx.fillStyle = isDark ? '#F1F5F9' : '#1B1E28'
        ctx.fillText(s.symbol.replace('.NS', ''), p.sx, p.sy - radius - 4)
        ctx.restore()

        hits.push({ x: p.sx, y: p.sy, r: Math.max(14, radius + 8), symbol: s.symbol })
      }

      hitNodesRef.current = hits
      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [nodes, selectedSymbol])

  return (
    <div className="relative flex flex-col items-center">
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
        className="h-44 w-full cursor-grab rounded-xl active:cursor-grabbing sm:w-80"
        title="Drag to spin 3D Market Globe · Click any stock node"
      />
      <span className="mt-1 text-[10px] font-semibold tracking-wide text-[var(--sp-text-muted)]">
        3D Market Globe · Drag to orbit · Click node
      </span>
    </div>
  )
}
