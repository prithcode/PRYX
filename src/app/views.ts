import { Sun, type LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import { TodayView } from './TodayView'

export interface View {
  path: string
  label: string
  icon: LucideIcon
  Component: ComponentType
}

/** Navigation and routing both read this list. A new view needs one entry here. */
export const VIEWS: readonly [View, ...View[]] = [
  { path: '#/', label: 'Today', icon: Sun, Component: TodayView },
]
