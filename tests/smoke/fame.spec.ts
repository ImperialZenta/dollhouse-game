import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { drag, hold, pinch } from './touch'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface FameDisplay {
  fame: number
  x: number
  y: number
  width: number
  height: number
}

async function readFame(page: Page): Promise<FameDisplay> {
  const bar = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readFame: () => FameDisplay | null } }).__stage
    return stage?.readFame() ?? null
  })
  if (!bar) {
    throw new Error('the fame display is missing. Open the preview with ?stageHook.')
  }
  return bar
}

test('fame and Furniture sit in the side menu and stay off the house', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readFame: () => FameDisplay | null } }).__stage
    return stage?.readFame() !== null && stage?.readFame() !== undefined
  })
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  const menu = page.getByRole('navigation', { name: 'House menu' })
  await expect(menu).toBeVisible()
  const fame = page.locator('#fame-readout')
  const furniture = page.getByRole('button', { name: 'Furniture' })
  await expect(fame).toBeVisible()
  await expect(fame).toHaveAttribute('aria-label', 'Fame 0')
  await expect(furniture).toBeVisible()
  await expect(menu).toContainText('0')

  const before = await readFame(page)
  expect(before.fame).toBe(0)
  expect(before.height).toBeGreaterThanOrEqual(48)
  expect(before.width).toBeGreaterThanOrEqual(48)
  expect(before.x).toBeLessThan(40)
  expect(before.x + before.width).toBeLessThan(view.width / 2)
  expect(before.y + before.height).toBeLessThan(view.height / 2)

  const lock = { x: view.width - 16 - 72, y: view.height - 16 - 72, width: 72, height: 72 }
  const overlapsLock =
    before.x < lock.x + lock.width && lock.x < before.x + before.width && before.y < lock.y + lock.height && lock.y < before.y + before.height
  expect(overlapsLock).toBe(false)

  const cdp = await page.context().newCDPSession(page)
  const center = { x: view.width / 2, y: view.height / 2 }
  await drag(page, cdp, center, { x: center.x + 140, y: center.y + 30 }, 400)
  await pinch(page, cdp, center, 160, 340, 400)
  const after = await readFame(page)
  expect(after).toEqual(before)
  await page.screenshot({ path: 'artifacts/smoke/09-fame.png' })

  const barPoint = { x: before.x + before.width / 2, y: before.y + before.height / 2 }
  await hold(page, cdp, barPoint, 3200)
  expect(await readFame(page)).toEqual(before)
})
