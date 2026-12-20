import { useState } from 'react'
import { Check, Crown, Sparkles } from 'lucide-react'
import { Ltr, useI18n, type DictKey } from '../i18n'

interface Plan { id: string; nameKey: DictKey; forKey: DictKey; monthly: number; annual: number | null; features: DictKey[]; featured?: boolean }

export const PLANS: Plan[] = [
  { id: 'starter', nameKey: 'pricing.starter.name', forKey: 'pricing.starter.for', monthly: 79, annual: 790, features: ['pricing.starter.f1', 'pricing.starter.f2', 'pricing.starter.f3', 'pricing.starter.f4'] },
  { id: 'signature', nameKey: 'pricing.signature.name', forKey: 'pricing.signature.for', monthly: 149, annual: 1490, featured: true, features: ['pricing.signature.f1', 'pricing.signature.f2', 'pricing.signature.f3', 'pricing.signature.f4', 'pricing.signature.f5', 'pricing.signature.f6'] },
  { id: 'group', nameKey: 'pricing.group.name', forKey: 'pricing.group.for', monthly: 299, annual: null, features: ['pricing.group.f1', 'pricing.group.f2', 'pricing.group.f3', 'pricing.group.f4'] },
]

const fmt = (n: number) => '$' + n.toLocaleString('en-US')

export default function Pricing() {
  const { t } = useI18n()
  const [annual, setAnnual] = useState(false)
  const mail = `mailto:ahmed@getneuraops.com?subject=${encodeURIComponent(t('pricing.mailSubject'))}&body=${encodeURIComponent(t('pricing.mailBody'))}`
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold">{t('pricing.title')}</h1>
        <p className="muted mt-3 max-w-2xl mx-auto">{t('pricing.sub')}</p>
      </header>

      <section aria-label="Founders Circle" className="card border-gold flex flex-wrap items-center gap-4 justify-between mb-8" style={{ borderColor: 'var(--gold)' }}>
        <div className="flex gap-3 items-start">
          <Crown className="gold shrink-0" size={30} />
          <div>
            <h2 className="text-xl gold font-bold">{t('pricing.founders.title')}</h2>
            <p className="muted mt-1">{t('pricing.founders.body')}</p>
          </div>
        </div>
        <a className="btn btn-gold" href={mail}>{t('pricing.founders.cta')}</a>
      </section>

      <div className="flex justify-center mb-8">
        <div role="group" aria-label="Billing period" className="inline-flex rounded-full border border-brass p-1">
          <button aria-pressed={!annual} className={`px-5 py-2 rounded-full ${!annual ? 'bg-gold text-[var(--on-gold)] font-semibold' : ''}`} onClick={() => setAnnual(false)}>{t('pricing.monthly')}</button>
          <button aria-pressed={annual} className={`px-5 py-2 rounded-full ${annual ? 'bg-gold text-[var(--on-gold)] font-semibold' : ''}`} onClick={() => setAnnual(true)}>
            {t('pricing.annual')} <span className="text-xs opacity-80">· {t('pricing.annualSave')}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <article key={p.id} data-testid={`plan-${p.id}`} className={`card flex flex-col gap-4 ${p.featured ? 'ring-2 ring-[var(--gold)]' : ''}`}>
            {p.featured && <span className="chip self-start"><Sparkles size={12} /> {t('pricing.popular')}</span>}
            <h2 className="text-2xl font-bold">{t(p.nameKey)}</h2>
            <p className="muted text-sm">{t(p.forKey)}</p>
            <p className="text-4xl font-bold gold" data-testid={`price-${p.id}`}>
              {annual ? (
                p.annual ? <><Ltr>{fmt(p.annual)}</Ltr><span className="text-base muted">{t('pricing.perYear')}</span></> : <span className="text-2xl">{t('pricing.custom')}</span>
              ) : (
                <><Ltr>{fmt(p.monthly)}</Ltr><span className="text-base muted">{t('pricing.perMonth')}</span></>
              )}
            </p>
            {annual && !p.annual && <p className="text-sm muted"><Ltr>{fmt(p.monthly)}</Ltr>{t('pricing.perMonth')}</p>}
            <ul className="grid gap-2 flex-1">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2 items-start"><Check size={18} className="gold mt-0.5 shrink-0" />{t(f)}</li>
              ))}
            </ul>
            <a className={`btn ${p.featured ? 'btn-gold' : ''}`} href={mail}>{t('pricing.cta')}</a>
          </article>
        ))}
      </div>
      <p className="text-center text-sm muted mt-4">{t('pricing.note')}</p>

      <section className="card mt-10">
        <h2 className="text-2xl gold mb-4">{t('pricing.roi.title')}</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {(['pricing.roi.1', 'pricing.roi.2', 'pricing.roi.3', 'pricing.roi.4'] as DictKey[]).map((k) => (
            <li key={k} className="flex gap-2"><Check size={18} className="gold mt-1 shrink-0" />{t(k)}</li>
          ))}
        </ul>
        <a className="btn btn-gold mt-6" href={mail}>ahmed@getneuraops.com</a>
      </section>
    </div>
  )
}
