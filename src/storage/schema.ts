import { dayPartOf, DAY_PARTS, isDateKey, isTimeKey, type DayPart } from '../lib/dates'
import {
  emptyData,
  LIMITS,
  type Day,
  type Goals,
  type PlannerData,
  type Task,
} from '../planner/types'

export const SCHEMA_VERSION = 1

/** migrations[n] turns version n into version n + 1. Version 1 is the first, so there are none yet. */
const migrations: Record<number, (old: Json) => Json> = {}

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isIntBetween = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max

export interface Parsed {
  data: PlannerData
  /** False when anything had to be dropped, so the original must be kept. */
  intact: boolean
}

/** Reads stored text. Valid records survive even when others are damaged. Never throws. */
export function parseData(raw: string): Parsed {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { data: emptyData(), intact: false }
  }
  if (!isObject(value)) return { data: emptyData(), intact: false }

  while (typeof value.version === 'number' && value.version < SCHEMA_VERSION) {
    const migrate = migrations[value.version]
    if (!migrate) break
    value = migrate(value as Json)
    if (!isObject(value)) return { data: emptyData(), intact: false }
  }
  if (value.version !== SCHEMA_VERSION) return { data: emptyData(), intact: false }

  let intact = true
  const bad = () => {
    intact = false
    return null
  }

  const readTask = (item: unknown): Task | null => {
    if (!isObject(item)) return bad()
    const { id, title, time, section, done } = item
    if (typeof id !== 'string' || !id || typeof title !== 'string' || !title.trim()) return bad()
    if (typeof done !== 'boolean') return bad()
    if (time !== null && !(typeof time === 'string' && isTimeKey(time))) return bad()
    if (!DAY_PARTS.includes(section as DayPart)) return bad()
    return { id, title, time, section: time ? dayPartOf(time) : (section as DayPart), done }
  }

  const readDay = (item: unknown): Day | null => {
    if (!isObject(item)) return bad()
    const tasks: Task[] = []
    if (Array.isArray(item.tasks)) {
      for (const entry of item.tasks) {
        const task = readTask(entry)
        if (task && tasks.some((t) => t.id === task.id)) bad()
        else if (task) tasks.push(task)
      }
    } else bad()

    const water = { bottles: 0, canUndo: false }
    if (isObject(item.water) && isIntBetween(item.water.bottles, 0, Number.MAX_SAFE_INTEGER)) {
      water.bottles = item.water.bottles
      water.canUndo = item.water.canUndo === true && water.bottles > 0
    } else bad()

    if (typeof item.workout !== 'boolean') bad()
    return { tasks, water, workout: item.workout === true }
  }

  const readGoals = (item: unknown): Goals | null => {
    if (!isObject(item) || typeof item.from !== 'string' || !isDateKey(item.from)) return bad()
    const { from, waterBottles, bottleMl, weeklyWorkouts } = item
    if (!isIntBetween(waterBottles, LIMITS.waterGoal.min, LIMITS.waterGoal.max)) return bad()
    if (!isIntBetween(weeklyWorkouts, LIMITS.weeklyGoal.min, LIMITS.weeklyGoal.max)) return bad()
    if (!isIntBetween(bottleMl, 1, 10_000)) return bad()
    return { from, waterBottles, bottleMl, weeklyWorkouts }
  }

  const data = emptyData()
  if (isObject(value.days)) {
    for (const [key, item] of Object.entries(value.days)) {
      const day = isDateKey(key) ? readDay(item) : bad()
      if (day) data.days[key] = day
    }
  } else bad()
  if (Array.isArray(value.goals)) {
    data.goals = value.goals
      .map(readGoals)
      .filter((g) => g !== null)
      .sort((a, b) => (a.from < b.from ? -1 : 1))
  } else bad()

  return { data, intact }
}
