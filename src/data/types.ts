import type { BilingualText } from '../lib/crypto'
export type { BilingualText }

export type StationKind = 'ride' | 'game'
export type StationTier = 'popular' | 'regular' | 'quiet'

export type Prompt =
  | { type: 'choice'; q: BilingualText; options: BilingualText[]; answer?: number } // no answer => any pick is lovely
  | { type: 'tap'; q: BilingualText; target: number }
  | { type: 'team'; q: BilingualText }

export interface Station {
  id: string
  name: BilingualText
  kind: StationKind
  tier: StationTier
  blurb?: BilingualText
  prompts?: Prompt[]
}

export interface Venue {
  id: string
  name: BilingualText
  city: BilingualText
  theme: 'midnight' | 'daylight'
  isDemo?: boolean
  stations: Station[]
  trio: string[] // 3 station ids
  publicKey?: string
}
