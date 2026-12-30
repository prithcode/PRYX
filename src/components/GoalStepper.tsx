import { Minus, Plus } from 'lucide-react'
import styles from './GoalStepper.module.css'

interface Props {
  /** For example "Daily goal". */
  label: string
  value: number
  /** Written after the number, for example "bottles". */
  unit: string
  limits: { min: number; max: number }
  onChange: (value: number) => void
}

export function GoalStepper({ label, value, unit, limits, onChange }: Props) {
  // aria-disabled instead of disabled, so keyboard focus is not lost at a limit.
  const step = (by: number) => {
    const next = value + by
    const blocked = next < limits.min || next > limits.max
    return { 'aria-disabled': blocked, onClick: () => blocked || onChange(next) }
  }
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <button className={styles.button} aria-label={`Lower ${label.toLowerCase()}`} {...step(-1)}>
        <Minus size={13} aria-hidden />
      </button>
      <output className={styles.value} aria-label={`${value} ${unit}`}>
        {value}
      </output>
      <button className={styles.button} aria-label={`Raise ${label.toLowerCase()}`} {...step(1)}>
        <Plus size={13} aria-hidden />
      </button>
    </div>
  )
}
