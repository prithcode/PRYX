import '@fontsource-variable/sofia-sans-extra-condensed'
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { createPlannerStore, PlannerContext } from './planner/store'
import { createLocalStorage } from './storage/storage'

const store = createPlannerStore(createLocalStorage())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlannerContext value={store}>
      <App />
    </PlannerContext>
  </StrictMode>,
)
