import { addDays, startOfWeek, type DateKey } from '../lib/dates'
import { DEFAULT_GOALS, EMPTY_DAY, type Day, type Goals, type PlannerData, type Task } from './types'

export const dayOf = (data: PlannerData, key: DateKey): Day => data.days[key] ?? EMPTY_DAY

/** The goals in force on a date: the latest entry that starts on or before it. */
export function goalsOn(data: PlannerData, key: DateKey): Goals {
  return data.goals.findLast((g) => g.from <= key) ?? { ...DEFAULT_GOALS, from: key }
}

export interface Progress {
  /** Fractions from 0 to 1. Plans is null when the day has no tasks. */
  plans: number | null
  water: number
  workout: number
  /** Equal average of the parts that apply, or null when nothing has happened yet. */
  overall: number | null
}

export function progressOn(data: PlannerData, key: DateKey): Progress {
  const { tasks, water, workout } = dayOf(data, key)
  const plans = tasks.length ? tasks.filter((t) => t.done).length / tasks.length : null
  const waterPart = Math.min(1, water.bottles / goalsOn(data, key).waterBottles)
  const workoutPart = workout ? 1 : 0
  const parts = plans === null ? [waterPart, workoutPart] : [plans, waterPart, workoutPart]
  const active = tasks.length > 0 || water.bottles > 0 || workout
  return {
    plans,
    water: waterPart,
    workout: workoutPart,
    overall: active ? parts.reduce((sum, n) => sum + n, 0) / parts.length : null,
  }
}

/** The earliest incomplete task timed now or later. */
export function nextTask(tasks: Task[], time: string): (Task & { time: string }) | null {
  let next: (Task & { time: string }) | null = null
  for (const task of tasks) {
    if (task.done || task.time === null || task.time < time) continue
    if (!next || task.time < next.time) next = { ...task, time: task.time }
  }
  return next
}

export interface WorkoutStats {
  current: number
  longest: number
  thisWeek: number
}

export function workoutStats(data: PlannerData, today: DateKey): WorkoutStats {
  const logged = (key: DateKey) => dayOf(data, key).workout

  // Today only counts once it is logged. Until then the streak stands on yesterday.
  let current = 0
  for (let key = logged(today) ? today : addDays(today, -1); logged(key); key = addDays(key, -1)) {
    current++
  }

  let longest = 0
  let run = 0
  let previous = ''
  for (const key of Object.keys(data.days).filter((k) => k <= today && logged(k)).sort()) {
    run = previous && addDays(previous, 1) === key ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = key
  }

  const monday = startOfWeek(today)
  let thisWeek = 0
  for (let key = monday; key <= today; key = addDays(key, 1)) if (logged(key)) thisWeek++

  return { current, longest, thisWeek }
}

/** Mondays of the weeks in the activity grid, oldest first, ending with this week. */
export function gridWeeks(today: DateKey, count: number): DateKey[] {
  const monday = startOfWeek(today)
  return Array.from({ length: count }, (_, i) => addDays(monday, (i - count + 1) * 7))
}
