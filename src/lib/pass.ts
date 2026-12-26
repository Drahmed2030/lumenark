import type { BilingualText } from './crypto'
import type { ArenaId } from './stadiums'
import { prefGet, prefSet } from './storage'

export type PassTierId = 'free' | 'monthly' | 'annual' | 'family'

export interface PassProduct {
  id: PassTierId
  productId: string | null // null for free tier
  name: BilingualText
  priceLabel: BilingualText
  cadence: BilingualText
  badge?: BilingualText
  maxDevices: number
  features: BilingualText[]
}

export const PASS_PRODUCTS: PassProduct[] = [
  {
    id: 'free',
    productId: null,
    name: { en: 'Free Matchday Core', ar: 'باقة يوم المباراة المجانية' },
    priceLabel: { en: '$0', ar: '$0' },
    cadence: { en: 'Forever free', ar: 'مجانية دائماً' },
    maxDevices: 1,
    features: [
      { en: 'Interactive 3D previews for 2 championship arenas', ar: 'معاينة ثلاثية الأبعاد تفاعلية لملعبين رئيسيين' },
      { en: 'Core 4D sun & shade comfort indicator', ar: 'مؤشر الشمس والظل الأساسي رباعي الأبعاد' },
      { en: 'Zero-signal Light-Show palettes & family beacon', ar: 'العرض الضوئي وبطاقة لقاء العائلة بدون إنترنت' },
      { en: 'Seal up to 3 Ed25519 Fan Passport memories', ar: 'ختم حتى 3 ذكريات في جواز المشجع المشفّر' },
    ],
  },
  {
    id: 'monthly',
    productId: 'com.aureliadigital.lumenark.pass.monthly',
    name: { en: 'LUMENARK Pass Monthly', ar: 'لومينارك باس الشهري' },
    priceLabel: { en: '$4.99', ar: '$4.99' },
    cadence: { en: 'per month (App Store preview)', ar: 'شهرياً (معاينة ما قبل المتجر)' },
    maxDevices: 1,
    features: [
      { en: 'Unlock all 3D arena archetypes & future mega-event packs', ar: 'فتح جميع الملاعب ثلاثية الأبعاد وحزم الفعاليات المستقبلية' },
      { en: 'Full 4D thermal comfort & seat-by-seat sun arc curves', ar: 'منحنيات الشمس والحرارة الكاملة لكل مقعد وصف' },
      { en: 'Unlimited sealed Ed25519 3D Passport keepsakes', ar: 'عدد غير محدود من أختام جواز الذكريات ثلاثي الأبعاد' },
      { en: 'Full halftime & pre-match family quest library', ar: 'مكتبة مهمات الاستراحة وما قبل المباراة الكاملة' },
    ],
  },
  {
    id: 'annual',
    productId: 'com.aureliadigital.lumenark.pass.annual',
    name: { en: 'LUMENARK Pass Annual', ar: 'لومينارك باس السنوي' },
    priceLabel: { en: '$34.99', ar: '$34.99' },
    cadence: { en: 'per year · save 42%', ar: 'سنوياً · وفّر 42%' },
    badge: { en: 'Best Value', ar: 'الأكثر توفيراً' },
    maxDevices: 1,
    features: [
      { en: 'Everything in Monthly Pass across the full season', ar: 'كل مزايا الباقة الشهرية طوال الموسم بالكامل' },
      { en: 'Early access to 2030–2034 global mega-event arena packs', ar: 'وصول مبكر لحزم ملاعب ومعارض 2030–2034 العالمية' },
      { en: 'High-resolution souvenir card exports with custom crests', ar: 'تصدير بطاقات تذكارية عالية الدقة بشارات خاصة' },
      { en: 'Priority offline bundle downloads when traveling', ar: 'أولوية تحميل الحزم غير المتصلة أثناء السفر' },
    ],
  },
  {
    id: 'family',
    productId: 'com.aureliadigital.lumenark.pass.family',
    name: { en: 'Family Season Pass', ar: 'باقة العائلة للموسم' },
    priceLabel: { en: '$49.99', ar: '$49.99' },
    cadence: { en: 'per season · up to 6 devices', ar: 'للموسم · حتى 6 أجهزة' },
    badge: { en: 'Families', ar: 'للعائلات' },
    maxDevices: 6,
    features: [
      { en: 'Everything in Annual Pass for up to 6 family devices', ar: 'كل مزايا الباقة السنوية لحتى 6 أجهزة عائلية' },
      { en: 'Synced family meeting-point beacon kits offline', ar: 'بطاقات لقاء عائلية متزامنة تعمل دون اتصال' },
      { en: 'Full Zero-Tantrum Park & Stadium Quest suite', ar: 'مجموعة مهمات الملاهي والملاعب الهادئة بالكامل' },
      { en: 'Multi-child hero certificates & passport keepsake books', ar: 'شهادات أبطال ودفاتر ذكريات متعددة للأبناء' },
    ],
  },
]

export const FREE_ARENA_IDS: ArenaId[] = ['riyadh-desert-bowl', 'horizon-canopy-arena']
const PREVIEW_KEY = 'lumenark.pass.preview'

export function isArenaIncluded(arenaId: ArenaId, tier: PassTierId): boolean {
  if (tier !== 'free') return true
  return FREE_ARENA_IDS.includes(arenaId)
}

export function getPreviewTier(): PassTierId {
  const saved = prefGet(PREVIEW_KEY)
  if (saved === 'monthly' || saved === 'annual' || saved === 'family') return saved
  return 'free'
}

export function setPreviewTier(tier: PassTierId): void {
  prefSet(PREVIEW_KEY, tier)
}

export function restoreLocalPurchases(): { restored: boolean; tier: PassTierId } {
  const current = getPreviewTier()
  return { restored: current !== 'free', tier: current }
}
