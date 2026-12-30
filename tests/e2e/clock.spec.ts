import { addTask, expect, openAt, saved, section, test } from './helpers'

const overview = 'Overview'

test('changes the greeting through the day', async ({ page }) => {
  await openAt(page, '2027-01-04T11:59:58-05:00')
  await expect(page.getByText('Good morning.')).toBeVisible()
  await page.clock.runFor(3000)
  await expect(page.getByText('Good afternoon.')).toBeVisible()
  await page.clock.fastForward('05:00:00')
  await expect(page.getByText('Good evening.')).toBeVisible()
})

const rollovers = [
  { name: 'midnight', at: '2027-01-04T23:59:58-05:00', from: ['Jan 4', '2027-01-04'], to: ['Jan 5', '2027-01-05'], year: 'Day 5 of 365' },
  { name: 'month end', at: '2027-04-30T23:59:58-04:00', from: ['Apr 30', '2027-04-30'], to: ['May 1', '2027-05-01'], year: 'Day 121 of 365' },
  { name: 'New Year', at: '2027-12-31T23:59:58-05:00', from: ['Dec 31', '2027-12-31'], to: ['Jan 1', '2028-01-01'], year: 'Day 1 of 366' },
  { name: 'Feb 28 to Feb 29', at: '2028-02-28T23:59:58-05:00', from: ['Feb 28', '2028-02-28'], to: ['Feb 29', '2028-02-29'], year: 'Day 60 of 366' },
  { name: 'Feb 29 to Mar 1', at: '2028-02-29T23:59:58-05:00', from: ['Feb 29', '2028-02-29'], to: ['Mar 1', '2028-03-01'], year: 'Day 61 of 366' },
  { name: 'the end of the day clocks go forward', at: '2027-03-14T23:59:58-04:00', from: ['Mar 14', '2027-03-14'], to: ['Mar 15', '2027-03-15'], year: 'Day 74 of 365' },
  { name: 'the end of the day clocks go back', at: '2027-11-07T23:59:58-05:00', from: ['Nov 7', '2027-11-07'], to: ['Nov 8', '2027-11-08'], year: 'Day 312 of 365' },
] as const

for (const { name, at, from, to, year } of rollovers) {
  test(`rolls over at ${name} without a refresh`, async ({ page }) => {
    await openAt(page, at)
    await addTask(page, 'Unfinished')
    await page.getByRole('button', { name: 'Add bottle' }).click()
    await page.getByRole('button', { name: "Log today's workout" }).click()
    await expect(section(page, overview)).toContainText(from[0])

    await page.clock.runFor(4000)
    await expect(section(page, overview)).toContainText(to[0])
    await expect(page.getByText(year)).toBeVisible()
    await expect(page.getByTestId('plan-count')).toHaveText('No tasks')
    await expect(page.getByTestId('water-count')).toHaveText('0')
    await expect(page.locator('[data-day][aria-current]')).toHaveAttribute('data-day', to[1])
    // Yesterday keeps its marker, and the streak stands while today is unlogged.
    await expect(page.locator(`[data-day="${from[1]}"]`)).toHaveAccessibleName(/Workout done/)
    await expect(page.getByText('1 day', { exact: true })).toHaveCount(2)

    await page.getByRole('button', { name: 'Add bottle' }).click()
    const { days } = await saved(page)
    expect(Object.keys(days).sort()).toEqual([from[1], to[1]])
    expect(days[from[1]]!.tasks).toMatchObject([{ title: 'Unfinished', done: false }])
  })
}

test('keeps the date through the daylight saving changes themselves', async ({ page }) => {
  await openAt(page, '2027-03-14T01:59:58-05:00')
  await page.clock.runFor(4000)
  await expect(section(page, overview)).toContainText('3:00 AM')
  await expect(section(page, overview)).toContainText('Mar 14')
})

test('catches up after sleep, when the tab gets focus', async ({ page }) => {
  await openAt(page, '2027-01-04T22:00:00-05:00')
  await expect(section(page, overview)).toContainText('Jan 4')
  // Time passes but no timer fires, as when a laptop is closed.
  await page.clock.pauseAt(new Date('2027-01-04T22:00:10-05:00'))
  await page.clock.setSystemTime(new Date('2027-01-06T07:30:00-05:00'))
  await expect(section(page, overview)).toContainText('Jan 4')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(section(page, overview)).toContainText('Jan 6')
  await expect(section(page, overview)).toContainText('7:30 AM')
})

test.describe('far ahead of UTC', () => {
  test.use({ timezoneId: 'Asia/Kolkata' })
  test('saves under the local date', async ({ page }) => {
    await openAt(page, '2027-01-05T02:00:00+05:30')
    await page.getByRole('button', { name: 'Add bottle' }).click()
    expect(Object.keys((await saved(page)).days)).toEqual(['2027-01-05'])
  })
})
