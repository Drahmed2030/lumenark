import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, Download, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { MedallionCard3D } from '../components/MedallionCard3D'
import { ARENAS, getArena, type ArenaId } from '../lib/stadiums'
import { generateKeyPair } from '../lib/crypto'
import { passportCardSvg, signPassportEntry, verifyPassportToken, type SealedPassportEntry } from '../lib/passport'
import { useKv } from '../lib/useKv'
import { kvGet, kvSet } from '../lib/storage'
import { hapticSuccess } from '../lib/haptics'
import { Ltr, useI18n } from '../i18n'

const PASSPORT_KEY_STORAGE = 'passport.device.sk'
const PASSPORT_ENTRIES_STORAGE = 'passport.entries'

const DEFAULT_MOMENTS = [
  { en: 'Golden Hour Kickoff & Roof Glow', ar: 'انطلاقة الغروب وتوهّج السقف' },
  { en: 'Family Lights Wave Memory', ar: 'ذكرى موجة أضواء العائلة' },
  { en: 'Opening Night Atmospheric Roar', ar: 'أجواء ليلة الافتتاح الكبرى' },
  { en: 'Calm Hero Exit Victory', ar: 'انتصار الخروج البطولي الهادئ' },
]

export default function Passport() {
  const { t, tx, lang } = useI18n()
  const [entries, setEntries] = useKv<SealedPassportEntry[]>(PASSPORT_ENTRIES_STORAGE)
  const [arenaId, setArenaId] = useState<ArenaId>('riyadh-desert-bowl')
  const [holder, setHolder] = useState('')
  const [seatLabel, setSeatLabel] = useState('E1 · Club · R8')
  const [momentIdx, setMomentIdx] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null)

  const list = entries ?? []
  const activeEntry = list.find((e) => e.id === selectedId) ?? list[0] ?? null

  const sealNew = async (e: FormEvent) => {
    e.preventDefault()
    const arena = getArena(arenaId)
    let sk = await kvGet<string>(PASSPORT_KEY_STORAGE)
    if (!sk) {
      const kp = generateKeyPair()
      sk = kp.secretKey
      await kvSet(PASSPORT_KEY_STORAGE, sk)
    }
    const cleanHolder = holder.trim() || (lang === 'ar' ? 'بطل المدرج' : 'Arena Voyager')
    const moment = DEFAULT_MOMENTS[momentIdx] ?? DEFAULT_MOMENTS[0]
    const sealed = signPassportEntry(
      {
        holder: cleanHolder,
        arenaId: arena.id,
        arena: arena.name,
        city: arena.city,
        seatLabel: seatLabel.trim() || 'E1 · Club · R8',
        date: new Date().toISOString().slice(0, 10),
        moment,
        questBadges: lang === 'ar' ? ['كشّاف الألوان', 'قائد الموجة'] : ['Sharp Eye', 'Wave Leader'],
      },
      sk,
    )
    const next = [sealed, ...list]
    setEntries(next)
    setSelectedId(sealed.id)
    setVerifyMsg(null)
    void hapticSuccess()
  }

  const downloadSvg = (entry: SealedPassportEntry) => {
    const svg = passportCardSvg(entry, lang)
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `LUMENARK-${entry.sealId}.svg`
    a.click()
    URL.revokeObjectURL(url)
    void hapticSuccess()
  }

  const copyToken = async (entry: SealedPassportEntry) => {
    try {
      await navigator.clipboard.writeText(entry.token)
    } catch {
      /* ignore */
    }
    setCopiedId(entry.id)
    window.setTimeout(() => setCopiedId(null), 1600)
  }

  const checkSeal = (entry: SealedPassportEntry) => {
    const res = verifyPassportToken(entry.token, entry.publicKey)
    setVerifyMsg(res.valid ? t('passport.verifyOk') : t('passport.verifyBad'))
  }

  const removeEntry = (id: string) => {
    const next = list.filter((x) => x.id !== id)
    setEntries(next)
    if (selectedId === id) setSelectedId(next[0]?.id ?? null)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <span className="chip w-fit"><ShieldCheck size={13} /> {t('passport.kicker')}</span>
          <h1 className="text-3xl md:text-4xl font-bold">{t('passport.title')}</h1>
          <p className="muted max-w-2xl">{t('passport.sub')}</p>
        </div>
        <Link to="/verify" className="btn">{t('nav.verify')}</Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <form onSubmit={sealNew} className="card grid gap-4">
          <h2 className="text-xl font-bold flex items-center gap-2"><Sparkles size={18} className="gold" /> {t('passport.formTitle')}</h2>
          <label className="grid gap-1.5 text-sm">
            <span className="muted font-semibold">{t('passport.holderLabel')}</span>
            <input
              type="text"
              maxLength={40}
              placeholder={t('passport.holderPh')}
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-bg border border-brass"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="muted font-semibold">{t('arenas.choose')}</span>
            <select
              value={arenaId}
              onChange={(e) => setArenaId(e.target.value as ArenaId)}
              className="px-3.5 py-2.5 rounded-xl bg-bg border border-brass"
            >
              {ARENAS.map((a) => (
                <option key={a.id} value={a.id}>{tx(a.name)}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="muted font-semibold">{t('passport.seatLabel')}</span>
            <input
              type="text"
              maxLength={32}
              value={seatLabel}
              onChange={(e) => setSeatLabel(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-bg border border-brass font-mono"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="muted font-semibold">{t('passport.momentLabel')}</span>
            <select
              value={momentIdx}
              onChange={(e) => setMomentIdx(Number(e.target.value))}
              className="px-3.5 py-2.5 rounded-xl bg-bg border border-brass"
            >
              {DEFAULT_MOMENTS.map((m, i) => (
                <option key={m.en} value={i}>{tx(m)}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-gold justify-center">
            <ShieldCheck size={18} /> {t('passport.sealBtn')}
          </button>
          <p className="text-xs muted">{t('passport.privacyNote')}</p>
        </form>

        <div className="grid gap-4">
          {activeEntry ? (
            <>
              <MedallionCard3D entry={activeEntry} />
              <div className="flex flex-wrap gap-2 justify-center">
                <button type="button" onClick={() => downloadSvg(activeEntry)} className="btn btn-gold !min-h-0 !py-2 text-sm">
                  <Download size={15} /> {t('passport.downloadSvg')}
                </button>
                <button type="button" onClick={() => copyToken(activeEntry)} className="btn !min-h-0 !py-2 text-sm">
                  {copiedId === activeEntry.id ? <Check size={15} /> : <Copy size={15} />}
                  {copiedId === activeEntry.id ? t('common.copied') : t('passport.copyToken')}
                </button>
                <button type="button" onClick={() => checkSeal(activeEntry)} className="btn !min-h-0 !py-2 text-sm">
                  <ShieldCheck size={15} /> {t('passport.verifyBtn')}
                </button>
              </div>
              {verifyMsg && (
                <p className="text-center text-sm font-semibold" style={{ color: '#34D399' }}>
                  {verifyMsg}
                </p>
              )}
            </>
          ) : (
            <div className="card text-center py-12 grid gap-2">
              <ShieldCheck size={36} className="gold mx-auto opacity-80" />
              <h3 className="text-lg font-bold">{t('passport.emptyTitle')}</h3>
              <p className="text-sm muted">{t('passport.emptyBody')}</p>
            </div>
          )}
        </div>
      </div>

      {list.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-xl font-bold">{t('passport.bookTitle')} (<Ltr>{list.length}</Ltr>)</h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {list.map((item) => (
              <div
                key={item.id}
                className="card cursor-pointer grid gap-2"
                style={{ borderColor: activeEntry?.id === item.id ? 'var(--gold)' : 'var(--brass)' }}
                onClick={() => {
                  setSelectedId(item.id)
                  setVerifyMsg(null)
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Ltr className="text-xs font-mono text-gold">{item.sealId}</Ltr>
                  <button
                    type="button"
                    aria-label={t('passport.remove')}
                    onClick={(e) => {
                      e.stopPropagation()
                      removeEntry(item.id)
                    }}
                    className="muted hover:text-ink"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="font-bold">{tx(item.payload.arena)}</div>
                <div className="text-xs muted">{item.payload.holder} · <Ltr>{item.payload.seatLabel}</Ltr></div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
