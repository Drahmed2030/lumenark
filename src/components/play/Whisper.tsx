import { useEffect, useState } from 'react'
import { Minus, Plus, PartyPopper, RotateCcw, X } from 'lucide-react'
import { sealCount, type QuestSession } from '../../lib/quest'
import { verifyPin } from '../../lib/pin'
import { Ltr, useI18n } from '../../i18n'

interface Props {
  session: QuestSession
  onClose: () => void
  onAdjust: (d: 1 | -1) => void
  onComplete: () => void
  onReset: () => void
}

/** Parent Whisper Mode: PIN-gated, calm controls. Locks briefly after repeated wrong PINs. */
export function Whisper({ session, onClose, onAdjust, onComplete, onReset }: Props) {
  const { t } = useI18n()
  const [pin, setPin] = useState('')
  const [ok, setOk] = useState(false)
  const [wrong, setWrong] = useState(0)
  const [lockUntil, setLockUntil] = useState(0)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!lockUntil) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [lockUntil])

  const locked = now < lockUntil
  const submit = () => {
    if (locked) return
    if (verifyPin(pin, session.pinSalt, session.pinHash)) { setOk(true); setPin(''); return }
    const w = wrong + 1
    setWrong(w)
    setPin('')
    if (w % 5 === 0) { const n = Date.now(); setNow(n); setLockUntil(n + 30_000) }
  }
  const count = sealCount(session)

  return (
    <div role="dialog" aria-modal="true" aria-label={t('play.whisper.title')} className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="card w-full max-w-sm grid gap-4" style={{ background: 'var(--bg-2)' }}>
        <header className="flex items-center gap-2">
          <h2 className="text-xl gold me-auto">{t('play.whisper.title')}</h2>
          <button className="btn !p-2 !min-h-0" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
        </header>
        {!ok ? (
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); submit() }}>
            <label className="label" htmlFor="whisper-pin">{t('play.whisper.enter')}</label>
            <input id="whisper-pin" dir="ltr" className="field text-center text-2xl tracking-[0.6em]" type="password" inputMode="numeric" autoComplete="off" maxLength={4}
              value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} autoFocus />
            {wrong > 0 && <p role="alert" className="text-sm" style={{ color: '#e88' }}>{t('play.whisper.wrong')}</p>}
            <button className="btn btn-gold" type="submit" disabled={pin.length !== 4 || locked}>{t('play.whisper.unlock')}</button>
          </form>
        ) : (
          <div className="grid gap-3" data-testid="whisper-panel">
            <p className="text-sm muted">{t('play.whisper.calm')}</p>
            <p data-testid="whisper-count"><Ltr>{t('play.whisper.now', { n: count, total: session.pact })}</Ltr></p>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn" onClick={() => onAdjust(1)} disabled={count >= session.pact}><Plus size={18} /> {t('play.whisper.add')}</button>
              <button className="btn" onClick={() => onAdjust(-1)} disabled={count <= 0}><Minus size={18} /> {t('play.whisper.remove')}</button>
            </div>
            <button className="btn btn-gold" onClick={onComplete}><PartyPopper size={18} /> {t('play.whisper.complete')}</button>
            <p className="text-xs muted">{t('play.whisper.completeHint')}</p>
            <button className="btn" onClick={() => { if (window.confirm(t('play.whisper.resetConfirm'))) onReset() }}><RotateCcw size={18} /> {t('play.whisper.reset')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
