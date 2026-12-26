import { Link, NavLink, Outlet } from 'react-router-dom'
import { Languages, Moon, Sun } from 'lucide-react'
import { Emblem } from './Emblem'
import { useI18n } from '../i18n'
import { useTheme } from '../theme'

const links = [
  ['/', 'nav.home'],
  ['/arenas', 'nav.arenas'],
  ['/matchday', 'nav.matchday'],
  ['/passport', 'nav.passport'],
  ['/play', 'nav.play'],
  ['/pass', 'nav.pass'],
  ['/lobby', 'nav.lobby'],
  ['/studio', 'nav.studio'],
  ['/verify', 'nav.verify'],
  ['/pricing', 'nav.pricing'],
] as const

export function Layout() {
  const { t, toggle: toggleLang } = useI18n()
  const { theme, toggle: toggleTheme } = useTheme()
  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print sticky top-0 z-30 backdrop-blur border-b border-brass bg-bg/85">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center gap-3">
          <Link to="/" className="flex items-center gap-2 me-auto" aria-label="LUMENARK">
            <Emblem size={36} />
            <span className="display text-xl gold font-bold">{t('brand.name')}</span>
          </Link>
          <nav aria-label={t('nav.menu')} className="order-3 w-full md:order-none md:w-auto flex gap-1 overflow-x-auto pb-0.5">
            {links.map(([to, key]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition ${isActive ? 'bg-gold text-[var(--on-gold)] font-semibold' : 'muted hover:text-ink'}`
                }
              >
                {t(key)}
              </NavLink>
            ))}
          </nav>
          <button className="btn !py-1.5 !min-h-0 text-sm" onClick={toggleLang} aria-label={t('common.toggleLang')}>
            <Languages size={16} /> {t('common.switchLang')}
          </button>
          <button className="btn !py-1.5 !min-h-0" onClick={toggleTheme} aria-label={t('common.toggleTheme')} title={theme === 'midnight' ? t('common.theme.daylight') : t('common.theme.midnight')}>
            {theme === 'midnight' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="no-print border-t border-brass mt-16 py-8 text-sm muted">
        <div className="mx-auto max-w-6xl px-4 grid gap-2">
          <div className="flex items-center gap-2 text-ink"><Emblem size={24} /> <span className="display gold">{t('brand.name')}</span> <span>· {t('brand.tag')}</span></div>
          <p>{t('footer.line')}</p>
          <p>{t('footer.stores')}</p>
          <p>
            {t('footer.contact')}: <a className="gold underline" href="mailto:ahmed@getneuraops.com">ahmed@getneuraops.com</a>
          </p>
        </div>
      </footer>
    </div>
  )
}
