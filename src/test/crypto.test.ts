import { describe, expect, it } from 'vitest'
import {
  b64urlDecode, b64urlEncode, fingerprint, generateKeyPair, publicKeyFromSecret, sealIdFromToken, signCertificate, verifyToken, type CertPayload,
} from '../lib/crypto'

const payload: CertPayload = {
  v: 1, hero: 'Captain Atlas', venueId: 'v1', venue: { en: 'Pavilion', ar: 'جناح' }, date: '2026-12-20',
  seals: 5, total: 5, issuedAt: 1766275200000, nonce: 'abc123', chapter: 1,
}

describe('Ed25519 certificates', () => {
  it('generates 32-byte hex keypairs and derives the public key from the secret', () => {
    const kp = generateKeyPair()
    expect(kp.secretKey).toMatch(/^[0-9a-f]{64}$/)
    expect(kp.publicKey).toMatch(/^[0-9a-f]{64}$/)
    expect(publicKeyFromSecret(kp.secretKey)).toBe(kp.publicKey)
  })

  it('signs and verifies a certificate', () => {
    const kp = generateKeyPair()
    const token = signCertificate(payload, kp.secretKey)
    const r = verifyToken(token)
    expect(r.valid).toBe(true)
    if (r.valid) {
      expect(r.payload.hero).toBe('Captain Atlas')
      expect(r.publicKey).toBe(kp.publicKey)
      expect(r.trusted).toBeNull()
    }
  })

  it('rejects a tampered payload', () => {
    const kp = generateKeyPair()
    const [p, body, sig, pub] = signCertificate(payload, kp.secretKey).split('.')
    const forged = b64urlEncode(new TextEncoder().encode(new TextDecoder().decode(b64urlDecode(body)).replace('"seals":5', '"seals":9')))
    const r = verifyToken([p, forged, sig, pub].join('.'))
    expect(r).toEqual({ valid: false, reason: 'bad-signature' })
  })

  it('rejects a signature made by a different key but claiming another public key', () => {
    const a = generateKeyPair()
    const b = generateKeyPair()
    const parts = signCertificate(payload, a.secretKey).split('.')
    parts[3] = b.publicKey
    expect(verifyToken(parts.join('.'))).toEqual({ valid: false, reason: 'bad-signature' })
  })

  it('flags malformed tokens', () => {
    for (const bad of ['', 'hello', 'LMK1.a.b', 'LMK2.a.b.c', 'LMK1.!!.??.zz']) {
      const r = verifyToken(bad)
      expect(r.valid).toBe(false)
      if (!r.valid) expect(r.reason).toBe('malformed')
    }
  })

  it('checks an optional trusted venue key', () => {
    const kp = generateKeyPair()
    const other = generateKeyPair()
    const token = signCertificate(payload, kp.secretKey)
    const ok = verifyToken(token, kp.publicKey.toUpperCase())
    expect(ok.valid && ok.trusted).toBe(true)
    expect(verifyToken(token, other.publicKey)).toEqual({ valid: false, reason: 'untrusted-key' })
  })

  it('produces stable seal ids and fingerprints', () => {
    const kp = generateKeyPair()
    const token = signCertificate(payload, kp.secretKey)
    expect(sealIdFromToken(token)).toMatch(/^LMK-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/)
    expect(sealIdFromToken(token)).toBe(sealIdFromToken(token))
    expect(fingerprint(kp.publicKey)).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/)
  })

  it('round-trips Arabic text in the payload', () => {
    const kp = generateKeyPair()
    const r = verifyToken(signCertificate({ ...payload, hero: 'الكابتن أطلس' }, kp.secretKey))
    expect(r.valid && r.payload.hero).toBe('الكابتن أطلس')
  })
})
