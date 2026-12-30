import { createContext, useContext, useSyncExternalStore } from 'react'
import type { PlannerStorage, StorageHealth } from '../storage/storage'
import type { PlannerData } from './types'

export interface PlannerState {
  data: PlannerData
  health: StorageHealth
}

export function createPlannerStore(storage: PlannerStorage) {
  let state: PlannerState = storage.load()
  const listeners = new Set<() => void>()

  const set = (next: PlannerState) => {
    state = next
    listeners.forEach((listener) => listener())
  }

  storage.subscribe(set)

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    update(change: (data: PlannerData) => PlannerData) {
      const data = change(state.data)
      if (data === state.data) return
      const saved = storage.save(data)
      const health: StorageHealth = !saved
        ? { kind: 'unavailable' }
        : state.health.kind === 'unavailable'
          ? { kind: 'ok' }
          : state.health
      set({ data, health })
    },
    dismissNotice() {
      if (state.health.kind === 'recovered') set({ ...state, health: { kind: 'ok' } })
    },
  }
}

export type PlannerStore = ReturnType<typeof createPlannerStore>

export const PlannerContext = createContext<PlannerStore | null>(null)

export function usePlanner() {
  const store = useContext(PlannerContext)
  if (!store) throw new Error('usePlanner needs a PlannerContext provider')
  const { data, health } = useSyncExternalStore(store.subscribe, store.getState)
  return { data, health, update: store.update, dismissNotice: store.dismissNotice }
}
