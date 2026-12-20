import type { Venue } from '../data/types'
import { randomNonce, sealIdFromToken, signCertificate, type CertPayload } from './crypto'
import type { QuestSession } from './quest'

export interface Certificate {
  payload: CertPayload
  token: string
  sealId: string
}

export const isoDay = (d: Date) => d.toISOString().slice(0, 10)

export function issueCertificate(s: QuestSession, venue: Venue, secretKey: string, now: Date = new Date()): Certificate {
  const payload: CertPayload = {
    v: 1,
    hero: s.hero,
    venueId: venue.id,
    venue: { en: venue.name.en, ar: venue.name.ar },
    date: isoDay(now),
    seals: s.pact, // a completed (or Parent-Whisper celebratory) quest always shows the full pact
    total: s.pact,
    issuedAt: now.getTime(),
    nonce: randomNonce(),
    chapter: 1,
  }
  const token = signCertificate(payload, secretKey)
  return { payload, token, sealId: sealIdFromToken(token) }
}
