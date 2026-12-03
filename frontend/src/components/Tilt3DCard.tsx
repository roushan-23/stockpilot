import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion'
import type { MouseEvent, ReactNode } from 'react'

interface Tilt3DCardProps {
  children: ReactNode
  className?: string
  maxTilt?: number
  onClick?: () => void
}

export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 10,
  onClick,
}: Tilt3DCardProps) {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const gx = useMotionValue(50)
  const gy = useMotionValue(50)

  const sx = useSpring(mx, { stiffness: 260, damping: 22 })
  const sy = useSpring(my, { stiffness: 260, damping: 22 })

  const rotateX = useTransform(sy, [-0.5, 0.5], [maxTilt, -maxTilt])
  const rotateY = useTransform(sx, [-0.5, 0.5], [-maxTilt, maxTilt])
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.18), transparent 60%)`

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    mx.set(px - 0.5)
    my.set(py - 0.5)
    gx.set(px * 100)
    gy.set(py * 100)
  }

  const handleMouseLeave = () => {
    mx.set(0)
    my.set(0)
    gx.set(50)
    gy.set(50)
  }

  return (
    <div style={{ perspective: 900 }} className="h-full">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={onClick}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ y: -5, scale: 1.015 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className={`relative h-full will-change-transform ${className}`}
      >
        <motion.div
          style={{ background: glare }}
          className="pointer-events-none absolute inset-0 z-10 rounded-2xl opacity-0 transition-opacity duration-200 hover:opacity-100"
        />
        {children}
      </motion.div>
    </div>
  )
}
