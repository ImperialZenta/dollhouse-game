import { mkdir } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'
import { tapHouseAction } from './houseActions'

const fameJson = JSON.parse(readFileSync(new URL('../../src/data/fame.json', import.meta.url), 'utf8')) as {
  readingNookCost: number
}

interface RoomBox {
  id: string
  locked: boolean
}

async function ready(page: Page): Promise<void> {
  await page.goto('/?debug=1&stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readRooms?: () => RoomBox[] } }).__stage
    return typeof stage?.readRooms === 'function'
  })
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms?: () => RoomBox[] } }).__stage
    return stage?.readRooms?.() ?? []
  })
}

test('Option C seams stay playable with the nook locked and after it opens', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await ready(page)

  const lockedRooms = await readRooms(page)
  expect(lockedRooms.find((room) => room.id === 'reading-nook')?.locked).toBe(true)
  await page.screenshot({ path: 'artifacts/smoke/dh-060-house-locked-nook.png' })

  await page.locator('#fame-editor-amount').fill(String(fameJson.readingNookCost))
  await page.getByRole('button', { name: 'Set', exact: true }).tap()
  await tapHouseAction(page, 'Grow my house')
  await page.getByRole('button', { name: 'Buy' }).tap()
  await expect.poll(async () => {
    const gliding = await page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { read?: () => { gliding: boolean } | null } }).__stage
      return stage?.read?.()?.gliding ?? false
    })
    return gliding
  }).toBe(false)

  const openRooms = await readRooms(page)
  expect(openRooms.find((room) => room.id === 'reading-nook')?.locked).toBe(false)
  await page.screenshot({ path: 'artifacts/smoke/dh-060-house-unlocked-nook.png' })
})
