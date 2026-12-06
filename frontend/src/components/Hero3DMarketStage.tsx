import { Pause, Play, RotateCcw, Crosshair } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import type { StockMover } from '../types/market'

interface Hero3DMarketStageProps {
  stocks: StockMover[]
  selectedSymbol: string
  onSelectSymbol: (symbol: string) => void
}

interface ProjectedTag {
  symbol: string
  short: string
  x: number
  y: number
  visible: boolean
  isSelected: boolean
  changePct: number
  price: number
}

export function Hero3DMarketStage({
  stocks,
  selectedSymbol,
  onSelectSymbol,
}: Hero3DMarketStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const rotRef = useRef({
    yaw: 0.45,
    pitch: 0.25,
    velX: 0,
    velY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  })
  const [autoSpin, setAutoSpin] = useState(true)
  const autoSpinRef = useRef(true)
  const selectedRef = useRef(selectedSymbol)
  const onSelectRef = useRef(onSelectSymbol)
  const [tags, setTags] = useState<ProjectedTag[]>([])

  useEffect(() => {
    autoSpinRef.current = autoSpin
  }, [autoSpin])

  useEffect(() => {
    selectedRef.current = selectedSymbol
  }, [selectedSymbol])

  useEffect(() => {
    onSelectRef.current = onSelectSymbol
  }, [onSelectSymbol])

  const nodes = stocks.slice(0, 10)
  const activeNode = stocks.find((s) => s.symbol === selectedSymbol) ?? nodes[0]

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return
    }

    const w = container.clientWidth || 480
    const h = container.clientHeight || 340
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w, h)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100)
    camera.position.set(0, 0.35, 6.2)

    // Cinematic 3-point lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.85)
    scene.add(ambient)
    const keyLight = new THREE.PointLight(0x00f5b8, 3.2, 24)
    keyLight.position.set(4, 3.5, 4)
    scene.add(keyLight)
    const rimLight = new THREE.PointLight(0x38bdf8, 2.8, 24)
    rimLight.position.set(-4.5, -2.5, 3)
    scene.add(rimLight)
    const backLight = new THREE.PointLight(0xff4d6d, 1.6, 20)
    backLight.position.set(0, 4, -5)
    scene.add(backLight)

    // Root globe group (rotated by user & auto-spin)
    const worldGroup = new THREE.Group()
    scene.add(worldGroup)

    // 1. Translucent Plasma Core Sphere
    const coreGeo = new THREE.SphereGeometry(1.18, 32, 32)
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x052e2b,
      emissive: 0x00b386,
      emissiveIntensity: 0.42,
      shininess: 95,
      transparent: true,
      opacity: 0.72,
    })
    const coreMesh = new THREE.Mesh(coreGeo, coreMat)
    worldGroup.add(coreMesh)

    // 2. Geodesic Wireframe Shell
    const wireGeo = new THREE.IcosahedronGeometry(1.36, 2)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00f5b8,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    })
    const wireMesh = new THREE.Mesh(wireGeo, wireMat)
    worldGroup.add(wireMesh)

    // 3. Outer Energy Halo Ring
    const haloGeo = new THREE.TorusGeometry(1.62, 0.016, 12, 72)
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
    })
    const haloRing = new THREE.Mesh(haloGeo, haloMat)
    haloRing.rotation.x = Math.PI * 0.42
    worldGroup.add(haloRing)

    // Gimbal Rings (independent spin)
    const gimbal1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.014, 12, 84),
      new THREE.MeshBasicMaterial({ color: 0x00f5b8, transparent: true, opacity: 0.35 }),
    )
    gimbal1.rotation.set(0.65, 0.25, 0)
    scene.add(gimbal1)

    const gimbal2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.01, 10, 84),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 }),
    )
    gimbal2.rotation.set(-0.55, 0.4, 0.2)
    scene.add(gimbal2)

    // 3D Star Dust Field
    const dustCount = 160
    const dustPositions = new Float32Array(dustCount * 3)
    for (let i = 0; i < dustCount; i++) {
      const r = 2.6 + (i % 7) * 0.45
      const theta = i * 2.39996
      const phi = Math.acos(1 - (2 * (i + 0.5)) / dustCount)
      dustPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      dustPositions[i * 3 + 1] = r * Math.cos(phi) * 0.75
      dustPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3))
    const dustMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.045,
      transparent: true,
      opacity: 0.65,
    })
    const dustPoints = new THREE.Points(dustGeo, dustMat)
    worldGroup.add(dustPoints)

    // Orbiting 3D Stock Satellite Nodes + Laser Tethers
    const satelliteMeshes: Array<{
      mesh: THREE.Mesh
      ring: THREE.Mesh
      stock: StockMover
      localPos: THREE.Vector3
    }> = []

    const orbitR = 2.15
    nodes.forEach((stock, idx) => {
      const theta = (idx / Math.max(1, nodes.length)) * Math.PI * 2
      const yOff = Math.sin(idx * 1.6) * 0.92
      const pos = new THREE.Vector3(Math.cos(theta) * orbitR, yOff, Math.sin(theta) * orbitR)

      const isPos = stock.change_percent >= 0
      const colorHex = isPos ? 0x00f5b8 : 0xff4d6d

      const satMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.4,
      })
      const satMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 20), satMat)
      satMesh.position.copy(pos)
      satMesh.userData = { symbol: stock.symbol }
      worldGroup.add(satMesh)

      const targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.16, 0.21, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
        }),
      )
      targetRing.position.copy(pos)
      worldGroup.add(targetRing)

      // Tether beam
      const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), pos])
      const beamMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.24,
      })
      worldGroup.add(new THREE.Line(beamGeo, beamMat))

      satelliteMeshes.push({ mesh: satMesh, ring: targetRing, stock, localPos: pos })
    })

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const onResize = () => {
      if (!container || !renderer) return
      const nw = container.clientWidth || 480
      const nh = container.clientHeight || 340
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
      renderer.setSize(nw, nh)
    }
    window.addEventListener('resize', onResize)

    const handleCanvasClick = (e: MouseEvent) => {
      if (!renderer) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(satelliteMeshes.map((s) => s.mesh))
      if (hits.length > 0) {
        const sym = hits[0].object.userData?.symbol
        if (typeof sym === 'string') {
          onSelectRef.current(sym)
        }
      }
    }
    renderer.domElement.addEventListener('click', handleCanvasClick)

    let rafId = 0
    let frameCount = 0
    const tempVec = new THREE.Vector3()

    const animate = () => {
      if (!renderer || !container) return

      if (!rotRef.current.dragging) {
        if (autoSpinRef.current) {
          rotRef.current.yaw += 0.0045
        }
        rotRef.current.yaw += rotRef.current.velX
        rotRef.current.pitch = Math.max(
          -0.85,
          Math.min(0.85, rotRef.current.pitch + rotRef.current.velY),
        )
        rotRef.current.velX *= 0.92
        rotRef.current.velY *= 0.92
      }

      worldGroup.rotation.y = rotRef.current.yaw
      worldGroup.rotation.x = rotRef.current.pitch
      wireMesh.rotation.y += 0.0022
      haloRing.rotation.z += 0.006
      gimbal1.rotation.z += 0.004
      gimbal2.rotation.y -= 0.003

      const cw = container.clientWidth || 480
      const ch = container.clientHeight || 340

      // Update selected target lock ring + project HUD coordinates every 2 frames
      frameCount += 1
      const nextTags: ProjectedTag[] = []
      const curSel = selectedRef.current

      for (const item of satelliteMeshes) {
        const isSel = item.stock.symbol === curSel
        item.mesh.scale.setScalar(isSel ? 1.45 : 1.0)
        const rMat = item.ring.material as THREE.MeshBasicMaterial
        rMat.opacity = isSel ? 0.9 : 0.0
        if (isSel) {
          item.ring.lookAt(camera.position)
        }

        if (frameCount % 2 === 0) {
          item.mesh.getWorldPosition(tempVec)
          const behind = tempVec.z < -0.5
          tempVec.project(camera)
          const sx = (tempVec.x * 0.5 + 0.5) * cw
          const sy = (-tempVec.y * 0.5 + 0.5) * ch
          nextTags.push({
            symbol: item.stock.symbol,
            short: item.stock.symbol.replace('.NS', ''),
            x: Math.max(38, Math.min(cw - 38, sx)),
            y: Math.max(20, Math.min(ch - 18, sy - 16)),
            visible: !behind && sx > 10 && sx < cw - 10,
            isSelected: isSel,
            changePct: item.stock.change_percent,
            price: item.stock.price,
          })
        }
      }

      if (frameCount % 2 === 0) {
        setTags(nextTags)
      }

      renderer.render(scene, camera)
      rafId = window.requestAnimationFrame(animate)
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      renderer?.domElement.removeEventListener('click', handleCanvasClick)
      renderer?.dispose()
      if (renderer && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [nodes])

  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-[#00B386]/45 bg-[radial-gradient(circle_at_center,rgba(0,245,184,0.14)_0%,rgba(37,99,235,0.08)_50%,transparent_80%)] shadow-[0_0_40px_-8px_rgba(0,245,184,0.32)] backdrop-blur-md">
      {/* Sci-Fi Corner Reticles */}
      <span className="pointer-events-none absolute top-1.5 left-1.5 z-20 h-3 w-3 border-t-2 border-l-2 border-[#00F5B8]" />
      <span className="pointer-events-none absolute top-1.5 right-1.5 z-20 h-3 w-3 border-t-2 border-r-2 border-[#00F5B8]" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-20 h-3 w-3 border-b-2 border-l-2 border-[#38BDF8]" />
      <span className="pointer-events-none absolute right-1.5 bottom-1.5 z-20 h-3 w-3 border-r-2 border-b-2 border-[#38BDF8]" />

      {/* Top Globe HUD */}
      <div className="flex items-center justify-between border-b border-[var(--sp-border)]/70 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Crosshair className="h-3.5 w-3.5 animate-spin text-[#00B386]" style={{ animationDuration: '9s' }} />
          <span className="text-[11px] font-bold tracking-wider text-[var(--sp-text)] uppercase">
            3D Market Globe
          </span>
          <span className="hidden rounded bg-[#00B386]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#00B386] sm:inline-block">
            {nodes.length} Orbiting Nodes · WebGL 3D
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoSpin((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] px-2 py-1 text-[10px] font-semibold text-[var(--sp-text-secondary)] transition-colors hover:border-[#00B386]/40 hover:text-[#00B386]"
            title={autoSpin ? 'Pause globe rotation' : 'Resume globe rotation'}
          >
            {autoSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span className="hidden sm:inline">{autoSpin ? 'Auto' : 'Paused'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              rotRef.current.yaw = 0.45
              rotRef.current.pitch = 0.25
              rotRef.current.velX = 0
              rotRef.current.velY = 0
            }}
            className="inline-flex items-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-muted)] p-1 text-[var(--sp-text-muted)] transition-colors hover:border-[#00B386]/40 hover:text-[#00B386]"
            title="Reset globe orientation"
            aria-label="Reset globe orientation"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Interactive Three.js WebGL Stage */}
      <div
        ref={mountRef}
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
          rotRef.current.velX = dx * 0.008
          rotRef.current.velY = dy * 0.006
          rotRef.current.yaw += dx * 0.01
          rotRef.current.pitch = Math.max(-0.85, Math.min(0.85, rotRef.current.pitch + dy * 0.008))
        }}
        onPointerUp={() => {
          rotRef.current.dragging = false
        }}
        onPointerLeave={() => {
          rotRef.current.dragging = false
        }}
        className="relative h-72 w-full cursor-grab touch-none active:cursor-grabbing sm:h-80"
        title="Drag to orbit 3D WebGL Globe · Click any stock node"
      >
        {/* Crisp Projected HTML HUD Tags over 3D Nodes */}
        {tags.map(
          (tag) =>
            tag.visible && (
              <button
                key={tag.symbol}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectSymbol(tag.symbol)
                }}
                style={{ left: tag.x, top: tag.y }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-tight backdrop-blur-md transition-transform hover:scale-110 font-mono-num ${
                  tag.isSelected
                    ? 'z-20 bg-[#2563EB] text-white ring-2 ring-[#38BDF8] shadow-lg'
                    : tag.changePct >= 0
                      ? 'z-10 border border-[#00B386]/50 bg-[var(--sp-surface)]/85 text-[var(--sp-text)]'
                      : 'z-10 border border-[#EB5B3C]/50 bg-[var(--sp-surface)]/85 text-[var(--sp-text)]'
                }`}
              >
                {tag.short}
              </button>
            ),
        )}
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sp-border)]/70 bg-[var(--sp-surface-muted)]/70 px-3.5 py-2 text-[11px]">
        {activeNode ? (
          <div className="flex items-center gap-2 font-mono-num">
            <span className="rounded bg-[#00B386]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#00B386] uppercase">
              LOCKED
            </span>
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
          Drag 3D Space · Click Node to Lock
        </span>
      </div>
    </div>
  )
}
