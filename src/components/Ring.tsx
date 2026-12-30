import type { ReactNode } from 'react'
import styles from './Ring.module.css'

interface Props {
  label: string
  /** From 0 to 1, or null when there is nothing to measure. */
  value: number | null
  /** Stroke width as a share of a 100 unit box. */
  stroke?: number
  className?: string
  children?: ReactNode
}

export const percent = (value: number) => Math.round(value * 100)

export function Ring({ label, value, stroke = 9, className = '', children }: Props) {
  const r = 50 - stroke / 2
  const circle = { cx: 50, cy: 50, r, strokeWidth: stroke, pathLength: 100 }
  return (
    <div
      className={`${styles.ring} ${className}`}
      {...(value === null
        ? { role: 'img', 'aria-label': `${label}: nothing yet` }
        : {
            role: 'progressbar',
            'aria-label': label,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': percent(value),
          })}
    >
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle {...circle} className={value === null ? styles.empty : styles.track} />
        <circle
          {...circle}
          className={styles.arc}
          style={{ strokeDashoffset: 100 - (value ?? 0) * 100, opacity: value ? 1 : 0 }}
        />
      </svg>
      <div className={styles.center} aria-hidden>
        {children}
      </div>
    </div>
  )
}
