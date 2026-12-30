import { percent, Ring } from '../components/Ring'
import { useNow } from '../lib/clock'
import { dayOfYear, dayPartOf, daysInYear, formatDate, formatTime, fromDateKey } from '../lib/dates'
import { dayOf, nextTask, progressOn } from '../planner/selectors'
import { usePlanner } from '../planner/store'
import styles from './Hero.module.css'

export function Hero() {
  const { dateKey, time } = useNow()
  const { data } = usePlanner()
  const { tasks } = dayOf(data, dateKey)
  const { overall } = progressOn(data, dateKey)
  const next = nextTask(tasks, time)

  const year = fromDateKey(dateKey).getFullYear()
  const day = dayOfYear(dateKey)
  const days = daysInYear(year)
  const yearDone = percent(day / days)

  return (
    <section className={styles.hero} aria-label="Overview">
      <div className={styles.top}>
        <div>
          <p className={styles.when}>
            {formatDate(dateKey, { weekday: 'long' })}
            <time dateTime={time}>{formatTime(time)}</time>
          </p>
          <p className={styles.date}>
            {formatDate(dateKey, { month: 'short' })} <span>{fromDateKey(dateKey).getDate()}</span>
          </p>
        </div>
        <Ring label="Today's completion" value={overall} className={styles.ring}>
          {overall === null ? (
            <span className={styles.ringEmpty}>
              Nothing
              <br />
              yet
            </span>
          ) : (
            <>
              <span className={styles.ringValue}>
                {percent(overall)}
                <small>%</small>
              </span>
              <span className={styles.ringLabel}>today</span>
            </>
          )}
        </Ring>
      </div>

      <div className={styles.greeting}>
        <p className={styles.hello}>Good {dayPartOf(time)}.</p>
        <p className={styles.next}>
          {next ? (
            <>
              Next up: <strong>{next.title}</strong> at {formatTime(next.time)}
            </>
          ) : overall === null ? (
            'A clear day. Add a task, a bottle or a workout to begin.'
          ) : (
            'Nothing else is timed for today.'
          )}
        </p>
      </div>

      <div>
        <p className={styles.year}>
          <span>
            Day {day} of {days}
          </span>
          <span>
            {yearDone}% of {year}
          </span>
        </p>
        <div
          className={styles.bar}
          role="progressbar"
          aria-label={`Progress through ${year}`}
          aria-valuemin={0}
          aria-valuemax={days}
          aria-valuenow={day}
          aria-valuetext={`Day ${day} of ${days}`}
        >
          <span style={{ width: `${(day / days) * 100}%` }} />
        </div>
      </div>
    </section>
  )
}
