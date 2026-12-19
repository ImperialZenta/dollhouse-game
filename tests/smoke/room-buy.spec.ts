import { mkdir } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'
import { tapHouseAction } from './houseActions'

const fameJson = JSON.parse(readFileSync(new URL('../../src/data/fame.json', import.meta.url), 'utf8')) as {
  readingNookCost: number
}

interface RoomBox {
  id: string
  locked: boolean
  x: number
  y: number
  width: number
  height: number
}

interface StandingPiece {
  id: string
  itemId: string
  roomId: string
  x: number
  y: number
  width: number
  height: number
  floorY: number
}

interface DollSnapshot {
  roomId: string
  feetX: number
  walking: boolean
}

interface VisitorReadout {
  phase: string
  roomId: string
  targetId: string | null
  using: boolean
  walkEndsAtMs: number | null
}

async function ready(page: Page): Promise<void> {
  await page.goto('/?debug=1&stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readWallet?: () => number } }).__stage
    return typeof stage?.readWallet === 'function'
  })
}

async function buyNook(page: Page): Promise<void> {
  const cost = fameJson.readingNookCost
  await page.locator('#fame-editor-amount').fill(String(cost))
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
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms?: () => RoomBox[] } }).__stage
    return stage?.readRooms?.() ?? []
  })
}

async function readPieces(page: Page): Promise<StandingPiece[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readPieces?: () => StandingPiece[] } }).__stage
    return stage?.readPieces?.() ?? []
  })
}

async function project(page: Page, worldX: number, worldY: number): Promise<{ x: number; y: number }> {
  const point = await page.evaluate(
    ({ worldX, worldY }) => {
      const stage = (
        window as unknown as { __stage?: { project?: (x: number, y: number) => { x: number; y: number } | null } }
      ).__stage
      return stage?.project?.(worldX, worldY) ?? null
    },
    { worldX, worldY },
  )
  if (!point) {
    throw new Error('the stage could not project that spot')
  }
  return point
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

test('the doll, a visitor, and furniture can use the Reading Nook after it is bought', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await ready(page)
  await buyNook(page)

  const rooms = await readRooms(page)
  const nook = rooms.find((room) => room.id === 'reading-nook')
  if (!nook || nook.locked) {
    throw new Error('the Reading Nook did not open')
  }

  const cdp = await page.context().newCDPSession(page)
  const furniture = page.getByRole('button', { name: 'Furniture' })
  const chairWorld = openFloor(nook, 0.28)
  await tapHouseAction(page, 'Furniture')
  await page.locator('.furniture-piece[data-item="chair"]').tap()
  await tap(page, cdp, await project(page, chairWorld.x, chairWorld.y))
  await expect.poll(async () => (await readPieces(page)).some((piece) => piece.itemId === 'chair' && piece.roomId === 'reading-nook')).toBe(true)

  const before = (await readPieces(page)).find((piece) => piece.itemId === 'chair')
  if (!before) {
    throw new Error('the chair is not in the Reading Nook')
  }
  const from = await project(page, before.x + before.width / 2, before.y + before.height / 2)
  const moveWorld = openFloor(nook, 0.62)
  const to = await project(page, moveWorld.x, moveWorld.y)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + 48, y: from.y - 36, id: 1 }] })
  await expect.poll(async () => {
    const phase = await page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { readCarry?: () => { phase: string } | null } }).__stage
      return stage?.readCarry?.()?.phase ?? 'down'
    })
    return phase
  }).toBe('follow')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...to, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => {
    const carry = await page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { readCarry?: () => unknown } }).__stage
      return stage?.readCarry?.() ?? null
    })
    return carry
  }).toBeNull()
  const moved = (await readPieces(page)).find((piece) => piece.itemId === 'chair')
  if (!moved) {
    throw new Error('the chair disappeared')
  }
  expect(moved.roomId).toBe('reading-nook')
  expect(Math.abs(moved.x - before.x)).toBeGreaterThan(160)

  const shelfWorld = openFloor(nook, 0.34)
  await tapHouseAction(page, 'Furniture')
  await page.locator('.furniture-piece[data-item="bookshelf"]').tap()
  await tap(page, cdp, await project(page, shelfWorld.x, shelfWorld.y))
  await expect.poll(async () => (await readPieces(page)).some((piece) => piece.itemId === 'bookshelf' && piece.roomId === 'reading-nook')).toBe(true)

  const walkSpot = openFloor(nook, 0.5)
  await tap(page, cdp, await project(page, walkSpot.x, walkSpot.y))
  await page.waitForFunction(
    () => {
      const stage = (window as unknown as { __stage?: { readDoll?: () => { doll: DollSnapshot | null } | null } }).__stage
      const doll = stage?.readDoll?.()?.doll
      return doll?.roomId === 'reading-nook' && doll.walking === false
    },
    undefined,
    { timeout: 45_000 },
  )
  const doll = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readDoll?: () => { doll: DollSnapshot | null } | null } }).__stage
    return stage?.readDoll?.()?.doll ?? null
  })
  expect(doll?.roomId).toBe('reading-nook')
  expect(doll?.walking).toBe(false)

  await page.evaluate(() => {
    const stage = (window as unknown as {
      __stage?: { setVisitElapsed?: (ms: number) => void; presentVisitor?: (id: string) => void }
    }).__stage
    stage?.setVisitElapsed?.(0)
    stage?.presentVisitor?.('bea')
  })
  await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed?: (ms: number) => void } }).__stage
    stage?.setVisitElapsed?.(1_000)
  })
  const walking = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readVisitor?: () => VisitorReadout | null } }).__stage
    return stage?.readVisitor?.() ?? null
  })
  if (!walking || walking.walkEndsAtMs === null) {
    throw new Error('Bea did not start toward the bookshelf')
  }
  expect(walking.targetId).not.toBeNull()
  await page.evaluate((ms) => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed?: (ms: number) => void } }).__stage
    stage?.setVisitElapsed?.(ms)
  }, walking.walkEndsAtMs + 200)
  const using = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readVisitor?: () => VisitorReadout | null } }).__stage
    return stage?.readVisitor?.() ?? null
  })
  expect(using?.phase).toBe('using')
  expect(using?.using).toBe(true)
  expect(using?.roomId).toBe('reading-nook')
  await page.screenshot({ path: 'artifacts/smoke/30-reading-nook-used.png' })
})
