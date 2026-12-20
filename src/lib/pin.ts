import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from './crypto'

const enc = new TextEncoder()

export const isValidPin = (pin: string): boolean => /^\d{4}$/.test(pin)

export function randomSalt(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(8)))
}

/** SHA-256(salt ‖ ":" ‖ pin) as hex. The PIN itself is never stored. */
export function hashPin(pin: string, salt: string): string {
  return bytesToHex(sha256(enc.encode(`${salt}:${pin}`)))
}

export function verifyPin(pin: string, salt: string, expectedHash: string): boolean {
  if (!isValidPin(pin)) return false
  const h = hashPin(pin, salt)
  // constant-time-ish compare
  let diff = h.length ^ expectedHash.length
  for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ (expectedHash.charCodeAt(i) || 0)
  return diff === 0
}
