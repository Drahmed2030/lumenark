import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  Copy,
  Flag,
  HeartHandshake,
  MapPin,
  Radio,
  Sparkles,
  TrainFront,
  WifiOff,
  X,
} from 'lucide-react'
import { ARENAS, getArena, type ArenaId } from '../lib/stadiums'
import {
  BEACON_COLORS,
  BPM_OPTIONS,
  computeBeatPhase,
  formatBeaconShareText,
  generateBeaconCode,
  HALFTIME_QUESTS,
  LIGHT_PALETTES,
  type LightBpm,
} from '../lib/matchday'
import { hapticLight, hapticMedium, hapticSelection, hapticSuccess } from '../lib/haptics'
import { Ltr, useI18n } from '../i18n'

export default function Matchday() {
  const { t, tx, lang } = useI18n()
  const [arenaId, setArenaId] = useState<ArenaId>('riyadh-desert-bowl')
  const arena = getArena(arenaId)

  const [beaconCode, setBeaconCode] = useState(() => generateBeaconCode(2030))
  const [selectedGateId, setSelectedGateId] = useState(arena.gates[0].id)
  const [beaconPin, setBeaconPin] = useState('4820')
  const [beaconColor, setBeaconColor] = useState<string>(BEACON_COLORS[0])
  const [copied, setCopied] = useState(false)

  const [paletteId, setPaletteId] = useState(LIGHT_PALETTES[0].id)
  const [bpm, setBpm] = useState<LightBpm>(90)
  const [lightOpen, setLightOpen] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [activeBeatColor, setActiveBeatColor] = useState(LIGHT_PALETTES[0].colors[0])
  const lastBeatRef = useRef(-1)

  const [doneQuests, setDoneQuests] = useState<string[]>([])

  const gate = arena.gates.find((g) => g.id === selectedGateId) ?? arena.gates[0]
  const palette = LIGHT_PALETTES.find((p) => p.id === paletteId) ?? LIGHT_PALETTES[0]

  useEffect(() => {
    setSelectedGateId(arena.gates[0].id)
  }, [arena])

  useEffect(() => {
    if (!lightOpen) return
    let raf = 0
    const startTs = performance.now()
    const step = () => {
      const elapsed = performance.now() - startTs
      if (elapsed < 2700) {
        setCountdown(3 - Math.floor(elapsed / 900))
      } else {
        setCountdown(null)
        const { beatIndex, colorIndex } = computeBeatPhase(Date.now(), bpm)
        setActiveBeatColor(palette.colors[colorIndex])
        if (beatIndex !== lastBeatRef.current) {
          lastBeatRef.current = beatIndex
          void hapticLight()
        }
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [lightOpen, bpm, palette])

  const copyBeacon = async () => {
    const text = formatBeaconShareText(
      { code: beaconCode, gateCode: gate.code, landmark: gate.label, pin: beaconPin, colorHex: beaconColor },
      tx(arena.name),
      lang,
    )
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      /* ignore */
    }
    setCopied(true)
    void hapticSuccess()
    window.setTimeout(() => setCopied(false), 1800)
  }

  const toggleQuest = (id: string) => {
    setDoneQuests((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    void hapticSuccess()
  }

  const waveColors: Record<'A' | 'B' | 'C', string> = {
    A: '#34D399',
    B: '#FBBF24',
    C: '#60A5FA',
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <span className="chip w-fit"><WifiOff size={13} /> {t('matchday.kicker')}</span>
          <h1 className="text-3xl md:text-4xl font-bold">{t('matchday.title')}</h1>
          <p className="muted max-w-2xl">{t('matchday.sub')}</p>
        </div>
        <select
          aria-label={t('arenas.choose')}
          value={arenaId}
          onChange={(e) => {
            setArenaId(e.target.value as ArenaId)
            void hapticSelection()
          }}
          className="px-4 py-2.5 rounded-2xl bg-bg2 border border-brass text-sm font-semibold"
        >
          {ARENAS.map((a) => (
            <option key={a.id} value={a.id}>{tx(a.name)}</option>
          ))}
        </select>
      </header>

      <section className="card grid gap-4" aria-labelledby="gates-h">
        <div className="flex items-center gap-2">
          <TrainFront size={20} className="gold" />
          <h2 id="gates-h" className="text-xl font-bold">{t('matchday.gatesTitle')}</h2>
        </div>
        <p className="text-sm muted">{t('matchday.gatesSub')}</p>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {arena.gates.map((g) => {
            const active = g.id === gate.id
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSelectedGateId(g.id)
                  void hapticSelection()
                }}
                className="p-4 rounded-2xl border text-start transition grid gap-2"
                style={{
                  borderColor: active ? '#10B981' : 'var(--brass)',
                  background: active ? 'rgba(16,185,129,0.1)' : 'var(--bg)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Ltr className="font-mono font-bold text-gold">{g.code}</Ltr>
                  <span
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border"
                    style={{ color: waveColors[g.wave], borderColor: `${waveColors[g.wave]}66` }}
                  >
                    {t('matchday.wave')} {g.wave} · +<Ltr>{g.waveMinutesAfterWhistle}</Ltr>m
                  </span>
                </div>
                <div className="font-bold text-sm">{tx(g.label)}</div>
                <div className="flex flex-wrap gap-3 text-xs muted">
                  <span>{t('matchday.walk')}: <Ltr className="text-ink font-semibold">{g.metroWalkMin} min</Ltr></span>
                  <span><Ltr>{g.distanceM}m</Ltr></span>
                  {g.familyLane && <span style={{ color: '#34D399' }}>· {t('matchday.familyLane')}</span>}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card grid gap-4" aria-labelledby="beacon-h">
          <div className="flex items-center justify-between gap-2">
            <h2 id="beacon-h" className="text-xl font-bold flex items-center gap-2"><MapPin size={20} className="gold" /> {t('matchday.beaconTitle')}</h2>
            <button
              type="button"
              onClick={() => {
                setBeaconCode(generateBeaconCode())
                void hapticSelection()
              }}
              className="text-xs text-gold underline"
            >
              {t('matchday.newCode')}
            </button>
          </div>
          <p className="text-sm muted">{t('matchday.beaconSub')}</p>

          <div
            className="rounded-3xl p-5 border grid gap-2"
            style={{
              borderColor: beaconColor,
              background: `linear-gradient(135deg, #070B14 0%, ${beaconColor}22 100%)`,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] text-[#CBD5E1]">{t('matchday.beaconCode')}</span>
              <Ltr className="font-mono text-xs px-2 py-0.5 rounded-full bg-black/40 text-white">{gate.code}</Ltr>
            </div>
            <div style={{ color: beaconColor }}><Ltr className="display text-4xl font-bold tracking-wider">{beaconCode}</Ltr></div>
            <div className="text-sm text-[#F8F5EE]">{tx(gate.label)}</div>
            <div className="text-xs text-[#CBD5E1]">{t('matchday.beaconPin')}: <Ltr className="font-mono font-bold text-white">{beaconPin}</Ltr></div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold muted">
              {t('matchday.beaconPin')}
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={beaconPin}
                onChange={(e) => setBeaconPin(e.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 6))}
                className="px-3 py-2 rounded-xl bg-bg border border-brass text-ink font-mono"
              />
            </label>
            <div className="grid gap-1 text-xs font-semibold muted">
              {t('matchday.beaconColor')}
              <div className="flex items-center gap-2 pt-1">
                {BEACON_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => setBeaconColor(c)}
                    className="w-7 h-7 rounded-full border-2 transition"
                    style={{ background: c, borderColor: beaconColor === c ? '#FFFFFF' : 'transparent' }}
                  />
                ))}
              </div>
            </div>
          </div>

          <button type="button" onClick={copyBeacon} className="btn btn-gold justify-center">
            {copied ? <Check size={17} /> : <Copy size={17} />}
            {copied ? t('common.copied') : t('matchday.copyBeacon')}
          </button>
        </section>

        <section className="card grid gap-4" aria-labelledby="light-h">
          <div className="flex items-center gap-2">
            <Radio size={20} style={{ color: palette.glow }} />
            <h2 id="light-h" className="text-xl font-bold">{t('matchday.lightTitle')}</h2>
          </div>
          <p className="text-sm muted">{t('matchday.lightSub')}</p>

          <div className="grid gap-2">
            <span className="text-xs font-semibold muted">{t('matchday.palette')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LIGHT_PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPaletteId(p.id)
                    void hapticSelection()
                  }}
                  className="p-2.5 rounded-xl border text-start grid gap-1.5"
                  style={{ borderColor: paletteId === p.id ? p.glow : 'var(--brass)' }}
                >
                  <div className="flex gap-1">
                    {p.colors.map((c) => (
                      <span key={c} className="h-3 flex-1 rounded-full" style={{ background: c }} />
                    ))}
                  </div>
                  <span className="text-xs font-semibold">{tx(p.name)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <span className="text-xs font-semibold muted">{t('matchday.bpm')}</span>
            <div className="grid grid-cols-3 gap-2">
              {BPM_OPTIONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setBpm(b)
                    void hapticSelection()
                  }}
                  className={`py-2 rounded-xl border font-mono text-sm font-bold ${
                    bpm === b ? 'bg-gold text-[var(--on-gold)] border-gold' : 'border-brass muted'
                  }`}
                >
                  {b} BPM
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              lastBeatRef.current = -1
              setLightOpen(true)
              void hapticMedium()
            }}
            className="btn btn-gold justify-center"
          >
            <Sparkles size={17} /> {t('matchday.launchLight')}
          </button>
          <p className="text-xs muted">{t('matchday.lightSyncHint')}</p>
        </section>
      </div>

      <section className="grid gap-4" aria-labelledby="ht-h">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="ht-h" className="text-2xl font-bold flex items-center gap-2"><HeartHandshake size={22} className="gold" /> {t('matchday.questsTitle')}</h2>
            <p className="text-sm muted">{t('matchday.questsSub')}</p>
          </div>
          <Link to="/play" className="btn">
            <Flag size={16} /> {t('matchday.openLivingQuest')}
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {HALFTIME_QUESTS.map((q) => {
            const done = doneQuests.includes(q.id)
            return (
              <article key={q.id} className="card grid gap-3" style={{ borderColor: done ? '#10B981' : 'var(--brass)' }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="chip"><Ltr>{q.durationSec}s</Ltr> · {tx(q.badge)}</span>
                  <button
                    type="button"
                    onClick={() => toggleQuest(q.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                      done ? 'bg-[#10B981] text-[#070B14] border-[#10B981]' : 'border-brass muted hover:text-ink'
                    }`}
                  >
                    {done ? `✓ ${t('matchday.questDone')}` : t('matchday.markDone')}
                  </button>
                </div>
                <h3 className="text-lg font-bold">{tx(q.title)}</h3>
                <p className="text-sm leading-relaxed">{tx(q.prompt)}</p>
                <p className="text-xs italic p-3 rounded-xl bg-bg/80 border border-brass/40 muted">{tx(q.whisper)}</p>
              </article>
            )
          })}
        </div>
      </section>

      {lightOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center transition-colors duration-150"
          style={{
            background: countdown !== null ? '#070B14' : activeBeatColor,
            paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
            paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
          }}
          role="dialog"
          aria-label={t('matchday.lightTitle')}
        >
          {countdown !== null ? (
            <div className="display text-8xl font-bold text-gold animate-pulse">{countdown}</div>
          ) : (
            <div className="grid gap-3">
              <div className="text-xs uppercase tracking-[0.28em] text-white/80 font-semibold">{tx(palette.name)}</div>
              <div className="display text-4xl font-bold text-white drop-shadow">{tx(arena.name)}</div>
              <div className="font-mono text-sm text-white/85"><Ltr>{bpm} BPM · ZERO-SIGNAL SYNC</Ltr></div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setLightOpen(false)}
            className="mt-10 px-6 py-3 rounded-full bg-black/55 backdrop-blur border border-white/40 text-white font-semibold flex items-center gap-2"
          >
            <X size={18} /> {t('matchday.stopLight')}
          </button>
        </div>
      )}
    </div>
  )
}
