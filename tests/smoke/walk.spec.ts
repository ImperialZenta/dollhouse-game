import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { drag, tap } from './touch'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface Camera {
  scrollX: number
  scrollY: number
  zoom: number
}

interface DollSnapshot {
  roomId: string
  feetX: number
  feetY: number
  floorY: number
  facing: 1 | -1
  walking: boolean
}

interface RoomRect {
  id: string
  level: string
  locked: boolean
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

function worldToScreen(worldX: number, worldY: number, camera: Camera, view: { width: number; height: number }): { x: number; y: number } {
  const zoom = camera.zoom > 0 ? camera.zoom : 1
  return {
    x: view.width / 2 + (worldX - camera.scrollX - view.width / 2) * zoom,
    y: view.height / 2 + (worldY - camera.scrollY - view.height / 2) * zoom,
  }
}

async function waitUntil(page: Page, walking: boolean): Promise<void> {
  await page.waitForFunction((expected) => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: { walking: boolean } | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll?.walking === expected
  }, walking)
}

test('tap a floor spot to walk, and ignore walls, the ceiling, outside and drags', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
  })

  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: unknown } | null } }
    ).__stage
    return stage?.readDoll()?.doll !== null && stage?.readDoll()?.doll !== undefined
  })
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  const cdp = await page.context().newCDPSession(page)
  const rooms = await readRooms(page)
  const living = rooms.find((placed) => placed.id === 'living-room')
  const kitchen = rooms.find((placed) => placed.id === 'kitchen')
  if (!living || !kitchen) {
    throw new Error('the living room or kitchen is missing')
  }

  const start = await readDoll(page)
  expect(start.roomId).toBe('living-room')
  expect(start.walking).toBe(false)

  const floorTap = async (worldX: number, worldY: number) => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const camera = await readCamera(page)
      const screen = worldToScreen(worldX, worldY, camera, view)
      const onScreen =
        screen.x > 40 && screen.x < view.width - 40 && screen.y > 40 && screen.y < view.height - 40
      if (onScreen) {
        await tap(page, cdp, screen)
        return
      }
      const from = { x: view.width / 2, y: view.height * 0.55 }
      const dx = screen.x < 40 ? 240 : screen.x > view.width - 40 ? -240 : 0
      const dy = screen.y < 40 ? 180 : screen.y > view.height - 40 ? -180 : 0
      await drag(page, cdp, from, { x: from.x + dx, y: from.y + dy }, 280)
      await page.waitForTimeout(500)
    }
    throw new Error('the floor tap stayed off screen')
  }

  const center = worldToScreen(start.feetX, start.feetY - 40, await readCamera(page), view)
  await drag(page, cdp, center, { x: center.x + 160, y: center.y }, 400)
  const afterDrag = await readDoll(page)
  expect(afterDrag.walking).toBe(false)
  expect(afterDrag.feetX).toBeCloseTo(start.feetX, 0)
  expect(afterDrag.feetY).toBeCloseTo(start.feetY, 0)
  expect(afterDrag.roomId).toBe('living-room')

  await tap(page, cdp, { x: 8, y: 4 })
  await floorTap(living.x + living.width / 2, living.y + 6)
  await floorTap(living.x + 6, living.y + living.height * 0.55)
  await page.waitForTimeout(200)
  const stayed = await readDoll(page)
  expect(stayed.walking).toBe(false)
  expect(stayed.feetX).toBeCloseTo(start.feetX, 0)
  expect(stayed.feetY).toBeCloseTo(start.feetY, 0)
  expect(errors).toEqual([])

  const sameRoomX = living.x + living.width * 0.82
  const sameRoomY = living.y + living.height * 0.62
  await floorTap(sameRoomX, sameRoomY)
  await waitUntil(page, true)
  const moving = await readDoll(page)
  expect(moving.facing).toBe(1)
  expect(moving.feetY).toBeCloseTo(start.floorY, 0)
  await waitUntil(page, false)
  const arrived = await readDoll(page)
  expect(arrived.walking).toBe(false)
  expect(arrived.roomId).toBe('living-room')
  expect(arrived.feetX).toBeCloseTo(sameRoomX, 0)
  expect(arrived.feetY).toBeCloseTo(arrived.floorY, 0)
  await page.screenshot({ path: 'artifacts/smoke/10-walk-same-room.png' })

  const kitchenX = kitchen.x + kitchen.width * 0.55
  const kitchenY = kitchen.y + kitchen.height * 0.62
  await floorTap(kitchenX, kitchenY)
  await waitUntil(page, true)
  await page.waitForTimeout(280)
  const mid = await readDoll(page)
  expect(mid.walking).toBe(true)
  const backX = living.x + living.width * 0.28
  const trip = Math.abs(backX - mid.feetX)
  await floorTap(backX, living.y + living.height * 0.62)
  const turned = await readDoll(page)
  expect(turned.facing).toBe(-1)
  expect(turned.feetY).toBeCloseTo(mid.feetY, 0)
  expect(Math.abs(turned.feetX - backX)).toBeGreaterThan(trip * 0.25)
  expect(errors).toEqual([])
  await waitUntil(page, false)
  const backed = await readDoll(page)
  expect(backed.roomId).toBe('living-room')
  expect(backed.feetX).toBeCloseTo(backX, 0)

  await floorTap(kitchenX, kitchenY)
  await waitUntil(page, true)
  await page.screenshot({ path: 'artifacts/smoke/11-walk-toward-kitchen.png' })
  await waitUntil(page, false)
  const inKitchen = await readDoll(page)
  expect(inKitchen.walking).toBe(false)
  expect(inKitchen.roomId).toBe('kitchen')
  expect(inKitchen.feetX).toBeCloseTo(kitchenX, 0)
  expect(inKitchen.feetY).toBeCloseTo(inKitchen.floorY, 0)
  expect(errors).toEqual([])
  await page.screenshot({ path: 'artifacts/smoke/12-walk-kitchen.png' })
})
