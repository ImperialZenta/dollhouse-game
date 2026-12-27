import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'
import { tapHouseAction } from './houseActions'

interface RoomBox {
  id: string
  x: number
  y: number
  width: number
  height: number
}

interface StandingPiece {
  itemId: string
  x: number
  y: number
  width: number
  height: number
  floorY: number
}

interface DollSnapshot {
  roomId: string
  feetX: number
  feetY: number
  floorY: number
  facing: number
  walking: boolean
  sitting: boolean
}

function openFloor(room: RoomBox, along: number): { x: number; y: number } {
  const side = Math.max(96, Math.min(room.width * 0.06, 288))
  const back = Math.max(112, room.height * 0.14)
  const floorDepth = Math.max(96, room.height * 0.1)
  const floorY = room.y + room.height - floorDepth
  const innerLeft = room.x + side
  const innerWidth = Math.max(0, room.width - side * 2)
  return {
    x: innerLeft + innerWidth * along,
    y: (room.y + back + floorY) / 2,
  }
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomBox[] } }).__stage
    return stage?.readRooms() ?? []
  })
}

async function readPieces(page: Page): Promise<StandingPiece[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readPieces?: () => StandingPiece[] } }).__stage
    return stage?.readPieces?.() ?? []
  })
}

async function readDoll(page: Page): Promise<DollSnapshot> {
  const doll = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll ?? null
  })
  if (!doll) {
    throw new Error('the doll is missing')
  }
  return doll
}

async function project(page: Page, worldX: number, worldY: number): Promise<{ x: number; y: number }> {
  const point = await page.evaluate(
    ({ worldX, worldY }) => {
      const stage = (window as unknown as {
        __stage?: { project: (worldX: number, worldY: number) => { x: number; y: number } | null }
      }).__stage
      return stage?.project(worldX, worldY) ?? null
    },
    { worldX, worldY },
  )
  if (!point) {
    throw new Error('the stage could not project that spot')
  }
  return point
}

async function placePiece(page: Page, itemId: string, spot: { x: number; y: number }): Promise<void> {
  const furniture = page.getByRole('button', { name: 'Furniture' })
  const tray = page.getByRole('region', { name: 'Furniture' })
  await tapHouseAction(page, 'Furniture')
  await expect(tray).toBeVisible()
  await page.locator(`.furniture-piece[data-item="${itemId}"]`).tap()
  await expect(tray).toBeHidden()
  const cdp = await page.context().newCDPSession(page)
  await tap(page, cdp, await project(page, spot.x, spot.y))
}

test('sit on a chair, stand to walk, and stand when the chair is put away', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readDoll: () => { doll: unknown } | null } }).__stage
    return stage?.readDoll()?.doll !== null && stage?.readDoll()?.doll !== undefined
  })
  await tapToPlay(page)

  const rooms = await readRooms(page)
  const living = rooms.find((room) => room.id === 'living-room')
  const kitchen = rooms.find((room) => room.id === 'kitchen')
  if (!living || !kitchen) {
    throw new Error('the living room or kitchen is missing')
  }

  const chairSpot = openFloor(living, 0.55)
  const lampSpot = openFloor(kitchen, 0.55)
  await placePiece(page, 'chair', chairSpot)
  await placePiece(page, 'lamp', lampSpot)
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'lamp'])

  const cdp = await page.context().newCDPSession(page)
  const lamp = (await readPieces(page)).find((item) => item.itemId === 'lamp')
  if (!lamp) {
    throw new Error('the lamp is not standing')
  }
  await tap(page, cdp, await project(page, lamp.x + lamp.width / 2, lamp.y + lamp.height / 2))
  await expect(page.locator('#furniture-popup')).toBeVisible()
  await expect(page.locator('#furniture-sit')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Put away' })).toBeVisible()

  const roof = await project(page, living.x + living.width * 0.25, living.y + 4)
  await tap(page, cdp, roof)
  await expect(page.locator('#furniture-popup')).toBeHidden()
  const standFar = openFloor(living, 0.9)
  await tap(page, cdp, await project(page, standFar.x, standFar.y))
  await expect.poll(async () => {
    const doll = await readDoll(page)
    return doll.walking === false && Math.abs(doll.feetX - standFar.x) < 3
  }).toBe(true)
  const parked = await readDoll(page)
  expect(parked.sitting).toBe(false)

  const chair = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!chair) {
    throw new Error('the chair is not standing')
  }
  await tap(page, cdp, await project(page, chair.x + chair.width / 2, chair.y + chair.height / 2))
  const sit = page.getByRole('button', { name: 'Sit' })
  await expect(sit).toBeVisible()
  const sitBox = await sit.boundingBox()
  if (!sitBox) {
    throw new Error('Sit has no box')
  }
  expect(sitBox.width).toBeGreaterThanOrEqual(48)
  expect(sitBox.height).toBeGreaterThanOrEqual(48)

  await sit.tap()
  await expect(page.locator('#furniture-popup')).toBeHidden()
  await expect.poll(async () => (await readDoll(page)).sitting).toBe(true)
  const seated = await readDoll(page)
  expect(seated.walking).toBe(false)
  expect(seated.facing).toBe(1)
  expect(seated.roomId).toBe('living-room')
  expect(seated.feetX).toBeCloseTo(chair.x + chair.width / 2, 0)
  expect(seated.feetY).toBeLessThan(seated.floorY - 4)
  expect(seated.feetY).toBeGreaterThan(chair.y)
  await page.screenshot({ path: 'artifacts/smoke/16-sit.png' })

  const saved = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_STORAGE_KEY)
  if (!saved) {
    throw new Error('the house was not saved')
  }
  const record = JSON.parse(saved) as {
    doll: { spot: { room: string; along: number; facing: number }; sitting?: unknown }
  }
  expect(record.doll.spot.facing).toBe(1)
  expect(record.doll.spot.room).toBe('living-room')
  expect(record.doll.sitting).toBeUndefined()
  expect(Object.keys(record.doll.spot).sort()).toEqual(['along', 'facing', 'room'])

  await page.reload()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await tapToPlay(page)
  await expect.poll(async () => {
    const doll = await readDoll(page).catch(() => null)
    const chairBack = (await readPieces(page)).some((item) => item.itemId === 'chair')
    return doll !== null && doll.sitting === false && chairBack
  }).toBe(true)
  const restored = await readDoll(page)
  expect(Math.abs(restored.feetY - restored.floorY)).toBeLessThan(2)
  expect(restored.sitting).toBe(false)

  const chairAgain = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!chairAgain) {
    throw new Error('the chair did not come back')
  }
  const cdpAgain = await page.context().newCDPSession(page)
  await tap(page, cdpAgain, await project(page, chairAgain.x + chairAgain.width / 2, chairAgain.y + chairAgain.height / 2))
  await page.getByRole('button', { name: 'Sit' }).tap()
  await expect.poll(async () => (await readDoll(page)).sitting).toBe(true)

  const away = openFloor(living, 0.28)
  await tap(page, cdpAgain, await project(page, away.x, away.y))
  await expect.poll(async () => {
    const doll = await readDoll(page)
    return doll.sitting === false && doll.walking === false && Math.abs(doll.feetX - away.x) < 3
  }).toBe(true)
  const stood = await readDoll(page)
  expect(Math.abs(stood.feetY - stood.floorY)).toBeLessThan(2)
  expect(stood.feetX).toBeCloseTo(away.x, 0)

  const chairLeft = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!chairLeft) {
    throw new Error('the chair left before Put away')
  }
  await tap(page, cdpAgain, await project(page, chairLeft.x + chairLeft.width / 2, chairLeft.y + chairLeft.height / 2))
  await page.getByRole('button', { name: 'Sit' }).tap()
  await expect.poll(async () => (await readDoll(page)).sitting).toBe(true)
  const satOn = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!satOn) {
    throw new Error('the chair left while she was sitting')
  }
  await tap(page, cdpAgain, await project(page, satOn.x + satOn.width / 2, satOn.y + satOn.height / 2))
  await page.getByRole('button', { name: 'Put away' }).tap()
  await expect.poll(async () => (await readPieces(page)).some((item) => item.itemId === 'chair')).toBe(false)
  const beside = await readDoll(page)
  expect(beside.sitting).toBe(false)
  expect(beside.walking).toBe(false)
  expect(Math.abs(beside.feetY - beside.floorY)).toBeLessThan(2)
  expect(beside.feetY).toBeGreaterThan(satOn.y + satOn.height * 0.5)
  const clearOfChair = beside.feetX <= satOn.x || beside.feetX >= satOn.x + satOn.width
  expect(clearOfChair).toBe(true)
})
