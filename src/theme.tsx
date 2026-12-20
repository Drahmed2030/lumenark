import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { prefGet, prefSet } from './lib/storage'

export type Theme = 'midnight' | 'daylight'
const Ctx = createContext<{ theme: Theme; setTheme: (t: Theme) => void; toggle: () => void } | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => (prefGet('theme') === 'daylight' ? 'daylight' : 'midnight'))
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    prefSet('theme', theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'midnight' ? '#0B0F1A' : '#FAF7F0')
  }, [theme])
  return <Ctx.Provider value={{ theme, setTheme, toggle: () => setTheme((t) => (t === 'midnight' ? 'daylight' : 'midnight')) }}>{children}</Ctx.Provider>
}

export function useTheme() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useTheme outside provider')
  return c
}
