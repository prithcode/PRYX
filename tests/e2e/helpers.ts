import { test as base, expect, type Page } from '@playwright/test'
import type { PlannerData } from '../../src/planner/types'

export { expect }

/** Every test fails if the page logs an error or warning, or throws. */
export const test = base.extend<{ quietConsole: void }>({
  quietConsole: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()))
      page.on('pageerror', (error) => problems.push(String(error)))
      await use()
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

/** Opens PRYX with a mocked clock. The time needs an offset, so it does not depend on the machine. */
export async function openAt(page: Page, time: string) {
  await page.clock.install({ time: new Date(time) })
  await page.goto('/')
}

export async function addTask(page: Page, title: string, options: { time?: string; part?: string } = {}) {
  const form = page.getByRole('form', { name: 'Add a task' })
  await form.getByLabel('Task', { exact: true }).fill(title)
  if (options.time) await form.getByLabel('Time (optional)').fill(options.time)
  if (options.part) await form.getByLabel('Part of the day').selectOption(options.part)
  await form.getByRole('button', { name: 'Add task' }).click()
}

export const saved = (page: Page): Promise<PlannerData> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('pryx:data')!))

export const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
