import { Check, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { formatTime } from '../lib/dates'
import type { Task } from '../planner/types'
import styles from './TaskRow.module.css'

interface Props {
  task: Task
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  onStep: (direction: 'up' | 'down') => void
  onDragStart: () => void
  onDragEnd: () => void
}

export function TaskRow({ task, onToggle, onEdit, onDelete, onStep, onDragStart, onDragEnd }: Props) {
  const row = useRef<HTMLDivElement>(null)
  return (
    <div className={styles.row} data-done={task.done || undefined} ref={row}>
      <button
        className={styles.grip}
        data-control="move"
        draggable
        aria-label={`Move ${task.title}. Press the up or down arrow key.`}
        title="Drag, or press the up and down arrow keys"
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', task.title)
          if (row.current) event.dataTransfer.setDragImage(row.current, 12, 20)
          onDragStart()
        }}
        onDragEnd={onDragEnd}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
          event.preventDefault()
          onStep(event.key === 'ArrowUp' ? 'up' : 'down')
        }}
      >
        <GripVertical size={14} aria-hidden />
      </button>
      <span className={styles.time}>{task.time && formatTime(task.time)}</span>
      <span className={styles.rail} aria-hidden />
      <span className={styles.title}>{task.title}</span>
      <span className={styles.tools}>
        <button className="icon-button" data-control="edit" onClick={onEdit} aria-label={`Edit ${task.title}`}>
          <Pencil size={14} aria-hidden />
        </button>
        <button className="icon-button" onClick={onDelete} aria-label={`Delete ${task.title}`}>
          <Trash2 size={14} aria-hidden />
        </button>
      </span>
      <button
        className={styles.check}
        data-control="done"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.title}
        onClick={onToggle}
      >
        <Check size={13} strokeWidth={3} aria-hidden />
      </button>
    </div>
  )
}
