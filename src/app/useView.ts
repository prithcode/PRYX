import { useSyncExternalStore } from 'react'
import { VIEWS, type View } from './views'

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

/** The view for the current hash. Unknown paths fall back to the first view. */
export function useView(): View {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return VIEWS.find((view) => view.path === hash) ?? VIEWS[0]
}
