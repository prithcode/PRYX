import type { DateKey, DayPart } from '../lib/dates'

export interface Task {
  id: string
  title: string
  /** HH:MM, or null for a task without a time. */
  time: string | null
  /** Always matches the time when there is one. */
  section: DayPart
  done: boolean
}

export interface Water {
  bottles: number
  /** True while the last change was an addition, so it can be undone once. */
  canUndo: boolean
}

export interface Day {
  /** Array order is display order inside each section. */
  tasks: Task[]
  water: Water
  workout: boolean
}

/** Goals apply from a date onward, so a change never touches earlier days. */
export interface Goals {
  from: DateKey
  waterBottles: number
  bottleMl: number
  weeklyWorkouts: number
}

export interface PlannerData {
  version: 1
  /** Sorted by date. */
  goals: Goals[]
  days: Record<DateKey, Day>
}

export const LIMITS = {
  title: 200,
  waterGoal: { min: 1, max: 20 },
  weeklyGoal: { min: 1, max: 7 },
} as const

export const DEFAULT_GOALS: Omit<Goals, 'from'> = {
  waterBottles: 8,
  bottleMl: 500,
  weeklyWorkouts: 4,
}

export const EMPTY_DAY: Day = {
  tasks: [],
  water: { bottles: 0, canUndo: false },
  workout: false,
}

export const emptyData = (): PlannerData => ({ version: 1, goals: [], days: {} })
