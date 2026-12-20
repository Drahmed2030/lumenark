import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { en, type DictKey } from './en'
import { ar } from './ar'
import { prefGet, prefSet } from '../lib/storage'

export type Lang = 'en' | 'ar'
export const dictionaries: Record<Lang, Record<DictKey, string>> = { en, ar }
export type { DictKey }

export function translate(lang: Lang, key: DictKey, vars?: Record<string, string | number>): string {
  let s = dictionaries[lang][key] ?? dictionaries.en[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
  return s
}

interface I18n {
  lang: Lang
  dir: 'rtl' | 'ltr'
  setLang: (l: Lang) => void
  toggle: () => void
  t: (key: DictKey, vars?: Record<string, string | number>) => string
  /** pick bilingual text */
  tx: (b: { en: string; ar: string }) => string
}

const Ctx = createContext<I18n | null>(null)

function initialLang(): Lang {
  const saved = prefGet('lang')
  if (saved === 'ar' || saved === 'en') return saved
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    prefSet('lang', lang)
  }, [lang, dir])

  const setLang = useCallback((l: Lang) => setLangState(l), [])
  const value = useMemo<I18n>(
    () => ({
      lang, dir, setLang,
      toggle: () => setLangState((l) => (l === 'en' ? 'ar' : 'en')),
      t: (k, v) => translate(lang, k, v),
      tx: (b) => b[lang] || b.en,
    }),
    [lang, dir, setLang],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n(): I18n {
  const c = useContext(Ctx)
  if (!c) throw new Error('useI18n outside provider')
  return c
}

/** Directional isolation: numbers, dates and codes never flip inside RTL text. */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return <bdi dir="ltr" className={className} style={{ unicodeBidi: 'isolate' }}>{children}</bdi>
}
