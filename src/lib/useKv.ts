import { useCallback, useEffect, useRef, useState } from 'react'
import { kvDel, kvGet, kvSet } from './storage'

/** Persisted state backed by IndexedDB (localStorage fallback). `loaded` flips true after first read. */
export function useKv<T>(key: string): [T | null, (v: T | null) => void, boolean] {
  const [val, setVal] = useState<T | null>(null)
  const [loaded, setLoaded] = useState(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    void kvGet<T>(key).then((v) => {
      if (!alive.current) return
      setVal(v ?? null)
      setLoaded(true)
    })
    return () => { alive.current = false }
  }, [key])
  const set = useCallback((v: T | null) => {
    setVal(v)
    void (v === null ? kvDel(key) : kvSet(key, v))
  }, [key])
  return [val, set, loaded]
}
