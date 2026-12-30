import { ListChecks, Undo2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Card } from '../components/Card'
import { useNow } from '../lib/clock'
import { DAY_PARTS, dayPartOf, type DateKey, type DayPart } from '../lib/dates'
import {
  addTask,
  canMoveTo,
  deleteTask,
  editTask,
  moveTask,
  restoreTask,
  stepTask,
  toggleTask,
} from '../planner/actions'
import { dayOf } from '../planner/selectors'
import { usePlanner } from '../planner/store'
import type { Task } from '../planner/types'
import styles from './Plan.module.css'
import { PART_NAMES, TaskForm } from './TaskForm'
import { TaskRow } from './TaskRow'

interface Deleted {
  dateKey: DateKey
  task: Task
  index: number
}

interface DropTarget {
  section: DayPart
  beforeId: string | null
}

export function Plan() {
  const { dateKey, time } = useNow()
  const { data, update } = usePlanner()
  const { tasks } = dayOf(data, dateKey)
  const done = tasks.filter((t) => t.done).length

  const list = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [dragging, setDragging] = useState<Task | null>(null)
  const [drop, setDrop] = useState<DropTarget | null>(null)
  const [deleted, setDeleted] = useState<Deleted | null>(null)
  const [announcement, setAnnouncement] = useState('')

  // A row that changes section is mounted again, so focus is put back after the render.
  const [refocus, setRefocus] = useState<{ selector: string } | null>(null)
  useEffect(() => {
    if (refocus) list.current?.querySelector<HTMLElement>(refocus.selector)?.focus()
  }, [refocus])
  const focusIn = (id: string, control: string) =>
    setRefocus({ selector: `[data-task="${id}"] [data-control="${control}"]` })

  const endDrag = () => {
    setDragging(null)
    setDrop(null)
  }

  const step = (task: Task, direction: 'up' | 'down') => {
    const next = stepTask(data, dateKey, task.id, direction, DAY_PARTS)
    if (next === data) {
      setAnnouncement(
        task.time
          ? `${task.title} stays in ${PART_NAMES[task.section]} because of its time. Edit the time to move it.`
          : `${task.title} cannot move further ${direction}.`,
      )
      return
    }
    update(() => next)
    const { section } = dayOf(next, dateKey).tasks.find((t) => t.id === task.id)!
    const peers = dayOf(next, dateKey).tasks.filter((t) => t.section === section)
    const position = peers.findIndex((t) => t.id === task.id) + 1
    setAnnouncement(`${task.title}: ${PART_NAMES[section]}, ${position} of ${peers.length}.`)
    focusIn(task.id, 'move')
  }

  const remove = (task: Task) => {
    setDeleted({ dateKey, task, index: tasks.findIndex((t) => t.id === task.id) })
    update((d) => deleteTask(d, dateKey, task.id))
  }

  const undoDelete = () => {
    if (!deleted) return
    update((d) => restoreTask(d, deleted.dateKey, deleted.task, deleted.index))
    setDeleted(null)
    setAnnouncement(`${deleted.task.title} restored.`)
    focusIn(deleted.task.id, 'done')
  }

  return (
    <Card
      title="Today's Plan"
      icon={ListChecks}
      aside={<span data-testid="plan-count">{tasks.length ? `${done} of ${tasks.length} done` : 'No tasks'}</span>}
      className={styles.plan}
    >
      <TaskForm
        mode="add"
        initial={{ title: '', time: null, section: dayPartOf(time) }}
        onSubmit={(input) => update((d) => addTask(d, dateKey, input))}
      />

      <div className={styles.scroll} ref={list}>
        {DAY_PARTS.map((section) => {
          const items = tasks.filter((t) => t.section === section)
          const accepts = dragging !== null && canMoveTo(dragging, section)
          return (
            <section
              key={section}
              className={styles.section}
              aria-label={PART_NAMES[section]}
              data-accepts={accepts || undefined}
              onDragOver={(event) => {
                if (!accepts) return
                event.preventDefault()
                // The first row whose middle is below the pointer is the one to land before.
                const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-task]')]
                const before = rows.find((row) => {
                  const box = row.getBoundingClientRect()
                  return event.clientY < box.top + box.height / 2
                })
                const beforeId = before?.dataset.task ?? null
                if (drop?.section !== section || drop.beforeId !== beforeId) {
                  setDrop({ section, beforeId })
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (dragging && drop) {
                  update((d) => moveTask(d, dateKey, dragging.id, drop.section, drop.beforeId))
                }
                endDrag()
              }}
            >
              <h3>{PART_NAMES[section]}</h3>
              <ul>
                {items.map((task) => (
                  <li
                    key={task.id}
                    data-task={task.id}
                    data-dragging={dragging?.id === task.id || undefined}
                    data-drop={(drop?.section === section && drop.beforeId === task.id) || undefined}
                  >
                    {editing === task.id ? (
                      <TaskForm
                        mode="edit"
                        initial={task}
                        onSubmit={(input) => {
                          update((d) => editTask(d, dateKey, task.id, input))
                          setEditing(null)
                          focusIn(task.id, 'edit')
                        }}
                        onCancel={() => {
                          setEditing(null)
                          focusIn(task.id, 'edit')
                        }}
                      />
                    ) : (
                      <TaskRow
                        task={task}
                        onToggle={() => update((d) => toggleTask(d, dateKey, task.id))}
                        onEdit={() => setEditing(task.id)}
                        onDelete={() => remove(task)}
                        onStep={(direction) => step(task, direction)}
                        onDragStart={() => setDragging(task)}
                        onDragEnd={endDrag}
                      />
                    )}
                  </li>
                ))}
              </ul>
              {items.length === 0 && <p className={styles.empty}>Nothing planned</p>}
              {drop?.section === section && drop.beforeId === null && <div className={styles.dropEnd} />}
            </section>
          )
        })}
      </div>

      {deleted?.dateKey === dateKey && (
        <UndoBar
          key={deleted.task.id}
          title={deleted.task.title}
          onUndo={undoDelete}
          onClose={() => setDeleted(null)}
        />
      )}
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </Card>
  )
}

const UNDO_MS = 10_000

function UndoBar(props: { title: string; onUndo: () => void; onClose: () => void }) {
  const [held, setHeld] = useState(false)
  const undo = useRef<HTMLButtonElement>(null)
  const close = useRef(props.onClose)
  useEffect(() => {
    close.current = props.onClose
  })

  // Deleting from the keyboard removes the focused row, so focus continues here.
  useEffect(() => {
    if (document.activeElement === document.body) undo.current?.focus({ focusVisible: false } as FocusOptions)
  }, [])

  useEffect(() => {
    if (held) return
    const timer = setTimeout(() => close.current(), UNDO_MS)
    return () => clearTimeout(timer)
  }, [held])

  return (
    <div
      className={styles.undo}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
    >
      <p role="status">Deleted “{props.title}”</p>
      <button className="button" ref={undo} onClick={props.onUndo}>
        <Undo2 size={14} aria-hidden /> Undo
      </button>
      <button className="icon-button" onClick={props.onClose} aria-label="Dismiss">
        <X size={15} aria-hidden />
      </button>
    </div>
  )
}
