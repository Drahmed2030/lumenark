import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Expand, Languages, Moon, Pause, Play, Shrink, Sun, X } from 'lucide-react'
import { QrCode } from '../components/Qr'
import { Emblem } from '../components/Emblem'
import { Ltr, useI18n } from '../i18n'
import { useTheme } from '../theme'
import { useVenue } from '../venueContext'
import { playUrl, trioStations } from '../lib/venue'
import { formatClock, hourProgress } from '../lib/lobby'
import type { Station } from '../data/types'

const ROTATE_MS = 6000

function roleKey(s: Station) {
  return s.tier === 'quiet' ? 'lobby.role.quiet' : s.kind === 'ride' ? 'lobby.role.ride' : 'lobby.role.game'
}

export default function Lobby() {
  const { t, tx, toggle: toggleLang } = useI18n()
  const { theme, toggle: toggleTheme } = useTheme()
  const { venue } = useVenue()
  const [now, setNow] = useState(() => new Date())
  const [spot, setSpot] = useState(0)
  const [paused, setPaused] = useState(false)
  const [full, setFull] = useState(false)
  const [barVisible, setBarVisible] = useState(true)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const trio = trioStations(venue)

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (paused || trio.length === 0) return
    const id = setInterval(() => setSpot((i) => (i + 1) % trio.length), ROTATE_MS)
    return () => clearInterval(id)
  }, [paused, trio.length])

  const poke = useCallback(() => {
    setBarVisible(true)
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setBarVisible(false), 3000)
  }, [])
  useEffect(() => {
    poke()
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current) }
  }, [poke])
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.()
    else void document.documentElement.requestFullscreen?.().catch(() => undefined)
  }

  const { progress, remaining } = hourProgress(now)
  const R = 46
  const C = 2 * Math.PI * R
  const joinUrl = playUrl(window.location.origin, venue)
  const current = trio[spot % Math.max(1, trio.length)]

  return (
    <div className="fixed inset-0 grid place-items-center bg-black" onMouseMove={poke} onTouchStart={poke} onKeyDown={poke} data-testid="lobby">
      <div
        className="relative overflow-hidden bg-bg text-ink"
        style={{ containerType: 'size', width: 'min(100vw, 177.78vh)', aspectRatio: '16 / 9', backgroundImage: 'radial-gradient(80cqw 50cqh at 50% 0, color-mix(in srgb, var(--gold) 18%, transparent), transparent)' }}
      >
        <header className="absolute inset-x-[3cqw] top-[2.5cqh] flex items-center gap-[1.5cqw]">
          <Emblem size={56} className="!h-[6cqh] !w-auto" />
          <div className="me-auto">
            <p className="display gold text-[1.6cqw] leading-none tracking-widest">{t('brand.name')}</p>
            <p className="text-[1.3cqw] muted">{tx(venue.name)}</p>
          </div>
          <p className="text-[1.3cqw] muted"><Ltr>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</Ltr></p>
        </header>

        <main className="absolute inset-x-[3cqw] top-[14cqh] bottom-[4cqh] grid grid-cols-[1.7fr_1fr] gap-[3cqw]">
          <section>
            <h1 className="text-[4.6cqw] font-bold leading-tight gold">{t('lobby.title')}</h1>
            <p className="text-[1.6cqw] muted mb-[2.5cqh]">{t('lobby.sub')}</p>
            <ol className="grid gap-[2cqh]">
              {trio.map((s, i) => {
                const on = s.id === current?.id
                return (
                  <li key={s.id} data-testid="trio-item" data-active={on}
                    className="flex items-center gap-[2cqw] rounded-[1.5cqw] border px-[2cqw] py-[2cqh] transition-all duration-700"
                    style={{ borderColor: on ? 'var(--gold)' : 'var(--brass)', background: on ? 'color-mix(in srgb, var(--gold) 14%, var(--bg-2))' : 'var(--bg-2)', transform: on ? 'scale(1.02)' : 'none', boxShadow: on ? '0 0 4cqw -1cqw var(--gold)' : 'none' }}>
                    <span className="display gold text-[3.4cqw] w-[4cqw] text-center"><Ltr>{i + 1}</Ltr></span>
                    <div className="me-auto">
                      <p className="text-[3cqw] font-bold leading-tight">{tx(s.name)}</p>
                      <p className="text-[1.5cqw] muted">{on && s.blurb ? tx(s.blurb) : t(roleKey(s))}</p>
                    </div>
                    <span className="chip !text-[1.2cqw]">{on ? t('lobby.spotlight') : t(roleKey(s))}</span>
                  </li>
                )
              })}
            </ol>
          </section>

          <aside className="grid content-center justify-items-center gap-[2.5cqh]">
            <div className="relative" style={{ width: '17cqw', height: '17cqw' }} data-testid="countdown">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r={R} fill="none" stroke="var(--brass)" strokeWidth="5" />
                <circle cx="50" cy="50" r={R} fill="none" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * progress} style={{ transition: 'stroke-dashoffset 1s linear' }} />
              </svg>
              <div className="absolute inset-0 grid place-content-center text-center">
                <Ltr className="display text-[3.4cqw] font-bold">{formatClock(remaining)}</Ltr>
                <span className="text-[1.1cqw] muted">{t('lobby.countdown')}</span>
              </div>
            </div>
            <div className="text-center grid justify-items-center gap-[1cqh]">
              <QrCode text={joinUrl} size={220} className="!w-[14cqw] !h-[14cqw] [&>svg]:!w-full [&>svg]:!h-full" label={t('lobby.join')} />
              <p className="text-[1.4cqw] gold">{t('lobby.join')}</p>
              {venue.isDemo && <p className="text-[1cqw] muted">{t('common.demoBadge')}</p>}
            </div>
          </aside>
        </main>

        <div
          className={`absolute bottom-[1.5cqh] left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-brass bg-bg2/90 px-3 py-2 backdrop-blur transition-opacity duration-500 ${barVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          data-testid="lobby-controls" data-visible={barVisible}
        >
          <Link to="/" className="btn !min-h-0 !py-1.5 text-sm"><X size={16} /> {t('lobby.exit')}</Link>
          <button className="btn !min-h-0 !py-1.5 text-sm" onClick={() => setPaused((p) => !p)} aria-label={paused ? t('lobby.resume') : t('lobby.pause')}>
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button className="btn !min-h-0 !py-1.5 text-sm" onClick={toggleLang} aria-label={t('common.toggleLang')}><Languages size={16} /></button>
          <button className="btn !min-h-0 !py-1.5 text-sm" onClick={toggleTheme} aria-label={t('common.toggleTheme')}>{theme === 'midnight' ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button className="btn btn-gold !min-h-0 !py-1.5 text-sm" onClick={toggleFull}>
            {full ? <Shrink size={16} /> : <Expand size={16} />} {full ? t('lobby.exitFullscreen') : t('lobby.fullscreen')}
          </button>
        </div>
      </div>
    </div>
  )
}
