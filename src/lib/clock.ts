import { useSyncExternalStore } from 'react'
import { toDateKey, toTimeKey, type DateKey } from './dates'

export interface Now {
  dateKey: DateKey
  time: string
}

const read = (): Now => {
  const date = new Date()
  return { dateKey: toDateKey(date), time: toTimeKey(date) }
}

let current = read()
const listeners = new Set<() => void>()

function check() {
  const next = read()
  if (next.dateKey === current.dateKey && next.time === current.time) return
  current = next
  listeners.forEach((listener) => listener())
}

let timer: number | undefined

function start() {
  // Reading the clock every second, instead of sleeping until midnight, keeps
  // this right after sleep, a manual clock change or a time zone change.
  timer = window.setInterval(check, 1000)
  window.addEventListener('focus', check)
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', check)
  check()
}

function stop() {
  window.clearInterval(timer)
  window.removeEventListener('focus', check)
  window.removeEventListener('pageshow', check)
  document.removeEventListener('visibilitychange', check)
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) start()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) stop()
  }
}

/** The local date and minute. Re-renders only when one of them changes. */
export function useNow(): Now {
  return useSyncExternalStore(subscribe, () => current)
}
