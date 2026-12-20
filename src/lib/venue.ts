import { DEMO_VENUE } from '../data/demoVenue'
import type { Station, Venue } from '../data/types'
import { b64urlDecode, b64urlEncode } from './crypto'
import { kvGet, kvSet } from './storage'

export const MAX_HASH_LENGTH = 2400

const enc = new TextEncoder()
const dec = new TextDecoder()

/** Custom venues share compact links: station prompts/blurbs are dropped so every device uses the same built-in prompts. */
export function compactVenue(v: Venue): Venue {
  return { ...v, stations: v.stations.map(({ prompts: _p, blurb: _b, ...rest }) => rest) }
}

export function encodeVenue(v: Venue): string {
  return b64urlEncode(enc.encode(JSON.stringify(v)))
}

export function isVenue(x: unknown): x is Venue {
  if (!x || typeof x !== 'object') return false
  const v = x as Venue
  const bi = (b: unknown) => !!b && typeof (b as { en: unknown }).en === 'string' && typeof (b as { ar: unknown }).ar === 'string'
  return (
    typeof v.id === 'string' && bi(v.name) && bi(v.city) &&
    Array.isArray(v.stations) && v.stations.length > 0 &&
    v.stations.every((s) => typeof s.id === 'string' && bi(s.name) && (s.kind === 'ride' || s.kind === 'game')) &&
    Array.isArray(v.trio)
  )
}

export function decodeVenue(s: string): Venue | null {
  try {
    const parsed: unknown = JSON.parse(dec.decode(b64urlDecode(s)))
    return isVenue(parsed) ? { ...parsed, isDemo: false } : null
  } catch {
    return null
  }
}

/** Reads `#v=...` from a location hash. */
export function venueFromHash(hash: string): Venue | null {
  const m = /[#&]v=([A-Za-z0-9_-]+)/.exec(hash)
  return m ? decodeVenue(m[1]) : null
}

export function venueHash(v: Venue): string | null {
  const e = encodeVenue(v)
  return e.length <= MAX_HASH_LENGTH ? `#v=${e}` : null
}

export function stationUrl(origin: string, v: Venue, stationId: string): string {
  const base = `${origin}/play?station=${encodeURIComponent(stationId)}`
  return v.isDemo ? base : base + (venueHash(v) ?? '')
}

export function playUrl(origin: string, v: Venue): string {
  return `${origin}/play` + (v.isDemo ? '' : venueHash(v) ?? '')
}

export function lobbyUrl(origin: string, v: Venue): string {
  return `${origin}/lobby` + (v.isDemo ? '' : venueHash(v) ?? '')
}

/** Accepts a full URL, a path, or a bare station id and returns the station id if known. */
export function parseStationRef(text: string, v: Venue): Station | null {
  const raw = text.trim()
  let id = raw
  try {
    const u = new URL(raw, 'https://x.invalid')
    id = u.searchParams.get('station') ?? raw
  } catch { /* bare id */ }
  return v.stations.find((s) => s.id === id) ?? null
}

export function trioStations(v: Venue): Station[] {
  return v.trio.map((id) => v.stations.find((s) => s.id === id)).filter((s): s is Station => !!s)
}

/** A good Trio mixes 1 popular ride + 1 skill game + 1 quiet/overlooked machine. */
export function suggestTrio(stations: Station[]): string[] {
  const ride = stations.find((s) => s.kind === 'ride' && s.tier === 'popular') ?? stations.find((s) => s.kind === 'ride')
  const game = stations.find((s) => s.kind === 'game' && s.tier !== 'quiet' && s !== ride) ?? stations.find((s) => s.kind === 'game' && s !== ride)
  const quiet = stations.find((s) => s.tier === 'quiet' && s !== ride && s !== game)
  return [ride, game, quiet].filter((s): s is Station => !!s).map((s) => s.id)
}

export function isMixedTrio(v: Venue): boolean {
  const s = trioStations(v)
  return s.length === 3 && new Set(s.map((x) => x.id)).size === 3 &&
    s.some((x) => x.kind === 'ride' && x.tier === 'popular') &&
    s.some((x) => x.kind === 'game' && x.tier !== 'quiet') &&
    s.some((x) => x.tier === 'quiet')
}

export const slugify = (s: string): string =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'station'

const ACTIVE = 'venue.active'
const DRAFT = 'venue.draft'
const keyOf = (id: string) => `venue.key.${id}`

export const loadActiveVenue = async (): Promise<Venue> => {
  const v = await kvGet<Venue>(ACTIVE)
  return v && isVenue(v) ? v : DEMO_VENUE
}
export const saveActiveVenue = (v: Venue) => kvSet(ACTIVE, v)
export const loadDraft = () => kvGet<Venue>(DRAFT)
export const saveDraft = (v: Venue) => kvSet(DRAFT, v)
export const loadSecretKey = (venueId: string) => kvGet<string>(keyOf(venueId))
export const saveSecretKey = (venueId: string, sk: string) => kvSet(keyOf(venueId), sk)

export const DEVICE_KEY = 'device.key'
