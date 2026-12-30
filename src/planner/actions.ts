import { dayPartOf, type DateKey, type DayPart } from '../lib/dates'
import { goalsOn, dayOf } from './selectors'
import { LIMITS, type Day, type Goals, type PlannerData, type Task } from './types'

/** Pure updates. Each returns new data, or the same reference when nothing changes. */

function updateDay(data: PlannerData, key: DateKey, change: (day: Day) => Day): PlannerData {
  const day = dayOf(data, key)
  const next = change(day)
  return next === day ? data : { ...data, days: { ...data.days, [key]: next } }
}

export interface TaskInput {
  title: string
  time: string | null
  /** Used only when there is no time. */
  section: DayPart
}

const cleanTitle = (title: string) => title.trim().slice(0, LIMITS.title)
const sectionFor = (input: TaskInput) => (input.time ? dayPartOf(input.time) : input.section)

/** Timed tasks land before the first later one in their section. Others go last. */
function insertInOrder(tasks: Task[], task: Task): Task[] {
  const { time } = task
  const index = time
    ? tasks.findIndex((t) => t.section === task.section && t.time !== null && t.time > time)
    : -1
  return index === -1 ? [...tasks, task] : tasks.toSpliced(index, 0, task)
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function addTask(data: PlannerData, key: DateKey, input: TaskInput): PlannerData {
  const title = cleanTitle(input.title)
  if (!title) return data
  const task = { id: newId(), title, time: input.time, section: sectionFor(input), done: false }
  return updateDay(data, key, (day) => ({ ...day, tasks: insertInOrder(day.tasks, task) }))
}

export function editTask(data: PlannerData, key: DateKey, id: string, input: TaskInput): PlannerData {
  const title = cleanTitle(input.title)
  return updateDay(data, key, (day) => {
    const old = day.tasks.find((t) => t.id === id)
    if (!old || !title) return day
    const task = { ...old, title, time: input.time, section: sectionFor(input) }
    if (task.time === old.time && task.section === old.section) {
      return { ...day, tasks: day.tasks.map((t) => (t.id === id ? task : t)) }
    }
    return { ...day, tasks: insertInOrder(day.tasks.filter((t) => t.id !== id), task) }
  })
}

export function toggleTask(data: PlannerData, key: DateKey, id: string): PlannerData {
  return updateDay(data, key, (day) => ({
    ...day,
    tasks: day.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
  }))
}

export function deleteTask(data: PlannerData, key: DateKey, id: string): PlannerData {
  return updateDay(data, key, (day) => ({ ...day, tasks: day.tasks.filter((t) => t.id !== id) }))
}

/** Puts a deleted task back where it was. */
export function restoreTask(data: PlannerData, key: DateKey, task: Task, index: number): PlannerData {
  return updateDay(data, key, (day) =>
    day.tasks.some((t) => t.id === task.id)
      ? day
      : { ...day, tasks: day.tasks.toSpliced(index, 0, task) },
  )
}

/** A timed task belongs to the section its time falls in, so it can only move inside it. */
export const canMoveTo = (task: Task, section: DayPart) =>
  task.time === null || task.section === section

/** Moves a task before another one, or to the end of the section when beforeId is null. */
export function moveTask(
  data: PlannerData,
  key: DateKey,
  id: string,
  section: DayPart,
  beforeId: string | null,
): PlannerData {
  return updateDay(data, key, (day) => {
    const task = day.tasks.find((t) => t.id === id)
    if (!task || beforeId === id || !canMoveTo(task, section)) return day
    const rest = day.tasks.filter((t) => t.id !== id)
    const index = beforeId === null ? rest.length : rest.findIndex((t) => t.id === beforeId)
    return index === -1 ? day : { ...day, tasks: rest.toSpliced(index, 0, { ...task, section }) }
  })
}

/** One keyboard step. Tasks without a time continue into the neighbouring section. */
export function stepTask(
  data: PlannerData,
  key: DateKey,
  id: string,
  direction: 'up' | 'down',
  sections: readonly DayPart[],
): PlannerData {
  const { tasks } = dayOf(data, key)
  const task = tasks.find((t) => t.id === id)
  if (!task) return data
  const peers = tasks.filter((t) => t.section === task.section)
  const at = peers.indexOf(task)
  if (direction === 'up' && at > 0) {
    return moveTask(data, key, id, task.section, peers[at - 1]!.id)
  }
  if (direction === 'down' && at < peers.length - 1) {
    return moveTask(data, key, id, task.section, peers[at + 2]?.id ?? null)
  }
  const next = sections[sections.indexOf(task.section) + (direction === 'up' ? -1 : 1)]
  if (!next) return data
  const firstThere = tasks.find((t) => t.section === next)?.id ?? null
  return moveTask(data, key, id, next, direction === 'up' ? null : firstThere)
}

export function addWater(data: PlannerData, key: DateKey): PlannerData {
  return updateDay(data, key, (day) => ({
    ...day,
    water: { bottles: day.water.bottles + 1, canUndo: true },
  }))
}

export function removeWater(data: PlannerData, key: DateKey): PlannerData {
  return updateDay(data, key, (day) =>
    day.water.bottles === 0
      ? day
      : { ...day, water: { bottles: day.water.bottles - 1, canUndo: false } },
  )
}

export function undoWater(data: PlannerData, key: DateKey): PlannerData {
  return dayOf(data, key).water.canUndo ? removeWater(data, key) : data
}

export function setWorkout(data: PlannerData, key: DateKey, workout: boolean): PlannerData {
  return updateDay(data, key, (day) => (day.workout === workout ? day : { ...day, workout }))
}

function changeGoals(data: PlannerData, key: DateKey, change: Partial<Goals>): PlannerData {
  const next: Goals = { ...goalsOn(data, key), ...change, from: key }
  const goals = [...data.goals.filter((g) => g.from !== key), next]
  return { ...data, goals: goals.sort((a, b) => (a.from < b.from ? -1 : 1)) }
}

const clamp = (n: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, Math.round(n)))

export function setWaterGoal(data: PlannerData, key: DateKey, bottles: number): PlannerData {
  return changeGoals(data, key, { waterBottles: clamp(bottles, LIMITS.waterGoal) })
}

export function setWeeklyGoal(data: PlannerData, key: DateKey, workouts: number): PlannerData {
  return changeGoals(data, key, { weeklyWorkouts: clamp(workouts, LIMITS.weeklyGoal) })
}
