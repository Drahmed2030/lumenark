import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { verifyToken, type VerifyResult } from '../lib/crypto'
import { formatDate } from '../lib/card'
import { Ltr, useI18n, type DictKey } from '../i18n'
import { generateKeyPair, signCertificate, randomNonce } from '../lib/crypto'

export function sampleToken(): string {
  const kp = generateKeyPair()
  return signCertificate(
    { v: 1, hero: 'Captain Atlas', venueId: 'demo-grand-pavilion', venue: { en: 'Lumenark Grand Pavilion — Demo Sample', ar: 'جراند بافيليون لومينارك — نموذج تجريبي' }, date: new Date().toISOString().slice(0, 10), seals: 5, total: 5, issuedAt: Date.now(), nonce: randomNonce(), chapter: 1 },
    kp.secretKey,
  )
}

export default function Verify() {
  const { t, lang, tx } = useI18n()
  const [code, setCode] = useState('')
  const [trusted, setTrusted] = useState('')
  const [res, setRes] = useState<VerifyResult | null>(null)

  const run = () => setRes(verifyToken(code, trusted || undefined))

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 grid gap-6">
      <header>
        <h1 className="text-3xl font-bold">{t('verify.title')}</h1>
        <p className="muted mt-2">{t('verify.sub')}</p>
      </header>
      <div className="card grid gap-4">
        <div>
          <label className="label" htmlFor="code">{t('verify.code')}</label>
          <textarea id="code" dir="ltr" className="field font-mono text-xs" rows={5} placeholder={t('verify.codePh')} value={code} onChange={(e) => { setCode(e.target.value); setRes(null) }} />
        </div>
        <div>
          <label className="label" htmlFor="trusted">{t('verify.trusted')}</label>
          <input id="trusted" dir="ltr" className="field font-mono text-xs" value={trusted} onChange={(e) => { setTrusted(e.target.value); setRes(null) }} />
          <p className="text-xs muted mt-1">{t('verify.trustedHint')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-gold" onClick={run} disabled={!code.trim()}>{t('verify.check')}</button>
          <button className="btn" onClick={() => { setCode(sampleToken()); setRes(null) }}>{t('verify.sample')}</button>
        </div>
      </div>

      {res && res.valid && (
        <section role="status" data-testid="verify-valid" className="card grid gap-3" style={{ borderColor: 'var(--gold)' }}>
          <h2 className="flex items-center gap-2 text-xl gold"><CheckCircle2 /> {t('verify.valid')}</h2>
          <p className="muted">{t('verify.validBody')}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="muted">{t('verify.hero')}</dt><dd>{res.payload.hero}</dd>
            <dt className="muted">{t('verify.venue')}</dt><dd>{tx(res.payload.venue)}</dd>
            <dt className="muted">{t('verify.date')}</dt><dd><Ltr>{formatDate(res.payload.date, lang)}</Ltr></dd>
            <dt className="muted">{t('verify.seals')}</dt><dd><Ltr>{res.payload.seals}/{res.payload.total}</Ltr></dd>
            <dt className="muted">{t('verify.sealId')}</dt><dd><Ltr className="font-mono">{res.sealId}</Ltr></dd>
            <dt className="muted">{t('verify.signer')}</dt><dd><Ltr className="font-mono">{res.fingerprint}</Ltr></dd>
          </dl>
          <p className="text-sm muted">{res.trusted ? t('verify.trustedYes') : t('verify.trustedNo')}</p>
        </section>
      )}
      {res && !res.valid && (
        <section role="alert" data-testid="verify-invalid" className="card grid gap-2" style={{ borderColor: '#d86a6a' }}>
          <h2 className="flex items-center gap-2 text-xl" style={{ color: '#e88' }}><XCircle /> {t('verify.invalid')}</h2>
          <p className="muted">{t(`verify.reason.${res.reason}` as DictKey)}</p>
        </section>
      )}
    </div>
  )
}
