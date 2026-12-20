import { prefGet, prefSet } from './storage'

export const isMuted = () => prefGet('muted') === '1'
export const setMuted = (m: boolean) => prefSet('muted', m ? '1' : '0')

/** Gentle three-note celebratory chime. Silent when muted or when Web Audio is unavailable. */
export function playChime(): void {
  if (isMuted()) return
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const t0 = ctx.currentTime + i * 0.16
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1)
      o.connect(g).connect(ctx.destination)
      o.start(t0)
      o.stop(t0 + 1.2)
    })
    setTimeout(() => void ctx.close(), 2500)
  } catch {
    /* audio is optional */
  }
}
