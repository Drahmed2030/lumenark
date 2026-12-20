import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Link2, Plus, Printer, Tv, Trash2, RotateCcw, Play } from 'lucide-react'
import { DEMO_VENUE } from '../data/demoVenue'
import type { Station, Venue } from '../data/types'
import { QrCode } from '../components/Qr'
import { Ltr, translate, useI18n } from '../i18n'
import { useTheme } from '../theme'
import { useVenue } from '../venueContext'
import { fingerprint, generateKeyPair, publicKeyFromSecret } from '../lib/crypto'
import {
  compactVenue, isMixedTrio, loadDraft, loadSecretKey, lobbyUrl, saveDraft, saveSecretKey, stationUrl, suggestTrio, venueHash,
} from '../lib/venue'

const rid = () => Math.random().toString(36).slice(2, 6)

function blankFromTemplate(): Venue {
  return { ...compactVenue(structuredClone(DEMO_VENUE)), id: `venue-${rid()}${rid()}`, name: { en: '', ar: '' }, city: { en: '', ar: '' }, isDemo: false }
}

export default function Studio() {
  const { t, tx } = useI18n()
  const { setTheme } = useTheme()
  const { venue: active, setVenue } = useVenue()
  const nav = useNavigate()
  const [v, setV] = useState<Venue | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    void (async () => {
      const d = await loadDraft()
      const base = d ?? (active.isDemo ? blankFromTemplate() : active)
      const sk = (await loadSecretKey(base.id)) ?? null
      if (alive) { setV(base); setSecret(sk) }
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const mixed = useMemo(() => (v ? isMixedTrio(v) : false), [v])
  if (!v) return <p className="muted text-center py-20">{t('common.loading')}</p>

  const upd = (patch: Partial<Venue>) => setV({ ...v, ...patch })
  const updStation = (id: string, patch: Partial<Station>) => upd({ stations: v.stations.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  const addStation = () => upd({ stations: [...v.stations, { id: `s-${rid()}${rid()}`, name: { en: '', ar: '' }, kind: 'ride', tier: 'regular' }] })
  const removeStation = (id: string) => upd({ stations: v.stations.filter((s) => s.id !== id), trio: v.trio.filter((x) => x !== id) })
  const setTrio = (slot: number, id: string) => { const trio = [...v.trio]; trio[slot] = id; upd({ trio }) }

  const finalize = (): Venue => {
    // Stations without a name fall back to the other language so nothing renders blank.
    const stations = v.stations.map((s, i) => ({ ...s, name: { en: s.name.en || s.name.ar || `Station ${i + 1}`, ar: s.name.ar || s.name.en || `محطة ${i + 1}` } }))
    const name = { en: v.name.en || v.name.ar || 'My Venue', ar: v.name.ar || v.name.en || 'مكاني' }
    const city = { en: v.city.en || v.city.ar, ar: v.city.ar || v.city.en }
    const ids = new Set(stations.map((s) => s.id))
    const trio = v.trio.filter((id) => ids.has(id))
    return { ...v, name, city, stations, trio: trio.length === 3 ? trio : suggestTrio(stations) }
  }

  const save = async (): Promise<Venue> => {
    const f = finalize()
    setV(f)
    await saveDraft(f)
    setVenue(f)
    setMsg(t('studio.saved'))
    return f
  }

  const genKey = async () => {
    const kp = generateKeyPair()
    await saveSecretKey(v.id, kp.secretKey)
    setSecret(kp.secretKey)
    upd({ publicKey: kp.publicKey })
  }
  const pub = v.publicKey ?? (secret ? publicKeyFromSecret(secret) : undefined)

  const slots = [0, 1, 2]
  const tooBig = venueHash(v) === null
  const canTrio = v.stations.length >= 3

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 grid gap-6">
      <header className="no-print">
        <h1 className="text-3xl font-bold">{t('studio.title')}</h1>
        <p className="muted mt-2">{t('studio.sub')}</p>
      </header>

      <section className="card grid gap-4 no-print" aria-label={t('studio.venue')}>
        <h2 className="text-xl gold">{t('studio.venue')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="vn-en">{t('studio.nameEn')}</label><input id="vn-en" dir="ltr" className="field" value={v.name.en} onChange={(e) => upd({ name: { ...v.name, en: e.target.value } })} /></div>
          <div><label className="label" htmlFor="vn-ar">{t('studio.nameAr')}</label><input id="vn-ar" dir="rtl" className="field" value={v.name.ar} onChange={(e) => upd({ name: { ...v.name, ar: e.target.value } })} /></div>
          <div><label className="label" htmlFor="vc-en">{t('studio.cityEn')}</label><input id="vc-en" dir="ltr" className="field" value={v.city.en} onChange={(e) => upd({ city: { ...v.city, en: e.target.value } })} /></div>
          <div><label className="label" htmlFor="vc-ar">{t('studio.cityAr')}</label><input id="vc-ar" dir="rtl" className="field" value={v.city.ar} onChange={(e) => upd({ city: { ...v.city, ar: e.target.value } })} /></div>
          <div>
            <label className="label" htmlFor="vtheme">{t('studio.theme')}</label>
            <select id="vtheme" className="field" value={v.theme} onChange={(e) => { const th = e.target.value as Venue['theme']; upd({ theme: th }); setTheme(th) }}>
              <option value="midnight">{t('common.theme.midnight')}</option>
              <option value="daylight">{t('common.theme.daylight')}</option>
            </select>
          </div>
        </div>
      </section>

      <section className="card grid gap-4 no-print" aria-label={t('studio.stations')}>
        <div className="flex items-center gap-3">
          <h2 className="text-xl gold me-auto">{t('studio.stations')} <span className="muted text-sm">(<Ltr>{v.stations.length}</Ltr>)</span></h2>
          <button className="btn" onClick={addStation}><Plus size={16} /> {t('studio.addStation')}</button>
        </div>
        <ul className="grid gap-3">
          {v.stations.map((s) => (
            <li key={s.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto_auto] items-end border-b border-brass pb-3" data-testid="station-row">
              <div><label className="label" htmlFor={`en-${s.id}`}>{t('studio.stationEn')}</label><input id={`en-${s.id}`} dir="ltr" className="field" value={s.name.en} onChange={(e) => updStation(s.id, { name: { ...s.name, en: e.target.value } })} /></div>
              <div><label className="label" htmlFor={`ar-${s.id}`}>{t('studio.stationAr')}</label><input id={`ar-${s.id}`} dir="rtl" className="field" value={s.name.ar} onChange={(e) => updStation(s.id, { name: { ...s.name, ar: e.target.value } })} /></div>
              <div>
                <label className="label" htmlFor={`k-${s.id}`}>{t('studio.kind')}</label>
                <select id={`k-${s.id}`} className="field" value={s.kind} onChange={(e) => updStation(s.id, { kind: e.target.value as Station['kind'] })}>
                  <option value="ride">{t('studio.kind.ride')}</option><option value="game">{t('studio.kind.game')}</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor={`t-${s.id}`}>{t('studio.tier')}</label>
                <select id={`t-${s.id}`} className="field" value={s.tier} onChange={(e) => updStation(s.id, { tier: e.target.value as Station['tier'] })}>
                  <option value="popular">{t('studio.tier.popular')}</option><option value="regular">{t('studio.tier.regular')}</option><option value="quiet">{t('studio.tier.quiet')}</option>
                </select>
              </div>
              <button className="btn !px-3" onClick={() => removeStation(s.id)} aria-label={`${t('studio.remove')}: ${tx(s.name)}`}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card grid gap-3 no-print" aria-label={t('studio.trio')}>
        <h2 className="text-xl gold">{t('studio.trio')}</h2>
        <p className="muted text-sm">{t('studio.trioHint')}</p>
        {!canTrio ? <p className="text-sm gold">{t('studio.needStations')}</p> : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {slots.map((i) => (
                <div key={i}>
                  <label className="label" htmlFor={`trio-${i}`}>{t('studio.trioSlot', { n: i + 1 })}</label>
                  <select id={`trio-${i}`} className="field" value={v.trio[i] ?? ''} onChange={(e) => setTrio(i, e.target.value)}>
                    <option value="" disabled>—</option>
                    {v.stations.map((s) => <option key={s.id} value={s.id}>{tx(s.name) || s.id}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn" onClick={() => upd({ trio: suggestTrio(v.stations) })}>{t('studio.autoTrio')}</button>
              <p className={`text-sm ${mixed ? 'gold' : 'muted'}`} role="status">{mixed ? t('studio.trioOk') : t('studio.trioWarn')}</p>
            </div>
          </>
        )}
      </section>

      <section className="card grid gap-3 no-print" aria-label={t('studio.keys')}>
        <h2 className="text-xl gold flex items-center gap-2"><KeyRound size={20} /> {t('studio.keys')}</h2>
        <p className="muted text-sm">{t('studio.keysBody')}</p>
        {pub ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="muted">{t('studio.keyFp')}</dt><dd><Ltr className="font-mono" ><span data-testid="key-fp">{fingerprint(pub)}</span></Ltr></dd>
            <dt className="muted">{t('studio.keyPublic')}</dt><dd className="break-all"><Ltr className="font-mono text-xs">{pub}</Ltr></dd>
          </dl>
        ) : <p className="text-sm muted">{t('studio.keyNone')}</p>}
        <button className="btn self-start" onClick={() => void genKey()}>{pub ? t('studio.keyRegen') : t('studio.keyGen')}</button>
      </section>

      <section className="grid gap-3 no-print">
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-gold" onClick={() => void save()}>{t('studio.save')}</button>
          <button className="btn" onClick={() => { void save().then(() => window.print()) }}><Printer size={16} /> {t('studio.print')}</button>
          <button className="btn" onClick={() => { void save().then(() => nav('/lobby')) }}><Tv size={16} /> {t('studio.openLobby')}</button>
          <button className="btn" onClick={() => { void save().then(() => nav('/play')) }}><Play size={16} /> {t('studio.openPlay')}</button>
          <button className="btn" onClick={async () => { const f = await save(); try { await navigator.clipboard.writeText(lobbyUrl(origin, f)) } catch { /* ignore */ } }}><Link2 size={16} /> {t('studio.copyLink')}</button>
          <button className="btn" onClick={() => { setVenue(DEMO_VENUE); setV(blankFromTemplate()); setMsg('') }}><RotateCcw size={16} /> {t('studio.resetDemo')}</button>
        </div>
        {tooBig && <p className="text-sm gold" role="note">{t('studio.linkTooBig')}</p>}
        {msg && <p role="status" className="gold">{msg}</p>}
      </section>

      {/* Print-only QR poster sheet: real QR codes linking to /play?station=… */}
      <section className="print-only" aria-hidden="true" data-testid="poster-sheet">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {v.stations.map((s) => (
            <div key={s.id} className="poster" data-testid="poster">
              <p style={{ fontSize: 11, letterSpacing: 2 }}>{v.name.en || v.name.ar} · {v.name.ar || v.name.en}</p>
              <h3 style={{ fontSize: 22, fontWeight: 700, margin: '6px 0 0' }}>{s.name.en}</h3>
              <h3 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 8px' }} dir="rtl">{s.name.ar}</h3>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <QrCode text={stationUrl(origin, v, s.id)} size={190} label={s.name.en} />
              </div>
              <p style={{ fontSize: 13, marginTop: 8 }}>{translate('en', 'studio.poster.scan')} · <span dir="rtl">{translate('ar', 'studio.poster.scan')}</span></p>
              <p style={{ fontSize: 11 }}>{translate('en', 'studio.poster.sub')}</p>
              <p style={{ fontSize: 11 }} dir="rtl">{translate('ar', 'studio.poster.sub')}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
