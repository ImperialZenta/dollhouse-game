import { expect, test, type Page } from '@playwright/test'
import { drag } from './touch'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface Camera {
  scrollX: number
  scrollY: number
  zoom: number
  locked: boolean
  gliding: boolean
  paused: boolean
}

async function readCamera(page: Page): Promise<Camera> {
  const camera = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { read: () => Camera | null } }).__stage
    return stage?.read() ?? null
  })
  if (!camera) {
    throw new Error('window.__stage is missing. Open the preview with ?stageHook.')
  }
  return camera
}

test('Done asks for fullscreen and hides Tap to play', async ({ page }) => {
  await page.addInitScript(() => {
    const log: string[] = []
    ;(window as unknown as { __sideways?: string[] }).__sideways = log
    const prototype = HTMLElement.prototype
    prototype.requestFullscreen = () => {
      log.push('fullscreen')
      return Promise.resolve()
    }
    const orientation = screen.orientation
    if (orientation) {
      Object.defineProperty(orientation, 'lock', {
        configurable: true,
        value: (mode: string) => {
          log.push(`lock:${mode}`)
          return Promise.resolve()
        },
      })
    }
  })

  await page.goto('/')
  const button = page.locator('#tap-to-play')
  const size = await button.evaluate((element) => {
    const style = getComputedStyle(element)
    return { width: Number.parseFloat(style.minWidth), height: Number.parseFloat(style.minHeight) }
  })
  expect(size.width).toBeGreaterThanOrEqual(64)
  expect(size.height).toBeGreaterThanOrEqual(64)

  await finishDollMaker(page)
  await expect(button).toBeHidden()
  await expect.poll(async () => page.evaluate(() => (window as unknown as { __sideways?: string[] }).__sideways ?? [])).toEqual([
    'fullscreen',
    'lock:landscape',
  ])
  await expect(page.getByRole('status')).toBeHidden()
})

test('an upright tablet covers the house and pauses it', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { zoom: number } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.zoom > 0
  })
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  const cdp = await page.context().newCDPSession(page)
  const center = { x: view.width / 2, y: view.height / 2 }
  const before = await readCamera(page)
  await drag(page, cdp, center, { x: center.x + 140, y: center.y }, 300)
  const moved = await readCamera(page)
  expect(moved.paused).toBe(false)
  expect(moved.scrollX).toBeLessThan(before.scrollX - 20)

  await page.setViewportSize({ width: 800, height: 1280 })
  const cover = page.getByRole('status')
  await expect(cover).toBeVisible()
  await expect(cover).toContainText('Please turn your tablet sideways')
  await expect(page.locator('#turn-cover svg')).toBeVisible()
  await expect(page.locator('#game')).toHaveCSS('visibility', 'hidden')

  const frozen = await readCamera(page)
  expect(frozen.paused).toBe(true)
  await drag(page, cdp, { x: 200, y: 200 }, { x: 40, y: 200 }, 300)
  await page.waitForTimeout(400)
  const paused = await readCamera(page)
  expect(paused.paused).toBe(true)
  expect(paused.scrollX).toBe(frozen.scrollX)
  expect(paused.scrollY).toBe(frozen.scrollY)
  expect(paused.zoom).toBe(frozen.zoom)

  await page.setViewportSize({ width: view.width, height: view.height })
  await expect(cover).toBeHidden()
  await expect(page.locator('#game')).toHaveCSS('visibility', 'visible')

  const resumed = await readCamera(page)
  expect(resumed.paused).toBe(false)
  expect(resumed.scrollX).toBe(frozen.scrollX)
  expect(resumed.scrollY).toBe(frozen.scrollY)
  expect(resumed.zoom).toBe(frozen.zoom)

  // A later landscape resize redraws the house. The camera must stay on the
  // same scroll, including the exact float the pause held.
  await page.evaluate(() => window.dispatchEvent(new Event('resize')))
  await page.waitForTimeout(200)
  const redrawn = await readCamera(page)
  expect(redrawn.scrollX).toBe(frozen.scrollX)
  expect(redrawn.scrollY).toBe(frozen.scrollY)
  expect(redrawn.zoom).toBe(frozen.zoom)

  await drag(page, cdp, center, { x: center.x - 140, y: center.y }, 300)
  const after = await readCamera(page)
  expect(after.scrollX).toBeGreaterThan(resumed.scrollX + 20)
})

test('opening upright never shows a portrait house', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 })
  await page.goto('/?stageHook=1')
  await expect(page.getByRole('status')).toContainText('Please turn your tablet sideways')
  await expect(page.locator('#game')).toHaveCSS('visibility', 'hidden')
  await expect(page.getByRole('button', { name: 'Tap to play' })).toBeHidden()

  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.getByRole('status')).toBeHidden()
  await expect(page.locator('#game')).toHaveCSS('visibility', 'visible')
  await expect(page.getByRole('heading', { name: 'Dress up' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tap to play' })).toBeHidden()
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { zoom: number } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.zoom > 0
  })
})
