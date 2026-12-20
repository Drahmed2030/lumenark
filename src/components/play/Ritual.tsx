import { useI18n } from '../../i18n'

/** The Golden Seal Gate opening: SVG doors part, rays turn, the seal rises. Pure CSS/SVG motion. */
export function RitualGate() {
  const { t } = useI18n()
  const sparks = Array.from({ length: 14 }, (_, i) => ({ x: 20 + ((i * 53) % 160), d: (i % 7) * 0.25 }))
  return (
    <section className="grid gap-4 text-center" aria-live="polite" data-testid="ritual-opening">
      <h2 className="text-2xl gold">{t('play.ritual.opening')}</h2>
      <div className="relative mx-auto w-full max-w-sm aspect-square overflow-hidden rounded-3xl border border-brass" style={{ background: 'radial-gradient(circle, var(--glow), var(--bg) 70%)' }}>
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full" aria-hidden>
          <g className="gate-rays" style={{ transformOrigin: '100px 100px' }}>
            {Array.from({ length: 16 }, (_, i) => (
              <path key={i} d="M100 100 L96 0 L104 0 Z" fill="var(--gold)" opacity="0.35" transform={`rotate(${i * 22.5} 100 100)`} />
            ))}
          </g>
          <g className="gate-seal" style={{ transformOrigin: '100px 100px' }}>
            <circle cx="100" cy="100" r="44" fill="var(--gold)" stroke="var(--glow)" strokeWidth="4" />
            <circle cx="100" cy="100" r="34" fill="none" stroke="var(--on-gold)" strokeOpacity=".6" strokeWidth="2" />
            <path d="M100 70l7 21 22 9-22 9-7 21-7-21-22-9 22-9z" fill="var(--on-gold)" />
          </g>
          {sparks.map((s, i) => (
            <circle key={i} className="spark" cx={s.x} cy={150} r="3" fill="var(--glow)" style={{ animationDelay: `${s.d}s` }} />
          ))}
        </svg>
        <div className="gate-door-l absolute inset-y-0 start-0 w-1/2 border-e-2" style={{ background: 'linear-gradient(90deg, var(--bg-2), var(--bg))', borderColor: 'var(--gold)' }} />
        <div className="gate-door-r absolute inset-y-0 end-0 w-1/2 border-s-2" style={{ background: 'linear-gradient(270deg, var(--bg-2), var(--bg))', borderColor: 'var(--gold)' }} />
      </div>
    </section>
  )
}
