import { describe, expect, it } from 'vitest'
import {
  ARENAS,
  clampRow,
  computeSeatCamera,
  computeSunState,
  formatMatchHour,
  getArena,
} from '../lib/stadiums'
import {
  computeBeatPhase,
  formatBeaconShareText,
  generateBeaconCode,
  HALFTIME_QUESTS,
  LIGHT_PALETTES,
} from '../lib/matchday'
import { passportCardSvg, signPassportEntry, verifyPassportToken } from '../lib/passport'
import { generateKeyPair } from '../lib/crypto'
import { isArenaIncluded, PASS_PRODUCTS, restoreLocalPurchases, setPreviewTier } from '../lib/pass'
import { en } from '../i18n/en'
import { ar } from '../i18n/ar'

describe('3D stadiums & 4D sun/shadow simulator', () => {
  it('defines 3 distinct original arena archetypes with gates and sections', () => {
    expect(ARENAS).toHaveLength(3)
    const ids = new Set(ARENAS.map((a) => a.id))
    expect(ids.size).toBe(3)
    for (const a of ARENAS) {
      expect(a.sections.length).toBeGreaterThanOrEqual(8)
      expect(a.gates.length).toBeGreaterThanOrEqual(6)
      expect(a.name.ar).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('computes valid seat camera poses for every tier and clamps rows', () => {
    const arena = getArena('riyadh-desert-bowl')
    expect(clampRow(arena, 'lower', 999)).toBe(arena.maxRows.lower)
    expect(clampRow(arena, 'club', 0)).toBe(1)

    const lower = computeSeatCamera({ arenaId: arena.id, tier: 'lower', sectionId: 'e1', row: 5 })
    const upper = computeSeatCamera({ arenaId: arena.id, tier: 'upper', sectionId: 'e1', row: 20 })
    expect(upper.position.y).toBeGreaterThan(lower.position.y)
    expect(upper.distanceMeters).toBeGreaterThan(lower.distanceMeters)
    expect(lower.sightlineScore).toBeGreaterThanOrEqual(72)
    expect(lower.sightlineScore).toBeLessThanOrEqual(99)
  })

  it('transitions smoothly from afternoon sun to night floodlights', () => {
    const arena = getArena('horizon-canopy-arena')
    const sel = { arenaId: arena.id, tier: 'club' as const, sectionId: 'n1', row: 8 }
    const afternoon = computeSunState(arena, 14.5, sel)
    const dusk = computeSunState(arena, 18.25, sel)
    const night = computeSunState(arena, 21.5, sel)

    expect(afternoon.phase).toBe('afternoon')
    expect(afternoon.floodlightIntensity).toBe(0)
    expect(dusk.floodlightIntensity).toBeGreaterThan(0)
    expect(night.phase).toBe('night')
    expect(night.floodlightIntensity).toBe(1)
    expect(night.shadePct).toBe(100)
    expect(night.exposure).toBe('night')
    expect(formatMatchHour(17.5)).toBe('17:30')
  })
})

describe('zero-signal matchday companion', () => {
  it('provides 5 light palettes and deterministic wall-clock beat phase', () => {
    expect(LIGHT_PALETTES).toHaveLength(5)
    const a = computeBeatPhase(10000, 120)
    const b = computeBeatPhase(10500, 120)
    expect(b.beatIndex).toBe(a.beatIndex + 1)
    expect(a.colorIndex).toBeGreaterThanOrEqual(0)
    expect(a.colorIndex).toBeLessThan(3)
  })

  it('generates beacon codes and bilingual share text', () => {
    const code = generateBeaconCode(2034)
    expect(code).toMatch(/^[A-Z]+-\d{2}$/)
    const msgEn = formatBeaconShareText(
      { code, gateCode: 'G1', landmark: { en: 'North Gate', ar: 'البوابة الشمالية' }, pin: '4820', colorHex: '#10B981' },
      'Riyadh Desert Bowl',
      'en',
    )
    const msgAr = formatBeaconShareText(
      { code, gateCode: 'G1', landmark: { en: 'North Gate', ar: 'البوابة الشمالية' }, pin: '4820', colorHex: '#10B981' },
      'استاد صحراء الرياض',
      'ar',
    )
    expect(msgEn).toContain(code)
    expect(msgAr).toContain('البوابة الشمالية')
  })

  it('includes bilingual halftime quests with Parent Whisper cues', () => {
    expect(HALFTIME_QUESTS.length).toBeGreaterThanOrEqual(4)
    for (const q of HALFTIME_QUESTS) {
      expect(q.durationSec).toBeLessThanOrEqual(90)
      expect(q.whisper.ar).toMatch(/[\u0600-\u06FF]/)
    }
  })
})

describe('Ed25519 fan memory passport', () => {
  it('signs, verifies, rejects tampering, and exports escaped SVG cards', () => {
    const kp = generateKeyPair()
    const other = generateKeyPair()
    const entry = signPassportEntry(
      {
        holder: 'Desert <Hero>',
        arenaId: 'riyadh-desert-bowl',
        arena: { en: 'Riyadh Desert Bowl', ar: 'استاد صحراء الرياض' },
        city: { en: 'Riyadh', ar: 'الرياض' },
        seatLabel: 'E1 · Club · R8',
        date: '2026-12-26',
        moment: { en: 'Golden Hour Glow', ar: 'توهّج الساعة الذهبية' },
        questBadges: ['Sharp Eye'],
      },
      kp.secretKey,
      new Date('2026-12-26T12:00:00Z'),
    )
    expect(entry.token.startsWith('LMKP1.')).toBe(true)
    const ok = verifyPassportToken(entry.token, kp.publicKey)
    expect(ok.valid).toBe(true)
    const wrongKey = verifyPassportToken(entry.token, other.publicKey)
    expect(wrongKey.valid).toBe(false)
    const bad = verifyPassportToken(entry.token.slice(0, -3) + 'AAA', kp.publicKey)
    expect(bad.valid).toBe(false)

    const svgEn = passportCardSvg(entry, 'en')
    const svgAr = passportCardSvg(entry, 'ar')
    expect(svgEn).toContain('Desert &lt;Hero&gt;')
    expect(svgEn).toContain(entry.sealId)
    expect(svgAr).toContain('استاد صحراء الرياض')
  })
})

describe('LUMENARK Pass catalog & brand safety', () => {
  it('uses exact StoreKit product identifiers', () => {
    const ids = PASS_PRODUCTS.map((p) => p.productId).filter(Boolean)
    expect(ids).toEqual([
      'com.aureliadigital.lumenark.pass.monthly',
      'com.aureliadigital.lumenark.pass.annual',
      'com.aureliadigital.lumenark.pass.family',
    ])
  })

  it('tracks arena inclusion and local preview restore', () => {
    expect(isArenaIncluded('riyadh-desert-bowl', 'free')).toBe(true)
    expect(isArenaIncluded('horizon-canopy-arena', 'free')).toBe(true)
    expect(isArenaIncluded('coastal-crown-stadium', 'free')).toBe(false)
    expect(isArenaIncluded('coastal-crown-stadium', 'annual')).toBe(true)
    setPreviewTier('annual')
    expect(restoreLocalPurchases()).toEqual({ restored: true, tier: 'annual' })
  })

  it('contains zero FIFA / World Cup trademarks or pages.dev URLs across UI copy', () => {
    const blob = [...Object.values(en), ...Object.values(ar)].join(' ')
    expect(blob).not.toMatch(/\bfifa\b/i)
    expect(blob).not.toMatch(/world cup/i)
    expect(blob).not.toMatch(/كأس العالم/)
    expect(blob).not.toMatch(/pages\.dev/i)
  })
})
