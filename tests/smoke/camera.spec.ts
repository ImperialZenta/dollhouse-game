import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { drag, pinch, tap } from './touch'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface Camera {
  scrollX: number
  scrollY: number
  zoom: number
  locked: boolean
  gliding: boolean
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

async function settled(page: Page): Promise<Camera> {
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { gliding: boolean } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.gliding === false
  })
  return readCamera(page)
}

test('drag, flick, pinch, lock, and a drag while locked', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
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

  const beforeDrag = await settled(page)
  await drag(page, cdp, center, { x: center.x + 120, y: center.y }, 400)
  const afterDrag = await settled(page)
  expect(afterDrag.scrollX).toBeLessThan(beforeDrag.scrollX - 40)
  expect(afterDrag.locked).toBe(false)
  await page.screenshot({ path: 'artifacts/smoke/01-drag.png' })

  const beforeFlick = afterDrag
  await drag(page, cdp, { x: center.x + 80, y: center.y }, { x: center.x - 40, y: center.y }, 50)
  await page.waitForTimeout(120)
  const duringGlide = await readCamera(page)
  expect(duringGlide.scrollX).toBeGreaterThan(beforeFlick.scrollX + 20)
  const afterFlick = await settled(page)
  expect(afterFlick.gliding).toBe(false)
  expect(afterFlick.scrollX).toBeGreaterThan(duringGlide.scrollX - 2)
  await page.screenshot({ path: 'artifacts/smoke/02-flick.png' })

  const beforePinch = afterFlick
  const worldBefore = beforePinch.scrollX + view.width / 2
  await pinch(page, cdp, center, 140, 320, 400)
  const afterPinch = await settled(page)
  const worldAfter = afterPinch.scrollX + view.width / 2
  expect(afterPinch.zoom).toBeGreaterThan(beforePinch.zoom + 0.05)
  expect(Math.abs(worldAfter - worldBefore)).toBeLessThan(40)
  await page.screenshot({ path: 'artifacts/smoke/03-pinch.png' })

  const lock = { x: view.width - 52, y: view.height - 52 }
  await tap(page, cdp, lock)
  const locked = await settled(page)
  expect(locked.locked).toBe(true)
  expect(locked.zoom).toBeGreaterThan(afterPinch.zoom)
  await page.screenshot({ path: 'artifacts/smoke/04-lock.png' })

  await drag(page, cdp, center, { x: center.x - 160, y: center.y + 80 }, 400)
  const afterLockedDrag = await settled(page)
  expect(afterLockedDrag.locked).toBe(true)
  expect(afterLockedDrag.scrollX).toBeCloseTo(locked.scrollX, 0)
  expect(afterLockedDrag.scrollY).toBeCloseTo(locked.scrollY, 0)
  expect(afterLockedDrag.zoom).toBeCloseTo(locked.zoom, 1)
  await page.screenshot({ path: 'artifacts/smoke/05-drag-while-locked.png' })

  expect(await page.evaluate(() => window.scrollX)).toBe(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})
