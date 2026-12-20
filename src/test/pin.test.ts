import { describe, expect, it } from 'vitest'
import { hashPin, isValidPin, randomSalt, verifyPin } from '../lib/pin'

describe('Parent PIN hashing', () => {
  it('accepts exactly four digits', () => {
    expect(isValidPin('1234')).toBe(true)
    for (const bad of ['123', '12345', 'abcd', '12a4', '', ' 123']) expect(isValidPin(bad)).toBe(false)
  })
  it('hashes with SHA-256 (64 hex chars) and never contains the PIN', () => {
    const h = hashPin('4821', 'salt')
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(h).not.toContain('4821')
  })
  it('is salted', () => {
    expect(hashPin('1234', 'a')).not.toBe(hashPin('1234', 'b'))
    expect(randomSalt()).not.toBe(randomSalt())
  })
  it('matches the known SHA-256 vector for salt:pin', () => {
    expect(hashPin('1234', 's')).toBe('663e504d0f9c7f45da38f1fc40ca8c18dd1abe4614f49333762cc02ba8b47c97')
  })
  it('verifies correct and rejects wrong PINs', () => {
    const salt = randomSalt()
    const h = hashPin('9090', salt)
    expect(verifyPin('9090', salt, h)).toBe(true)
    expect(verifyPin('9091', salt, h)).toBe(false)
    expect(verifyPin('abcd', salt, h)).toBe(false)
  })
})
