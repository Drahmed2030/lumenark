import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Crown, Gamepad2, Map, Radio, ScanLine, ShieldCheck, Tv, Wand2, WifiOff, Percent, Users } from 'lucide-react'
import { Emblem } from '../components/Emblem'
import { useI18n } from '../i18n'

export default function Landing() {
  const { t, dir } = useI18n()
  const pillars = [
    { icon: Wand2, title: t('landing.p1.title'), body: t('landing.p1.body') },
    { icon: ScanLine, title: t('landing.p2.title'), body: t('landing.p2.body') },
    { icon: Tv, title: t('landing.p3.title'), body: t('landing.p3.body') },
  ]
  const quick = [
    ['/play', 'landing.quick.play', Map],
    ['/lobby', 'landing.quick.lobby', Tv],
    ['/studio', 'landing.quick.studio', Gamepad2],
    ['/verify', 'landing.quick.verify', ShieldCheck],
    ['/pricing', 'landing.quick.pricing', Users],
  ] as const
  const Arrow = ArrowRight
  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="py-14 md:py-24 text-center flex flex-col items-center gap-6">
        <Emblem size={84} />
        <span className="chip">{t('landing.kicker')}</span>
        <h1 className="text-3xl md:text-5xl font-bold leading-tight max-w-4xl">{t('landing.title')}</h1>
        <p className="muted max-w-2xl text-lg leading-relaxed">{t('landing.sub')}</p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link to="/play" className="btn btn-gold pulse-glow text-lg">
            {t('landing.cta')} <Arrow size={18} className={dir === 'rtl' ? 'rotate-180' : ''} />
          </Link>
          <Link to="/pricing" className="btn">{t('landing.ctaPricing')}</Link>
        </div>
        <p className="text-sm muted max-w-xl">{t('landing.demoNote')}</p>
      </section>

      <section aria-labelledby="matchday-showcase" className="py-6">
        <div className="card relative overflow-hidden grid gap-5 md:grid-cols-2 items-center" style={{ borderColor: 'rgba(16,185,129,0.55)', background: 'linear-gradient(135deg, rgba(7,11,20,0.92) 0%, rgba(11,34,29,0.88) 100%)' }}>
          <div className="grid gap-3">
            <span className="chip w-fit" style={{ borderColor: 'rgba(16,185,129,0.6)', color: '#6EE7B7' }}>{t('landing.matchdayKicker')}</span>
            <h2 id="matchday-showcase" className="text-2xl md:text-3xl font-bold leading-snug text-[#F8F5EE]">{t('landing.matchdayTitle')}</h2>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">{t('landing.matchdaySub')}</p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link to="/arenas" className="btn btn-gold justify-center text-sm"><Compass size={16} /> {t('landing.matchdayCta1')}</Link>
            <Link to="/matchday" className="btn justify-center text-sm text-[#F8F5EE] border-[#10B981]/60"><Radio size={16} /> {t('landing.matchdayCta2')}</Link>
            <Link to="/passport" className="btn justify-center text-sm text-[#F8F5EE]"><ShieldCheck size={16} /> {t('landing.matchdayCta3')}</Link>
            <Link to="/pass" className="btn justify-center text-sm text-[#F5D68E]"><Crown size={16} /> {t('landing.matchdayCta4')}</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="pillars" className="py-8">
        <h2 id="pillars" className="text-2xl md:text-3xl text-center mb-8 gold">{t('landing.pillars')}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {pillars.map((p, i) => (
            <article key={i} className="card flex flex-col gap-3">
              <p.icon className="gold" size={30} />
              <h3 className="text-xl font-bold">{p.title}</h3>
              <p className="muted leading-relaxed">{p.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="py-10">
        <h2 className="text-xl mb-4 gold">{t('landing.quick')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quick.map(([to, key, Icon]) => (
            <Link key={to} to={to} className="card flex items-center gap-3 hover:border-gold transition-colors">
              <Icon className="gold shrink-0" size={20} /> <span>{t(key)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="py-6">
        <div className="card flex flex-wrap items-center gap-x-8 gap-y-3 justify-center">
          <strong className="gold display">{t('landing.trust.title')}</strong>
          <span className="inline-flex items-center gap-2"><ShieldCheck size={18} className="gold" />{t('landing.trust.1')}</span>
          <span className="inline-flex items-center gap-2"><ShieldCheck size={18} className="gold" />{t('landing.trust.2')}</span>
          <span className="inline-flex items-center gap-2"><WifiOff size={18} className="gold" />{t('landing.trust.3')}</span>
          <span className="inline-flex items-center gap-2"><Percent size={18} className="gold" />{t('landing.trust.4')}</span>
        </div>
      </section>
    </div>
  )
}
