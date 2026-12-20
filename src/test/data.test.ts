import { describe, expect, it } from 'vitest'
import { DEMO_VENUE, promptsFor } from '../data/demoVenue'
import { compactVenue, decodeVenue, encodeVenue, isMixedTrio, isVenue, parseStationRef, stationUrl, suggestTrio, trioStations, venueFromHash, venueHash } from '../lib/venue'
import { hourProgress, formatClock } from '../lib/lobby'
import { heroCardSvg, escapeXml, formatDate } from '../lib/card'
import { issueCertificate } from '../lib/certificate'
import { generateKeyPair, verifyToken } from '../lib/crypto'
import { startSession } from '../lib/quest'

describe('demo venue', () => {
  it('is clearly labelled as a demo sample', () => {
    expect(DEMO_VENUE.isDemo).toBe(true)
    expect(DEMO_VENUE.name.en).toBe('Lumenark Grand Pavilion — Demo Sample')
  })
  it('has the five named stations and at least 7 for a 7-seal pact', () => {
    const names = DEMO_VENUE.stations.map((s) => s.name.en)
    for (const n of ['Grand Carousel', 'Velocity Kart', 'Nebula Pinball', 'Sky Drop', 'Quiet Corner Claw']) expect(names).toContain(n)
    expect(DEMO_VENUE.stations.length).toBeGreaterThanOrEqual(7)
  })
  it('every station has 3 bilingual prompts', () => {
    for (const s of DEMO_VENUE.stations) {
      const ps = promptsFor(s)
      expect(ps.length).toBe(3)
      for (const p of ps) { expect(p.q.en).toBeTruthy(); expect(p.q.ar).toMatch(/[\u0600-\u06FF]/) }
    }
  })
  it('Challenge of the Hour mixes popular ride + skill game + quiet machine', () => {
    expect(trioStations(DEMO_VENUE)).toHaveLength(3)
    expect(isMixedTrio(DEMO_VENUE)).toBe(true)
  })
  it('suggestTrio builds a mixed trio', () => {
    const v = { ...DEMO_VENUE, trio: suggestTrio(DEMO_VENUE.stations) }
    expect(isMixedTrio(v)).toBe(true)
  })
})

describe('venue encoding', () => {
  it('round-trips through the URL hash (including Arabic)', () => {
    const v = { ...compactVenue(DEMO_VENUE), isDemo: false }
    expect(decodeVenue(encodeVenue(v))).toEqual(v)
    const h = venueHash(v)!
    expect(venueFromHash(h)?.name.ar).toBe(v.name.ar)
  })
  it('rejects garbage', () => {
    expect(decodeVenue('not-a-venue')).toBeNull()
    expect(isVenue({ id: 1 })).toBe(false)
  })
  it('builds station links to /play?station=…', () => {
    expect(stationUrl('https://x.test', DEMO_VENUE, 'kart')).toBe('https://x.test/play?station=kart')
    const custom = { ...compactVenue(DEMO_VENUE), isDemo: false }
    expect(stationUrl('https://x.test', custom, 'kart')).toMatch(/^https:\/\/x\.test\/play\?station=kart#v=/)
  })
  it('parses station references from URLs and bare ids', () => {
    expect(parseStationRef('https://x.test/play?station=claw#v=abc', DEMO_VENUE)?.id).toBe('claw')
    expect(parseStationRef('pinball', DEMO_VENUE)?.id).toBe('pinball')
    expect(parseStationRef('nope', DEMO_VENUE)).toBeNull()
  })
})

describe('lobby helpers', () => {
  it('computes hour progress and countdown', () => {
    const d = new Date(2026, 0, 1, 10, 15, 0)
    expect(hourProgress(d).progress).toBeCloseTo(0.25)
    expect(hourProgress(d).remaining).toBe(2700)
    expect(formatClock(2700)).toBe('45:00')
    expect(formatClock(65)).toBe('01:05')
  })
})

describe('hero card & certificate issuing', () => {
  const kp = generateKeyPair()
  const s = startSession({ venueId: DEMO_VENUE.id, hero: 'Captain <Atlas>', pact: 5, pin: '1234' })
  const cert = issueCertificate(s, DEMO_VENUE, kp.secretKey, new Date('2026-12-20T10:00:00Z'))
  it('issues a verifiable certificate with the full pact', () => {
    const r = verifyToken(cert.token, kp.publicKey)
    expect(r.valid).toBe(true)
    expect(cert.payload.seals).toBe(5)
    expect(cert.payload.date).toBe('2026-12-20')
    expect(cert.payload.chapter).toBe(1)
  })
  it('renders an escaped, branded SVG card', () => {
    const svg = heroCardSvg(cert.payload, cert.sealId, 'en')
    expect(svg).toContain('Powered by LUMENARK')
    expect(svg).toContain('Captain &lt;Atlas&gt;')
    expect(svg).toContain(cert.sealId)
    expect(heroCardSvg(cert.payload, cert.sealId, 'ar')).toContain('بدعم من LUMENARK')
    expect(escapeXml('<&>"\'')).toBe('&lt;&amp;&gt;&quot;&apos;')
  })
  it('formats dates in both languages with Latin digits', () => {
    expect(formatDate('2026-12-20', 'en')).toContain('2026')
    expect(formatDate('2026-12-20', 'ar')).toMatch(/2026/)
  })
})
