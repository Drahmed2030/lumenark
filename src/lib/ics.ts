/** Minimal RFC 5545 iCalendar generator for the "Chapter 2" next-visit reminder. */

export interface IcsEvent {
  uid: string
  summary: string
  description: string
  location?: string
  start: Date // all-day event on this (UTC) date
  stamp?: Date
  alarmDaysBefore?: number
}

export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Folds a content line to max 75 octets, continuation lines begin with a single space. */
export function foldLine(line: string): string[] {
  const out: string[] = []
  const enc = new TextEncoder()
  let cur = ''
  let curBytes = 0
  let limit = 75
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (curBytes + n > limit) {
      out.push(cur)
      cur = ' '
      curBytes = 1
      limit = 75
    }
    cur += ch
    curBytes += n
  }
  out.push(cur)
  return out
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0')
export const icsDate = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`
export const icsDateTime = (d: Date) =>
  `${icsDate(d)}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`

export function addDays(d: Date, days: number): Date {
  const r = new Date(d.getTime())
  r.setUTCDate(r.getUTCDate() + days)
  return r
}

export function buildIcs(ev: IcsEvent): string {
  const end = addDays(ev.start, 1)
  const raw = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LUMENARK//Chapter 2 Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.uid}`,
    `DTSTAMP:${icsDateTime(ev.stamp ?? new Date())}`,
    `DTSTART;VALUE=DATE:${icsDate(ev.start)}`,
    `DTEND;VALUE=DATE:${icsDate(end)}`,
    `SUMMARY:${escapeText(ev.summary)}`,
    `DESCRIPTION:${escapeText(ev.description)}`,
    ...(ev.location ? [`LOCATION:${escapeText(ev.location)}`] : []),
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(ev.summary)}`,
    `TRIGGER:-P${ev.alarmDaysBefore ?? 1}D`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return raw.flatMap(foldLine).join('\r\n') + '\r\n'
}

export function chapterTwoIcs(opts: { venueName: string; hero: string; from: Date; lang: 'en' | 'ar'; nonce: string }): string {
  const { venueName, hero, from, lang, nonce } = opts
  const summary = lang === 'ar' ? `الفصل الثاني — ${venueName}` : `Chapter 2 — ${venueName}`
  const description =
    lang === 'ar'
      ? `${hero} في انتظارك! الفصل الثاني من مغامرتك يُفتح في زيارتك القادمة إلى ${venueName}.`
      : `${hero} is waiting! Chapter 2 of your quest unlocks on your next visit to ${venueName}.`
  return buildIcs({
    uid: `lumenark-${nonce}@lumenark.app`,
    summary,
    description,
    location: venueName,
    start: addDays(from, 14),
    stamp: from,
  })
}

export function downloadText(filename: string, mime: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
