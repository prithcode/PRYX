import { addTask, expect, openAt, saved, section, test } from './helpers'

test.beforeEach(({ page }) => openAt(page, '2027-01-04T08:06:00-05:00'))

test('creates, edits, completes and uncompletes tasks', async ({ page }) => {
  await addTask(page, 'Team call', { time: '11:30' })
  await addTask(page, 'Read', { part: 'evening' })
  await addTask(page, 'Lunch', { time: '13:00' })
  await expect(section(page, 'Morning')).toContainText('Team call')
  await expect(section(page, 'Afternoon')).toContainText('Lunch')
  await expect(section(page, 'Evening')).toContainText('Read')
  await expect(page.getByText('Next up: Team call at 11:30 AM')).toBeVisible()

  await page.getByRole('checkbox', { name: 'Team call' }).click()
  await expect(page.getByTestId('plan-count')).toHaveText('1 of 3 done')
  await expect(page.getByText('Next up: Lunch at 1:00 PM')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Team call' }).click()
  await expect(page.getByTestId('plan-count')).toHaveText('0 of 3 done')

  await page.getByRole('button', { name: 'Edit Team call' }).click()
  const form = page.getByRole('form', { name: 'Edit Team call' })
  await form.getByLabel('Task', { exact: true }).fill('Team dinner')
  await form.getByLabel('Time (optional)').fill('19:00')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(section(page, 'Evening')).toContainText('Team dinner')
  await expect(page.getByRole('button', { name: 'Edit Team dinner' })).toBeFocused()

  await page.reload()
  await expect(section(page, 'Evening').getByRole('listitem')).toHaveCount(2)
  await expect(section(page, 'Evening')).toContainText('7:00 PM')
})

test('cancels an edit with Escape', async ({ page }) => {
  await addTask(page, 'Read')
  await page.getByRole('button', { name: 'Edit Read' }).click()
  await page.keyboard.type('Something else')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('checkbox', { name: 'Read' })).toBeVisible()
})

test('does not drop a half typed time', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Add a task' })
  await form.getByLabel('Task', { exact: true }).fill('Dentist')
  await form.getByLabel('Time (optional)').focus()
  await page.keyboard.type('09')
  await form.getByRole('button', { name: 'Add task' }).click()
  await expect(page.getByTestId('plan-count')).toHaveText('No tasks')
  await expect(form.getByLabel('Task', { exact: true })).toHaveValue('Dentist')
})

test('deletes with undo, and lets the offer expire', async ({ page }) => {
  for (const title of ['One', 'Two', 'Three']) await addTask(page, title)
  const titles = section(page, 'Morning').getByRole('checkbox')
  await page.getByRole('button', { name: 'Delete Two' }).click()
  await expect(titles).toHaveCount(2)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(titles).toHaveCount(3)
  await expect(titles.nth(1)).toHaveAccessibleName('Two')

  await page.getByRole('button', { name: 'Delete Two' }).click()
  await expect(page.getByText('Deleted “Two”')).toBeVisible()
  await page.mouse.move(0, 0)
  await page.clock.runFor(11_000)
  await expect(page.getByText('Deleted “Two”')).toBeHidden()
  await page.reload()
  await expect(titles).toHaveCount(2)
})

test('reorders by drag, and keeps timed tasks in their section', async ({ page }) => {
  await addTask(page, 'One')
  await addTask(page, 'Two')
  await addTask(page, 'Gym', { time: '07:00' })
  const row = (name: string) => page.getByRole('listitem').filter({ hasText: name })
  const grip = (name: string) => page.getByRole('button', { name: `Move ${name}.` })
  const morning = section(page, 'Morning').getByRole('checkbox')

  await grip('Two').dragTo(row('One'), { targetPosition: { x: 80, y: 4 } })
  await expect(morning.first()).toHaveAccessibleName('Two')

  await grip('Two').dragTo(section(page, 'Evening'))
  await expect(section(page, 'Evening')).toContainText('Two')

  await grip('Gym').dragTo(section(page, 'Evening'))
  await expect(section(page, 'Morning')).toContainText('Gym')

  await page.reload()
  await expect(section(page, 'Evening')).toContainText('Two')
})

test('works from the keyboard alone', async ({ page }) => {
  await page.getByRole('textbox', { name: 'Task' }).focus()
  await page.keyboard.type('One')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Two')
  await page.keyboard.press('Enter')

  const grip = page.getByRole('button', { name: 'Move Two.' })
  await grip.focus()
  await page.keyboard.press('ArrowUp')
  await expect(section(page, 'Morning').getByRole('checkbox').first()).toHaveAccessibleName('Two')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(section(page, 'Afternoon')).toContainText('Two')
  await expect(page.getByText('Two: Afternoon, 1 of 1.')).toBeAttached()
  await expect(grip).toBeFocused()

  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Delete Two' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('checkbox', { name: 'Two' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('checkbox', { name: 'Two' })).toBeChecked()
  expect((await saved(page)).days['2027-01-04']!.tasks).toHaveLength(2)
})
