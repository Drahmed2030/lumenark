import { describe, expect, it } from 'vitest'
import { addDays, buildIcs, chapterTwoIcs, escapeText, foldLine, icsDate, icsDateTime } from '../lib/ics'

describe('RFC 5545 .ics generator', () => {
  const from = new Date(Date.UTC(2026, 11, 20, 10, 30, 5))
  const ics = chapterTwoIcs({ venueName: 'Grand, Pavilion; Demo', hero: 'Captain Atlas', from, lang: 'en', nonce: 'n1' })
  const lines = ics.split('\r\n')

  it('is a well-formed VCALENDAR with CRLF line endings', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
    expect(lines).toContain('VERSION:2.0')
    expect(lines.some((l) => l.startsWith('PRODID:'))).toBe(true)
    expect(lines.at(-2)).toBe('END:VCALENDAR')
    expect(ics.endsWith('\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })
  it('has balanced BEGIN/END components', () => {
    for (const c of ['VCALENDAR', 'VEVENT', 'VALARM']) {
      expect(lines.filter((l) => l === `BEGIN:${c}`)).toHaveLength(1)
      expect(lines.filter((l) => l === `END:${c}`)).toHaveLength(1)
    }
  })
  it('schedules Chapter 2 exactly 14 days later as an all-day event', () => {
    expect(lines).toContain('DTSTART;VALUE=DATE:20270103')
    expect(lines).toContain('DTEND;VALUE=DATE:20270104')
  })
  it('has UID and DTSTAMP in UTC', () => {
    expect(lines).toContain('UID:lumenark-n1@lumenark.app')
    expect(lines).toContain('DTSTAMP:20261220T103005Z')
  })
  it('escapes commas and semicolons in text values', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne')
    expect(ics).toContain('Grand\\, Pavilion\\; Demo')
  })
  it('folds long lines at 75 octets, including multibyte Arabic', () => {
    const out = buildIcs({ uid: 'x', summary: 'ع'.repeat(120), description: 'd', start: from })
    for (const l of out.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75)
    expect(foldLine('x'.repeat(200)).slice(1).every((l) => l.startsWith(' '))).toBe(true)
  })
  it('renders Arabic copy for lang=ar', () => {
    const ar = chapterTwoIcs({ venueName: 'جناح', hero: 'الكابتن', from, lang: 'ar', nonce: 'n2' })
    // unfold, then check the Arabic summary
    expect(ar.replace(/\r\n /g, '')).toContain('SUMMARY:الفصل الثاني — جناح')
  })
  it('date helpers', () => {
    expect(icsDate(from)).toBe('20261220')
    expect(icsDateTime(from)).toBe('20261220T103005Z')
    expect(icsDate(addDays(from, 14))).toBe('20270103')
  })
})
