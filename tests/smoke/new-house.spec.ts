import { expect, test, type Page } from '@playwright/test'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'
import { finishDollMaker } from './finishDollMaker'
import { hold } from './touch'
import { tapToPlay } from './tapToPlay'
import { openHouseActions, tapHouseAction } from './houseActions'

async function savedFame(page: Page): Promise<number | null> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_STORAGE_KEY)
  if (!raw) {
    return null
  }
  const parsed = JSON.parse(raw) as { fame?: number }
  return typeof parsed.fame === 'number' ? parsed.fame : null
}

test('a three-second hold clears the save and a short hold does not', async ({ page }) => {
  await page.goto('/?debug=1&stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)

  await page.locator('#fame-editor-amount').fill('12')
  await page.getByRole('button', { name: 'Set', exact: true }).tap()
  await expect.poll(() => savedFame(page)).toBe(12)

  await openHouseActions(page)
  const gear = page.getByRole('button', { name: 'Settings' })
  await expect(gear).toBeVisible()
  const gearBox = await gear.boundingBox()
  if (!gearBox) {
    throw new Error('the gear button is missing')
  }
  expect(gearBox.width).toBeGreaterThanOrEqual(48)
  expect(gearBox.height).toBeGreaterThanOrEqual(48)
  await expect(page.locator('#house-menu')).toBeHidden()

  await tapHouseAction(page, 'Settings')
  const start = page.getByRole('button', { name: 'Start a new house' })
  await expect(start).toBeVisible()
  const startBox = await start.boundingBox()
  if (!startBox) {
    throw new Error('Start a new house is missing')
  }
  expect(startBox.width).toBeGreaterThanOrEqual(48)
  expect(startBox.height).toBeGreaterThanOrEqual(48)
  const point = { x: startBox.x + startBox.width / 2, y: startBox.y + startBox.height / 2 }
  const cdp = await page.context().newCDPSession(page)

  await hold(page, cdp, point, 1200)
  expect(await savedFame(page)).toBe(12)
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 12')

  await hold(page, cdp, point, 3400)
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()
  expect(await savedFame(page)).toBeNull()
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 0')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()
  expect(await savedFame(page)).toBeNull()

  await finishDollMaker(page)
  await tapToPlay(page)
  await expect.poll(async () => {
    const house = await page.evaluate(() => {
      const stage = (window as unknown as {
        __stage?: {
          readPieces?: () => unknown[]
          readRooms?: () => { id: string; locked: boolean }[]
          readWallet?: () => number
        }
      }).__stage
      const nook = stage?.readRooms?.().find((room) => room.id === 'reading-nook')
      return {
        pieces: stage?.readPieces?.().length ?? -1,
        fame: stage?.readWallet?.() ?? -1,
        locked: nook?.locked ?? false,
      }
    })
    return house.pieces === 0 && house.fame === 0 && house.locked
  }).toBe(true)
})
