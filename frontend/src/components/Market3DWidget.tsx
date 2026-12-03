import { RotateCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { StockMover } from '../types/market'

interface Market3DWidgetProps {
  stocks: StockMover[]
  selectedSymbol: string
  onSelectSymbol: (symbol: string) => void
}

export function Market3DWidget({ stocks, selectedSymbol, onSelectSymbol }: Market3DWidgetProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const angleRef = useRef<{ yaw: number; pitch: number; dragging: boolean; lastX: number; lastY: number }>({
    yaw: 0.55,
    pitch: 0.42,
    dragging: false,
    lastX: 0,
    lastY: 0,
  })
  const [autoSpin, setAutoSpin] = useState(true)

  const items = stocks.slice(0, 8)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || items.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0

    const render = () => {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth || 320
      const h = canvas.clientHeight || 220
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      if (autoSpin && !angleRef.current.dragging) {
        angleRef.current.yaw += 0.0045
      }

      const { yaw, pitch } = angleRef.current
      const cosY = Math.cos(yaw)
      const sinY = Math.sin(yaw)
      const cosP = Math.cos(pitch)
      const sinP = Math.sin(pitch)

      const project = (x: number, y: number, z: number) => {
        // Rotate around Y (yaw)
        const x1 = x * cosY - z * sinY
        const z1 = x * sinY + z * cosY
        // Rotate around X (pitch)
        const y2 = y * cosP - z1 * sinP
        const z2 = y * sinP + z1 * cosP
        const fov = 340
        const dist = 300 + z2
        const scale = fov / Math.max(80, dist)
        return {
          sx: w / 2 + x1 * scale,
          sy: h / 2 + 28 - y2 * scale,
          depth: z2,
          scale,
        }
      }

      // Draw subtle 3D floor grid
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'
      ctx.lineWidth = 1
      for (let g = -90; g <= 90; g += 30) {
        const p1 = project(g, 0, -90)
        const p2 = project(g, 0, 90)
        ctx.beginPath()
        ctx.moveTo(p1.sx, p1.sy)
        ctx.lineTo(p2.sx, p2.sy)
        ctx.stroke()

        const p3 = project(-90, 0, g)
        const p4 = project(90, 0, g)
        ctx.beginPath()
        ctx.moveTo(p3.sx, p3.sy)
        ctx.lineTo(p4.sx, p4.sy)
        ctx.stroke()
      }

      const maxAbs = Math.max(1, ...items.map((s) => Math.abs(s.change_percent)))
      const radius = 64

      // Compute 3D pillars arranged in a circle
      const pillars = items.map((s, idx) => {
        const theta = (idx / items.length) * Math.PI * 2
        const cx = Math.cos(theta) * radius
        const cz = Math.sin(theta) * radius
        const norm = Math.max(0.22, Math.abs(s.change_percent) / maxAbs)
        const height = 22 + norm * 62
        const centerProj = project(cx, height / 2, cz)
        return { s, cx, cz, height, depth: centerProj.depth }
      })

      // Painter's algorithm: draw back-to-front
      pillars.sort((a, b) => b.depth - a.depth)

      for (const p of pillars) {
        const hw = 10
        const pos = p.s.change_percent >= 0
        const isSel = p.s.symbol === selectedSymbol
        const topColor = isSel ? '#2563EB' : pos ? '#00C493' : '#F47155'
        const leftColor = isSel ? '#1D4ED8' : pos ? '#00B386' : '#EB5B3C'
        const rightColor = isSel ? '#1E40AF' : pos ? '#008F6B' : '#C94429'

        const corners = [
          project(p.cx - hw, 0, p.cz - hw),
          project(p.cx + hw, 0, p.cz - hw),
          project(p.cx + hw, 0, p.cz + hw),
          project(p.cx - hw, 0, p.cz + hw),
          project(p.cx - hw, p.height, p.cz - hw),
          project(p.cx + hw, p.height, p.cz - hw),
          project(p.cx + hw, p.height, p.cz + hw),
          project(p.cx - hw, p.height, p.cz + hw),
        ]

        const drawFace = (idxs: number[], color: string) => {
          ctx.beginPath()
          ctx.moveTo(corners[idxs[0]].sx, corners[idxs[0]].sy)
          for (let k = 1; k < idxs.length; k++) {
            ctx.lineTo(corners[idxs[k]].sx, corners[idxs[k]].sy)
          }
          ctx.closePath()
          ctx.fillStyle = color
          ctx.fill()
        }

        // Side faces (frontmost visible) + Top cap
        drawFace([0, 1, 5, 4], leftColor)
        drawFace([1, 2, 6, 5], rightColor)
        drawFace([2, 3, 7, 6], leftColor)
        drawFace([3, 0, 4, 7], rightColor)
        drawFace([4, 5, 6, 7], topColor)

        // Symbol label above pillar
        const labelPt = project(p.cx, p.height + 11, p.cz)
        ctx.font = '600 10px Inter, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillStyle = isDark ? '#E2E8F0' : '#1B1E28'
        ctx.fillText(p.s.symbol.replace('.NS', ''), labelPt.sx, labelPt.sy)
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [items, selectedSymbol, autoSpin])

  return (
    <div className="atelier-panel rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-[#00B386] uppercase">
            Interactive 3D Momentum
          </span>
          <h3 className="text-base font-bold text-[var(--sp-text)]">3D Sector Pillars</h3>
        </div>
        <button
          type="button"
          onClick={() => setAutoSpin((prev) => !prev)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            autoSpin
              ? 'border-[#00B386]/40 bg-[#00B386]/10 text-[#00B386]'
              : 'border-[var(--sp-border)] bg-[var(--sp-surface-muted)] text-[var(--sp-text-muted)]'
          }`}
        >
          <RotateCw className={`h-3 w-3 ${autoSpin ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
          {autoSpin ? 'Orbit' : 'Paused'}
        </button>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          angleRef.current.dragging = true
          angleRef.current.lastX = e.clientX
          angleRef.current.lastY = e.clientY
        }}
        onPointerMove={(e) => {
          if (!angleRef.current.dragging) return
          const dx = e.clientX - angleRef.current.lastX
          const dy = e.clientY - angleRef.current.lastY
          angleRef.current.lastX = e.clientX
          angleRef.current.lastY = e.clientY
          angleRef.current.yaw += dx * 0.01
          angleRef.current.pitch = Math.max(0.15, Math.min(1.15, angleRef.current.pitch + dy * 0.008))
        }}
        onPointerUp={() => {
          angleRef.current.dragging = false
        }}
        onPointerLeave={() => {
          angleRef.current.dragging = false
        }}
        className="mt-2 h-52 w-full cursor-grab rounded-xl bg-[var(--sp-surface-muted)] active:cursor-grabbing"
      />

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--sp-text-muted)]">
        <span>Drag to rotate 360°</span>
        <div className="flex flex-wrap gap-1">
          {items.slice(0, 4).map((s) => (
            <button
              key={s.symbol}
              type="button"
              onClick={() => onSelectSymbol(s.symbol)}
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                selectedSymbol === s.symbol
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[var(--sp-surface-muted)] text-[var(--sp-text-secondary)] hover:text-[#00B386]'
              }`}
            >
              {s.symbol.replace('.NS', '')}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
