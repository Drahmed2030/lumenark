import { describe, expect, it } from 'vitest'
import { dictionaries, translate } from '../i18n'
import { en } from '../i18n/en'
import { ar } from '../i18n/ar'

const keys = Object.keys(en)
const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')

describe('bilingual dictionaries', () => {
  it('have identical key sets', () => {
    expect(Object.keys(ar).sort()).toEqual([...keys].sort())
  })
  it('have no empty strings', () => {
    for (const k of keys) {
      expect(dictionaries.en[k as keyof typeof en].trim(), k).not.toBe('')
      expect(dictionaries.ar[k as keyof typeof en].trim(), k).not.toBe('')
    }
  })
  it('keep interpolation placeholders aligned', () => {
    for (const k of keys) expect(ph(ar[k as keyof typeof ar]), k).toBe(ph(en[k as keyof typeof en]))
  })
  it('write real Arabic (not copied English) for prose keys', () => {
    const exempt = new Set(['brand.name', 'common.switchLang', 'verify.codePh', 'play.cert.powered'])
    for (const k of keys) {
      if (exempt.has(k) || ar[k as keyof typeof ar] === en[k as keyof typeof en]) {
        if (!exempt.has(k) && /^\d+$/.test(en[k as keyof typeof en])) continue
        expect(exempt.has(k) || /^[\d\s]+$/.test(ar[k as keyof typeof ar]), k).toBe(true)
        continue
      }
      expect(/[\u0600-\u06FF]/.test(ar[k as keyof typeof ar]) || k === 'common.switchLang', k).toBe(true)
    }
  })
  it('contains the flagship promise in both languages', () => {
    expect(en['landing.title']).toBe('Turn any arcade or theme park into a living story — and end the exit tantrum forever.')
    expect(ar['landing.title']).toBe('حوّل أي ملاهي أو صالة ألعاب إلى مغامرة حيّة — وأنهِ بكاء لحظة الخروج إلى الأبد.')
  })
  it('interpolates variables', () => {
    expect(translate('en', 'play.map.progress', { n: 2, total: 5 })).toBe('2 of 5 seals')
    expect(translate('ar', 'play.map.progress', { n: 2, total: 5 })).toBe('2 من 5 أختام')
  })
  it('never claims live App Store / Google Play downloads', () => {
    expect(en['footer.stores']).toMatch(/not live yet/)
    expect(ar['footer.stores']).toMatch(/غير متاحة بعد/)
  })
})
