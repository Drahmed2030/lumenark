import * as ed from '@noble/ed25519'
import { sha256, sha512 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes, randomNonce, type BilingualText } from './crypto'
import { escapeXml, formatDate } from './card'

ed.hashes.sha512 = sha512

export const PASSPORT_PREFIX = 'LMKP1'

export interface PassportPayload {
  v: 1
  holder: string
  arenaId: string
  arena: BilingualText
  city: BilingualText
  seatLabel: string
  date: string // YYYY-MM-DD
  moment: BilingualText
  questBadges: string[]
  issuedAt: number
  nonce: string
}

export interface SealedPassportEntry {
  id: string
  payload: PassportPayload
  token: string
  publicKey: string
  sealId: string
}

export type PassportVerifyResult =
  | { valid: true; payload: PassportPayload; publicKey: string; sealId: string }
  | { valid: false; reason: 'format' | 'signature' }

function b64uEncode(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64uDecode(str: string): Uint8Array | null {
  try {
    const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4))
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  } catch {
    return null
  }
}

export function deriveSealId(token: string): string {
  const h = bytesToHex(sha256(new TextEncoder().encode(token))).slice(0, 8).toUpperCase()
  return `MK-${h.slice(0, 4)}-${h.slice(4)}`
}

export function signPassportEntry(input: Omit<PassportPayload, 'v' | 'issuedAt' | 'nonce'>, secretKeyHex: string, now = new Date()): SealedPassportEntry {
  const sk = hexToBytes(secretKeyHex)
  const publicKey = bytesToHex(ed.getPublicKey(sk))
  const payload: PassportPayload = {
    v: 1,
    ...input,
    issuedAt: now.getTime(),
    nonce: randomNonce(),
  }
  const body = b64uEncode(new TextEncoder().encode(JSON.stringify(payload)))
  const sig = ed.sign(new TextEncoder().encode(body), sk)
  const token = `${PASSPORT_PREFIX}.${body}.${b64uEncode(sig)}`
  const sealId = deriveSealId(token)
  return { id: `pp-${payload.nonce}`, payload, token, publicKey, sealId }
}

export function verifyPassportToken(raw: string, expectedPublicKey?: string): PassportVerifyResult {
  const trimmed = raw.trim()
  const parts = trimmed.split('.')
  if (parts.length !== 3 || parts[0] !== PASSPORT_PREFIX) return { valid: false, reason: 'format' }
  const bodyBytes = b64uDecode(parts[1])
  const sigBytes = b64uDecode(parts[2])
  if (!bodyBytes || !sigBytes || sigBytes.length !== 64) return { valid: false, reason: 'format' }
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bodyBytes)) as PassportPayload
    if (!parsed || parsed.v !== 1 || !parsed.arena || !parsed.seatLabel || !parsed.date) {
      return { valid: false, reason: 'format' }
    }
    if (expectedPublicKey) {
      const ok = ed.verify(sigBytes, new TextEncoder().encode(parts[1]), hexToBytes(expectedPublicKey))
      return ok ? { valid: true, payload: parsed, publicKey: expectedPublicKey, sealId: deriveSealId(trimmed) } : { valid: false, reason: 'signature' }
    }
    // Without expected key, caller must supply public key or verify structural authenticity separately
    return { valid: false, reason: 'signature' }
  } catch {
    return { valid: false, reason: 'format' }
  }
}

export function passportCardSvg(entry: SealedPassportEntry, lang: 'en' | 'ar'): string {
  const p = entry.payload
  const rtl = lang === 'ar'
  const arenaName = escapeXml(rtl ? p.arena.ar : p.arena.en)
  const cityName = escapeXml(rtl ? p.city.ar : p.city.en)
  const moment = escapeXml(rtl ? p.moment.ar : p.moment.en)
  const holder = escapeXml(p.holder)
  const seat = escapeXml(p.seatLabel)
  const dateStr = escapeXml(formatDate(p.date, lang))
  const seal = escapeXml(entry.sealId)
  const title = rtl ? 'جواز الذكريات المختوم' : 'SEALED FAN MEMORY PASSPORT'
  const sub = rtl ? 'مختوم بتشفير Ed25519 دون اتصال' : 'OFFLINE ED25519 CRYPTOGRAPHIC SEAL'
  const brand = rtl ? 'LUMENARK · من أوريليا ديجيتال' : 'LUMENARK · BY AURELIA DIGITAL'
  const badgesText = p.questBadges.length ? escapeXml(p.questBadges.slice(0, 3).join(' · ')) : (rtl ? 'ذكرى مدرج أصلية' : 'Original Arena Keepsake')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070B14"/>
      <stop offset="55%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#0B221D"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F5D68E"/>
      <stop offset="55%" stop-color="#E2B866"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>
  </defs>
  <rect width="960" height="600" rx="34" fill="url(#bg)"/>
  <rect x="24" y="24" width="912" height="552" rx="26" fill="none" stroke="url(#gold)" stroke-width="2.5" opacity="0.8"/>
  <circle cx="810" cy="140" r="95" fill="none" stroke="#10B981" stroke-width="1.5" opacity="0.35"/>
  <circle cx="810" cy="140" r="72" fill="none" stroke="#E2B866" stroke-width="2" opacity="0.65"/>
  <path d="M810 88 l14 38 38 14-38 14-14 38-14-38-38-14 38-14z" fill="url(#gold)" opacity="0.9"/>
  <text x="64" y="92" fill="#E2B866" font-size="18" font-family="sans-serif" letter-spacing="4">${title}</text>
  <text x="64" y="122" fill="#94A3B8" font-size="14" font-family="sans-serif">${sub}</text>
  <text x="64" y="218" fill="#F8F5EE" font-size="44" font-weight="700" font-family="serif">${arenaName}</text>
  <text x="64" y="264" fill="#10B981" font-size="22" font-family="sans-serif">${cityName}  ·  ${seat}</text>
  <text x="64" y="346" fill="#E2B866" font-size="26" font-family="serif">${holder}</text>
  <text x="64" y="392" fill="#CBD5E1" font-size="20" font-family="sans-serif">${moment}</text>
  <text x="64" y="454" fill="#94A3B8" font-size="16" font-family="sans-serif">${badgesText}</text>
  <line x1="64" y1="492" x2="896" y2="492" stroke="#E2B866" opacity="0.28"/>
  <text x="64" y="534" fill="#F5D68E" font-size="18" font-family="monospace">SEAL: ${seal}</text>
  <text x="410" y="534" fill="#CBD5E1" font-size="17" font-family="sans-serif">${dateStr}</text>
  <text x="896" y="534" text-anchor="end" fill="#94A3B8" font-size="14" font-family="sans-serif">${brand}</text>
</svg>`
}
