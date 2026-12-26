import type { BilingualText } from './crypto'

export type ArenaId = 'riyadh-desert-bowl' | 'horizon-canopy-arena' | 'coastal-crown-stadium'
export type TierId = 'lower' | 'club' | 'upper'
export type SunExposure = 'direct' | 'filtered' | 'shaded' | 'night'
export type ThermalComfort = 'cool' | 'comfortable' | 'warm' | 'peak-sun'

export interface ArenaSection {
  id: string
  code: string
  label: BilingualText
  angleDeg: number // 0 = East, 90 = North, 180 = West, 270 = South
  familyZone?: boolean
}

export interface ArenaGate {
  id: string
  code: string
  label: BilingualText
  angleDeg: number
  metroWalkMin: number
  distanceM: number
  wave: 'A' | 'B' | 'C'
  waveMinutesAfterWhistle: number
  accessible: boolean
  familyLane: boolean
}

export interface ArenaArchetype {
  id: ArenaId
  name: BilingualText
  city: BilingualText
  district: BilingualText
  tagline: BilingualText
  capacity: number
  yearLabel: string
  roofCoverage: number // 0..1 base overhang ratio
  maxRows: Record<TierId, number>
  accentHex: string
  roofHex: string
  facadeHex: string
  sunAzimuthOffsetDeg: number
  sections: ArenaSection[]
  gates: ArenaGate[]
}

export interface SeatSelection {
  arenaId: ArenaId
  tier: TierId
  sectionId: string
  row: number
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface SeatCameraPose {
  position: Vec3
  target: Vec3
  fov: number
  distanceMeters: number
  sightlineScore: number // 0..100
}

export interface SunSimulationState {
  hour: number // 14..23
  elevationDeg: number
  azimuthDeg: number
  sunPosition: Vec3
  floodlightIntensity: number // 0..1
  ambientIntensity: number
  sunIntensity: number
  skyHex: string
  horizonHex: string
  sunHex: string
  phase: 'afternoon' | 'golden' | 'dusk' | 'night'
  shadePct: number // 0..100
  exposure: SunExposure
  comfort: ThermalComfort
}

const STANDARD_SECTIONS: ArenaSection[] = [
  { id: 'n1', code: 'N1', label: { en: 'North Stand', ar: 'المدرج الشمالي' }, angleDeg: 90 },
  { id: 'ne', code: 'NE', label: { en: 'North-East Curve', ar: 'منعطف الشمال الشرقي' }, angleDeg: 45, familyZone: true },
  { id: 'e1', code: 'E1', label: { en: 'East Touchline', ar: 'خط الشرق' }, angleDeg: 0 },
  { id: 'se', code: 'SE', label: { en: 'South-East Terrace', ar: 'شرفة الجنوب الشرقي' }, angleDeg: 315 },
  { id: 's1', code: 'S1', label: { en: 'South End', ar: 'المدرج الجنوبي' }, angleDeg: 270, familyZone: true },
  { id: 'sw', code: 'SW', label: { en: 'South-West Curve', ar: 'منعطف الجنوب الغربي' }, angleDeg: 225 },
  { id: 'w1', code: 'W1', label: { en: 'West Royal Pavilion', ar: 'الجناح الغربي' }, angleDeg: 180 },
  { id: 'nw', code: 'NW', label: { en: 'North-West Terrace', ar: 'شرفة الشمال الغربي' }, angleDeg: 135 },
]

export const ARENAS: ArenaArchetype[] = [
  {
    id: 'riyadh-desert-bowl',
    name: { en: 'Riyadh Desert Bowl', ar: 'استاد صحراء الرياض' },
    city: { en: 'Riyadh', ar: 'الرياض' },
    district: { en: 'Desert Meridian District', ar: 'حي مدار الصحراء' },
    tagline: {
      en: 'Sculpted sandstone terraces engineered for golden-hour shade and crisp desert acoustics.',
      ar: 'مدرجات حجرية مستوحاة من الكثبان، مصممة لظلال الغروب وصوتيات صحراوية نقية.',
    },
    capacity: 68000,
    yearLabel: '2030–2034',
    roofCoverage: 0.56,
    maxRows: { lower: 24, club: 16, upper: 28 },
    accentHex: '#E2B866',
    roofHex: '#D8C39E',
    facadeHex: '#8E6F47',
    sunAzimuthOffsetDeg: 8,
    sections: STANDARD_SECTIONS,
    gates: [
      { id: 'g1', code: 'G1', label: { en: 'Dune Promenade Gate', ar: 'بوابة ممشى الكثبان' }, angleDeg: 90, metroWalkMin: 6, distanceM: 320, wave: 'A', waveMinutesAfterWhistle: 8, accessible: true, familyLane: true },
      { id: 'g2', code: 'G2', label: { en: 'Gold Crescent Gate', ar: 'بوابة الهلال الذهبي' }, angleDeg: 25, metroWalkMin: 9, distanceM: 480, wave: 'B', waveMinutesAfterWhistle: 15, accessible: true, familyLane: false },
      { id: 'g3', code: 'G3', label: { en: 'East Meridian Gate', ar: 'بوابة المدار الشرقي' }, angleDeg: 330, metroWalkMin: 7, distanceM: 390, wave: 'A', waveMinutesAfterWhistle: 10, accessible: false, familyLane: false },
      { id: 'g4', code: 'G4', label: { en: 'Family Oasis Gate', ar: 'بوابة واحة العائلة' }, angleDeg: 270, metroWalkMin: 5, distanceM: 260, wave: 'A', waveMinutesAfterWhistle: 6, accessible: true, familyLane: true },
      { id: 'g5', code: 'G5', label: { en: 'West Pavilion Gate', ar: 'بوابة الجناح الغربي' }, angleDeg: 185, metroWalkMin: 11, distanceM: 610, wave: 'C', waveMinutesAfterWhistle: 22, accessible: true, familyLane: false },
      { id: 'g6', code: 'G6', label: { en: 'North Lantern Gate', ar: 'بوابة الفانوس الشمالي' }, angleDeg: 140, metroWalkMin: 8, distanceM: 440, wave: 'B', waveMinutesAfterWhistle: 14, accessible: true, familyLane: true },
    ],
  },
  {
    id: 'horizon-canopy-arena',
    name: { en: 'Horizon Canopy Arena', ar: 'ميدان مظلة الأفق' },
    city: { en: 'Global Hub', ar: 'المحور العالمي' },
    district: { en: 'Skyline Park Campus', ar: 'مجمّع حديقة الأفق' },
    tagline: {
      en: 'Tensioned emerald oculus canopy delivering deep thermal shade across upper and club tiers.',
      ar: 'مظلة مشدودة مضاءة بالزمرد توفر تظليلاً حرارياً عميقاً لطوابق الأندية والعليا.',
    },
    capacity: 74000,
    yearLabel: '2030–2034',
    roofCoverage: 0.78,
    maxRows: { lower: 26, club: 18, upper: 30 },
    accentHex: '#10B981',
    roofHex: '#DCE8E4',
    facadeHex: '#1E3A3A',
    sunAzimuthOffsetDeg: -10,
    sections: STANDARD_SECTIONS,
    gates: [
      { id: 'h1', code: 'G1', label: { en: 'Oculus Plaza Gate', ar: 'بوابة ساحة القبة' }, angleDeg: 90, metroWalkMin: 4, distanceM: 210, wave: 'A', waveMinutesAfterWhistle: 7, accessible: true, familyLane: true },
      { id: 'h2', code: 'G2', label: { en: 'Emerald Link Gate', ar: 'بوابة جسر الزمرد' }, angleDeg: 15, metroWalkMin: 6, distanceM: 340, wave: 'A', waveMinutesAfterWhistle: 9, accessible: true, familyLane: false },
      { id: 'h3', code: 'G3', label: { en: 'Canopy East Exit', ar: 'مخرج المظلة الشرقي' }, angleDeg: 320, metroWalkMin: 8, distanceM: 420, wave: 'B', waveMinutesAfterWhistle: 16, accessible: false, familyLane: false },
      { id: 'h4', code: 'G4', label: { en: 'South Gardens Gate', ar: 'بوابة الحدائق الجنوبية' }, angleDeg: 265, metroWalkMin: 5, distanceM: 280, wave: 'A', waveMinutesAfterWhistle: 6, accessible: true, familyLane: true },
      { id: 'h5', code: 'G5', label: { en: 'Transit Hub Gate', ar: 'بوابة محطة النقل' }, angleDeg: 180, metroWalkMin: 3, distanceM: 170, wave: 'B', waveMinutesAfterWhistle: 12, accessible: true, familyLane: true },
      { id: 'h6', code: 'G6', label: { en: 'North Breeze Exit', ar: 'مخرج النسيم الشمالي' }, angleDeg: 130, metroWalkMin: 7, distanceM: 380, wave: 'C', waveMinutesAfterWhistle: 20, accessible: true, familyLane: false },
    ],
  },
  {
    id: 'coastal-crown-stadium',
    name: { en: 'Coastal Crown Stadium', ar: 'استاد التاج الساحلي' },
    city: { en: 'Harbor City', ar: 'المدينة الساحلية' },
    district: { en: 'Marina Promenade', ar: 'واجهة المرسى' },
    tagline: {
      en: 'Fluted sea-breeze crown louvers framed by open maritime twilight and panoramic bay air.',
      ar: 'تاج معماري مضلّع يسمح بمرور نسيم البحر مع إطلالة بانورامية على شفق الساحل.',
    },
    capacity: 58000,
    yearLabel: '2030–2034',
    roofCoverage: 0.44,
    maxRows: { lower: 22, club: 14, upper: 24 },
    accentHex: '#60A5FA',
    roofHex: '#E5EEF8',
    facadeHex: '#253D5E',
    sunAzimuthOffsetDeg: 18,
    sections: STANDARD_SECTIONS,
    gates: [
      { id: 'c1', code: 'G1', label: { en: 'Marina Crown Gate', ar: 'بوابة تاج المرسى' }, angleDeg: 85, metroWalkMin: 7, distanceM: 360, wave: 'A', waveMinutesAfterWhistle: 8, accessible: true, familyLane: true },
      { id: 'c2', code: 'G2', label: { en: 'Lighthouse Walk', ar: 'ممشى المنارة' }, angleDeg: 10, metroWalkMin: 10, distanceM: 520, wave: 'B', waveMinutesAfterWhistle: 16, accessible: true, familyLane: false },
      { id: 'c3', code: 'G3', label: { en: 'Bay Breeze Gate', ar: 'بوابة نسيم الخليج' }, angleDeg: 310, metroWalkMin: 9, distanceM: 490, wave: 'C', waveMinutesAfterWhistle: 21, accessible: false, familyLane: false },
      { id: 'c4', code: 'G4', label: { en: 'Pier Family Gate', ar: 'بوابة الرصيف العائلية' }, angleDeg: 265, metroWalkMin: 6, distanceM: 310, wave: 'A', waveMinutesAfterWhistle: 6, accessible: true, familyLane: true },
      { id: 'c5', code: 'G5', label: { en: 'West Boardwalk Gate', ar: 'بوابة الممشى الغربي' }, angleDeg: 180, metroWalkMin: 8, distanceM: 410, wave: 'B', waveMinutesAfterWhistle: 14, accessible: true, familyLane: true },
      { id: 'c6', code: 'G6', label: { en: 'Harbor Tram Gate', ar: 'بوابة ترام الميناء' }, angleDeg: 135, metroWalkMin: 4, distanceM: 220, wave: 'A', waveMinutesAfterWhistle: 9, accessible: true, familyLane: false },
    ],
  },
]

export function getArena(id: ArenaId): ArenaArchetype {
  return ARENAS.find((a) => a.id === id) ?? ARENAS[0]
}

export function getSection(arena: ArenaArchetype, sectionId: string): ArenaSection {
  return arena.sections.find((s) => s.id === sectionId) ?? arena.sections[0]
}

export function clampRow(arena: ArenaArchetype, tier: TierId, row: number): number {
  const max = arena.maxRows[tier]
  return Math.max(1, Math.min(max, Math.round(row)))
}

function degToRad(d: number): number {
  return (d * Math.PI) / 180
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function lerpHex(a: string, b: string, t: number): string {
  const tt = clamp(t, 0, 1)
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * tt)
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * tt)
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * tt)
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)
}

/**
 * Computes the exact 3D camera pose inside the chosen tier / section / row
 * looking down toward the center of the pitch.
 */
export function computeSeatCamera(selection: SeatSelection): SeatCameraPose {
  const arena = getArena(selection.arenaId)
  const sec = getSection(arena, selection.sectionId)
  const maxR = arena.maxRows[selection.tier]
  const rowFrac = (clampRow(arena, selection.tier, selection.row) - 1) / Math.max(1, maxR - 1)

  const tierParams: Record<TierId, { rMin: number; rMax: number; yMin: number; yMax: number; baseFov: number; sightBase: number }> = {
    lower: { rMin: 18.5, rMax: 24.5, yMin: 2.3, yMax: 6.4, baseFov: 56, sightBase: 94 },
    club: { rMin: 25.5, rMax: 29.5, yMin: 7.4, yMax: 10.6, baseFov: 50, sightBase: 97 },
    upper: { rMin: 30.2, rMax: 36.2, yMin: 11.4, yMax: 17.5, baseFov: 46, sightBase: 86 },
  }

  const p = tierParams[selection.tier]
  const r = p.rMin + (p.rMax - p.rMin) * rowFrac
  const y = p.yMin + (p.yMax - p.yMin) * rowFrac

  const theta = degToRad(sec.angleDeg)
  // Stadium ellipse slightly wider along X (east-west touchline)
  const x = Math.cos(theta) * r * 1.18
  const z = -Math.sin(theta) * r * 0.92

  // Real-world viewing distance in meters (pitch center ~ 105m x 68m field scaled)
  const distanceMeters = Math.round(Math.hypot(x, y, z) * 2.15)

  // Slight sideline bonus over steep corners
  const angleAlign = Math.abs(Math.sin(theta)) // 1 on N/S touchlines, 0 on E/W goals
  const rowBonus = selection.tier === 'club' ? 2 : selection.tier === 'lower' ? (rowFrac > 0.35 ? 3 : -2) : (1 - rowFrac) * 4
  const sightlineScore = Math.round(clamp(p.sightBase + angleAlign * 4 + rowBonus - Math.abs(rowFrac - 0.45) * 4, 72, 99))

  return {
    position: { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), z: Number(z.toFixed(2)) },
    target: { x: 0, y: 0.6, z: 0 },
    fov: p.baseFov,
    distanceMeters,
    sightlineScore,
  }
}

/**
 * 4D Sun, Shadow & Thermal simulator for 14:00–23:00 local matchday hours.
 */
export function computeSunState(arena: ArenaArchetype, hourRaw: number, selection: SeatSelection): SunSimulationState {
  const hour = clamp(hourRaw, 14, 23)
  // Sun peaks around 12:30, sets around 18:45
  const daylightFrac = clamp((hour - 14) / 4.85, 0, 1) // 0 at 14:00 -> 1 at 18:51
  const elevationDeg = hour <= 18.85 ? Math.max(0, 62 * Math.cos(daylightFrac * (Math.PI / 2))) : -8 - (hour - 18.85) * 4
  // Travels from South-West (210 deg) across West to North-West (290 deg)
  const azimuthDeg = (205 + daylightFrac * 88 + arena.sunAzimuthOffsetDeg) % 360

  const elRad = degToRad(Math.max(elevationDeg, 4))
  const azRad = degToRad(azimuthDeg)
  const sunDist = 72
  const sunPosition: Vec3 = {
    x: Number((Math.cos(elRad) * Math.cos(azRad) * sunDist).toFixed(2)),
    y: Number((Math.max(elevationDeg > 0 ? Math.sin(elRad) * sunDist : -10, -10)).toFixed(2)),
    z: Number((-Math.cos(elRad) * Math.sin(azRad) * sunDist).toFixed(2)),
  }

  let phase: SunSimulationState['phase'] = 'night'
  if (hour < 16.75) phase = 'afternoon'
  else if (hour < 18.2) phase = 'golden'
  else if (hour < 19.3) phase = 'dusk'

  const floodlightIntensity = Number(clamp((hour - 17.2) / 1.8, 0, 1).toFixed(2))

  let skyHex = '#091020'
  let horizonHex = '#101A2F'
  let sunHex = '#F5D68E'
  let ambientIntensity = 0.34
  let sunIntensity = 0

  if (hour <= 16.75) {
    const t = (hour - 14) / 2.75
    skyHex = lerpHex('#4B7CB3', '#6A83A8', t)
    horizonHex = lerpHex('#C8D9EC', '#E7B98A', t)
    sunHex = lerpHex('#FFF4D4', '#FFD28A', t)
    ambientIntensity = 0.72 - t * 0.1
    sunIntensity = 1.65 - t * 0.25
  } else if (hour <= 18.25) {
    const t = (hour - 16.75) / 1.5
    skyHex = lerpHex('#6A83A8', '#2C3358', t)
    horizonHex = lerpHex('#E7B98A', '#D97B4A', t)
    sunHex = lerpHex('#FFD28A', '#FF8E4D', t)
    ambientIntensity = 0.62 - t * 0.22
    sunIntensity = 1.4 - t * 0.9
  } else if (hour <= 19.5) {
    const t = (hour - 18.25) / 1.25
    skyHex = lerpHex('#2C3358', '#091020', t)
    horizonHex = lerpHex('#D97B4A', '#13203A', t)
    sunHex = lerpHex('#FF8E4D', '#6D7BA0', t)
    ambientIntensity = 0.4 - t * 0.06
    sunIntensity = 0.5 * (1 - t)
  }

  // Seat-level roof shade calculation
  const sec = getSection(arena, selection.sectionId)
  const maxR = arena.maxRows[selection.tier]
  const rowFrac = (clampRow(arena, selection.tier, selection.row) - 1) / Math.max(1, maxR - 1)

  if (elevationDeg <= 2) {
    return {
      hour,
      elevationDeg: Number(elevationDeg.toFixed(1)),
      azimuthDeg: Number(azimuthDeg.toFixed(1)),
      sunPosition,
      floodlightIntensity,
      ambientIntensity: Number(ambientIntensity.toFixed(2)),
      sunIntensity: Number(sunIntensity.toFixed(2)),
      skyHex,
      horizonHex,
      sunHex,
      phase,
      shadePct: 100,
      exposure: 'night',
      comfort: 'cool',
    }
  }

  // Seats on the same side as the sun are shielded by the stadium bowl & roof behind them!
  const angleDiffDeg = Math.abs((((sec.angleDeg - azimuthDeg) % 360) + 540) % 360 - 180)
  const bowlShadowFactor = angleDiffDeg < 85 ? 1 - angleDiffDeg / 130 : 0.08 // facing away from sun => self-shaded
  const tierRoofFactor = selection.tier === 'upper' ? 0.55 + rowFrac * 0.4 : selection.tier === 'club' ? 0.42 + rowFrac * 0.3 : rowFrac * 0.22
  const overhangBonus = arena.roofCoverage * tierRoofFactor * 1.15
  const lowSunPenalty = elevationDeg < 22 ? 0.28 : elevationDeg < 38 ? 0.14 : 0

  const rawShade = clamp(bowlShadowFactor * 0.72 + overhangBonus + (elevationDeg > 48 ? 0.24 : 0) - lowSunPenalty * (1 - bowlShadowFactor), 0.05, 0.99)
  const shadePct = Math.round(rawShade * 100)

  let exposure: SunExposure = 'direct'
  if (shadePct >= 75) exposure = 'shaded'
  else if (shadePct >= 40) exposure = 'filtered'

  let comfort: ThermalComfort = 'comfortable'
  if (hour < 16.5 && exposure === 'direct') comfort = 'peak-sun'
  else if (exposure === 'direct' || (hour < 16.5 && exposure === 'filtered')) comfort = 'warm'
  else if (hour >= 18 || shadePct >= 85) comfort = 'cool'

  return {
    hour,
    elevationDeg: Number(elevationDeg.toFixed(1)),
    azimuthDeg: Number(azimuthDeg.toFixed(1)),
    sunPosition,
    floodlightIntensity,
    ambientIntensity: Number(ambientIntensity.toFixed(2)),
    sunIntensity: Number(sunIntensity.toFixed(2)),
    skyHex,
    horizonHex,
    sunHex,
    phase,
    shadePct,
    exposure,
    comfort,
  }
}

export function formatMatchHour(hour: number): string {
  const h = Math.floor(hour)
  const m = Math.round((hour - h) * 60)
  const hh = String(m === 60 ? h + 1 : h).padStart(2, '0')
  const mm = String(m === 60 ? 0 : m).padStart(2, '0')
  return `${hh}:${mm}`
}
