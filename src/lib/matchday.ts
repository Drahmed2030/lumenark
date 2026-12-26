import type { BilingualText } from './crypto'

export interface LightPalette {
  id: string
  name: BilingualText
  colors: [string, string, string]
  glow: string
}

export const LIGHT_PALETTES: LightPalette[] = [
  { id: 'emerald', name: { en: 'Emerald Pulse', ar: 'نبض الزمرد' }, colors: ['#052E23', '#10B981', '#D4AF6A'], glow: '#10B981' },
  { id: 'gold', name: { en: 'Royal Gold', ar: 'الذهب الملكي' }, colors: ['#1A1305', '#E2B866', '#FFF3C4'], glow: '#E2B866' },
  { id: 'aurora', name: { en: 'Desert Aurora', ar: 'شفق الصحراء' }, colors: ['#0B0F1A', '#14B8A6', '#F59E0B'], glow: '#14B8A6' },
  { id: 'sapphire', name: { en: 'Sapphire Wave', ar: 'موجة الياقوت' }, colors: ['#061329', '#3B82F6', '#93C5FD'], glow: '#60A5FA' },
  { id: 'crimson', name: { en: 'Crimson Encore', ar: 'توهّج المساء' }, colors: ['#22060E', '#E11D48', '#FDE68A'], glow: '#F43F5E' },
]

export const BPM_OPTIONS = [60, 90, 120] as const
export type LightBpm = (typeof BPM_OPTIONS)[number]

/**
 * Deterministic wall-clock beat phase (0..1) so nearby fans with zero cellular
 * signal synchronize naturally off their device clock.
 */
export function computeBeatPhase(nowMs: number, bpm: number): { beatIndex: number; phase: number; colorIndex: number } {
  const safeBpm = Math.max(30, Math.min(200, bpm))
  const beatMs = 60000 / safeBpm
  const totalBeats = nowMs / beatMs
  const beatIndex = Math.floor(totalBeats)
  const phase = totalBeats - beatIndex
  return { beatIndex, phase, colorIndex: Math.abs(beatIndex) % 3 }
}

export interface MeetingBeacon {
  code: string
  gateCode: string
  landmark: BilingualText
  pin: string
  colorHex: string
}

export const BEACON_COLORS = ['#10B981', '#E2B866', '#60A5FA', '#F43F5E', '#A78BFA'] as const

export function generateBeaconCode(seed?: number): string {
  const words = ['STAR', 'GOLD', 'ARCH', 'DAWN', 'WAVE', 'APEX', 'NOVA', 'LION']
  const n = seed !== undefined ? Math.abs(seed) : Math.floor(Math.random() * 10000)
  const word = words[n % words.length]
  const num = String((n % 89) + 10)
  return `${word}-${num}`
}

export function formatBeaconShareText(beacon: MeetingBeacon, arenaName: string, lang: 'en' | 'ar'): string {
  if (lang === 'ar') {
    return `نقطة لقاء العائلة — ${arenaName}\nالرمز: ${beacon.code}\nالبوابة: ${beacon.gateCode} · ${beacon.landmark.ar}\nرقم التأكيد: ${beacon.pin}\n(LUMENARK · يعمل بدون إنترنت)`
  }
  return `Family Meeting Beacon — ${arenaName}\nCode: ${beacon.code}\nGate: ${beacon.gateCode} · ${beacon.landmark.en}\nPIN: ${beacon.pin}\n(LUMENARK · Zero-Signal Offline)`
}

export interface HalftimeQuest {
  id: string
  durationSec: number
  title: BilingualText
  prompt: BilingualText
  whisper: BilingualText
  badge: BilingualText
}

export const HALFTIME_QUESTS: HalftimeQuest[] = [
  {
    id: 'ht-colors',
    durationSec: 60,
    title: { en: 'Lantern Color Scout', ar: 'كشّاف ألوان المدرج' },
    prompt: {
      en: 'Spot 3 fans wearing gold, emerald, or white around your section and count them together.',
      ar: 'ابحث مع طفلك عن 3 مشجعين يرتدون الذهبي أو الزمردي أو الأبيض في مدرجكم وعدّوهم معاً.',
    },
    whisper: {
      en: 'Gentle cue: Turn waiting in seats into a quiet treasure scan before the second whistle.',
      ar: 'همسة للوالدين: حوّل لحظة الانتظار في المقعد إلى لعبة بحث هادئة قبل صافرة البداية.',
    },
    badge: { en: 'Sharp Eye', ar: 'عين حادة' },
  },
  {
    id: 'ht-wave',
    durationSec: 45,
    title: { en: 'Silent Stadium Wave', ar: 'موجة المدرج الصامتة' },
    prompt: {
      en: 'Raise your hands slowly in sync with the 3-2-1 light-show beat — zero shouting required.',
      ar: 'ارفعوا أيديكم بهدوء بالتزامن مع عدّاد العرض الضوئي 3-2-1 — دون الحاجة للصراخ.',
    },
    whisper: {
      en: 'Gentle cue: Helps kids release energy safely inside crowded rows.',
      ar: 'همسة للوالدين: تساعد الطفل على تفريغ حماسه بأمان وسط ازدحام الصفوف.',
    },
    badge: { en: 'Wave Leader', ar: 'قائد الموجة' },
  },
  {
    id: 'ht-arch',
    durationSec: 90,
    title: { en: 'Sky Roof Detective', ar: 'محقق سقف الملعب' },
    prompt: {
      en: 'Count how many floodlight clusters shine above the canopy and trace the longest shadow line.',
      ar: 'عدّوا مجموعات الكشّافات المضيئة فوق المظلة وتتبّعوا أطول خط ظل على العشب.',
    },
    whisper: {
      en: 'Gentle cue: Sparks architectural wonder and keeps eyes off tired feet.',
      ar: 'همسة للوالدين: تثير فضول الطفل الهندسي وتُنسيه التعب في الاستراحة.',
    },
    badge: { en: 'Sky Explorer', ar: 'مستكشف السماء' },
  },
  {
    id: 'ht-exit',
    durationSec: 60,
    title: { en: 'Hero Exit Pact', ar: 'عهد الخروج البطولي' },
    prompt: {
      en: 'Agree on your family exit gate and meeting beacon code so leaving feels like completing a mission.',
      ar: 'اتفقوا على بوابة الخروج ورمز نقطة اللقاء ليصبح وقت المغادرة إتماماً لمهمة بطولية.',
    },
    whisper: {
      en: 'Gentle cue: Prevents post-match overwhelm and keeps the exit calm and joyful.',
      ar: 'همسة للوالدين: تمنع توتر ما بعد المباراة وتجعل الخروج هادئاً وممتعاً.',
    },
    badge: { en: 'Calm Captain', ar: 'قبطان الهدوء' },
  },
]
