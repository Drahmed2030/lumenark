import { useEffect, useMemo, useRef, useState } from 'react'
import { Award, Users } from 'lucide-react'
import type { Station } from '../../data/types'
import { promptsFor } from '../../data/demoVenue'
import { CHALLENGE_SECONDS, challengeAnswer, challengeDone, challengeInit } from '../../lib/quest'
import { Ltr, useI18n } from '../../i18n'

/** Queue-to-Quest: a joyful, forgiving 90-second family mini-challenge that earns the station's Courage Seal. */
export function Challenge({ station, onWin, onLeave }: { station: Station; onWin: (id: string) => void; onLeave: () => void }) {
  const { t, tx } = useI18n()
  const prompts = useMemo(() => promptsFor(station), [station])
  const [c, setC] = useState(() => challengeInit(prompts))
  const [left, setLeft] = useState(CHALLENGE_SECONDS)
  const done = challengeDone(c)
  const won = useRef(false)

  useEffect(() => {
    if (done) return
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [done])

  useEffect(() => { if (done && !won.current) { won.current = true; onWin(station.id) } }, [done, onWin, station.id])

  const p = prompts[Math.min(c.step, prompts.length - 1)]
  const R = 28
  const circ = 2 * Math.PI * R

  if (done) {
    return (
      <section className="card text-center grid gap-4 reveal-in" aria-live="polite" data-testid="challenge-won">
        <Award size={56} className="gold mx-auto" />
        <h2 className="text-2xl gold">{t('play.q.won')}</h2>
        <p className="muted">{t('play.q.wonBody', { name: tx(station.name) })}</p>
        <button className="btn btn-gold" onClick={onLeave}>{t('play.q.back')}</button>
      </section>
    )
  }

  return (
    <section className="card grid gap-5" aria-label={tx(station.name)}>
      <header className="flex items-center gap-4">
        <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
          <circle cx="36" cy="36" r={R} fill="none" stroke="var(--brass)" strokeWidth="6" />
          <circle cx="36" cy="36" r={R} fill="none" stroke="var(--gold)" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - left / CHALLENGE_SECONDS)} transform="rotate(-90 36 36)" />
          <text x="36" y="41" textAnchor="middle" fontSize="16" fill="var(--ink)">{left}</text>
        </svg>
        <div className="me-auto">
          <p className="text-xs muted">{t('play.q.title')} · {t('play.q.timer')}</p>
          <h2 className="text-xl gold">{tx(station.name)}</h2>
          <p className="text-sm muted">{t('play.q.step', { n: c.step + 1, total: c.total })}</p>
        </div>
        <button className="btn !py-1 !min-h-0 text-sm" onClick={onLeave}>{t('play.q.leave')}</button>
      </header>

      <p className="text-lg leading-relaxed" data-testid="prompt">{tx(p.q)}</p>

      {p.type === 'choice' && (
        <div className="grid gap-2">
          {p.options.map((o, i) => (
            <button key={i} className="btn justify-start" onClick={() => setC(challengeAnswer(c, p, { choice: i }))}>{tx(o)}</button>
          ))}
        </div>
      )}
      {p.type === 'tap' && (
        <button className="btn btn-gold text-xl py-6" onClick={() => setC(challengeAnswer(c, p, { tap: true }))}>
          {t('play.q.tap')} · <Ltr>{t('play.q.tapCount', { n: c.taps, total: p.target })}</Ltr>
        </button>
      )}
      {p.type === 'team' && (
        <button className="btn btn-gold text-lg" onClick={() => setC(challengeAnswer(c, p, { team: true }))}>
          <Users size={20} /> {t('play.q.team')}
        </button>
      )}
      {c.misses > 0 && <p className="text-sm gold" role="status">{t('play.q.retry')}</p>}
      {left === 0 && <p className="text-sm muted" role="status">{t('play.q.take')}</p>}
    </section>
  )
}
