import { useRef } from 'react'
import { CalendarPlus, Camera, Copy, Download, Share2, Trash2 } from 'lucide-react'
import type { Certificate as Cert } from '../../lib/certificate'
import { formatDate, heroCardSvg, photoToDataUrl, svgToPngBlob } from '../../lib/card'
import { chapterTwoIcs, downloadText } from '../../lib/ics'
import { QrCode } from '../Qr'
import { SealRow } from './SealRow'
import { Emblem } from '../Emblem'
import { Ltr, useI18n } from '../../i18n'
import { useState } from 'react'

interface Props {
  cert: Cert
  photo: string | null
  onPhoto: (dataUrl: string | null) => void
  onNew: () => void
}

export function Certificate({ cert, photo, onPhoto, onNew }: Props) {
  const { t, lang, tx } = useI18n()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const p = cert.payload
  const venueName = lang === 'ar' ? p.venue.ar : p.venue.en

  const share = async () => {
    try {
      const svg = heroCardSvg(p, cert.sealId, lang, photo ?? undefined)
      const blob = await svgToPngBlob(svg)
      const f = new File([blob], `lumenark-hero-${cert.sealId}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: 'LUMENARK' })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      setMsg(t('play.cert.shared'))
    } catch {
      downloadText(`lumenark-hero-${cert.sealId}.svg`, 'image/svg+xml', heroCardSvg(p, cert.sealId, lang, photo ?? undefined))
      setMsg(t('play.cert.shared'))
    }
  }

  const ics = () =>
    downloadText('lumenark-chapter-2.ics', 'text/calendar;charset=utf-8',
      chapterTwoIcs({ venueName, hero: p.hero, from: new Date(p.issuedAt), lang, nonce: p.nonce }))

  const copy = async () => {
    try { await navigator.clipboard.writeText(cert.token); setMsg(t('common.copied')) } catch { setMsg('') }
  }

  return (
    <section className="grid gap-5 reveal-in" data-testid="certificate">
      <article className="card text-center grid gap-4 relative overflow-hidden" style={{ borderColor: 'var(--gold)', borderWidth: 2 }}>
        <Emblem size={44} className="mx-auto" />
        <p className="display gold tracking-widest text-sm">{t('play.cert.title')}</p>
        <div className="mx-auto h-36 w-36 rounded-full border-4 overflow-hidden grid place-items-center" style={{ borderColor: 'var(--gold)', background: 'var(--bg)' }}>
          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <Emblem size={72} />}
        </div>
        <h2 className="text-3xl md:text-4xl font-bold" data-testid="cert-hero">{p.hero}</h2>
        <p className="text-lg gold">{t('play.cert.complete')}</p>
        <SealRow count={p.seals} total={p.total} />
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-start max-w-sm mx-auto w-full text-sm">
          <dt className="muted">{t('play.cert.venue')}</dt><dd>{tx(p.venue)}</dd>
          <dt className="muted">{t('play.cert.date')}</dt><dd><Ltr>{formatDate(p.date, lang)}</Ltr></dd>
          <dt className="muted">{t('play.cert.seals')}</dt><dd><Ltr>{p.seals}/{p.total}</Ltr></dd>
          <dt className="muted">{t('play.cert.sealId')}</dt><dd><Ltr className="font-mono" ><span data-testid="seal-id">{cert.sealId}</span></Ltr></dd>
        </dl>
        <p className="text-xs muted">{t('play.cert.sig')}</p>
        <p className="text-xs gold tracking-widest">{t('play.cert.powered')}</p>
      </article>

      <div className="card grid gap-3">
        <input ref={file} type="file" accept="image/*" capture="environment" hidden data-testid="photo-input"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) { try { onPhoto(await photoToDataUrl(f)) } catch { /* ignore unreadable image */ } }
            e.target.value = ''
          }} />
        <div className="grid gap-2 sm:grid-cols-2">
          <button className="btn" onClick={() => file.current?.click()}><Camera size={18} /> {t('play.cert.photo')}</button>
          {photo && <button className="btn" onClick={() => onPhoto(null)}><Trash2 size={18} /> {t('play.cert.removePhoto')}</button>}
        </div>
        <p className="text-xs muted">{t('play.cert.photoNote')}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <button className="btn btn-gold" onClick={share}><Share2 size={18} /> {t('play.cert.share')}</button>
          <button className="btn btn-gold" onClick={ics}><CalendarPlus size={18} /> {t('play.cert.ics')}</button>
        </div>
        {msg && <p role="status" className="text-sm gold">{msg}</p>}
      </div>

      <details className="card">
        <summary className="cursor-pointer gold"><Download size={14} className="inline" /> {t('play.cert.sigLabel')}</summary>
        <div className="grid gap-3 mt-3 justify-items-center">
          <QrCode text={cert.token} size={180} />
          <textarea readOnly dir="ltr" className="field font-mono text-xs" rows={4} value={cert.token} aria-label={t('play.cert.sigLabel')} />
          <button className="btn" onClick={copy}><Copy size={16} /> {t('play.cert.copyCode')}</button>
        </div>
      </details>

      <button className="btn" onClick={onNew}>{t('play.cert.newQuest')}</button>
    </section>
  )
}
