/** Local-only persistence: IndexedDB first, transparent localStorage fallback. Nothing leaves the device. */

const DB = 'lumenark'
const STORE = 'kv'
const PREFIX = 'lumenark:'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const r = fn(tx.objectStore(STORE))
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
  } finally {
    db.close()
  }
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  try {
    const v = await idb<T | undefined>('readonly', (s) => s.get(key))
    if (v !== undefined) return v
  } catch {
    /* fall through to localStorage */
  }
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? undefined : (JSON.parse(raw) as T)
  } catch {
    return undefined
  }
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  try {
    await idb('readwrite', (s) => s.put(value, key))
    try { localStorage.removeItem(PREFIX + key) } catch { /* ignore */ }
    return
  } catch {
    /* fall back */
  }
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage full / blocked: stay silent, app keeps working in memory */
  }
}

export async function kvDel(key: string): Promise<void> {
  try { await idb('readwrite', (s) => s.delete(key)) } catch { /* ignore */ }
  try { localStorage.removeItem(PREFIX + key) } catch { /* ignore */ }
}

/** Synchronous tiny prefs (theme, language, mute). */
export function prefGet(key: string): string | null {
  try { return localStorage.getItem(PREFIX + 'pref:' + key) } catch { return null }
}
export function prefSet(key: string, value: string): void {
  try { localStorage.setItem(PREFIX + 'pref:' + key, value) } catch { /* ignore */ }
}
