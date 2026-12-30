import { emptyData, type PlannerData } from '../planner/types'
import { parseData } from './schema'

export type StorageHealth =
  /** Reading and writing normally. */
  | { kind: 'ok' }
  /** Damaged data was found, copied to backupKey, and replaced by what could be read. */
  | { kind: 'recovered'; backupKey: string }
  /** Nothing can be saved. Changes last only until the page closes. */
  | { kind: 'unavailable' }

export interface Loaded {
  data: PlannerData
  health: StorageHealth
}

/** The only way the app reaches saved data. Implement this to store it somewhere else. */
export interface PlannerStorage {
  load(): Loaded
  /** Returns false when the data could not be saved. */
  save(data: PlannerData): boolean
  /** Reports changes made elsewhere, such as another tab. */
  subscribe(listener: (loaded: Loaded) => void): () => void
}

export const DATA_KEY = 'pryx:data'
export const BACKUP_PREFIX = 'pryx:backup:'

export function createLocalStorage(getStore: () => Storage = () => window.localStorage): PlannerStorage {
  // Set when damaged data could not be copied. Saving would destroy the only version of it.
  let locked = false

  function save(data: PlannerData): boolean {
    if (locked) return false
    try {
      getStore().setItem(DATA_KEY, JSON.stringify(data))
      return true
    } catch {
      return false
    }
  }

  function load(): Loaded {
    locked = false
    let raw: string | null
    try {
      raw = getStore().getItem(DATA_KEY)
    } catch {
      return { data: emptyData(), health: { kind: 'unavailable' } }
    }
    if (raw === null) return { data: emptyData(), health: { kind: 'ok' } }

    const { data, intact } = parseData(raw)
    if (intact) return { data, health: { kind: 'ok' } }

    try {
      const store = getStore()
      let backupKey = `${BACKUP_PREFIX}${Date.now()}`
      while (store.getItem(backupKey) !== null) backupKey += '-1'
      store.setItem(backupKey, raw)
      save(data)
      return { data, health: { kind: 'recovered', backupKey } }
    } catch {
      locked = true
      return { data, health: { kind: 'unavailable' } }
    }
  }

  return {
    load,
    save,
    subscribe(listener) {
      const onStorage = (event: StorageEvent) => {
        // A null key means the whole store was cleared.
        if (event.key === DATA_KEY || event.key === null) listener(load())
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    },
  }
}
