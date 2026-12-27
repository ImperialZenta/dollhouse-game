import { readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { openHouseActions, tapHouseAction } from './houseActions'

const fameJson = JSON.parse(readFileSync(new URL('../../src/data/fame.json', import.meta.url), 'utf8')) as {
  readingNookCost: number
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('the control has no box')
  }
  return box
}

async function houseReady(page: Page): Promise<void> {
  const maker = page.locator('#doll-maker')
  if (await maker.isVisible()) {
    await finishDollMaker(page)
  }
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readWallet?: () => number } }).__stage
    return typeof stage?.readWallet === 'function'
  })
}

async function readWallet(page: Page): Promise<number> {
  const fame = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readWallet?: () => number } }).__stage
    return stage?.readWallet?.()
  })
  if (fame === undefined) {
    throw new Error('the wallet is missing. Open the preview with ?stageHook.')
  }
  return fame
}

async function nookLocked(page: Page): Promise<boolean> {
  const locked = await page.evaluate(() => {
    const stage = (window as unknown as {
      __stage?: { readRooms?: () => { id: string; locked: boolean }[] }
    }).__stage
    const room = stage?.readRooms?.().find((entry) => entry.id === 'reading-nook')
    return room?.locked
  })
  if (locked === undefined) {
    throw new Error('the Reading Nook is missing from the house')
  }
  return locked
}

test('Grow my house shows the Reading Nook cost and how much fame is still needed', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  const cost = fameJson.readingNookCost
  expect(cost).toBe(30)

  await page.goto('/?debug=1&stageHook=1')
  await houseReady(page)

  await openHouseActions(page)
  const grow = page.locator('#grow-house-button')
  const panel = page.getByRole('region', { name: 'Grow my house' })
  await expect(panel).toBeHidden()

  const growBox = await boxOf(grow)
  expect(growBox.width).toBeGreaterThanOrEqual(64)
  expect(growBox.height).toBeGreaterThanOrEqual(64)

  await tapHouseAction(page, 'Grow my house')
  await expect(grow).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toBeVisible()

  const card = page.locator('.shop-card')
  await expect(card).toHaveCount(1)
  await expect(card).toContainText('Add the Reading Nook')
  await expect(card).toContainText(`Costs ${cost} fame`)
  await expect(card).toContainText('You have 0 fame')
  await expect(card).toContainText(`${cost} more fame`)
  await expect(card).toHaveAttribute('data-cost', String(cost))
  await expect(card).toHaveAttribute('data-fame', '0')

  const picture = card.locator('.shop-room')
  await expect(picture).toBeVisible()
  const pictureColour = await picture.evaluate((node) => getComputedStyle(node).backgroundColor)
  expect(pictureColour).toBe('rgb(169, 180, 201)')

  const buy = page.getByRole('button', { name: 'Buy' })
  const close = page.locator('#shop-close')
  for (const control of [buy, close]) {
    const box = await boxOf(control)
    expect(box.width).toBeGreaterThanOrEqual(64)
    expect(box.height).toBeGreaterThanOrEqual(64)
  }
  await expect(buy).toBeDisabled()
  const waiting = await buy.evaluate((node) => {
    const style = getComputedStyle(node)
    return { background: style.backgroundColor, color: style.color }
  })
  expect(waiting.background).toBe('rgb(183, 177, 166)')
  expect(waiting.color).toBe('rgb(92, 86, 78)')

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }
  const panelBox = await boxOf(panel)
  const clipped = await panel.evaluate((node) => node.scrollHeight - node.clientHeight)
  expect(clipped).toBeLessThanOrEqual(1)
  expect(panelBox.height).toBeLessThanOrEqual(280)
  const menuBox = await boxOf(page.locator('#radial-toggle'))
  const lock = { x: view.width - 16 - 72, y: view.height - 16 - 72, width: 72, height: 72 }
  expect(overlaps(panelBox, menuBox)).toBe(false)
  expect(overlaps(panelBox, lock)).toBe(false)
  await page.screenshot({ path: 'artifacts/smoke/28-shop.png' })

  await page.locator('#fame-editor-amount').fill('15')
  await page.getByRole('button', { name: 'Set', exact: true }).tap()
  await expect(card).toContainText('You have 15 fame')
  await expect(card).toContainText('15 more fame')
  await expect(card).toHaveAttribute('data-fame', '15')
  await expect(buy).toBeDisabled()
  expect(await readWallet(page)).toBe(15)

  await page.locator('#fame-editor-amount').fill(String(cost))
  await page.getByRole('button', { name: 'Set', exact: true }).tap()
  await expect(card).toContainText(`You have ${cost} fame`)
  await expect(card.locator('.shop-shortfall')).toBeHidden()
  await expect(buy).toBeEnabled()
  const ready = await buy.evaluate((node) => getComputedStyle(node).backgroundColor)
  expect(ready).toBe('rgb(239, 228, 210)')

  const before = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { read?: () => { scrollX: number; scrollY: number; zoom: number } | null } }).__stage
    return stage?.read?.() ?? null
  })
  if (!before) {
    throw new Error('the camera is missing before the buy')
  }

  await buy.tap()
  // Sample the 700 ms reveal glide before slower DOM checks, so a busy runner
  // cannot finish the glide before this assertion.
  await expect
    .poll(async () => {
      const gliding = await page.evaluate(() => {
        const stage = (window as unknown as { __stage?: { read?: () => { gliding: boolean } | null } }).__stage
        return stage?.read?.()?.gliding
      })
      return gliding
    })
    .toBe(true)

  const sparkle = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readSparkle?: () => { showing: boolean; shown: boolean } } }).__stage
    return stage?.readSparkle?.() ?? null
  })
  expect(sparkle?.shown).toBe(true)
  expect(sparkle?.showing).toBe(true)

  expect(await readWallet(page)).toBe(0)
  expect(await nookLocked(page)).toBe(false)
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 0')
  await expect(panel).toBeHidden()
  await expect(grow).toHaveAttribute('aria-expanded', 'false')

  const labels = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readDoll?: () => { labels: string[] } | null } }).__stage
    return stage?.readDoll?.()?.labels ?? []
  })
  expect(labels).toContain('Reading Nook')
  expect(labels.some((label) => label.includes('Locked'))).toBe(false)

  await expect.poll(async () => {
    const gliding = await page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { read?: () => { gliding: boolean } | null } }).__stage
      return stage?.read?.()?.gliding
    })
    return gliding
  }).toBe(false)

  const after = await page.evaluate(() => {
    const stage = (window as unknown as {
      __stage?: {
        read?: () => { scrollX: number; scrollY: number; zoom: number } | null
        readRooms?: () => { id: string; x: number; y: number; width: number; height: number }[]
      }
    }).__stage
    const camera = stage?.read?.()
    const nook = stage?.readRooms?.().find((room) => room.id === 'reading-nook')
    if (!camera || !nook) {
      return null
    }
    return { camera, nook }
  })
  if (!after) {
    throw new Error('the Reading Nook camera is missing')
  }
  const distance = (camera: { scrollX: number; scrollY: number; zoom: number }, nook: { x: number; y: number; width: number; height: number }) => {
    const zoom = camera.zoom > 0 ? camera.zoom : 1
    const screenX = view.width / 2 + (nook.x + nook.width / 2 - camera.scrollX - view.width / 2) * zoom
    const screenY = view.height / 2 + (nook.y + nook.height / 2 - camera.scrollY - view.height / 2) * zoom
    return Math.hypot(screenX - view.width / 2, screenY - view.height / 2)
  }
  expect(distance(after.camera, after.nook)).toBeLessThan(distance(before, after.nook))
  expect(distance(after.camera, after.nook)).toBeLessThan(80)
  await page.screenshot({ path: 'artifacts/smoke/29-reading-nook.png' })

  await tapHouseAction(page, 'Grow my house')
  await expect(panel).toBeVisible()
  await expect(card).toContainText('You have it')
  await expect(card).toHaveAttribute('data-owned', 'true')
  await expect(card.locator('.shop-shortfall')).toBeHidden()
  await expect(buy).toBeDisabled()
  const ownedInk = await buy.evaluate((node) => getComputedStyle(node).backgroundColor)
  expect(ownedInk).toBe('rgb(183, 177, 166)')
  await buy.evaluate((node) => {
    node.removeAttribute('disabled')
    node.click()
  })
  expect(await readWallet(page)).toBe(0)
  expect(await nookLocked(page)).toBe(false)
  await expect(card).toContainText('You have it')

  await close.tap()
  await expect(panel).toBeHidden()
  await expect(grow).toHaveAttribute('aria-expanded', 'false')

  await page.reload()
  await houseReady(page)
  await expect(page.getByRole('region', { name: 'Grow my house' })).toBeHidden()
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 0')
  expect(await readWallet(page)).toBe(0)
  expect(await nookLocked(page)).toBe(false)
  await tapHouseAction(page, 'Grow my house')
  await expect(card).toContainText('You have it')
  await expect(card).toHaveAttribute('data-owned', 'true')
})
