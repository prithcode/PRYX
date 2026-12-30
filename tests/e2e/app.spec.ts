import { addTask, expect, openAt, section, test } from './helpers'

const NOW = '2027-05-26T08:06:00-04:00'

test('starts empty, with only Today in the navigation', async ({ page }) => {
  await openAt(page, NOW)
  await expect(page.getByRole('navigation').getByRole('link')).toHaveText(['Today'])
  await expect(page.getByTestId('plan-count')).toHaveText('No tasks')
  await expect(page.getByTestId('water-count')).toHaveText('0')
  await expect(page.locator('[data-day][data-logged]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('recovers from corrupted data and keeps a copy', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.seeded) localStorage.setItem('pryx:data', '{"version":1,"days":')
    sessionStorage.seeded = 'yes'
  })
  await openAt(page, NOW)
  await expect(page.getByRole('alert')).toContainText('Some saved data could not be read')
  const backups = await page.evaluate(() =>
    Object.entries(localStorage).filter(([key]) => key.startsWith('pryx:backup:')).map(([, v]) => v),
  )
  expect(backups).toEqual(['{"version":1,"days":'])
  await page.getByRole('button', { name: 'Add bottle' }).click()
  await page.reload()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByTestId('water-count')).toHaveText('1')
})

test('says so when it cannot save', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await openAt(page, NOW)
  await page.getByRole('button', { name: 'Add bottle' }).click()
  await expect(page.getByText('Not saving')).toBeVisible()
  await expect(page.getByTestId('water-count')).toHaveText('1')
})

test('follows changes made in another tab', async ({ page, context }) => {
  await openAt(page, NOW)
  const other = await context.newPage()
  await openAt(other, NOW)
  await other.getByRole('button', { name: 'Add bottle' }).click()
  await expect(page.getByTestId('water-count')).toHaveText('1')
})

for (const width of [1024, 1280, 1440, 1920]) {
  test(`fits ${width}px without horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await openAt(page, NOW)
    for (let i = 0; i < 14; i++) await addTask(page, `Averylongwordthatcannotbreak${'x'.repeat(40)} ${i}`)
    const overflow = await page.evaluate(() => {
      const wide = [...document.querySelectorAll('section, main, form, ul')].filter(
        (el) => el.scrollWidth > el.clientWidth + 1,
      )
      return { page: document.documentElement.scrollWidth - window.innerWidth, wide: wide.length }
    })
    expect(overflow).toEqual({ page: 0, wide: 0 })
    // A long list scrolls inside its card.
    await section(page, 'Morning').getByRole('listitem').last().scrollIntoViewIfNeeded()
    await expect(section(page, 'Morning').getByRole('listitem').last()).toBeInViewport()
  })
}

test('stops motion when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openAt(page, NOW)
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.effect!.getComputedTiming().iterations === Infinity).length,
  )
  expect(running).toBe(0)
})
