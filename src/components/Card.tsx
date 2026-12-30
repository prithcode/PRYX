import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import styles from './Card.module.css'

interface Props {
  title: string
  icon: LucideIcon
  /** Short status text on the right of the heading. */
  aside?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, icon: Icon, aside, className = '', children }: Props) {
  const id = useId()
  return (
    <section className={`${styles.card} ${className}`} aria-labelledby={id}>
      <header className={styles.header}>
        <span className={styles.icon}>
          <Icon size={14} aria-hidden />
        </span>
        <h2 id={id}>{title}</h2>
        {aside && <span className={styles.aside}>{aside}</span>}
      </header>
      {children}
    </section>
  )
}
