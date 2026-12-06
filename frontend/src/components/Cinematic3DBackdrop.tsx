import { useEffect, useRef } from 'react'

interface DepthOrb {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  r: number
  hue: 'mint' | 'blue' | 'coral'
  alpha: number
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

    // Seed 3D floating orbs in [-1..1] normalized space + Z depth [0.15..1.5]
    const orbs: DepthOrb[] = Array.from({ length: 34 }, (_, i) => ({
      x: ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 2 - 1,
      y: ((Math.cos(i * 78.233) * 19341.123) % 1) * 2 - 1,
      z: 0.25 + ((i * 0.037) % 1.25),
      vx: (((i % 5) - 2) * 0.00025),
      vy: (((i % 3) - 1) * 0.00022),
      vz: 0.0014 + (i % 4) * 0.00035,
      r: i % 6 === 0 ? 58 : 8 + (i % 5) * 6,
      hue: i % 3 === 0 ? 'mint' : i % 3 === 1 ? 'blue' : 'coral',
      alpha: i % 6 === 0 ? 0.22 : 0.48,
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

      // Smooth pointer parallax interpolation
      mouseRef.current.nx += (mouseRef.current.tx - mouseRef.current.nx) * 0.05
      mouseRef.current.ny += (mouseRef.current.ty - mouseRef.current.ny) * 0.05
      const px = mouseRef.current.nx
      const py = mouseRef.current.ny

      // Base sky / studio atmospheric gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h)
      if (isDark) {
        bgGrad.addColorStop(0, '#070b14')
        bgGrad.addColorStop(0.5, '#0b1324')
        bgGrad.addColorStop(1, '#09141d')
      } else {
        bgGrad.addColorStop(0, '#d5e4f8')
        bgGrad.addColorStop(0.5, '#e2f4ef')
        bgGrad.addColorStop(1, '#d8e3f7')
      }
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, w, h)

      // Volumetric animated 3D aurora glows
      const glow1X = w * (0.2 + Math.sin(t * 0.35) * 0.08 - px * 0.04)
      const glow1Y = h * (0.18 + Math.cos(t * 0.28) * 0.06 - py * 0.04)
      const g1 = ctx.createRadialGradient(glow1X, glow1Y, 10, glow1X, glow1Y, Math.max(w, h) * 0.46)
      g1.addColorStop(0, isDark ? 'rgba(0, 179, 134, 0.22)' : 'rgba(0, 179, 134, 0.26)')
      g1.addColorStop(1, 'rgba(0, 179, 134, 0)')
      ctx.fillStyle = g1
      ctx.fillRect(0, 0, w, h)

      const glow2X = w * (0.82 + Math.cos(t * 0.31) * 0.07 + px * 0.05)
      const glow2Y = h * (0.24 + Math.sin(t * 0.25) * 0.07 + py * 0.04)
      const g2 = ctx.createRadialGradient(glow2X, glow2Y, 10, glow2X, glow2Y, Math.max(w, h) * 0.44)
      g2.addColorStop(0, isDark ? 'rgba(37, 99, 235, 0.22)' : 'rgba(37, 99, 235, 0.22)')
      g2.addColorStop(1, 'rgba(37, 99, 235, 0)')
      ctx.fillStyle = g2
      ctx.fillRect(0, 0, w, h)

      // Receding 3D Perspective Floor Grid (animated forward motion)
      const horizonY = h * 0.62 - py * 18
      const vanishX = w * 0.5 - px * 35
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, horizonY, w, h - horizonY)
      ctx.clip()

      ctx.strokeStyle = isDark ? 'rgba(0, 179, 134, 0.14)' : 'rgba(37, 99, 235, 0.12)'
      ctx.lineWidth = 1

      // Vertical receding perspective rays
      for (let i = -14; i <= 14; i++) {
        ctx.beginPath()
        ctx.moveTo(vanishX + i * 24, horizonY)
        ctx.lineTo(vanishX + i * 195, h + 40)
        ctx.stroke()
      }

      // Horizontal depth lines scrolling forward
      const speed = reducedMotion ? 0 : (t * 0.38) % 1
      for (let r = 0; r < 14; r++) {
        const norm = (r + speed) / 14
        const y = horizonY + Math.pow(norm, 2.35) * (h - horizonY + 30)
        ctx.globalAlpha = Math.min(0.85, norm * 0.9)
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      ctx.restore()

      // Sort & render 3D floating spheres / bokeh orbs
      const palette = {
        mint: isDark ? [0, 212, 160] : [0, 179, 134],
        blue: isDark ? [59, 130, 246] : [37, 99, 235],
        coral: isDark ? [244, 113, 85] : [235, 91, 60],
      }

      for (const orb of orbs) {
        if (!reducedMotion) {
          orb.x += orb.vx
          orb.y += orb.vy
          orb.z -= orb.vz
          if (orb.z <= 0.14) {
            orb.z = 1.5
            orb.x = ((Math.sin(t * 7 + orb.r) * 1.3) % 1.4) - 0.7
            orb.y = ((Math.cos(t * 5 + orb.r) * 1.3) % 1.4) - 0.7
          }
          if (orb.x > 1.3 || orb.x < -1.3) orb.vx *= -1
          if (orb.y > 1.3 || orb.y < -1.3) orb.vy *= -1
        }

        const scale = 1 / orb.z
        const sx = w * 0.5 + (orb.x - px * 0.14) * w * 0.45 * scale
        const sy = h * 0.46 + (orb.y - py * 0.12) * h * 0.42 * scale
        const radius = Math.max(2, orb.r * scale * 0.55)
        if (sx < -radius || sx > w + radius || sy < -radius || sy > h + radius) continue

        const [rC, gC, bC] = palette[orb.hue]
        const depthFade = Math.max(0.08, Math.min(0.7, (1.55 - orb.z) * orb.alpha))

        const grad = ctx.createRadialGradient(
          sx - radius * 0.28,
          sy - radius * 0.28,
          radius * 0.08,
          sx,
          sy,
          radius,
        )
        grad.addColorStop(0, `rgba(255, 255, 255, ${depthFade * 0.95})`)
        grad.addColorStop(0.35, `rgba(${rC}, ${gC}, ${bC}, ${depthFade})`)
        grad.addColorStop(1, `rgba(${rC}, ${gC}, ${bC}, 0)`)

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(sx, sy, radius, 0, Math.PI * 2)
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
