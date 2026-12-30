import { addTask, expect, openAt, saved, test } from './helpers'

test.beforeEach(({ page }) => openAt(page, '2027-01-04T08:06:00-05:00'))

test('adds, removes and undoes water', async ({ page }) => {
  const count = page.getByTestId('water-count')
  const add = page.getByRole('button', { name: 'Add bottle' })
  const remove = page.getByRole('button', { name: 'Remove a bottle' })
  const undo = page.getByRole('button', { name: 'Undo last added bottle' })
  await expect(remove).toBeDisabled()
  await expect(undo).toBeDisabled()

  for (let i = 0; i < 3; i++) await add.click()
  await expect(count).toHaveText('3')
  await expect(page.getByText('1.5 L of 4 L')).toBeVisible()
  await undo.click()
  await expect(count).toHaveText('2')
  await expect(undo).toBeDisabled()
  await remove.click()
  await expect(count).toHaveText('1')

  await page.reload()
  await expect(count).toHaveText('1')
  await remove.click()
  await expect(count).toHaveText('0')
  await expect(remove).toBeDisabled()
})

test('logs and undoes a workout', async ({ page }) => {
  const today = page.getByRole('button', { name: /^Monday, January 4, 2027/ })
  await expect(today).toHaveAttribute('aria-current', 'date')
  await expect(today).toHaveAccessibleName(/Not logged yet/)

  await page.getByRole('button', { name: "Log today's workout" }).click()
  await expect(today).toHaveAccessibleName(/Workout done/)
  await expect(today).toHaveCSS('background-color', 'rgb(76, 195, 138)')
  await expect(today.locator('svg')).toBeVisible()
  await expect(page.getByText('1 of 4', { exact: true })).toBeVisible()

  await page.reload()
  await expect(today).toHaveAccessibleName(/Workout done/)
  await page.getByRole('button', { name: "Undo today's workout" }).click()
  await expect(today).toHaveAccessibleName(/Not logged yet/)
  await expect(today.locator('svg')).toHaveCount(0)
})

test('shows a day on hover, click and keyboard focus', async ({ page }) => {
  const tooltip = page.getByTestId('workout-tooltip')
  const friday = page.getByRole('button', { name: /^Friday, January 1, 2027/ })
  await friday.hover()
  await expect(tooltip).toHaveText('No workoutFri, Jan 1, 2027')
  await friday.click()
  await page.getByText('Good morning.').hover()
  await page.getByRole('button', { name: 'Add bottle' }).focus()
  await expect(tooltip).toContainText('Jan 1, 2027')
  await friday.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(tooltip).toContainText('Dec 25, 2026')
  await page.keyboard.press('End')
  await expect(tooltip).toContainText('Jan 4, 2027')
  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()
})

test('averages completion, and changes goals', async ({ page }) => {
  const ring = page.getByRole('progressbar', { name: "Today's completion" })
  await expect(page.getByRole('img', { name: "Today's completion: nothing yet" })).toBeVisible()
  await page.getByRole('button', { name: "Log today's workout" }).click()
  await expect(ring).toHaveAttribute('aria-valuenow', '50')
  await addTask(page, 'One')
  await expect(ring).toHaveAttribute('aria-valuenow', '33')
  await page.getByRole('checkbox', { name: 'One' }).click()
  await expect(ring).toHaveAttribute('aria-valuenow', '67')

  await page.getByRole('button', { name: 'Lower daily goal' }).click()
  await page.getByRole('button', { name: 'Raise weekly goal' }).click()
  await expect(page.getByText('of 7 bottles')).toBeVisible()
  await expect(page.getByText('1 of 5', { exact: true })).toBeVisible()
  expect((await saved(page)).goals).toEqual([
    { from: '2027-01-04', waterBottles: 7, bottleMl: 500, weeklyWorkouts: 5 },
  ])
})
