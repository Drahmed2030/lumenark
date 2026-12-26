import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RotateCcw } from 'lucide-react'
import {
  computeSeatCamera,
  computeSunState,
  getSection,
  type ArenaArchetype,
  type SeatSelection,
  type TierId,
} from '../lib/stadiums'
import { useI18n } from '../i18n'

interface Props {
  arena: ArenaArchetype
  selection: SeatSelection
  hour: number
  viewMode: 'overview' | 'seat'
  onResetOverview?: () => void
}

function makePitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 640
  const ctx = c.getContext('2d')
  if (ctx) {
    // Rich mowed stadium turf stripes
    const stripes = 14
    const sw = c.width / stripes
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#14532D' : '#166534'
      ctx.fillRect(i * sw, 0, sw + 1, c.height)
    }
    // Crisp white pitch markings
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'
    ctx.lineWidth = 4
    const padX = 56
    const padY = 42
    const pw = c.width - padX * 2
    const ph = c.height - padY * 2
    ctx.strokeRect(padX, padY, pw, ph)
    // Halfway line & circle
    ctx.beginPath()
    ctx.moveTo(c.width / 2, padY)
    ctx.lineTo(c.width / 2, c.height - padY)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(c.width / 2, c.height / 2, 74, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(c.width / 2, c.height / 2, 5, 0, Math.PI * 2)
    ctx.fill()
    // Penalty boxes
    ctx.strokeRect(padX, c.height / 2 - 150, 128, 300)
    ctx.strokeRect(c.width - padX - 128, c.height / 2 - 150, 128, 300)
    ctx.strokeRect(padX, c.height / 2 - 68, 46, 136)
    ctx.strokeRect(c.width - padX - 46, c.height / 2 - 68, 46, 136)
    // Corner arcs
    ctx.beginPath()
    ctx.arc(padX, padY, 16, 0, Math.PI / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(c.width - padX, padY, 16, Math.PI / 2, Math.PI)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(padX, c.height - padY, 16, -Math.PI / 2, 0)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(c.width - padX, c.height - padY, 16, Math.PI, Math.PI * 1.5)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function buildStadiumGroup(arena: ArenaArchetype): {
  group: THREE.Group
  floodMaterials: THREE.MeshBasicMaterial[]
  floodLights: THREE.PointLight[]
  disposables: Array<{ dispose(): void }>
} {
  const group = new THREE.Group()
  const floodMaterials: THREE.MeshBasicMaterial[] = []
  const floodLights: THREE.PointLight[] = []
  const disposables: Array<{ dispose(): void }> = []

  const track = <T extends { dispose(): void }>(x: T): T => {
    disposables.push(x)
    return x
  }

  // Outer plaza ground disc
  const groundGeo = track(new THREE.CylinderGeometry(64, 68, 1.2, 64))
  const groundMat = track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92, metalness: 0.08 }))
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.position.y = -0.8
  ground.receiveShadow = true
  group.add(ground)

  // Glowing apron ring around the bowl
  const apronGeo = track(new THREE.RingGeometry(39.5, 41.2, 64))
  const apronMat = track(new THREE.MeshBasicMaterial({ color: arena.accentHex, transparent: true, opacity: 0.35, side: THREE.DoubleSide }))
  const apron = new THREE.Mesh(apronGeo, apronMat)
  apron.rotation.x = -Math.PI / 2
  apron.scale.set(1.18, 0.94, 1)
  apron.position.y = -0.15
  group.add(apron)

  // Turf pitch
  const pitchTex = track(makePitchTexture())
  const pitchGeo = track(new THREE.PlaneGeometry(34, 21.5))
  const pitchMat = track(new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.85, metalness: 0.02 }))
  const pitch = new THREE.Mesh(pitchGeo, pitchMat)
  pitch.rotation.x = -Math.PI / 2
  pitch.position.y = 0.02
  pitch.receiveShadow = true
  group.add(pitch)

  // Goals at East/West ends
  const goalMat = track(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3, metalness: 0.4 }))
  const crossbarGeo = track(new THREE.BoxGeometry(0.18, 0.18, 4.6))
  const postGeo = track(new THREE.BoxGeometry(0.18, 1.5, 0.18))
  for (const sx of [-15.2, 15.2]) {
    const bar = new THREE.Mesh(crossbarGeo, goalMat)
    bar.position.set(sx, 1.45, 0)
    const p1 = new THREE.Mesh(postGeo, goalMat)
    p1.position.set(sx, 0.75, -2.22)
    const p2 = new THREE.Mesh(postGeo, goalMat)
    p2.position.set(sx, 0.75, 2.22)
    group.add(bar, p1, p2)
  }

  // Three terraced elliptical seating bowls
  const tierColors = [
    new THREE.Color(arena.facadeHex).offsetHSL(0, 0.05, 0.06),
    new THREE.Color(arena.accentHex).lerp(new THREE.Color('#1E293B'), 0.55),
    new THREE.Color(arena.facadeHex).offsetHSL(0, -0.02, -0.04),
  ]
  const tiers: Array<{ rIn: number; rOut: number; yBase: number; yTop: number; segs: number }> = [
    { rIn: 17.5, rOut: 24.5, yBase: 0.4, yTop: 6.2, segs: 64 },
    { rIn: 24.6, rOut: 29.2, yBase: 6.8, yTop: 10.6, segs: 64 },
    { rIn: 29.4, rOut: 36.4, yBase: 11.2, yTop: 17.6, segs: 64 },
  ]

  tiers.forEach((tier, idx) => {
    const mat = track(new THREE.MeshStandardMaterial({ color: tierColors[idx], roughness: 0.78, metalness: 0.16, side: THREE.DoubleSide }))
    const ringGeo = track(new THREE.CylinderGeometry(tier.rOut, tier.rIn, tier.yTop - tier.yBase, tier.segs, 1, true))
    const mesh = new THREE.Mesh(ringGeo, mat)
    mesh.position.y = (tier.yBase + tier.yTop) / 2
    mesh.scale.set(1.18, 1, 0.92)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)

    // Subtle seating step band / glowing concourse lip
    const lipGeo = track(new THREE.TorusGeometry((tier.rIn + tier.rOut) * 0.5 + 1.2, 0.22, 8, 64))
    const lipMat = track(
      new THREE.MeshStandardMaterial({
        color: idx === 1 ? arena.accentHex : '#CBD5E1',
        emissive: idx === 1 ? new THREE.Color(arena.accentHex) : new THREE.Color('#000000'),
        emissiveIntensity: idx === 1 ? 0.35 : 0,
        roughness: 0.45,
        metalness: 0.5,
      }),
    )
    const lip = new THREE.Mesh(lipGeo, lipMat)
    lip.rotation.x = Math.PI / 2
    lip.scale.set(1.18, 0.92, 1)
    lip.position.y = tier.yTop
    group.add(lip)
  })

  // Exterior architectural facade wall
  const wallGeo = track(new THREE.CylinderGeometry(39.4, 37.2, 17.8, 48, 1, true))
  const wallMat = track(new THREE.MeshStandardMaterial({ color: arena.facadeHex, roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide }))
  const wall = new THREE.Mesh(wallGeo, wallMat)
  wall.position.y = 8.9
  wall.scale.set(1.18, 1, 0.92)
  wall.castShadow = true
  wall.receiveShadow = true
  group.add(wall)

  // Signature architectural roof unique to each archetype
  const roofMat = track(new THREE.MeshStandardMaterial({ color: arena.roofHex, roughness: 0.48, metalness: 0.25, side: THREE.DoubleSide }))
  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: arena.accentHex,
      emissive: new THREE.Color(arena.accentHex),
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.7,
    }),
  )

  if (arena.id === 'riyadh-desert-bowl') {
    // Sculpted dune canopy ribs + warm sandstone ring overhang
    const canopyGeo = track(new THREE.RingGeometry(24.5, 40.2, 64))
    const canopy = new THREE.Mesh(canopyGeo, roofMat)
    canopy.rotation.x = -Math.PI / 2
    canopy.scale.set(1.18, 0.92, 1)
    canopy.position.y = 18.6
    canopy.castShadow = true
    canopy.receiveShadow = true
    group.add(canopy)

    const ribGeo = track(new THREE.BoxGeometry(1.4, 2.2, 16))
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const rib = new THREE.Mesh(ribGeo, roofMat)
      rib.position.set(Math.cos(a) * 38.5 * 1.18, 17.5, Math.sin(a) * 38.5 * 0.92)
      rib.rotation.y = -a + Math.PI / 2
      rib.rotation.x = 0.14
      rib.castShadow = true
      group.add(rib)
    }
  } else if (arena.id === 'horizon-canopy-arena') {
    // Deep tensioned oculus ring with emerald glowing halo
    const canopyGeo = track(new THREE.RingGeometry(19.2, 41.2, 72))
    const canopy = new THREE.Mesh(canopyGeo, roofMat)
    canopy.rotation.x = -Math.PI / 2
    canopy.scale.set(1.18, 0.92, 1)
    canopy.position.y = 20.4
    canopy.castShadow = true
    canopy.receiveShadow = true
    group.add(canopy)

    const oculusGeo = track(new THREE.TorusGeometry(20.5, 0.55, 12, 72))
    const oculus = new THREE.Mesh(oculusGeo, accentMat)
    oculus.rotation.x = Math.PI / 2
    oculus.scale.set(1.18, 0.92, 1)
    oculus.position.y = 20.4
    group.add(oculus)
  } else {
    // Coastal fluted crown louvers + sweeping curved collar
    const canopyGeo = track(new THREE.RingGeometry(27.5, 40.2, 64))
    const canopy = new THREE.Mesh(canopyGeo, roofMat)
    canopy.rotation.x = -Math.PI / 2
    canopy.scale.set(1.18, 0.92, 1)
    canopy.position.y = 18.2
    canopy.castShadow = true
    group.add(canopy)

    const finGeo = track(new THREE.BoxGeometry(0.65, 6.2, 4.2))
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2
      const fin = new THREE.Mesh(finGeo, i % 4 === 0 ? accentMat : roofMat)
      const waveY = Math.sin(a * 4) * 1.4
      fin.position.set(Math.cos(a) * 39.2 * 1.18, 19.6 + waveY, Math.sin(a) * 39.2 * 0.92)
      fin.rotation.y = -a
      fin.castShadow = true
      group.add(fin)
    }
  }

  // Stadium floodlight ring clusters (8)
  const lampGeo = track(new THREE.BoxGeometry(3.4, 0.65, 1.1))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8
    const fm = track(new THREE.MeshBasicMaterial({ color: '#FFF7E6', transparent: true, opacity: 0.15 }))
    floodMaterials.push(fm)
    const lamp = new THREE.Mesh(lampGeo, fm)
    lamp.position.set(Math.cos(a) * 26 * 1.18, 19.2, Math.sin(a) * 26 * 0.92)
    lamp.lookAt(0, 0, 0)
    group.add(lamp)

    if (i % 2 === 0) {
      const pl = new THREE.PointLight('#FFF4D9', 0, 88, 1.35)
      pl.position.set(Math.cos(a) * 22 * 1.18, 18.0, Math.sin(a) * 22 * 0.92)
      group.add(pl)
      floodLights.push(pl)
    }
  }

  return { group, floodMaterials, floodLights, disposables }
}

export default function StadiumViewer3D({ arena, selection, hour, viewMode, onResetOverview }: Props) {
  const { t, tx } = useI18n()
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [webglOk, setWebglOk] = useState(true)

  const stateRef = useRef({ selection, hour, viewMode, arena })
  stateRef.current = { selection, hour, viewMode, arena }

  const orbitRef = useRef({ yaw: 0.62, pitch: 0.56, dist: 72, dragging: false, lastX: 0, lastY: 0, lookYaw: 0 })

  useEffect(() => {
    const el = hostRef.current
    if (!el) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglOk(false)
      return
    }
    setWebglOk(true)

    const width = Math.max(el.clientWidth, 320)
    const height = Math.max(el.clientHeight, 300)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#091020')
    scene.fog = new THREE.Fog('#091020', 95, 195)

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.4, 300)
    camera.position.set(48, 36, 48)

    const hemiLight = new THREE.HemisphereLight('#DCEBFF', '#1E293B', 0.5)
    scene.add(hemiLight)

    const sunLight = new THREE.DirectionalLight('#FFF4D4', 1.4)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(1024, 1024)
    sunLight.shadow.camera.near = 10
    sunLight.shadow.camera.far = 165
    sunLight.shadow.camera.left = -58
    sunLight.shadow.camera.right = 58
    sunLight.shadow.camera.top = 58
    sunLight.shadow.camera.bottom = -58
    sunLight.shadow.bias = -0.0005
    scene.add(sunLight)

    const sunOrbGeo = new THREE.SphereGeometry(2.6, 20, 20)
    const sunOrbMat = new THREE.MeshBasicMaterial({ color: '#FFE49E' })
    const sunOrb = new THREE.Mesh(sunOrbGeo, sunOrbMat)
    scene.add(sunOrb)

    const beaconGeo = new THREE.ConeGeometry(0.9, 2.2, 16)
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#10B981' })
    const seatBeacon = new THREE.Mesh(beaconGeo, beaconMat)
    seatBeacon.rotation.x = Math.PI
    scene.add(seatBeacon)

    const built = buildStadiumGroup(arena)
    scene.add(built.group)

    const onDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true
      orbitRef.current.lastX = e.clientX
      orbitRef.current.lastY = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return
      const dx = e.clientX - orbitRef.current.lastX
      const dy = e.clientY - orbitRef.current.lastY
      orbitRef.current.lastX = e.clientX
      orbitRef.current.lastY = e.clientY
      if (stateRef.current.viewMode === 'seat') {
        orbitRef.current.lookYaw = Math.max(-0.55, Math.min(0.55, orbitRef.current.lookYaw - dx * 0.004))
      } else {
        orbitRef.current.yaw -= dx * 0.007
        orbitRef.current.pitch = Math.max(0.24, Math.min(1.18, orbitRef.current.pitch + dy * 0.005))
      }
    }
    const onUp = () => {
      orbitRef.current.dragging = false
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)

    const onResize = () => {
      if (!el) return
      const w = Math.max(el.clientWidth, 280)
      const h = Math.max(el.clientHeight, 260)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    const desiredPos = new THREE.Vector3()
    const desiredTarget = new THREE.Vector3()
    const currentTarget = new THREE.Vector3(0, 2, 0)
    let raf = 0

    const tick = (tMs: number) => {
      raf = requestAnimationFrame(tick)
      const { selection: sel, hour: hr, viewMode: mode, arena: ar } = stateRef.current
      const sun = computeSunState(ar, hr, sel)
      const seatPose = computeSeatCamera(sel)

      // Sky & fog update
      scene.background = new THREE.Color(sun.skyHex)
      if (scene.fog instanceof THREE.Fog) scene.fog.color.set(sun.horizonHex)

      // Sun & floodlights
      sunLight.position.set(sun.sunPosition.x, sun.sunPosition.y, sun.sunPosition.z)
      sunLight.intensity = sun.sunIntensity
      sunLight.color.set(sun.sunHex)
      sunOrb.position.set(sun.sunPosition.x * 1.15, sun.sunPosition.y * 1.15, sun.sunPosition.z * 1.15)
      sunOrb.visible = sun.elevationDeg > 0.5
      sunOrbMat.color.set(sun.sunHex)
      hemiLight.intensity = sun.ambientIntensity

      built.floodMaterials.forEach((m) => {
        m.opacity = 0.14 + sun.floodlightIntensity * 0.86
      })
      built.floodLights.forEach((pl) => {
        pl.intensity = sun.floodlightIntensity * 280
      })

      // Seat beacon position (visible in overview)
      seatBeacon.visible = mode === 'overview'
      seatBeacon.position.set(seatPose.position.x, seatPose.position.y + 2.8 + Math.sin(tMs * 0.004) * 0.5, seatPose.position.z)

      if (mode === 'seat') {
        desiredPos.set(seatPose.position.x, seatPose.position.y, seatPose.position.z)
        const yaw = orbitRef.current.lookYaw
        const baseLen = Math.hypot(seatPose.position.x, seatPose.position.z)
        const txOff = (-seatPose.position.z / Math.max(1, baseLen)) * Math.sin(yaw) * 14
        const tzOff = (seatPose.position.x / Math.max(1, baseLen)) * Math.sin(yaw) * 14
        desiredTarget.set(seatPose.target.x + txOff, seatPose.target.y, seatPose.target.z + tzOff)
        camera.fov += (seatPose.fov - camera.fov) * 0.09
      } else {
        if (!orbitRef.current.dragging) orbitRef.current.yaw += 0.0014
        const { yaw, pitch, dist } = orbitRef.current
        desiredPos.set(Math.cos(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.sin(yaw) * Math.cos(pitch) * dist)
        desiredTarget.set(0, 3.2, 0)
        camera.fov += (44 - camera.fov) * 0.08
      }

      camera.updateProjectionMatrix()
      camera.position.lerp(desiredPos, 0.09)
      currentTarget.lerp(desiredTarget, 0.1)
      camera.lookAt(currentTarget)

      renderer.render(scene, camera)
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      renderer.domElement.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('resize', onResize)
      built.disposables.forEach((d) => d.dispose())
      sunOrbGeo.dispose()
      sunOrbMat.dispose()
      beaconGeo.dispose()
      beaconMat.dispose()
      groundDisposeSafety(scene)
      renderer.dispose()
    }
  }, [arena])

  useEffect(() => {
    orbitRef.current.lookYaw = 0
  }, [selection.sectionId, viewMode])

  const sec = getSection(arena, selection.sectionId)
  const sun = computeSunState(arena, hour, selection)
  const seatPose = computeSeatCamera(selection)

  const tierNames: Record<TierId, string> = {
    lower: t('arenas.tier.lower'),
    club: t('arenas.tier.club'),
    upper: t('arenas.tier.upper'),
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-brass bg-[#070B14]" style={{ height: '390px' }}>
      {webglOk ? (
        <div ref={hostRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" aria-label={tx(arena.name)} />
      ) : (
        <FallbackRadar arena={arena} selection={selection} hour={hour} />
      )}

      {/* Subtle top status chip */}
      <div className="pointer-events-none absolute top-3 inset-x-3 flex flex-wrap items-center justify-between gap-2">
        <div className="px-3 py-1.5 rounded-full bg-[#070B14]/80 backdrop-blur border border-brass/70 text-xs flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full" style={{ background: arena.accentHex }} />
          <span className="font-semibold text-[#F8F5EE]">{tx(arena.name)}</span>
          <span className="text-[#CBD5E1]">· {sec.code} {tierNames[selection.tier]} R{selection.row}</span>
        </div>
        <div className="px-3 py-1.5 rounded-full bg-[#070B14]/80 backdrop-blur border border-brass/60 text-xs text-[#F5D68E]">
          {viewMode === 'seat' ? t('arenas.mode.seat') : t('arenas.mode.overview')} · {seatPose.sightlineScore}%
        </div>
      </div>

      {/* Bottom quick control overlay */}
      <div className="absolute bottom-3 inset-x-3 flex flex-wrap items-center justify-between gap-2">
        <div className="px-3 py-1.5 rounded-full bg-[#070B14]/80 backdrop-blur text-xs text-[#E2E8F0] border border-white/10">
          {t('arenas.shadeLabel')}: <strong style={{ color: '#10B981' }}>{sun.shadePct}%</strong> · {t('arenas.distanceLabel')}: <strong>{seatPose.distanceMeters}m</strong>
        </div>
        {viewMode === 'seat' && onResetOverview && (
          <button
            type="button"
            onClick={onResetOverview}
            className="px-3 py-1.5 rounded-full bg-[#070B14]/88 backdrop-blur border border-gold text-xs font-semibold text-gold flex items-center gap-1.5 hover:bg-gold hover:text-[#070B14] transition"
          >
            <RotateCcw size={13} /> {t('arenas.resetOverview')}
          </button>
        )}
      </div>
    </div>
  )
}

function groundDisposeSafety(scene: THREE.Scene): void {
  scene.clear()
}

/** Graceful schematic fallback when WebGL is unavailable (e.g., restricted environments / tests). */
function FallbackRadar({ arena, selection, hour }: { arena: ArenaArchetype; selection: SeatSelection; hour: number }) {
  const sec = getSection(arena, selection.sectionId)
  const rad = (sec.angleDeg * Math.PI) / 180
  const sun = computeSunState(arena, hour, selection)
  const sx = 200 + Math.cos(rad) * 112
  const sy = 150 - Math.sin(rad) * 76
  const sunAngle = (sun.azimuthDeg * Math.PI) / 180
  const sunX = 200 + Math.cos(sunAngle) * 145
  const sunY = 150 - Math.sin(sunAngle) * 105
  return (
    <div className="w-full h-full flex items-center justify-center bg-[#070B14]">
      <svg viewBox="0 0 400 300" className="w-full h-full max-w-md" role="img" aria-label={arena.name.en}>
        <ellipse cx="200" cy="150" rx="140" ry="96" fill="none" stroke={arena.accentHex} strokeWidth="2.5" opacity="0.65" />
        <ellipse cx="200" cy="150" rx="108" ry="72" fill="#0F172A" stroke="#334155" strokeWidth="2" />
        <rect x="132" y="108" width="136" height="84" rx="4" fill="#14532D" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.9" />
        <line x1="200" y1="108" x2="200" y2="192" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
        <circle cx="200" cy="150" r="14" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
        <circle cx={sx} cy={sy} r="8" fill="#10B981" stroke="#F8F5EE" strokeWidth="2" />
        {sun.elevationDeg > 0 && <circle cx={sunX} cy={sunY} r="9" fill={sun.sunHex} />}
      </svg>
    </div>
  )
}
