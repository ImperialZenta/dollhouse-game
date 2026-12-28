import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tapHouseAction } from './houseActions'
import { tapToPlay } from './tapToPlay'
import { tap } from './touch'

async function houseReady(page: Page): Promise<void> {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
}

test('the radial menu opens, runs an action, and closes from outside', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await houseReady(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  await expect(page.locator('#side-menu')).toHaveCount(0)
  const toggle = page.locator('#radial-toggle')
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveText('+')
  const plus = await toggle.boundingBox()
  if (!plus) {
    throw new Error('the plus button is missing')
  }
  expect(plus.width).toBeGreaterThanOrEqual(64)
  expect(plus.height).toBeGreaterThanOrEqual(64)
  expect(plus.x).toBeLessThan(40)
  expect(plus.y).toBeGreaterThan(view.height / 2)

  const fame = await page.locator('#fame-readout').boundingBox()
  if (!fame) {
    throw new Error('the fame pill is missing')
  }
  expect(fame.x).toBeLessThan(40)
  expect(fame.y).toBeLessThan(40)

  const lock = { x: view.width - 16 - 72, y: view.height - 16 - 72, width: 72, height: 72 }
  expect(plus.x < lock.x + lock.width && lock.x < plus.x + plus.width && plus.y < lock.y + lock.height && lock.y < plus.y + plus.height).toBe(
    false,
  )

  await expect(page.getByRole('button', { name: 'Dress up' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Furniture' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Grow my house' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Settings' })).toBeHidden()

  await toggle.tap()
  await expect(toggle).toHaveText('\u00d7')
  for (const name of ['Dress up', 'Furniture', 'Grow my house', 'Settings']) {
    const action = page.getByRole('button', { name, exact: true })
    await expect(action).toBeVisible()
    const box = await action.boundingBox()
    if (!box) {
      throw new Error(`${name} has no box`)
    }
    expect(box.width).toBeGreaterThanOrEqual(64)
    expect(box.height).toBeGreaterThanOrEqual(64)
    await expect(action.locator('.radial-label')).toBeVisible()
    await expect(action.locator('svg')).toBeVisible()
  }
  await page.screenshot({ path: 'artifacts/smoke/53-radial-open.png' })

  await tapHouseAction(page, 'Furniture')
  await expect(page.getByRole('region', { name: 'Furniture' })).toBeVisible()
  await expect(toggle).toHaveText('+')
  await page.getByRole('button', { name: 'Close' }).tap()

  await tapHouseAction(page, 'Grow my house')
  await expect(page.getByRole('region', { name: 'Grow my house' })).toBeVisible()
  await expect(toggle).toHaveText('+')
  await page.locator('#shop-close').tap()

  await tapHouseAction(page, 'Settings')
  await expect(page.locator('#house-menu')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start a new house' })).toBeVisible()
  await expect(toggle).toHaveText('+')
  await page.locator('#house-menu-close').tap()

  await toggle.tap()
  await expect(toggle).toHaveText('\u00d7')
  const cdp = await page.context().newCDPSession(page)
  await tap(page, cdp, { x: view.width / 2, y: view.height / 2 })
  await expect(toggle).toHaveText('+')
  await expect(page.getByRole('region', { name: 'Furniture' })).toBeHidden()
  await expect(page.getByRole('region', { name: 'Grow my house' })).toBeHidden()
  await expect(page.locator('#house-menu')).toBeHidden()
})
