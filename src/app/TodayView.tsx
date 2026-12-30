import { WIDGETS } from '../widgets/registry'
import styles from './TodayView.module.css'

export function TodayView() {
  return (
    <div className={styles.grid}>
      {WIDGETS.map(({ id, Component }) => (
        <div key={id} className={styles.cell} style={{ gridArea: id }}>
          <Component />
        </div>
      ))}
    </div>
  )
}
