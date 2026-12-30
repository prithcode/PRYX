import { describe, expect, it } from 'vitest'
import { addTask, addWater, setWaterGoal, setWorkout } from '../../src/planner/actions'
import { emptyData } from '../../src/planner/types'
import { BACKUP_PREFIX, createLocalStorage, DATA_KEY } from '../../src/storage/storage'

function fakeStore(initial?: string, writable = true) {
  const map = new Map<string, string>(initial === undefined ? [] : [[DATA_KEY, initial]])
  const store = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (!writable) throw new DOMException('full', 'QuotaExceededError')
      map.set(key, value)
    },
  } as Storage
  const backups = () => [...map].filter(([key]) => key.startsWith(BACKUP_PREFIX)).map(([, v]) => v)
  return { map, backups, storage: createLocalStorage(() => store) }
}

function sample() {
  let data = addTask(emptyData(), '2027-01-04', { title: 'Gym', time: '07:00', section: 'morning' })
  data = setWorkout(addWater(data, '2027-01-04'), '2028-02-29', true)
  return setWaterGoal(data, '2027-01-04', 6)
}

describe('storage', () => {
  it('starts empty and round-trips', () => {
    const { storage, backups } = fakeStore()
    expect(storage.load()).toEqual({ data: emptyData(), health: { kind: 'ok' } })
    const data = sample()
    expect(storage.save(data)).toBe(true)
    expect(storage.load()).toEqual({ data, health: { kind: 'ok' } })
    expect(backups()).toEqual([])
  })

  it.each(['{oops', 'null', '[]', '"text"', '{}', '{"version":99,"days":{},"goals":[]}'])(
    'backs up and resets unreadable data: %s',
    (raw) => {
      const { storage, backups } = fakeStore(raw)
      const loaded = storage.load()
      expect(loaded.data).toEqual(emptyData())
      expect(loaded.health.kind).toBe('recovered')
      expect(backups()).toEqual([raw])
      expect(storage.load().health.kind).toBe('ok')
      expect(backups()).toHaveLength(1)
    },
  )

  it('keeps the valid records when only some are damaged', () => {
    const good = sample()
    const raw = JSON.stringify({
      ...good,
      goals: [...good.goals, { from: 'soon' }],
      days: { ...good.days, '2027-02-30': good.days['2027-01-04'], '2027-01-05': { tasks: [null], water: 3 } },
    })
    const { storage, backups } = fakeStore(raw)
    const { data } = storage.load()
    expect(data.days['2027-01-04']).toEqual(good.days['2027-01-04'])
    expect(data.goals).toEqual(good.goals)
    expect(data.days['2027-02-30']).toBeUndefined()
    expect(data.days['2027-01-05']).toEqual({ tasks: [], water: { bottles: 0, canUndo: false }, workout: false })
    expect(backups()).toEqual([raw])
  })

  it('never overwrites damaged data that it could not back up', () => {
    const { storage, map } = fakeStore('{oops', false)
    expect(storage.load().health.kind).toBe('unavailable')
    expect(storage.save(emptyData())).toBe(false)
    expect(map.get(DATA_KEY)).toBe('{oops')
  })

  it('survives blocked storage', () => {
    const storage = createLocalStorage(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    expect(storage.load()).toEqual({ data: emptyData(), health: { kind: 'unavailable' } })
    expect(storage.save(emptyData())).toBe(false)
  })
})
