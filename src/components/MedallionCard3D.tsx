import { useState, type PointerEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import type { SealedPassportEntry } from '../lib/passport'
import { formatDate } from '../lib/card'
import { Ltr, useI18n } from '../i18n'

/**
 * Interactive 3D-perspective metallic keepsake medallion card.
 * Reacts smoothly to touch/pointer tilt with a luminous gold-emerald specular sheen.
 */
export function MedallionCard3D({ entry }: { entry: SealedPassportEntry }) {
  const { lang, tx, t } = useI18n()
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 40 })

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / Math.max(1, r.width)
    const py = (e.clientY - r.top) / Math.max(1, r.height)
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    })
  }

  const reset = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 40 })

  return (
    <div style={{ perspective: '1000px' }} className="w-full max-w-md mx-auto">
      <div
        onPointerMove={handleMove}
        onPointerLeave={reset}
        className="relative rounded-3xl p-6 border overflow-hidden transition-transform duration-200 ease-out select-none"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          borderColor: 'rgba(226,184,102,0.55)',
          background: 'linear-gradient(135deg, #070B14 0%, #0F172A 52%, #08231D 100%)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(245,214,142,0.3)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, rgba(245,214,142,0.22), rgba(16,185,129,0.08) 42%, transparent 70%)`,
          }}
        />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold font-semibold">{t('passport.card.eyebrow')}</p>
            <h3 className="display text-2xl font-bold text-[#F8F5EE] mt-1">{tx(entry.payload.arena)}</h3>
            <p className="text-sm" style={{ color: '#34D399' }}>
              {tx(entry.payload.city)} · <Ltr>{entry.payload.seatLabel}</Ltr>
            </p>
          </div>
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: 'conic-gradient(from 45deg, #E2B866, #10B981, #F5D68E, #E2B866)',
              padding: '2px',
            }}
          >
            <div className="w-full h-full rounded-full bg-[#070B14] flex items-center justify-center">
              <ShieldCheck size={24} className="text-gold" />
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 pt-4 border-t border-white/10 grid gap-1.5">
          <div className="text-lg font-semibold text-[#F5D68E]">{entry.payload.holder}</div>
          <div className="text-sm text-[#CBD5E1]">{tx(entry.payload.moment)}</div>
          {entry.payload.questBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {entry.payload.questBadges.map((b) => (
                <span key={b} className="px-2.5 py-0.5 rounded-full text-[11px] border border-[#10B981]/50 text-[#6EE7B7] bg-[#10B981]/10">
                  {b}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="relative z-10 mt-5 flex items-center justify-between text-xs text-[#94A3B8]">
          <Ltr className="font-mono text-[#F5D68E]">{entry.sealId}</Ltr>
          <span>{formatDate(entry.payload.date, lang)}</span>
        </div>
      </div>
    </div>
  )
}
