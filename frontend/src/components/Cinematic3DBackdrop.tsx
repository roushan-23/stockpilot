import { useEffect, useRef } from 'react'

interface StarParticle {
  x: number
  y: number
  z: number
  color: 'primary' | 'secondary' | 'coral'
}

const UI_BACKDROP_PALETTES: Record<
  string,
  {
    darkBg: [string, string, string]
    lightBg: [string, string, string]
    primaryRgb: string
    secondaryRgb: string
  }
> = {
  violet: {
    darkBg: ['#060416', '#110a2e', '#08051a'],
    lightBg: ['#ebe6ff', '#e4f0ff', '#e9dfff'],
    primaryRgb: '168, 85, 247',
    secondaryRgb: '56, 189, 248',
  },
  cyan: {
    darkBg: ['#040a18', '#081e36', '#040c1a'],
    lightBg: ['#dcf5ff', '#e4ecff', '#d4f2fa'],
    primaryRgb: '6, 182, 212',
    secondaryRgb: '99, 102, 241',
  },
  gold: {
    darkBg: ['#140a04', '#261408', '#110804'],
    lightBg: ['#fff3dc', '#ffe9e6', '#fcecd2'],
    primaryRgb: '245, 158, 11',
    secondaryRgb: '251, 113, 133',
  },
  emerald: {
    darkBg: ['#040814', '#09152b', '#050b18'],
    lightBg: ['#d8e9ff', '#e6f9f4', '#cde0fa'],
    primaryRgb: '0, 212, 160',
    secondaryRgb: '56, 189, 248',
  },
  crimson: {
    darkBg: ['#0d0409', '#220916', '#09040b'],
    lightBg: ['#ffe4ec', '#fff3dc', '#ffe2e8'],
    primaryRgb: '255, 51, 102',
    secondaryRgb: '255, 184, 0',
  },
  synthwave: {
    darkBg: ['#11051c', '#240938', '#081024'],
    lightBg: ['#fce4f6', '#e0f7ff', '#f7dfff'],
    primaryRgb: '236, 72, 153',
    secondaryRgb: '6, 182, 212',
  },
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

    const stars: StarParticle[] = Array.from({ length: 72 }, (_, i) => ({
      x: (((Math.sin(i * 45.164) * 43758.5453) % 1) * 2 - 1) * 1.4,
      y: (((Math.cos(i * 91.732) * 19341.123) % 1) * 2 - 1) * 1.1,
      z: 0.1 + (i / 72) * 1.8,
      color: i % 3 === 0 ? 'primary' : i % 3 === 1 ? 'secondary' : 'coral',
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
      const uiColorKey = document.documentElement.getAttribute('data-ui-color') || 'violet'
      const pal = UI_BACKDROP_PALETTES[uiColorKey] ?? UI_BACKDROP_PALETTES.violet

      mouseRef.current.nx += (mouseRef.current.tx - mouseRef.current.nx) * 0.06
      mouseRef.current.ny += (mouseRef.current.ty - mouseRef.current.ny) * 0.06
      const px = mouseRef.current.nx
      const py = mouseRef.current.ny

      const bgStops = isDark ? pal.darkBg : pal.lightBg
      const bg = ctx.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, bgStops[0])
      bg.addColorStop(0.55, bgStops[1])
      bg.addColorStop(1, bgStops[2])
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      const horizonY = h * 0.56 - py * 26
      const vanishX = w * 0.5 - px * 55

      const sunR = Math.min(w, h) * 0.22
      const sunGrad = ctx.createRadialGradient(vanishX, horizonY, 4, vanishX, horizonY, sunR * 1.9)
      sunGrad.addColorStop(0, `rgba(${pal.primaryRgb}, ${isDark ? 0.36 : 0.32})`)
      sunGrad.addColorStop(0.45, `rgba(${pal.secondaryRgb}, ${isDark ? 0.18 : 0.20})`)
      sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = sunGrad
      ctx.beginPath()
      ctx.arc(vanishX, horizonY, sunR * 1.9, 0, Math.PI * 2)
      ctx.fill()

      ctx.save()
      ctx.translate(vanishX, horizonY)
      ctx.strokeStyle = `rgba(${pal.primaryRgb}, 0.26)`
      ctx.lineWidth = 1.25
      ctx.setLineDash([12, 10])
      ctx.rotate(t * 0.18)
      ctx.beginPath()
      ctx.arc(0, 0, sunR * 0.85, 0, Math.PI * 2)
      ctx.stroke()
      ctx.rotate(-t * 0.32)
      ctx.strokeStyle = `rgba(${pal.secondaryRgb}, 0.22)`
      ctx.beginPath()
      ctx.arc(0, 0, sunR * 1.15, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.beginPath()
      ctx.rect(0, horizonY, w, h - horizonY)
      ctx.clip()

      const floorGlow = ctx.createLinearGradient(0, horizonY, 0, h)
      floorGlow.addColorStop(0, `rgba(${pal.primaryRgb}, ${isDark ? 0.20 : 0.14})`)
      floorGlow.addColorStop(0.35, `rgba(${pal.secondaryRgb}, 0.05)`)
      floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = floorGlow
      ctx.fillRect(0, horizonY, w, h - horizonY)

      ctx.lineWidth = 1.2
      for (let i = -18; i <= 18; i++) {
        ctx.strokeStyle =
          Math.abs(i) % 3 === 0
            ? `rgba(${pal.primaryRgb}, ${isDark ? 0.28 : 0.24})`
            : `rgba(${pal.secondaryRgb}, ${isDark ? 0.16 : 0.14})`
        ctx.beginPath()
        ctx.moveTo(vanishX + i * 18, horizonY)
        ctx.lineTo(vanishX + i * 210, h + 60)
        ctx.stroke()
      }

      const speed = reducedMotion ? 0 : (t * 0.85) % 1
      for (let r = 0; r < 16; r++) {
        const norm = (r + speed) / 16
        const y = horizonY + Math.pow(norm, 2.4) * (h - horizonY + 40)
        ctx.strokeStyle = isDark
          ? `rgba(${pal.primaryRgb}, ${0.07 + norm * 0.28})`
          : `rgba(${pal.secondaryRgb}, ${0.06 + norm * 0.22})`
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      ctx.restore()

      ctx.save()
      ctx.strokeStyle = `rgba(${pal.secondaryRgb}, 0.26)`
      ctx.fillStyle = isDark ? 'rgba(12, 10, 32, 0.55)' : 'rgba(225, 224, 255, 0.45)'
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

      const colors = {
        primary: pal.primaryRgb,
        secondary: pal.secondaryRgb,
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
