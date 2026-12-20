import type { Prompt } from '../data/types'
import { hashPin, randomSalt } from './pin'

export const PACT_OPTIONS = [3, 5, 7] as const

export function availablePacts(stationCount: number): number[] {
  return PACT_OPTIONS.filter((n) => n <= stationCount)
}

export const clampPact = (n: number, stationCount: number): number =>
  Math.max(1, Math.min(Math.floor(n) || 1, stationCount))

export interface QuestSession {
  venueId: string
  hero: string
  pact: number
  pinHash: string
  pinSalt: string
  collected: string[]
  adjust: number
  forced: boolean
  startedAt: number
  completedAt?: number
}

export function startSession(o: { venueId: string; hero: string; pact: number; pin: string; now?: number }): QuestSession {
  const pinSalt = randomSalt()
  return {
    venueId: o.venueId, hero: o.hero.trim(), pact: o.pact,
    pinHash: hashPin(o.pin, pinSalt), pinSalt,
    collected: [], adjust: 0, forced: false, startedAt: o.now ?? Date.now(),
  }
}

export function sealCount(s: QuestSession): number {
  if (s.forced) return s.pact
  return Math.max(0, Math.min(s.pact, s.collected.length + s.adjust))
}

export const isComplete = (s: QuestSession) => sealCount(s) >= s.pact

export function collectSeal(s: QuestSession, stationId: string): QuestSession {
  if (s.collected.includes(stationId) || s.forced) return s
  return { ...s, collected: [...s.collected, stationId] }
}

/** Parent Whisper +1 / -1. Adjust stays within what keeps the visible count in [0, pact]. */
export function adjustSeals(s: QuestSession, delta: 1 | -1): QuestSession {
  if (s.forced) return s
  const next = s.adjust + delta
  const count = s.collected.length + next
  if (count < 0 || count > s.pact) return s
  return { ...s, adjust: next }
}

export const forceComplete = (s: QuestSession): QuestSession => ({ ...s, forced: true })

/* ---------- Queue-to-Quest: 90-second mini-challenge ---------- */

export const CHALLENGE_SECONDS = 90

export interface ChallengeState {
  step: number
  taps: number
  misses: number
  total: number
}

export const challengeInit = (prompts: Prompt[]): ChallengeState => ({ step: 0, taps: 0, misses: 0, total: prompts.length })
export const challengeDone = (c: ChallengeState) => c.step >= c.total

export type ChallengeInput = { choice: number } | { tap: true } | { team: true }

/** Gentle by design: a wrong answer never fails the challenge, it just invites another try. */
export function challengeAnswer(c: ChallengeState, p: Prompt, input: ChallengeInput): ChallengeState {
  if (challengeDone(c)) return c
  if (p.type === 'choice' && 'choice' in input) {
    const ok = p.answer === undefined || p.answer === input.choice
    return ok ? { ...c, step: c.step + 1, taps: 0 } : { ...c, misses: c.misses + 1 }
  }
  if (p.type === 'tap' && 'tap' in input) {
    const taps = c.taps + 1
    return taps >= p.target ? { ...c, step: c.step + 1, taps: 0 } : { ...c, taps }
  }
  if (p.type === 'team' && 'team' in input) return { ...c, step: c.step + 1, taps: 0 }
  return c
}

/* ---------- Zero-Tantrum Exit Ritual state machine ---------- */

export type RitualPhase = 'idle' | 'collecting' | 'ready' | 'opening' | 'revealed'
export type RitualEvent =
  | { type: 'START' }
  | { type: 'PROGRESS'; count: number; total: number }
  | { type: 'WHISPER_COMPLETE' }
  | { type: 'OPEN' }
  | { type: 'DONE' }
  | { type: 'RESET' }

export function ritualNext(phase: RitualPhase, ev: RitualEvent): RitualPhase {
  switch (ev.type) {
    case 'START':
      return phase === 'idle' ? 'collecting' : phase
    case 'PROGRESS':
      if (phase === 'collecting' || phase === 'ready') return ev.count >= ev.total ? 'ready' : 'collecting'
      return phase
    case 'WHISPER_COMPLETE':
      return phase === 'collecting' || phase === 'ready' ? 'opening' : phase
    case 'OPEN':
      return phase === 'ready' ? 'opening' : phase
    case 'DONE':
      return phase === 'opening' ? 'revealed' : phase
    case 'RESET':
      return 'idle'
  }
}
