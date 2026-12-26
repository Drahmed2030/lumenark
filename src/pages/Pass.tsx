import { useState } from 'react'
import { Check, Crown, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react'
import { getPreviewTier, PASS_PRODUCTS, restoreLocalPurchases, setPreviewTier, type PassTierId } from '../lib/pass'
import { hapticSelection, hapticSuccess } from '../lib/haptics'
import { Ltr, useI18n } from '../i18n'

export default function Pass() {
  const { t, tx } = useI18n()
  const [selected, setSelected] = useState<PassTierId>(() => getPreviewTier())
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const choosePreview = (id: PassTierId) => {
    setSelected(id)
    setPreviewTier(id)
    setStatusMsg(t('pass.previewSaved'))
    void hapticSuccess()
  }

  const handleRestore = () => {
    const r = restoreLocalPurchases()
    setSelected(r.tier)
    setStatusMsg(r.restored ? t('pass.restoreFound') : t('pass.restoreNone'))
    void hapticSelection()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8">
      <header className="text-center max-w-3xl mx-auto grid gap-3">
        <span className="chip mx-auto"><Crown size={14} /> {t('pass.kicker')}</span>
        <h1 className="text-3xl md:text-5xl font-bold">{t('pass.title')}</h1>
        <p className="muted text-base md:text-lg">{t('pass.sub')}</p>
      </header>

      <div className="p-4 rounded-2xl border border-gold/50 bg-gold/10 text-sm flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl">
          <strong className="text-gold">{t('pass.previewBannerTitle')}:</strong> {t('pass.previewBannerBody')}
        </p>
        <button type="button" onClick={handleRestore} className="btn !min-h-0 !py-2 text-xs">
          <RotateCcw size={14} /> {t('pass.restore')}
        </button>
      </div>

      {statusMsg && (
        <div className="text-center text-sm font-semibold" style={{ color: '#34D399' }}>
          {statusMsg}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {PASS_PRODUCTS.map((p) => {
          const active = selected === p.id
          const featured = p.id === 'annual'
          return (
            <article
              key={p.id}
              className="card flex flex-col gap-4"
              style={{
                borderColor: active ? '#10B981' : featured ? 'var(--gold)' : 'var(--brass)',
                boxShadow: featured ? '0 18px 44px rgba(226,184,102,0.14)' : undefined,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold">{tx(p.name)}</h2>
                {p.badge && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-gold/20 border border-gold text-gold font-semibold whitespace-nowrap">
                    {tx(p.badge)}
                  </span>
                )}
              </div>
              <div>
                <Ltr className="display text-4xl font-bold text-gold">{tx(p.priceLabel)}</Ltr>
                <div className="text-xs muted mt-1">{tx(p.cadence)}</div>
              </div>
              <ul className="grid gap-2 text-sm flex-1">
                {p.features.map((f) => (
                  <li key={f.en} className="flex items-start gap-2">
                    <Check size={16} className="shrink-0 mt-0.5" style={{ color: '#34D399' }} />
                    <span>{tx(f)}</span>
                  </li>
                ))}
              </ul>
              {p.productId && (
                <div className="text-[10px] font-mono muted break-all opacity-75">
                  <Ltr>{p.productId}</Ltr>
                </div>
              )}
              <button
                type="button"
                onClick={() => choosePreview(p.id)}
                className={`btn justify-center !py-2.5 text-sm ${active ? '' : featured ? 'btn-gold' : ''}`}
                style={active ? { borderColor: '#10B981', color: '#34D399' } : undefined}
              >
                {active ? <ShieldCheck size={16} /> : <Sparkles size={16} />}
                {active ? t('pass.selectedPreview') : p.id === 'free' ? t('pass.useFree') : t('pass.previewPlan')}
              </button>
            </article>
          )
        })}
      </div>

      <footer className="card grid gap-2 text-xs muted leading-relaxed">
        <p className="font-semibold text-ink">{t('pass.legalTitle')}</p>
        <p>{t('pass.legalBody')}</p>
        <div className="flex flex-wrap gap-4 pt-1">
          <a href="https://lumenark.talarive.com" className="gold underline" target="_blank" rel="noreferrer">{t('pass.termsLink')}</a>
          <a href="https://lumenark.talarive.com" className="gold underline" target="_blank" rel="noreferrer">{t('pass.privacyLink')}</a>
          <a href="mailto:ahmed@getneuraops.com" className="gold underline">{t('footer.contact')}</a>
        </div>
      </footer>
    </div>
  )
}
