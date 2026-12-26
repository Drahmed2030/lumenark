import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Compass, Eye, Lock, Radio, ShieldCheck, Sun, ThermometerSun, Umbrella } from 'lucide-react'
import StadiumViewer3D from '../components/StadiumViewer3D'
import {
  ARENAS,
  clampRow,
  computeSeatCamera,
  computeSunState,
  formatMatchHour,
  getArena,
  getSection,
  type ArenaId,
  type SeatSelection,
  type TierId,
} from '../lib/stadiums'
import { getPreviewTier, isArenaIncluded } from '../lib/pass'
import { hapticLight, hapticSelection } from '../lib/haptics'
import { Ltr, useI18n } from '../i18n'

export default function Arenas() {
  const { t, tx } = useI18n()
  const [tierAccess] = useState(() => getPreviewTier())
  const [arenaId, setArenaId] = useState<ArenaId>('riyadh-desert-bowl')
  const [tier, setTier] = useState<TierId>('club')
  const [sectionId, setSectionId] = useState('e1')
  const [row, setRow] = useState(8)
  const [hour, setHour] = useState(17.5)
  const [viewMode, setViewMode] = useState<'overview' | 'seat'>('overview')

  const arena = getArena(arenaId)
  const safeRow = clampRow(arena, tier, row)
  const selection: SeatSelection = { arenaId, tier, sectionId, row: safeRow }
  const sec = getSection(arena, sectionId)
  const sun = computeSunState(arena, hour, selection)
  const pose = computeSeatCamera(selection)
  const unlocked = isArenaIncluded(arenaId, tierAccess)

  useEffect(() => {
    setRow((r) => clampRow(arena, tier, r))
  }, [arena, tier])

  const pickArena = (id: ArenaId) => {
    setArenaId(id)
    setViewMode('overview')
    void hapticSelection()
  }

  const jumpToSeat = () => {
    setViewMode('seat')
    void hapticLight()
  }

  const exposureLabel = t(`arenas.exposure.${sun.exposure}` as 'arenas.exposure.direct')
  const comfortLabel = t(`arenas.comfort.${sun.comfort}` as 'arenas.comfort.cool')
  const phaseLabel = t(`arenas.phase.${sun.phase}` as 'arenas.phase.afternoon')

  const exposureColor =
    sun.exposure === 'night' || sun.exposure === 'shaded'
      ? '#34D399'
      : sun.exposure === 'filtered'
        ? '#FBBF24'
        : '#FB7185'

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <span className="chip w-fit">{t('arenas.kicker')}</span>
          <h1 className="text-3xl md:text-4xl font-bold">{t('arenas.title')}</h1>
          <p className="muted max-w-2xl">{t('arenas.sub')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/matchday" className="btn">
            <Radio size={16} /> {t('nav.matchday')}
          </Link>
          <Link to="/passport" className="btn btn-gold">
            <ShieldCheck size={16} /> {t('nav.passport')}
          </Link>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-3" role="tablist" aria-label={t('arenas.choose')}>
        {ARENAS.map((a) => {
          const active = a.id === arenaId
          const inc = isArenaIncluded(a.id, tierAccess)
          return (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => pickArena(a.id)}
              className="card text-start transition cursor-pointer"
              style={{
                borderColor: active ? a.accentHex : 'var(--brass)',
                boxShadow: active ? `0 0 0 1px ${a.accentHex}55, 0 16px 40px rgba(0,0,0,0.3)` : undefined,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: a.accentHex }}>
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: a.accentHex }} />
                  {tx(a.city)} · <Ltr>{a.yearLabel}</Ltr>
                </span>
                {!inc && (
                  <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-gold/50 text-gold">
                    <Lock size={11} /> {t('arenas.passBadge')}
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold mt-2">{tx(a.name)}</h2>
              <p className="text-xs muted mt-1 line-clamp-2">{tx(a.tagline)}</p>
              <p className="text-[11px] muted mt-2">
                {t('arenas.capacity')}: <Ltr className="font-semibold text-ink">{a.capacity.toLocaleString('en-US')}</Ltr>
              </p>
            </button>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 grid gap-4">
          <StadiumViewer3D
            arena={arena}
            selection={selection}
            hour={hour}
            viewMode={viewMode}
            onResetOverview={() => {
              setViewMode('overview')
              void hapticSelection()
            }}
          />

          <div className="card grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sun size={18} className="gold" />
                <h2 className="font-bold text-lg">{t('arenas.sunTitle')}</h2>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Ltr className="px-2.5 py-1 rounded-full bg-bg border border-brass font-mono font-bold text-gold">
                  {formatMatchHour(hour)}
                </Ltr>
                <span className="chip">{phaseLabel}</span>
              </div>
            </div>

            <input
              type="range"
              min={14}
              max={23}
              step={0.25}
              value={hour}
              aria-label={t('arenas.sunTitle')}
              onChange={(e) => setHour(Number(e.target.value))}
              className="w-full accent-[#E2B866] cursor-pointer"
            />

            <div className="flex justify-between text-[11px] muted font-mono" dir="ltr">
              <span>14:00</span>
              <span>16:30</span>
              <span>18:30</span>
              <span>20:30</span>
              <span>23:00</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="p-3 rounded-2xl bg-bg/70 border border-brass/50">
                <div className="text-xs muted flex items-center gap-1.5"><Umbrella size={14} /> {t('arenas.shadeLabel')}</div>
                <div className="text-xl font-bold mt-1" style={{ color: exposureColor }}><Ltr>{sun.shadePct}%</Ltr></div>
                <div className="text-xs muted">{exposureLabel}</div>
              </div>
              <div className="p-3 rounded-2xl bg-bg/70 border border-brass/50">
                <div className="text-xs muted flex items-center gap-1.5"><ThermometerSun size={14} /> {t('arenas.comfortLabel')}</div>
                <div className="text-lg font-bold mt-1">{comfortLabel}</div>
                <div className="text-xs muted">{t('arenas.floodlights')}: <Ltr>{Math.round(sun.floodlightIntensity * 100)}%</Ltr></div>
              </div>
              <div className="p-3 rounded-2xl bg-bg/70 border border-brass/50">
                <div className="text-xs muted flex items-center gap-1.5"><Compass size={14} /> {t('arenas.sightlineLabel')}</div>
                <div className="text-xl font-bold mt-1 text-gold"><Ltr>{pose.sightlineScore}/100</Ltr></div>
                <div className="text-xs muted">{t('arenas.distanceLabel')}: <Ltr>{pose.distanceMeters}m</Ltr></div>
              </div>
            </div>
          </div>
        </div>

        <aside className="card flex flex-col gap-4 h-fit">
          <div>
            <h2 className="text-xl font-bold">{t('arenas.seatTitle')}</h2>
            <p className="text-xs muted mt-1">{t('arenas.seatHint')}</p>
          </div>

          {!unlocked && (
            <div className="p-3 rounded-2xl border border-gold/60 bg-gold/10 text-xs grid gap-2">
              <p className="font-semibold text-gold flex items-center gap-1.5"><Lock size={14} /> {t('arenas.passNoticeTitle')}</p>
              <p className="muted">{t('arenas.passNoticeBody')}</p>
              <Link to="/pass" className="btn btn-gold !min-h-0 !py-1.5 w-fit text-xs">{t('arenas.unlockPass')}</Link>
            </div>
          )}

          <div className="grid gap-1.5">
            <span className="text-xs font-semibold muted">{t('arenas.tierLabel')}</span>
            <div className="grid grid-cols-3 gap-2">
              {(['lower', 'club', 'upper'] as TierId[]).map((tr) => (
                <button
                  key={tr}
                  type="button"
                  onClick={() => {
                    setTier(tr)
                    void hapticSelection()
                  }}
                  className={`px-2 py-2 rounded-xl text-xs font-semibold border transition ${
                    tier === tr ? 'bg-gold text-[var(--on-gold)] border-gold' : 'border-brass muted hover:text-ink'
                  }`}
                >
                  {t(`arenas.tier.${tr}` as 'arenas.tier.lower')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5">
            <span className="text-xs font-semibold muted">{t('arenas.sectionLabel')}</span>
            <div className="grid grid-cols-4 gap-1.5">
              {arena.sections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSectionId(s.id)
                    void hapticSelection()
                  }}
                  title={tx(s.label)}
                  className={`py-2 rounded-xl text-xs font-mono font-semibold border transition ${
                    sectionId === s.id ? 'border-[#10B981] bg-[#10B981]/20 text-[#6EE7B7]' : 'border-brass muted hover:text-ink'
                  }`}
                >
                  {s.code}
                </button>
              ))}
            </div>
            <p className="text-xs muted">{tx(sec.label)}{sec.familyZone ? ` · ${t('arenas.familyZone')}` : ''}</p>
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold muted">{t('arenas.rowLabel')}</span>
              <Ltr className="font-mono font-bold text-gold">R{safeRow} / {arena.maxRows[tier]}</Ltr>
            </div>
            <input
              type="range"
              min={1}
              max={arena.maxRows[tier]}
              step={1}
              value={safeRow}
              aria-label={t('arenas.rowLabel')}
              onChange={(e) => setRow(Number(e.target.value))}
              className="w-full accent-[#10B981] cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={viewMode === 'seat' ? () => setViewMode('overview') : jumpToSeat}
            className="btn btn-gold w-full justify-center"
          >
            <Eye size={17} /> {viewMode === 'seat' ? t('arenas.resetOverview') : t('arenas.enterSeatView')}
          </button>

          <p className="text-[11px] muted leading-relaxed">{t('arenas.offlineNote')}</p>
        </aside>
      </div>
    </div>
  )
}
