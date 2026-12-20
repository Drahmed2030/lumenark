import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { DEMO_VENUE } from './data/demoVenue'
import type { Venue } from './data/types'
import { loadActiveVenue, saveActiveVenue, venueFromHash } from './lib/venue'

interface VenueCtx { venue: Venue; ready: boolean; setVenue: (v: Venue) => void }
const Ctx = createContext<VenueCtx | null>(null)

/** Active venue = a venue link in the URL hash (#v=…), else the locally saved one, else the demo venue. */
export function VenueProvider({ children }: { children: ReactNode }) {
  const [venue, setVenueState] = useState<Venue>(DEMO_VENUE)
  const [ready, setReady] = useState(false)
  const { hash } = useLocation()

  useEffect(() => {
    let alive = true
    const fromHash = venueFromHash(hash)
    if (fromHash) {
      setVenueState(fromHash)
      setReady(true)
      void saveActiveVenue(fromHash)
      return
    }
    void loadActiveVenue().then((v) => {
      if (!alive) return
      setVenueState((cur) => (cur.id === v.id && JSON.stringify(cur) === JSON.stringify(v) ? cur : v))
      setReady(true)
    })
    return () => { alive = false }
  }, [hash])

  const setVenue = useCallback((v: Venue) => {
    setVenueState(v)
    void saveActiveVenue(v)
  }, [])

  return <Ctx.Provider value={{ venue, ready, setVenue }}>{children}</Ctx.Provider>
}

export function useVenue(): VenueCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useVenue outside provider')
  return c
}
