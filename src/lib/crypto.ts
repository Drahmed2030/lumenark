import * as ed from '@noble/ed25519'
import { sha512 } from '@noble/hashes/sha2.js'
import { sha256 } from '@noble/hashes/sha2.js'

// Sync Ed25519 needs an explicit SHA-512; use the audited noble implementation (works offline, any runtime).
ed.hashes.sha512 = sha512

export interface BilingualText {
  en: string
  ar: string
}

/** The signed body of a Hero-of-the-Day Certificate. Contains no child PII (nickname is a fun title). */
export interface CertPayload {
  v: 1
  hero: string
  venueId: string
  venue: BilingualText
  date: string // YYYY-MM-DD
  seals: number
  total: number
  issuedAt: number
  nonce: string
  chapter: number
}

export interface KeyPair {
  secretKey: string // hex, stays on this device
  publicKey: string // hex
}

export const TOKEN_PREFIX = 'LMK1'

export const bytesToHex = (b: Uint8Array): string => ed.etc.bytesToHex(b)
export const hexToBytes = (h: string): Uint8Array => ed.etc.hexToBytes(h)

export function generateKeyPair(): KeyPair {
  const sk = ed.utils.randomSecretKey()
  return { secretKey: bytesToHex(sk), publicKey: bytesToHex(ed.getPublicKey(sk)) }
}

export function publicKeyFromSecret(secretHex: string): string {
  return bytesToHex(ed.getPublicKey(hexToBytes(secretHex)))
}

/** Short human-friendly fingerprint of a public key, e.g. "A1B2-C3D4-E5F6". */
export function fingerprint(publicKeyHex: string): string {
  const h = bytesToHex(sha256(hexToBytes(publicKeyHex))).slice(0, 12).toUpperCase()
  return `${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`
}

export function b64urlEncode(bytes: Uint8Array): string {
  let s = ''
  bytes.forEach((b) => (s += String.fromCharCode(b)))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function b64urlDecode(str: string): Uint8Array {
  const pad = '='.repeat((4 - (str.length % 4)) % 4)
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad)
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

const enc = new TextEncoder()
const dec = new TextDecoder()

/** Deterministic JSON (fixed key order) so signing is stable. */
export function canonicalize(p: CertPayload): string {
  return JSON.stringify({
    v: p.v,
    hero: p.hero,
    venueId: p.venueId,
    venue: { en: p.venue.en, ar: p.venue.ar },
    date: p.date,
    seals: p.seals,
    total: p.total,
    issuedAt: p.issuedAt,
    nonce: p.nonce,
    chapter: p.chapter,
  })
}

/** Signs a certificate and returns the portable seal token: LMK1.<payload>.<signature>.<publicKeyHex> */
export function signCertificate(payload: CertPayload, secretHex: string): string {
  const sk = hexToBytes(secretHex)
  const body = enc.encode(canonicalize(payload))
  const sig = ed.sign(body, sk)
  const pub = bytesToHex(ed.getPublicKey(sk))
  return [TOKEN_PREFIX, b64urlEncode(body), b64urlEncode(sig), pub].join('.')
}

export type VerifyResult =
  | { valid: true; payload: CertPayload; publicKey: string; fingerprint: string; sealId: string; trusted: boolean | null }
  | { valid: false; reason: 'malformed' | 'bad-signature' | 'untrusted-key' | 'bad-payload' }

/** Short Seal ID derived from the signature: "LMK-XXXX-XXXX-XXXX". */
export function sealIdFromToken(token: string): string {
  const parts = token.trim().split('.')
  const sig = parts[2] ?? ''
  const h = bytesToHex(sha256(enc.encode(sig))).slice(0, 12).toUpperCase()
  return `LMK-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`
}

function isPayload(x: unknown): x is CertPayload {
  if (!x || typeof x !== 'object') return false
  const p = x as Record<string, unknown>
  const v = p.venue as Record<string, unknown> | undefined
  return (
    p.v === 1 &&
    typeof p.hero === 'string' &&
    typeof p.venueId === 'string' &&
    !!v && typeof v.en === 'string' && typeof v.ar === 'string' &&
    typeof p.date === 'string' &&
    typeof p.seals === 'number' &&
    typeof p.total === 'number' &&
    typeof p.issuedAt === 'number' &&
    typeof p.nonce === 'string' &&
    typeof p.chapter === 'number'
  )
}

/**
 * Verifies a seal token fully offline.
 * @param trustedPublicKey optional venue public key; when given, the token must be signed by it.
 */
export function verifyToken(token: string, trustedPublicKey?: string): VerifyResult {
  try {
    const parts = token.trim().split('.')
    if (parts.length !== 4 || parts[0] !== TOKEN_PREFIX) return { valid: false, reason: 'malformed' }
    const [, bodyB64, sigB64, pub] = parts
    if (!/^[0-9a-fA-F]{64}$/.test(pub)) return { valid: false, reason: 'malformed' }
    const body = b64urlDecode(bodyB64)
    const sig = b64urlDecode(sigB64)
    if (sig.length !== 64) return { valid: false, reason: 'malformed' }
    const ok = ed.verify(sig, body, hexToBytes(pub))
    if (!ok) return { valid: false, reason: 'bad-signature' }
    const payload: unknown = JSON.parse(dec.decode(body))
    if (!isPayload(payload)) return { valid: false, reason: 'bad-payload' }
    const trusted = trustedPublicKey?.trim() ? trustedPublicKey.trim().toLowerCase() === pub.toLowerCase() : null
    if (trusted === false) return { valid: false, reason: 'untrusted-key' }
    return { valid: true, payload, publicKey: pub.toLowerCase(), fingerprint: fingerprint(pub), sealId: sealIdFromToken(token), trusted }
  } catch {
    return { valid: false, reason: 'malformed' }
  }
}

export function randomNonce(bytes = 6): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(bytes)))
}
