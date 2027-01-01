import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'

interface Camera {
  scrollX: number
  scrollY: number
  zoom: number
}

interface DollSnapshot {
  feetX: number
  feetY: number
  walking: boolean
  hairAngle: number
}

interface RoomRect {
  id: string
  x: number
  y: number
  width: number
  height: number
}

async function readDoll(page: Page): Promise<DollSnapshot> {
  const doll = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll ?? null
  })
  if (!doll) {
    throw new Error('the doll is missing. Open the preview with ?stageHook.')
  }
  return doll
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

async function readRooms(page: Page): Promise<RoomRect[]> {
  const rooms = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomRect[] } }).__stage
    return stage?.readRooms() ?? []
  })
  if (rooms.length === 0) {
    throw new Error('the rooms are missing. Open the preview with ?stageHook.')
  }
  return rooms
}

function worldToScreen(
  worldX: number,
  worldY: number,
  camera: Camera,
  view: { width: number; height: number },
): { x: number; y: number } {
  const zoom = camera.zoom > 0 ? camera.zoom : 1
  return {
    x: view.width / 2 + (worldX - camera.scrollX - view.width / 2) * zoom,
    y: view.height / 2 + (worldY - camera.scrollY - view.height / 2) * zoom,
  }
}

test('standing hair stays still, then swings while she walks and settles when she stops', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    return Boolean(stage?.readDoll()?.doll)
  })

  const restSamples: number[] = []
  for (let sample = 0; sample < 8; sample += 1) {
    restSamples.push((await readDoll(page)).hairAngle)
    await page.waitForTimeout(80)
  }
  for (const angle of restSamples) {
    expect(Math.abs(angle)).toBeLessThan(0.01)
  }

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }
  const rooms = await readRooms(page)
  const living = rooms.find((placed) => placed.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  const start = await readDoll(page)
  const camera = await readCamera(page)
  const screen = worldToScreen(living.x + living.width * 0.82, living.y + living.height * 0.62, camera, view)
  const cdp = await page.context().newCDPSession(page)
  await tap(page, cdp, screen)

  await page.waitForFunction((fromX) => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    const doll = stage?.readDoll()?.doll
    return Boolean(doll?.walking) && doll !== null && doll !== undefined && Math.abs(doll.feetX - fromX) > 8
  }, start.feetX)

  let peak = 0
  for (let sample = 0; sample < 10; sample += 1) {
    const doll = await readDoll(page)
    peak = Math.max(peak, Math.abs(doll.hairAngle))
    await page.waitForTimeout(50)
  }
  expect(peak).toBeGreaterThan(0.02)
  expect(peak).toBeLessThanOrEqual((10 * Math.PI) / 180 + 0.001)

  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll?.walking === false
  })
  await page.waitForTimeout(700)
  const settled = await readDoll(page)
  expect(settled.walking).toBe(false)
  expect(Math.abs(settled.hairAngle)).toBeLessThan(0.03)
})
