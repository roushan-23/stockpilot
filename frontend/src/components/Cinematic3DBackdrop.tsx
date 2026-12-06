import { useEffect, useRef } from 'react'

interface StarParticle {
  x: number
  y: number
  z: number
  color: 'mint' | 'cyan' | 'coral'
}

export function Cinematic3DBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mouseRef = useRef({ nx: 0, ny: 0, tx: 0, ty: 0 })

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseRef.current.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      mouseRef.current.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let rafId = 0
    let t = 0

    // Seed warp-speed 3D particles
    const stars: StarParticle[] = Array.from({ length: 72 }, (_, i) => ({
      x: (((Math.sin(i * 45.164) * 43758.5453) % 1) * 2 - 1) * 1.4,
      y: (((Math.cos(i * 91.732) * 19341.123) % 1) * 2 - 1) * 1.1,
      z: 0.1 + (i / 72) * 1.8,
      color: i % 3 === 0 ? 'mint' : i % 3 === 1 ? 'cyan' : 'coral',
    }))

    const render = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = window.innerWidth
      const h = window.innerHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark'

      // Smooth cockpit camera parallax
      mouseRef.current.nx += (mouseRef.current.tx - mouseRef.current.nx) * 0.06
      mouseRef.current.ny += (mouseRef.current.ty - mouseRef.current.ny) * 0.06
      const px = mouseRef.current.nx
      const py = mouseRef.current.ny

      // Atmospheric background sky
      const bg = ctx.createLinearGradient(0, 0, 0, h)
      if (isDark) {
        bg.addColorStop(0, '#040814')
        bg.addColorStop(0.55, '#09152b')
        bg.addColorStop(1, '#050b18')
      } else {
        bg.addColorStop(0, '#d8e9ff')
        bg.addColorStop(0.54, '#e6f9f4')
        bg.addColorStop(1, '#cde0fa')
      }
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      const horizonY = h * 0.56 - py * 26
      const vanishX = w * 0.5 - px * 55

      // Glowing Cyber Sun / Core Portal at the Horizon
      const sunR = Math.min(w, h) * 0.22
      const sunGrad = ctx.createRadialGradient(vanishX, horizonY, 4, vanishX, horizonY, sunR * 1.9)
      sunGrad.addColorStop(0, isDark ? 'rgba(0, 245, 184, 0.36)' : 'rgba(0, 179, 134, 0.34)')
      sunGrad.addColorStop(0.45, isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(37, 99, 235, 0.20)')
      sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = sunGrad
      ctx.beginPath()
      ctx.arc(vanishX, horizonY, sunR * 1.9, 0, Math.PI * 2)
      ctx.fill()

      // Rotating wireframe horizon rings (sci-fi portal)
      ctx.save()
      ctx.translate(vanishX, horizonY)
      ctx.strokeStyle = isDark ? 'rgba(0, 245, 184, 0.22)' : 'rgba(0, 179, 134, 0.24)'
      ctx.lineWidth = 1.25
      ctx.setLineDash([12, 10])
      ctx.rotate(t * 0.18)
      ctx.beginPath()
      ctx.arc(0, 0, sunR * 0.85, 0, Math.PI * 2)
      ctx.stroke()
      ctx.rotate(-t * 0.32)
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(37, 99, 235, 0.20)'
      ctx.beginPath()
      ctx.arc(0, 0, sunR * 1.15, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // Synthwave / Arcade 3D Perspective Grid Floor
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, horizonY, w, h - horizonY)
      ctx.clip()

      // Horizon glow band
      const floorGlow = ctx.createLinearGradient(0, horizonY, 0, h)
      floorGlow.addColorStop(0, isDark ? 'rgba(0, 245, 184, 0.18)' : 'rgba(0, 179, 134, 0.14)')
      floorGlow.addColorStop(0.35, 'rgba(37, 99, 235, 0.04)')
      floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = floorGlow
      ctx.fillRect(0, horizonY, w, h - horizonY)

      // Receding perspective laser lines
      ctx.lineWidth = 1.2
      for (let i = -18; i <= 18; i++) {
        ctx.strokeStyle =
          Math.abs(i) % 3 === 0
            ? isDark
              ? 'rgba(0, 245, 184, 0.26)'
              : 'rgba(0, 179, 134, 0.24)'
            : isDark
              ? 'rgba(56, 189, 248, 0.14)'
              : 'rgba(37, 99, 235, 0.12)'
        ctx.beginPath()
        ctx.moveTo(vanishX + i * 18, horizonY)
        ctx.lineTo(vanishX + i * 210, h + 60)
        ctx.stroke()
      }

      // Fast-scrolling horizontal laser grid waves
      const speed = reducedMotion ? 0 : (t * 0.85) % 1
      for (let r = 0; r < 16; r++) {
        const norm = (r + speed) / 16
        const y = horizonY + Math.pow(norm, 2.4) * (h - horizonY + 40)
        ctx.strokeStyle = isDark ? `rgba(0, 245, 184, ${0.06 + norm * 0.28})` : `rgba(37, 99, 235, ${0.05 + norm * 0.22})`
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      ctx.restore()

      // Low-poly 3D wireframe peaks flanking the horizon
      ctx.save()
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(37, 99, 235, 0.22)'
      ctx.fillStyle = isDark ? 'rgba(9, 20, 42, 0.55)' : 'rgba(210, 228, 252, 0.45)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(0, horizonY)
      const peaks = [0.06, 0.14, 0.23, 0.34, 0.44, 0.56, 0.68, 0.78, 0.88, 0.96]
      const heights = [48, 92, 38, 66, 22, 20, 62, 102, 44, 72]
      for (let i = 0; i < peaks.length; i++) {
        const peakX = peaks[i] * w - px * 16
        const peakY = horizonY - heights[i] - Math.sin(t * 0.8 + i) * 3
        ctx.lineTo(peakX, peakY)
      }
      ctx.lineTo(w, horizonY)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // 3D Warp-speed particles flying past the camera
      const colors = {
        mint: isDark ? '0, 245, 184' : '0, 179, 134',
        cyan: isDark ? '56, 189, 248' : '37, 99, 235',
        coral: isDark ? '255, 107, 74' : '235, 91, 60',
      }

      for (const s of stars) {
        const prevZ = s.z
        if (!reducedMotion) {
          s.z -= 0.0085
          if (s.z <= 0.08) {
            s.z = 1.9
            s.x = (((Math.sin(t * 17 + s.y * 50) * 1.4) % 1.4) - 0.7) * 2
            s.y = (((Math.cos(t * 13 + s.x * 50) * 1.1) % 1.1) - 0.55) * 2
          }
        }
        const k1 = 1 / s.z
        const k0 = 1 / prevZ
        const x1 = vanishX + (s.x - px * 0.25) * w * 0.48 * k1
        const y1 = horizonY * 0.88 + (s.y - py * 0.22) * h * 0.45 * k1
        const x0 = vanishX + (s.x - px * 0.25) * w * 0.48 * k0
        const y0 = horizonY * 0.88 + (s.y - py * 0.22) * h * 0.45 * k0

        if (x1 < -50 || x1 > w + 50 || y1 < -50 || y1 > h + 50) continue
        const alpha = Math.max(0.15, Math.min(0.85, (1.9 - s.z) * 0.55))
        ctx.strokeStyle = `rgba(${colors[s.color]}, ${alpha})`
        ctx.lineWidth = Math.max(1.2, (1.9 - s.z) * 2.1)
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()

        // Glowing particle head
        ctx.fillStyle = `rgba(${colors[s.color]}, ${Math.min(1, alpha + 0.2)})`
        ctx.beginPath()
        ctx.arc(x1, y1, Math.max(1.3, (1.9 - s.z) * 1.4), 0, Math.PI * 2)
        ctx.fill()
      }

      if (!reducedMotion) {
        t += 0.016
        rafId = window.requestAnimationFrame(render)
      }
    }

    rafId = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  )
}
