import type { CertPayload } from './crypto'

export const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

export function formatDate(iso: string, lang: 'en' | 'ar'): string {
  const d = new Date(iso + 'T00:00:00Z')
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(d)
}

const star = (cx: number, cy: number, r: number, on: boolean) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 === 0 ? r : r * 0.45
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return `<polygon points="${pts}" fill="${on ? '#E2B866' : 'none'}" stroke="#E2B866" stroke-opacity="${on ? 1 : 0.4}" stroke-width="3"/>`
}

/** Crisp 1080×1350 shareable Hero Card, with the subtle Powered-by mark. Photo (data URL) is embedded locally only. */
export function heroCardSvg(p: CertPayload, sealId: string, lang: 'en' | 'ar', photo?: string): string {
  const rtl = lang === 'ar'
  const serif = rtl ? "'Amiri', serif" : "'Cinzel', 'Cormorant Garamond', serif"
  const sans = rtl ? "'IBM Plex Sans Arabic', sans-serif" : "'IBM Plex Sans', sans-serif"
  const L = rtl
    ? { title: 'بطل اليوم', done: 'اكتملت المغامرة!', next: 'الفصل الثاني يُفتح في زيارتك القادمة.', seals: 'أختام الشجاعة', pw: 'بدعم من LUMENARK' }
    : { title: 'HERO OF THE DAY', done: 'Quest Complete!', next: 'Chapter 2 unlocks on your next visit.', seals: 'Courage Seals', pw: 'Powered by LUMENARK' }
  const venue = rtl ? p.venue.ar : p.venue.en
  const n = Math.min(p.total, 9)
  const gap = 96
  const startX = 540 - ((n - 1) * gap) / 2
  const stars = Array.from({ length: n }, (_, i) => star(startX + i * gap, 1010, 36, i < p.seals)).join('')
  const dir = rtl ? 'rtl' : 'ltr'
  const photoEl = photo
    ? `<clipPath id="pc"><circle cx="540" cy="400" r="150"/></clipPath><image href="${escapeXml(photo)}" x="390" y="250" width="300" height="300" preserveAspectRatio="xMidYMid slice" clip-path="url(#pc)"/><circle cx="540" cy="400" r="150" fill="none" stroke="#E2B866" stroke-width="6"/>`
    : `<circle cx="540" cy="400" r="150" fill="#131A2C" stroke="#E2B866" stroke-width="6"/><path d="M450 480V400a90 90 0 0 1 180 0v80" fill="none" stroke="#E2B866" stroke-width="12" stroke-linecap="round"/><path d="M540 340l16 50 50 16-50 16-16 50-16-50-50-16 50-16z" fill="#F5D68E"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" direction="${dir}">
<defs><radialGradient id="g" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#1B2542"/><stop offset="1" stop-color="#0B0F1A"/></radialGradient></defs>
<rect width="1080" height="1350" fill="url(#g)"/>
<rect x="36" y="36" width="1008" height="1278" rx="28" fill="none" stroke="#E2B866" stroke-opacity=".7" stroke-width="3"/>
<rect x="56" y="56" width="968" height="1238" rx="18" fill="none" stroke="#E2B866" stroke-opacity=".25" stroke-width="2"/>
<text x="540" y="140" text-anchor="middle" font-family="${serif}" font-size="34" letter-spacing="${rtl ? 0 : 8}" fill="#E2B866">${escapeXml(L.title)}</text>
${photoEl}
<text x="540" y="680" text-anchor="middle" font-family="${serif}" font-size="84" fill="#F8F5EE">${escapeXml(p.hero)}</text>
<text x="540" y="760" text-anchor="middle" font-family="${sans}" font-size="34" fill="#F5D68E">${escapeXml(L.done)}</text>
<text x="540" y="830" text-anchor="middle" font-family="${sans}" font-size="32" fill="#F8F5EE" fill-opacity=".85">${escapeXml(venue)}</text>
<text x="540" y="880" text-anchor="middle" font-family="${sans}" font-size="28" fill="#F8F5EE" fill-opacity=".6">${escapeXml(formatDate(p.date, lang))}</text>
<text x="540" y="950" text-anchor="middle" font-family="${sans}" font-size="26" fill="#E2B866">${escapeXml(L.seals)} · ${p.seals}/${p.total}</text>
${stars}
<text x="540" y="1110" text-anchor="middle" font-family="${sans}" font-size="30" fill="#F8F5EE" fill-opacity=".9">${escapeXml(L.next)}</text>
<text x="540" y="1190" text-anchor="middle" font-family="monospace" font-size="24" fill="#E2B866" fill-opacity=".8">${escapeXml(sealId)}</text>
<text x="540" y="1262" text-anchor="middle" font-family="${sans}" font-size="22" letter-spacing="${rtl ? 0 : 4}" fill="#F8F5EE" fill-opacity=".5">${escapeXml(L.pw)}</text>
</svg>`
}

export async function svgToPngBlob(svg: string, w = 1080, h = 1350): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise<void>((res, rej) => {
      img.onload = () => res()
      img.onerror = () => rej(new Error('svg-load'))
      img.src = url
    })
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0, w, h)
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Downscale a user photo to a small JPEG data URL, entirely in-browser. */
export async function photoToDataUrl(file: File, max = 640): Promise<string> {
  const bmpUrl = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((res, rej) => {
      img.onload = () => res()
      img.onerror = () => rej(new Error('img'))
      img.src = bmpUrl
    })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k)
    c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(bmpUrl)
  }
}
