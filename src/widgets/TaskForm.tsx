import { Plus } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { DAY_PARTS, dayPartOf, type DayPart } from '../lib/dates'
import type { TaskInput } from '../planner/actions'
import { LIMITS } from '../planner/types'
import styles from './TaskForm.module.css'

export const PART_NAMES: Record<DayPart, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
}

interface Props {
  mode: 'add' | 'edit'
  initial: TaskInput
  onSubmit: (input: TaskInput) => void
  onCancel?: () => void
}

export function TaskForm({ mode, initial, onSubmit, onCancel }: Props) {
  const adding = mode === 'add'
  const titleInput = useRef<HTMLInputElement>(null)
  const timeInput = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(initial.title)
  const [time, setTime] = useState(initial.time ?? '')
  /** Null until chosen, so quick add follows the current part of the day. */
  const [chosen, setChosen] = useState<DayPart | null>(null)
  const section = time ? dayPartOf(time) : (chosen ?? initial.section)

  useEffect(() => {
    if (!adding) titleInput.current?.select()
  }, [adding])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    // A half typed time reads as empty, so it has to be caught here and not saved as "no time".
    if (timeInput.current?.validity.badInput) {
      timeInput.current.reportValidity()
      return
    }
    if (!title.trim()) {
      titleInput.current?.focus()
      return
    }
    onSubmit({ title, time: time || null, section })
    if (adding) {
      setTitle('')
      setTime('')
      if (timeInput.current) timeInput.current.value = ''
      setChosen(null)
      titleInput.current?.focus()
    }
  }

  return (
    <form
      className={styles.form}
      data-mode={mode}
      aria-label={adding ? 'Add a task' : `Edit ${initial.title}`}
      noValidate
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel?.()
      }}
    >
      <div className={styles.main}>
        <input
          ref={titleInput}
          className={styles.title}
          value={title}
          maxLength={LIMITS.title}
          placeholder="Add a task"
          aria-label="Task"
          autoComplete="off"
          onChange={(event) => setTitle(event.target.value)}
        />
        {adding && (
          <button className={styles.add} aria-label="Add task">
            <Plus size={18} aria-hidden />
          </button>
        )}
      </div>
      <div className={styles.options}>
        <input
          ref={timeInput}
          type="time"
          value={time}
          aria-label="Time (optional)"
          onChange={(event) => setTime(event.target.value)}
        />
        <select
          value={section}
          disabled={time !== ''}
          aria-label="Part of the day"
          title={time ? 'Set by the time' : undefined}
          onChange={(event) => setChosen(event.target.value as DayPart)}
        >
          {DAY_PARTS.map((part) => (
            <option key={part} value={part}>
              {PART_NAMES[part]}
            </option>
          ))}
        </select>
      </div>
      {!adding && (
        <div className={styles.buttons}>
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="button primary">Save</button>
        </div>
      )}
    </form>
  )
}
