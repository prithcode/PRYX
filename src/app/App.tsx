import { CircleAlert, HardDrive, X } from 'lucide-react'
import { usePlanner } from '../planner/store'
import styles from './App.module.css'
import { useView } from './useView'
import { VIEWS } from './views'

export function App() {
  const active = useView()
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <span className={styles.brand}>PRYX</span>
        <nav className={styles.nav} aria-label="Views">
          {VIEWS.map((view) => (
            <a key={view.path} href={view.path} aria-current={view === active ? 'page' : undefined}>
              <view.icon size={16} aria-hidden />
              {view.label}
            </a>
          ))}
        </nav>
        <SaveStatus />
      </header>
      <Notice />
      <main>
        <h1 className="visually-hidden">{active.label}</h1>
        <active.Component />
      </main>
    </div>
  )
}

function SaveStatus() {
  const { health } = usePlanner()
  return health.kind === 'unavailable' ? (
    <span className={styles.status}>
      <CircleAlert size={14} aria-hidden /> Not saving
    </span>
  ) : (
    <span className={styles.status}>
      <HardDrive size={14} aria-hidden /> Saved in this browser
    </span>
  )
}

function Notice() {
  const { health, dismissNotice } = usePlanner()
  if (health.kind === 'ok') return null
  return (
    <div className={styles.notice} role="alert">
      <CircleAlert size={18} aria-hidden />
      {health.kind === 'recovered' ? (
        <>
          <p>
            Some saved data could not be read. PRYX kept everything it could, and put a copy of the
            original in this browser's local storage under <code>{health.backupKey}</code>.
          </p>
          <button className="icon-button" onClick={dismissNotice} aria-label="Dismiss">
            <X size={16} aria-hidden />
          </button>
        </>
      ) : (
        <p>
          This browser is not letting PRYX save. Changes will be lost when you close this tab. Check
          that site data is allowed and that storage is not full.
        </p>
      )}
    </div>
  )
}
