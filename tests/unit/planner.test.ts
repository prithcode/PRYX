import { describe, expect, it } from 'vitest'
import * as act from '../../src/planner/actions'
import { dayOf, goalsOn, gridWeeks, nextTask, progressOn, workoutStats } from '../../src/planner/selectors'
import { emptyData, type PlannerData } from '../../src/planner/types'
import { DAY_PARTS, type DayPart } from '../../src/lib/dates'

const DAY = '2027-01-04'

const add = (data: PlannerData, title: string, time: string | null = null, section: DayPart = 'morning') =>
  act.addTask(data, DAY, { title, time, section })
const tasks = (data: PlannerData) => dayOf(data, DAY).tasks
const titles = (data: PlannerData, section?: DayPart) =>
  tasks(data).filter((t) => !section || t.section === section).map((t) => t.title)
const idOf = (data: PlannerData, title: string) => tasks(data).find((t) => t.title === title)!.id
const withWorkouts = (...keys: string[]) =>
  keys.reduce((data, key) => act.setWorkout(data, key, true), emptyData())

describe('tasks', () => {
  it('trims titles and ignores empty ones', () => {
    expect(titles(add(emptyData(), '  Read  '))).toEqual(['Read'])
    const data = emptyData()
    expect(add(data, '   ')).toBe(data)
  })

  it('puts timed tasks in the matching section, in time order', () => {
    let data = add(emptyData(), 'late', '11:00', 'evening')
    data = add(data, 'early', '07:00', 'evening')
    data = add(data, 'lunch', '12:00')
    expect(titles(data, 'morning')).toEqual(['early', 'late'])
    expect(titles(data, 'afternoon')).toEqual(['lunch'])
  })

  it('edits, and moves a task whose time changed', () => {
    let data = add(emptyData(), 'Call', '09:00')
    data = act.editTask(data, DAY, idOf(data, 'Call'), { title: 'Call Sam', time: '18:00', section: 'morning' })
    expect(tasks(data)[0]).toMatchObject({ title: 'Call Sam', time: '18:00', section: 'evening' })
    data = act.editTask(data, DAY, idOf(data, 'Call Sam'), { title: 'Call Sam', time: null, section: 'afternoon' })
    expect(tasks(data)[0]).toMatchObject({ time: null, section: 'afternoon' })
  })

  it('completes, uncompletes, deletes and restores in place', () => {
    let data = add(add(add(emptyData(), 'a'), 'b'), 'c')
    const b = tasks(data)[1]!
    data = act.toggleTask(data, DAY, b.id)
    expect(tasks(data)[1]!.done).toBe(true)
    data = act.toggleTask(data, DAY, b.id)
    expect(tasks(data)[1]!.done).toBe(false)
    data = act.deleteTask(data, DAY, b.id)
    expect(titles(data)).toEqual(['a', 'c'])
    data = act.restoreTask(data, DAY, b, 1)
    expect(titles(data)).toEqual(['a', 'b', 'c'])
    expect(act.restoreTask(data, DAY, b, 1)).toBe(data)
  })

  it('reorders inside and across sections', () => {
    let data = add(add(add(emptyData(), 'a'), 'b'), 'c', null, 'evening')
    data = act.moveTask(data, DAY, idOf(data, 'b'), 'morning', idOf(data, 'a'))
    expect(titles(data, 'morning')).toEqual(['b', 'a'])
    data = act.moveTask(data, DAY, idOf(data, 'b'), 'evening', idOf(data, 'c'))
    expect(titles(data, 'evening')).toEqual(['b', 'c'])
  })

  it('keeps a timed task in the section of its time', () => {
    const data = add(emptyData(), 'gym', '07:00')
    expect(act.moveTask(data, DAY, idOf(data, 'gym'), 'evening', null)).toBe(data)
  })

  it('steps through positions and sections with the keyboard', () => {
    let data = add(add(emptyData(), 'a'), 'b')
    data = add(data, 'x', null, 'afternoon')
    const a = idOf(data, 'a')
    const down = () => (data = act.stepTask(data, DAY, a, 'down', DAY_PARTS))
    const up = () => (data = act.stepTask(data, DAY, a, 'up', DAY_PARTS))
    down()
    expect(titles(data, 'morning')).toEqual(['b', 'a'])
    down()
    expect(titles(data, 'afternoon')).toEqual(['a', 'x'])
    up()
    expect(titles(data, 'morning')).toEqual(['b', 'a'])
    up()
    const top = data
    up()
    expect(data).toBe(top)
  })

  it('does not carry unfinished tasks to the next day', () => {
    const data = add(emptyData(), 'a')
    expect(dayOf(data, '2027-01-05').tasks).toEqual([])
    expect(titles(data)).toEqual(['a'])
  })

  it('finds the earliest incomplete task timed now or later', () => {
    let data = add(add(add(emptyData(), 'gym', '07:00'), 'dinner', '19:00'), 'call', '11:30')
    data = add(data, 'untimed')
    expect(nextTask(tasks(data), '08:00')?.title).toBe('call')
    expect(nextTask(tasks(data), '11:30')?.title).toBe('call')
    expect(nextTask(tasks(data), '11:31')?.title).toBe('dinner')
    data = act.toggleTask(data, DAY, idOf(data, 'call'))
    expect(nextTask(tasks(data), '08:00')?.title).toBe('dinner')
    expect(nextTask(tasks(data), '19:01')).toBeNull()
  })
})

describe('water', () => {
  it('adds, never goes below zero, and undoes only the last addition', () => {
    let data = emptyData()
    expect(act.removeWater(data, DAY)).toBe(data)
    expect(act.undoWater(data, DAY)).toBe(data)
    data = act.addWater(act.addWater(data, DAY), DAY)
    expect(dayOf(data, DAY).water.bottles).toBe(2)
    data = act.undoWater(data, DAY)
    expect(dayOf(data, DAY).water).toEqual({ bottles: 1, canUndo: false })
    expect(act.undoWater(data, DAY)).toBe(data)
    data = act.removeWater(act.addWater(data, DAY), DAY)
    expect(act.undoWater(data, DAY)).toBe(data)
  })
})

describe('progress', () => {
  it('has no value without activity', () => {
    expect(progressOn(emptyData(), DAY).overall).toBeNull()
  })

  it('averages the three parts equally', () => {
    let data = add(add(emptyData(), 'a'), 'b')
    expect(progressOn(data, DAY).overall).toBe(0)
    data = act.toggleTask(data, DAY, idOf(data, 'a'))
    for (let i = 0; i < 2; i++) data = act.addWater(data, DAY)
    data = act.setWorkout(data, DAY, true)
    expect(progressOn(data, DAY)).toEqual({ plans: 0.5, water: 0.25, workout: 1, overall: 1.75 / 3 })
  })

  it('leaves Plans out when there are no tasks', () => {
    expect(progressOn(act.setWorkout(emptyData(), DAY, true), DAY)).toMatchObject({
      plans: null,
      overall: 0.5,
    })
  })

  it('caps water at 100%', () => {
    let data = emptyData()
    for (let i = 0; i < 12; i++) data = act.addWater(data, DAY)
    expect(progressOn(data, DAY).water).toBe(1)
  })
})

describe('goals', () => {
  it('apply from the day they change and leave earlier days alone', () => {
    let data = act.addWater(emptyData(), '2027-01-03')
    const before = progressOn(data, '2027-01-03')
    data = act.setWaterGoal(data, DAY, 4)
    data = act.setWeeklyGoal(data, DAY, 6)
    expect(progressOn(data, '2027-01-03')).toEqual(before)
    expect(goalsOn(data, '2027-01-03')).toMatchObject({ waterBottles: 8, weeklyWorkouts: 4 })
    expect(goalsOn(data, '2027-06-01')).toMatchObject({ waterBottles: 4, weeklyWorkouts: 6, bottleMl: 500 })
    expect(data.goals).toHaveLength(1)
  })

  it('stay inside their limits', () => {
    expect(goalsOn(act.setWaterGoal(emptyData(), DAY, 0), DAY).waterBottles).toBe(1)
    expect(goalsOn(act.setWeeklyGoal(emptyData(), DAY, 9), DAY).weeklyWorkouts).toBe(7)
  })
})

describe('workouts', () => {
  it('does not break the streak while today is unlogged', () => {
    const data = withWorkouts('2027-01-01', '2027-01-02', '2027-01-03')
    expect(workoutStats(data, DAY)).toEqual({ current: 3, longest: 3, thisWeek: 0 })
    expect(workoutStats(data, '2027-01-05')).toEqual({ current: 0, longest: 3, thisWeek: 0 })
    expect(workoutStats(act.setWorkout(data, DAY, true), DAY)).toEqual({ current: 4, longest: 4, thisWeek: 1 })
  })

  it('counts streaks across Feb 29, New Year and daylight saving', () => {
    expect(workoutStats(withWorkouts('2028-02-28', '2028-02-29', '2028-03-01'), '2028-03-01').current).toBe(3)
    expect(workoutStats(withWorkouts('2027-02-28', '2027-03-01'), '2027-03-01').current).toBe(2)
    expect(workoutStats(withWorkouts('2026-12-31', '2027-01-01'), '2027-01-01').current).toBe(2)
    expect(workoutStats(withWorkouts('2027-03-13', '2027-03-14', '2027-03-15'), '2027-03-15').longest).toBe(3)
    expect(workoutStats(withWorkouts('2027-11-06', '2027-11-07', '2027-11-08'), '2027-11-08').longest).toBe(3)
  })

  it('undoes, and resets the week on Monday', () => {
    const data = withWorkouts('2027-01-09', '2027-01-10')
    expect(workoutStats(data, '2027-01-10').thisWeek).toBe(2)
    expect(workoutStats(data, '2027-01-11').thisWeek).toBe(0)
    expect(workoutStats(act.setWorkout(data, '2027-01-10', false), '2027-01-10').thisWeek).toBe(1)
  })

  it('builds the grid from Mondays, ending with this week', () => {
    const weeks = gridWeeks('2027-01-10', 53)
    expect(weeks).toHaveLength(53)
    expect(weeks.at(-1)).toBe('2027-01-04')
    expect(weeks[0]).toBe('2026-01-05')
  })
})
