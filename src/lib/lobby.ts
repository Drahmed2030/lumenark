export const HOUR_MS = 3_600_000

/** Progress (0..1) and seconds remaining of the current "Challenge of the Hour". */
export function hourProgress(now: Date): { progress: number; remaining: number } {
  const ms = now.getMinutes() * 60_000 + now.getSeconds() * 1000 + now.getMilliseconds()
  return { progress: ms / HOUR_MS, remaining: Math.ceil((HOUR_MS - ms) / 1000) }
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
