import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, EyeOff, Sparkles, Volume2, VolumeX } from 'lucide-react'
import { Emblem } from '../components/Emblem'
import { SealRow } from '../components/play/SealRow'
import { Scanner } from '../components/play/Scanner'
import { Challenge } from '../components/play/Challenge'
import { Whisper } from '../components/play/Whisper'
import { RitualGate } from '../components/play/Ritual'
import { Certificate } from '../components/play/Certificate'
import { Ltr, useI18n } from '../i18n'
import { useVenue } from '../venueContext'
import { useKv } from '../lib/useKv'
import {
  adjustSeals, availablePacts, clampPact, collectSeal, forceComplete, ritualNext, sealCount, startSession,
  type QuestSession, type RitualEvent, type RitualPhase,
} from '../lib/quest'
import { isValidPin } from '../lib/pin'
import { issueCertificate, type Certificate as Cert } from '../lib/certificate'
import { getSigningKey } from '../lib/signing'
import { parseStationRef } from '../lib/venue'
import { isMuted, playChime, setMuted } from '../lib/audio'

const OPEN_MS = 3400

export default function Play() {
  const { t, tx } = useI18n()
  const { venue, ready: venueReady } = useVenue()
  const [session, setSession, sLoaded] = useKv<QuestSession>('quest.session')
  const [cert, setCert, cLoaded] = useKv<Cert>('quest.cert')
  const [photo, setPhoto, pLoaded] = useKv<string>('quest.photo')
  const [phase, setPhase] = useState<RitualPhase>('idle')
  const [active, setActive] = useState<string | null>(null)
  const [whisper, setWhisper] = useState(false)
  const [notice, setNotice] = useState('')
  const [muted, setMutedState] = useState(isMuted())
  const [params, setParams] = useSearchParams()
  const pending = useRef<string | null>(null)
  const press = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loaded = sLoaded && cLoaded && pLoaded && venueReady

  const dispatch = useCallback((ev: RitualEvent) => setPhase((p) => ritualNext(p, ev)), [])

  const mine = session && session.venueId === venue.id ? session : null
  const myCert = cert && cert.payload.venueId === venue.id ? cert : null

  // Restore phase once everything is loaded.
  const restored = useRef(false)
  useEffect(() => {
    if (!loaded || restored.current) return
    restored.current = true
    if (mine && myCert) setPhase('revealed')
    else if (mine) { setPhase('collecting'); dispatch({ type: 'PROGRESS', count: sealCount(mine), total: mine.pact }) }
  }, [loaded, mine, myCert, dispatch])

  // Keep the ritual in sync with seal progress.
  useEffect(() => {
    if (mine && restored.current) dispatch({ type: 'PROGRESS', count: sealCount(mine), total: mine.pact })
  }, [mine, dispatch])

  // Opening animation → reveal.
  useEffect(() => {
    if (phase !== 'opening') return
    const id = setTimeout(() => dispatch({ type: 'DONE' }), OPEN_MS)
    return () => clearTimeout(id)
  }, [phase, dispatch])

  const openStation = useCallback((id: string) => {
    if (!mine) return
    if (mine.collected.includes(id)) { setNotice(t('play.scan.already')); return }
    setNotice('')
    setActive(id)
  }, [mine, t])

  // Deep link: /play?station=ID
  useEffect(() => {
    const id = params.get('station')
    if (!id || !loaded) return
    const st = parseStationRef(id, venue)
    if (st) { if (mine) openStation(st.id); else pending.current = st.id }
    const next = new URLSearchParams(params); next.delete('station'); setParams(next, { replace: true })
  }, [params, loaded, venue, mine, openStation, setParams])

  const handleScan = useCallback((text: string) => {
    const st = parseStationRef(text, venue)
    if (!st) { setNotice(t('play.scan.unknown')); return }
    openStation(st.id)
  }, [venue, openStation, t])

  const onWin = useCallback((id: string) => {
    if (session) setSession(collectSeal(session, id))
  }, [session, setSession])

  const runRitual = async (s: QuestSession, whisperPath: boolean) => {
    const key = await getSigningKey(venue)
    const c = issueCertificate(s, venue, key)
    setCert(c)
    setSession({ ...s, completedAt: Date.now() })
    dispatch({ type: whisperPath ? 'WHISPER_COMPLETE' : 'OPEN' })
    playChime()
  }

  const newQuest = () => { setCert(null); setPhoto(null); setSession(null); setActive(null); setPhase('idle'); restored.current = true }

  /* ---------- views ---------- */
  const count = mine ? sealCount(mine) : 0
  let body: React.ReactNode

  if (!loaded) {
    body = <p className="muted text-center py-20">{t('common.loading')}</p>
  } else if (!mine || phase === 'idle') {
    body = <Setup onStart={(hero, pact, pin) => {
      setCert(null); setPhoto(null)
      const s = startSession({ venueId: venue.id, hero, pact, pin })
      setSession(s); restored.current = true; setPhase('collecting')
      if (pending.current) { const id = pending.current; pending.current = null; setActive(id) }
    }} otherVenue={!!session && session.venueId !== venue.id} />
  } else if (phase === 'revealed' && myCert) {
    body = <Certificate cert={myCert} photo={photo} onPhoto={setPhoto} onNew={newQuest} />
  } else if (phase === 'opening') {
    body = <RitualGate />
  } else if (active) {
    const st = venue.stations.find((x) => x.id === active)
    body = st ? <Challenge station={st} onWin={onWin} onLeave={() => setActive(null)} /> : null
  } else if (phase === 'ready') {
    body = (
      <section className="card text-center grid gap-5 reveal-in" data-testid="ritual-ready">
        <SealRow count={count} total={mine.pact} />
        <h2 className="text-2xl gold">{t('play.ritual.title')}</h2>
        <p className="muted">{t('play.ritual.ready')}</p>
        <button className="btn btn-gold text-xl py-5 pulse-glow" onClick={() => void runRitual(mine, false)}>
          <Sparkles size={22} /> {t('play.ritual.open')}
        </button>
      </section>
    )
  } else {
    body = (
      <div className="grid gap-5">
        <section className="card text-center grid gap-4" aria-label={t('play.map.title')}>
          <h2 className="text-xl gold">{t('play.map.title')}</h2>
          <SealRow count={count} total={mine.pact} />
          <p data-testid="progress"><Ltr>{t('play.map.progress', { n: count, total: mine.pact })}</Ltr></p>
          {mine.adjust > 0 && <p className="text-xs muted">{t('play.map.bonus')}</p>}
          <p className="text-sm muted">{t('play.map.hint')}</p>
        </section>

        <section className="card grid gap-3" aria-label={t('play.scan.title')}>
          <h2 className="text-lg gold">{t('play.scan.title')}</h2>
          <Scanner onResult={handleScan} />
          {venue.isDemo && <p className="text-xs muted">{t('play.scan.sim')}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {venue.stations.map((s) => {
              const got = mine.collected.includes(s.id)
              return (
                <button key={s.id} className="btn justify-between text-start" onClick={() => handleScan(s.id)} data-testid={`station-${s.id}`} aria-label={t('play.scan.simBtn', { name: tx(s.name) })}>
                  <span className="grid">
                    <span>{tx(s.name)}</span>
                    {s.tier !== 'regular' && <span className="text-xs muted">{s.tier === 'quiet' ? t('play.map.quiet') : t('play.map.popular')}</span>}
                  </span>
                  {got ? <span className="chip"><Check size={12} /> {t('play.map.collected')}</span> : <span className="chip">{t('play.map.tryChallenge')}</span>}
                </button>
              )
            })}
          </div>
          {notice && <p role="status" className="text-sm gold">{notice}</p>}
        </section>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 grid gap-5">
      <header className="flex items-center gap-3">
        <div
          className="select-none touch-none"
          title={t('play.whisper.hold')}
          onPointerDown={() => { press.current = setTimeout(() => setWhisper(true), 800) }}
          onPointerUp={() => press.current && clearTimeout(press.current)}
          onPointerLeave={() => press.current && clearTimeout(press.current)}
          data-testid="crest"
        >
          <Emblem size={44} />
        </div>
        <div className="me-auto">
          <h1 className="text-2xl font-bold">{t('play.title')}</h1>
          <p className="text-sm muted">{tx(venue.name)}</p>
        </div>
        <button className="btn !p-2 !min-h-0" aria-label={muted ? t('common.unmute') : t('common.mute')}
          onClick={() => { setMuted(!muted); setMutedState(!muted) }}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        {mine && phase !== 'revealed' && (
          <button className="btn !p-2 !min-h-0 opacity-40 hover:opacity-100" aria-label={t('play.whisper.open')} onClick={() => setWhisper(true)}>
            <EyeOff size={18} />
          </button>
        )}
      </header>
      {venue.isDemo && <p className="chip self-start" role="note">{t('common.demoBadge')}</p>}

      {body}

      {whisper && mine && (
        <Whisper
          session={mine}
          onClose={() => setWhisper(false)}
          onAdjust={(d) => setSession(adjustSeals(mine, d))}
          onComplete={() => { setWhisper(false); setActive(null); void runRitual(forceComplete(mine), true) }}
          onReset={() => { setWhisper(false); newQuest() }}
        />
      )}
    </div>
  )
}

function Setup({ onStart, otherVenue }: { onStart: (hero: string, pact: number, pin: string) => void; otherVenue: boolean }) {
  const { t, tx } = useI18n()
  const { venue } = useVenue()
  const packs = availablePacts(venue.stations.length)
  const [hero, setHero] = useState('')
  const [pact, setPact] = useState(packs.includes(5) ? 5 : packs[packs.length - 1] ?? 1)
  const [custom, setCustom] = useState(false)
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValidPin(pin)) { setErr(true); return }
    onStart(hero.trim() || t('play.setup.defaultHero'), clampPact(pact, venue.stations.length), pin)
  }

  return (
    <form className="card grid gap-5" onSubmit={submit} aria-label={t('play.setup.title')}>
      <div>
        <h2 className="text-2xl gold">{t('play.setup.title')}</h2>
        <p className="muted text-sm mt-1">{t('play.setup.sub')}</p>
        <p className="text-sm mt-1">{tx(venue.name)}</p>
      </div>
      {otherVenue && <p className="text-sm gold" role="note">{t('play.setup.otherVenue')}</p>}
      <div>
        <label className="label" htmlFor="hero">{t('play.setup.nick')}</label>
        <input id="hero" className="field" maxLength={28} value={hero} onChange={(e) => setHero(e.target.value)} placeholder={t('play.setup.nickPh')} autoComplete="off" />
        <p className="text-xs muted mt-1">{t('play.setup.nickHint')}</p>
      </div>
      <fieldset>
        <legend className="label">{t('play.setup.pact')}</legend>
        <div className="flex flex-wrap gap-2">
          {packs.map((n) => (
            <button type="button" key={n} aria-pressed={!custom && pact === n} className={`btn ${!custom && pact === n ? 'btn-gold' : ''}`} onClick={() => { setCustom(false); setPact(n) }}><Ltr>{n}</Ltr></button>
          ))}
          <button type="button" aria-pressed={custom} className={`btn ${custom ? 'btn-gold' : ''}`} onClick={() => setCustom(true)}>{t('play.setup.custom')}</button>
          {custom && (
            <input aria-label={t('play.setup.custom')} dir="ltr" className="field !w-24" type="number" min={1} max={venue.stations.length} value={pact}
              onChange={(e) => setPact(clampPact(Number(e.target.value), venue.stations.length))} />
          )}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="pin">{t('play.setup.pin')}</label>
        <input id="pin" dir="ltr" className="field w-40 text-center text-xl tracking-[0.5em]" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4}
          value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr(false) }} />
        <p className="text-xs muted mt-1">{t('play.setup.pinHint')}</p>
        {err && <p role="alert" className="text-sm" style={{ color: '#e88' }}>{t('play.setup.pinErr')}</p>}
      </div>
      <button type="submit" className="btn btn-gold text-lg">{t('play.setup.start')}</button>
    </form>
  )
}
