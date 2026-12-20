import { describe, expect, it } from 'vitest'
import { kvDel, kvGet, kvSet, prefGet, prefSet } from '../lib/storage'

describe('local persistence', () => {
  it('stores and reads structured values in IndexedDB', async () => {
    await kvSet('t.obj', { a: 1, b: ['x'] })
    expect(await kvGet('t.obj')).toEqual({ a: 1, b: ['x'] })
  })
  it('returns undefined for missing keys and deletes keys', async () => {
    expect(await kvGet('t.missing')).toBeUndefined()
    await kvSet('t.del', 1)
    await kvDel('t.del')
    expect(await kvGet('t.del')).toBeUndefined()
  })
  it('falls back to localStorage when IndexedDB is unavailable', async () => {
    const real = globalThis.indexedDB
    // @ts-expect-error simulate private mode
    globalThis.indexedDB = undefined
    try {
      await kvSet('t.ls', { ok: true })
      expect(await kvGet('t.ls')).toEqual({ ok: true })
      expect(localStorage.getItem('lumenark:t.ls')).toContain('ok')
    } finally {
      globalThis.indexedDB = real
    }
  })
  it('keeps small prefs synchronously', () => {
    prefSet('lang', 'ar')
    expect(prefGet('lang')).toBe('ar')
  })
})
