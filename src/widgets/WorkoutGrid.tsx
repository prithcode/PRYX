import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, formatDate, formatLongDate, fromDateKey, type DateKey } from '../lib/dates'
import { gridWeeks } from '../planner/selectors'
import type { PlannerData } from '../planner/types'
import styles from './WorkoutGrid.module.css'

const WEEKS = 53
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }

interface Props {
  days: PlannerData['days']
  today: DateKey
}

export const WorkoutGrid = memo(function WorkoutGrid({ days, today }: Props) {
  const weeks = gridWeeks(today, WEEKS)
  const first = weeks[0]!
  const root = useRef<HTMLDivElement>(null)
  /** The day under the pointer or keyboard focus. */
  const [active, setActive] = useState<DateKey | null>(null)
  /** The day last clicked. Its label stays open. */
  const [pinned, setPinned] = useState<DateKey | null>(null)
  /** The one cell that Tab reaches. Arrow keys move it. */
  const [cursor, setCursor] = useState(today)

  useEffect(() => {
    setCursor(today)
    setActive(null)
    setPinned(null)
  }, [today])

  const isLogged = (key: DateKey) => days[key]?.workout === true
  const statusOf = (key: DateKey) =>
    isLogged(key) ? 'Workout done' : key === today ? 'Not logged yet' : 'No workout'

  const moveTo = (key: DateKey) => {
    const target = key < first ? first : key > today ? today : key
    setCursor(target)
    root.current?.querySelector<HTMLElement>(`[data-day="${target}"]`)?.focus()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      setActive(null)
      setPinned(null)
      return
    }
    const step = STEP[event.key]
    const target = step ? addDays(cursor, step) : { Home: first, End: today }[event.key]
    if (!target) return
    event.preventDefault()
    // Moving sideways off the grid should stop, not jump to another weekday.
    if (Math.abs(step ?? 0) === 7 && (target < first || target > today)) return
    moveTo(target)
  }

  const shown = active ?? pinned
  const shownWeek = shown ? weeks.findLastIndex((monday) => monday <= shown) : -1
  const shownRow = shown ? (fromDateKey(shown).getDay() + 6) % 7 : 0

  return (
    <div>
      <div className={styles.plot} ref={root} onMouseLeave={() => setActive(null)}>
        <div className={styles.months} aria-hidden>
          {monthLabels(weeks, today).map(({ week, label }) => (
            <span key={week} style={{ gridColumn: `${week + 2} / span 4` }}>
              {label}
            </span>
          ))}
        </div>
        <div
          className={styles.grid}
          role="grid"
          aria-label="Workouts in the last year"
          aria-readonly
          onKeyDown={onKeyDown}
        >
          {DAY_NAMES.map((name, row) => (
            <div role="row" key={name} className={styles.row}>
              <span role="rowheader" className={styles.dayName}>
                <span className={row % 2 ? 'visually-hidden' : undefined}>{name}</span>
              </span>
              {weeks.map((monday) => {
                const key = addDays(monday, row)
                if (key > today) return <span role="gridcell" key={key} />
                const logged = isLogged(key)
                return (
                  <span role="gridcell" key={key}>
                    <button
                      className={styles.day}
                      data-day={key}
                      data-logged={logged || undefined}
                      data-pinned={key === pinned || undefined}
                      aria-current={key === today ? 'date' : undefined}
                      aria-label={`${formatLongDate(key)}: ${statusOf(key)}`}
                      tabIndex={key === cursor ? 0 : -1}
                      onMouseEnter={() => setActive(key)}
                      onFocus={() => {
                        setCursor(key)
                        setActive(key)
                      }}
                      onBlur={() => setActive(null)}
                      onClick={() => setPinned(key === pinned ? null : key)}
                    >
                      {logged && <CheckMark />}
                    </button>
                  </span>
                )
              })}
            </div>
          ))}
        </div>
        {shown && shownWeek >= 0 && (
          <div
            className={styles.tooltip}
            data-testid="workout-tooltip"
            aria-hidden
            style={{
              // The label slides from left aligned to right aligned across the grid, so it never spills out.
              left: `calc(var(--names) + (100% - var(--names)) * ${(shownWeek + 0.5) / WEEKS})`,
              top: `calc(var(--months) + (100% - var(--months)) * ${shownRow / 7})`,
              transform: `translate(${(-100 * shownWeek) / (WEEKS - 1)}%, calc(-100% - 7px))`,
            }}
          >
            <strong>{statusOf(shown)}</strong>
            {formatDate(shown, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        )}
      </div>
      <p className={styles.legend} aria-hidden>
        <span className={styles.day} /> No workout
        <span className={styles.day} data-logged>
          <CheckMark />
        </span>
        Workout done
        <span className={styles.day} aria-current="date" /> Today
      </p>
    </div>
  )
})

/** Marks completed days by shape as well as by colour. */
function CheckMark() {
  return (
    <svg viewBox="0 0 10 10" aria-hidden>
      <path d="M2 5.3 4.2 7.5 8 2.9" />
    </svg>
  )
}

/** Labels the first week of each month, unless the next label would touch it. */
function monthLabels(weeks: DateKey[], today: DateKey) {
  const labels: { week: number; label: string }[] = []
  let previous = ''
  weeks.forEach((monday, week) => {
    const sunday = addDays(monday, 6)
    const key = sunday > today ? today : sunday
    const month = key.slice(0, 7)
    if (month !== previous) labels.push({ week, label: formatDate(key, { month: 'short' }) })
    previous = month
  })
  return labels.filter(({ week }, i) => (labels[i + 1]?.week ?? WEEKS + 1) - week >= 3)
}
