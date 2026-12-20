import { describe, expect, it } from 'vitest'
import {
  adjustSeals, availablePacts, challengeAnswer, challengeDone, challengeInit, clampPact, collectSeal, forceComplete, isComplete, ritualNext,
  sealCount, startSession,
} from '../lib/quest'
import type { Prompt } from '../data/types'
import { verifyPin } from '../lib/pin'

const mk = (pact = 3) => startSession({ venueId: 'v', hero: ' Captain Atlas ', pact, pin: '1234', now: 1 })

describe('quest session', () => {
  it('starts empty, trims the hero title and stores only a PIN hash', () => {
    const s = mk()
    expect(s.hero).toBe('Captain Atlas')
    expect(sealCount(s)).toBe(0)
    expect(JSON.stringify(s)).not.toContain('"1234"')
    expect(verifyPin('1234', s.pinSalt, s.pinHash)).toBe(true)
  })
  it('collects each station seal once', () => {
    let s = mk()
    s = collectSeal(s, 'a'); s = collectSeal(s, 'a'); s = collectSeal(s, 'b')
    expect(sealCount(s)).toBe(2)
  })
  it('completes when the pact is met and never exceeds it', () => {
    let s = mk(2)
    s = collectSeal(collectSeal(collectSeal(s, 'a'), 'b'), 'c')
    expect(isComplete(s)).toBe(true)
    expect(sealCount(s)).toBe(2)
  })
  it('Parent Whisper +1/-1 stays within 0..pact', () => {
    let s = mk(3)
    s = adjustSeals(s, -1)
    expect(sealCount(s)).toBe(0)
    s = adjustSeals(adjustSeals(adjustSeals(adjustSeals(s, 1), 1), 1), 1)
    expect(sealCount(s)).toBe(3)
    s = adjustSeals(s, -1)
    expect(sealCount(s)).toBe(2)
  })
  it('Complete Quest Now forces the full pact', () => {
    const s = forceComplete(collectSeal(mk(5), 'a'))
    expect(sealCount(s)).toBe(5)
    expect(isComplete(s)).toBe(true)
  })
  it('offers pacts of 3, 5, 7 limited by station count, and clamps custom values', () => {
    expect(availablePacts(7)).toEqual([3, 5, 7])
    expect(availablePacts(4)).toEqual([3])
    expect(clampPact(99, 7)).toBe(7)
    expect(clampPact(0, 7)).toBe(1)
    expect(clampPact(NaN, 7)).toBe(1)
  })
})

describe('Queue-to-Quest challenge', () => {
  const prompts: Prompt[] = [
    { type: 'choice', q: { en: 'q', ar: 'س' }, options: [{ en: 'a', ar: 'أ' }, { en: 'b', ar: 'ب' }], answer: 1 },
    { type: 'tap', q: { en: 't', ar: 'ن' }, target: 3 },
    { type: 'team', q: { en: 'g', ar: 'ف' } },
  ]
  it('progresses through choice, taps and team prompts', () => {
    let c = challengeInit(prompts)
    c = challengeAnswer(c, prompts[0], { choice: 1 })
    expect(c.step).toBe(1)
    for (let i = 0; i < 3; i++) c = challengeAnswer(c, prompts[1], { tap: true })
    expect(c.step).toBe(2)
    expect(challengeDone(c)).toBe(false)
    c = challengeAnswer(c, prompts[2], { team: true })
    expect(challengeDone(c)).toBe(true)
  })
  it('is gentle: a wrong answer only counts a miss', () => {
    let c = challengeInit(prompts)
    c = challengeAnswer(c, prompts[0], { choice: 0 })
    expect(c.step).toBe(0)
    expect(c.misses).toBe(1)
  })
  it('counts partial taps and ignores mismatched input types', () => {
    let c = { ...challengeInit(prompts), step: 1 }
    c = challengeAnswer(c, prompts[1], { tap: true })
    expect(c.taps).toBe(1)
    expect(challengeAnswer(c, prompts[1], { team: true })).toBe(c)
  })
  it('accepts any choice when a prompt has no single right answer', () => {
    const p: Prompt = { type: 'choice', q: { en: 'q', ar: 'س' }, options: [{ en: 'a', ar: 'أ' }, { en: 'b', ar: 'ب' }] }
    expect(challengeAnswer(challengeInit([p]), p, { choice: 0 }).step).toBe(1)
  })
})

describe('Zero-Tantrum Exit Ritual state machine', () => {
  it('walks idle → collecting → ready → opening → revealed', () => {
    let p = ritualNext('idle', { type: 'START' })
    expect(p).toBe('collecting')
    p = ritualNext(p, { type: 'PROGRESS', count: 2, total: 3 })
    expect(p).toBe('collecting')
    p = ritualNext(p, { type: 'PROGRESS', count: 3, total: 3 })
    expect(p).toBe('ready')
    p = ritualNext(p, { type: 'OPEN' })
    expect(p).toBe('opening')
    p = ritualNext(p, { type: 'DONE' })
    expect(p).toBe('revealed')
  })
  it('lets a parent step back from ready when removing a seal', () => {
    expect(ritualNext('ready', { type: 'PROGRESS', count: 2, total: 3 })).toBe('collecting')
  })
  it('Whisper complete jumps straight to opening from collecting', () => {
    expect(ritualNext('collecting', { type: 'WHISPER_COMPLETE' })).toBe('opening')
  })
  it('ignores invalid transitions', () => {
    expect(ritualNext('collecting', { type: 'OPEN' })).toBe('collecting')
    expect(ritualNext('idle', { type: 'DONE' })).toBe('idle')
    expect(ritualNext('revealed', { type: 'PROGRESS', count: 0, total: 3 })).toBe('revealed')
    expect(ritualNext('opening', { type: 'WHISPER_COMPLETE' })).toBe('opening')
  })
  it('RESET always returns to idle', () => {
    expect(ritualNext('revealed', { type: 'RESET' })).toBe('idle')
  })
})
