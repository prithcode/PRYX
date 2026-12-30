import { CircleGauge } from 'lucide-react'
import { Card } from '../components/Card'
import { percent, Ring } from '../components/Ring'
import { useNow } from '../lib/clock'
import { dayOf, goalsOn, progressOn } from '../planner/selectors'
import { usePlanner } from '../planner/store'
import styles from './DaySoFar.module.css'

export function DaySoFar() {
  const { dateKey } = useNow()
  const { data } = usePlanner()
  const { tasks, water, workout } = dayOf(data, dateKey)
  const progress = progressOn(data, dateKey)

  const rings = [
    {
      name: 'Plans',
      value: progress.plans,
      detail: tasks.length ? `${tasks.filter((t) => t.done).length} of ${tasks.length}` : 'No tasks',
    },
    {
      name: 'Water',
      value: progress.water,
      detail: `${water.bottles} of ${goalsOn(data, dateKey).waterBottles}`,
    },
    { name: 'Workout', value: progress.workout, detail: workout ? 'Logged' : 'Not yet' },
  ]

  return (
    <Card title="The Day So Far" icon={CircleGauge} className={styles.card}>
      <ul className={styles.rings}>
        {rings.map(({ name, value, detail }) => (
          <li key={name}>
            <Ring label={name} value={value} stroke={10} className={styles.ring}>
              <span className={styles.value}>{value === null ? '–' : `${percent(value)}%`}</span>
            </Ring>
            <div>
              <p className={styles.name}>{name}</p>
              <p className={styles.detail}>{detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
