import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface DollColours {
  skin: string
  body: string
  hair: string
  top: string
  dress: string
  shoes: string
  accessory: string
}

interface VisitorReadout {
  id: string
  name: string
  feetX: number
  feetY: number
  colours: DollColours
  doorbell: boolean
  door: { x: number; y: number; width: number; height: number }
  bell: { x: number; y: number; radius: number }
}

interface RoomRect {
  id: string
  x: number
  y: number
  width: number
  height: number
}

interface StairRect {
  id: string
  lowerId: string
  x: number
  y: number
  width: number
  height: number
}

async function readVisitor(page: Page): Promise<VisitorReadout | null> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readVisitor: () => VisitorReadout | null } }).__stage
    return stage?.readVisitor() ?? null
  })
}

async function setElapsed(page: Page, ms: number): Promise<void> {
  await page.evaluate((elapsed) => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed: (timeMs: number) => void } }).__stage
    stage?.setVisitElapsed(elapsed)
  }, ms)
}

test('a visitor arrives at the front door and a second one does not', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as {
        __stage?: { readDoll: () => { doll: unknown } | null; readVisitor: () => unknown }
      }
    ).__stage
    return Boolean(stage?.readDoll()?.doll) && typeof stage?.readVisitor === 'function'
  })

  await setElapsed(page, 0)
  expect(await readVisitor(page)).toBeNull()
  await setElapsed(page, 29_999)
  expect(await readVisitor(page)).toBeNull()

  await setElapsed(page, 30_000)
  const arrived = await readVisitor(page)
  if (!arrived) {
    throw new Error('the first visitor should be at the door when the arrival time is up')
  }
  expect(arrived.id).toBe('lila')
  expect(arrived.name).toBe('Lila')
  expect(arrived.doorbell).toBe(true)
  expect(arrived.bell.y).toBeGreaterThan(arrived.door.y)
  expect(arrived.bell.y).toBeLessThan(arrived.door.y + arrived.bell.radius)
  expect(arrived.bell.x).toBeGreaterThan(arrived.door.x)
  expect(arrived.bell.x).toBeLessThan(arrived.door.x + arrived.door.width)
  expect(arrived.feetX).toBeGreaterThan(arrived.door.x + arrived.door.width)
  expect(arrived.feetY).toBeCloseTo(arrived.door.y + arrived.door.height, 0)

  const player = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: { colours: DollColours } | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll?.colours ?? null
  })
  if (!player) {
    throw new Error('the child doll is missing')
  }
  const channels = ['skin', 'body', 'hair', 'top', 'dress', 'shoes', 'accessory'] as const
  for (const channel of channels) {
    expect(arrived.colours[channel].toLowerCase()).not.toBe(player[channel].toLowerCase())
  }

  const rooms = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomRect[] } }).__stage
    return stage?.readRooms() ?? []
  })
  const living = rooms.find((room) => room.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  expect(arrived.feetX).toBeGreaterThan(living.x)
  expect(arrived.feetX).toBeLessThan(living.x + living.width)
  expect(arrived.door.x).toBeGreaterThanOrEqual(living.x)
  expect(arrived.door.x).toBeLessThan(living.x + living.width * 0.25)

  const stairs = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readStairs: () => StairRect[] } }).__stage
    return stage?.readStairs() ?? []
  })
  const flight = stairs.find((stair) => stair.lowerId === 'living-room')
  if (!flight) {
    throw new Error('the living-room stairs are missing')
  }
  expect(arrived.feetX).toBeGreaterThan(flight.x + flight.width)

  await setElapsed(page, 30_200)
  const popping = await readVisitor(page)
  expect(popping?.doorbell).toBe(true)
  expect(popping?.id).toBe('lila')
  await page.screenshot({ path: 'artifacts/smoke/18-visitor.png' })

  await setElapsed(page, 31_000)
  const quiet = await readVisitor(page)
  expect(quiet?.id).toBe('lila')
  expect(quiet?.name).toBe('Lila')
  expect(quiet?.doorbell).toBe(false)

  await setElapsed(page, 151_000)
  const still = await readVisitor(page)
  expect(still?.id).toBe('lila')
  expect(still?.name).toBe('Lila')
  expect(still?.doorbell).toBe(false)
})
