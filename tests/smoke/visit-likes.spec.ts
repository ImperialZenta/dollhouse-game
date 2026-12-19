import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'
import { tapHouseAction } from './houseActions'

interface VisitorReadout {
  id: string
  name: string
  feetX: number
  feetY: number
  phase: 'door' | 'walking' | 'using' | 'looking' | 'settled'
  using: boolean
  looking: boolean
  targetId: string | null
  usedIds: string[]
  roomId: string
  crossedStairs: boolean
  onStairs: boolean
  walkEndsAtMs: number | null
  sway: number
  doorbell: boolean
}

interface RoomBox {
  id: string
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

const SCOLD = /\b(fail|failed|wrong|bad|sad|disappointed|scold|empty|none left|oh no|try again)\b/i

async function openHouse(page: Page): Promise<void> {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as {
        __stage?: { readVisitor?: () => unknown; presentVisitor?: (id: string) => void }
      }
    ).__stage
    return typeof stage?.readVisitor === 'function' && typeof stage?.presentVisitor === 'function'
  })
  await setElapsed(page, 0)
}

async function setElapsed(page: Page, ms: number): Promise<void> {
  await page.evaluate((elapsed) => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed: (timeMs: number) => void } }).__stage
    stage?.setVisitElapsed(elapsed)
  }, ms)
}

async function present(page: Page, id: string): Promise<void> {
  await page.evaluate((visitorId) => {
    const stage = (window as unknown as { __stage?: { presentVisitor: (visitorId: string) => void } }).__stage
    stage?.presentVisitor(visitorId)
  }, id)
}

async function readVisitor(page: Page): Promise<VisitorReadout> {
  const visitor = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readVisitor: () => VisitorReadout | null } }).__stage
    return stage?.readVisitor() ?? null
  })
  if (!visitor) {
    throw new Error('no visitor is in the house')
  }
  return visitor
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

async function readLabels(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readDoll: () => { labels: string[] } | null } }).__stage
    return stage?.readDoll()?.labels ?? []
  })
}

async function project(page: Page, worldX: number, worldY: number): Promise<{ x: number; y: number }> {
  const point = await page.evaluate(
    ({ worldX, worldY }) => {
      const stage = (
        window as unknown as {
          __stage?: { project: (x: number, y: number) => { x: number; y: number } | null }
        }
      ).__stage
      return stage?.project(worldX, worldY) ?? null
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

async function place(page: Page, itemId: string, room: RoomBox, along: number): Promise<void> {
  const furniture = page.getByRole('button', { name: 'Furniture' })
  await tapHouseAction(page, 'Furniture')
  await page.locator(`.furniture-piece[data-item="${itemId}"]`).tap()
  const cdp = await page.context().newCDPSession(page)
  const spot = openFloor(room, along)
  await tap(page, cdp, await project(page, spot.x, spot.y))
  await expect.poll(async () => (await readPieces(page)).some((piece) => piece.itemId === itemId)).toBe(true)
}

test('with nothing she likes, she looks around the middle of the Living room', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)
  await setElapsed(page, 30_000)
  const arrived = await readVisitor(page)
  expect(arrived.id).toBe('lila')
  expect(arrived.phase).toBe('door')

  await setElapsed(page, 31_000)
  const walking = await readVisitor(page)
  expect(walking.phase).toBe('walking')
  expect(walking.targetId).toBeNull()
  expect(walking.crossedStairs).toBe(false)
  if (walking.walkEndsAtMs === null) {
    throw new Error('the wander has no end')
  }

  await setElapsed(page, walking.walkEndsAtMs + 200)
  const looking = await readVisitor(page)
  expect(looking.phase).toBe('looking')
  expect(looking.looking).toBe(true)
  expect(looking.using).toBe(false)
  const rooms = await readRooms(page)
  const living = rooms.find((room) => room.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  const floorY = living.y + living.height - Math.max(96, living.height * 0.1)
  expect(looking.roomId).toBe('living-room')
  expect(looking.feetX).toBeCloseTo(living.x + living.width / 2, 0)
  expect(looking.feetY).toBeCloseTo(floorY, 0)

  await setElapsed(page, walking.walkEndsAtMs + 3_000 + 200)
  const settled = await readVisitor(page)
  expect(settled.phase).toBe('settled')
  expect(settled.looking).toBe(false)
  expect(settled.id).toBe('lila')
  const labels = await readLabels(page)
  expect(labels.join(' ')).not.toMatch(SCOLD)
  await expect(page.locator('[role="alert"]')).toHaveCount(0)
  await page.screenshot({ path: 'artifacts/smoke/19-visitor-looking.png' })
})

test('a visitor who likes books walks upstairs to the bookshelf and uses it', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)
  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is missing')
  }
  await place(page, 'bookshelf', bedroom, 0.68)
  await present(page, 'bea')
  const waiting = await readVisitor(page)
  expect(waiting.id).toBe('bea')
  expect(waiting.name).toBe('Bea')
  expect(waiting.phase).toBe('door')

  await setElapsed(page, 1_000)
  const walking = await readVisitor(page)
  expect(walking.phase).toBe('walking')
  expect(walking.crossedStairs).toBe(true)
  if (walking.walkEndsAtMs === null) {
    throw new Error('the walk to the bookshelf has no end')
  }

  let sawStairs = false
  for (let step = 1; step < 12; step += 1) {
    const at = 1_000 + ((walking.walkEndsAtMs - 1_000) * step) / 12
    await setElapsed(page, at)
    if ((await readVisitor(page)).onStairs) {
      sawStairs = true
    }
  }
  expect(sawStairs).toBe(true)

  await setElapsed(page, walking.walkEndsAtMs + 200)
  const using = await readVisitor(page)
  expect(using.phase).toBe('using')
  expect(using.using).toBe(true)
  expect(using.roomId).toBe('bedroom')
  const shelf = (await readPieces(page)).find((piece) => piece.itemId === 'bookshelf')
  if (!shelf) {
    throw new Error('the bookshelf is missing')
  }
  expect(using.feetY).toBeCloseTo(shelf.floorY, 0)
  expect(using.feetX < shelf.x - 2 || using.feetX > shelf.x + shelf.width + 2).toBe(true)
  await expect.poll(async () => Math.abs((await readVisitor(page)).sway)).toBeGreaterThan(0.05)

  await setElapsed(page, walking.walkEndsAtMs + 3_900)
  expect((await readVisitor(page)).phase).toBe('using')
  await setElapsed(page, walking.walkEndsAtMs + 4_200)
  const done = await readVisitor(page)
  expect(done.phase).toBe('settled')
  expect(done.usedIds).toEqual([shelf.id])
  await page.screenshot({ path: 'artifacts/smoke/20-visitor-bookshelf.png' })
})

test('she visits the nearer piece first, and follows a piece when it is moved', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)
  const rooms = await readRooms(page)
  const living = rooms.find((room) => room.id === 'living-room')
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!living || !bedroom) {
    throw new Error('the living room or the bedroom is missing')
  }

  await place(page, 'desk', living, 0.48)
  await place(page, 'bookshelf', bedroom, 0.7)
  await present(page, 'bea')
  await setElapsed(page, 1_000)
  const first = await readVisitor(page)
  const desk = (await readPieces(page)).find((piece) => piece.itemId === 'desk')
  const shelf = (await readPieces(page)).find((piece) => piece.itemId === 'bookshelf')
  if (!desk || !shelf || first.walkEndsAtMs === null) {
    throw new Error('the two book pieces or the first walk are missing')
  }
  expect(first.targetId).toBe(desk.id)
  expect(first.phase).toBe('walking')

  await setElapsed(page, first.walkEndsAtMs + 200)
  expect((await readVisitor(page)).phase).toBe('using')
  expect((await readVisitor(page)).targetId).toBe(desk.id)
  await setElapsed(page, first.walkEndsAtMs + 4_200)
  const second = await readVisitor(page)
  expect(second.usedIds).toEqual([desk.id])
  expect(second.targetId).toBe(shelf.id)
  expect(second.crossedStairs).toBe(true)
  if (second.walkEndsAtMs === null) {
    throw new Error('the walk upstairs has no end')
  }
  await setElapsed(page, second.walkEndsAtMs + 4_200)
  const both = await readVisitor(page)
  expect(both.usedIds).toEqual([desk.id, shelf.id])
  expect(both.phase).toBe('settled')

  await setElapsed(page, 0)
  await present(page, 'bea')
  const alone = (await readPieces(page)).find((piece) => piece.itemId === 'desk')
  if (!alone) {
    throw new Error('the desk disappeared')
  }
  await setElapsed(page, 1_000)
  const before = await readVisitor(page)
  expect(before.targetId).toBe(alone.id)
  expect(before.phase).toBe('walking')

  const from = await project(page, alone.x + alone.width / 2, alone.y + alone.height / 2)
  const nextSpot = openFloor(living, 0.78)
  const to = await project(page, nextSpot.x, nextSpot.y)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: from.x + 80, y: from.y - 40, id: 1 }],
  })
  await expect.poll(async () => {
    return page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { readCarry?: () => { phase: string } | null } }).__stage
      return stage?.readCarry?.()?.phase ?? 'down'
    })
  }).toBe('follow')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...to, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => {
    return page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { readCarry?: () => unknown } }).__stage
      return stage?.readCarry?.() ?? null
    })
  }).toBeNull()

  const moved = (await readPieces(page)).find((piece) => piece.id === alone.id)
  if (!moved) {
    throw new Error('the moved desk is missing')
  }
  expect(Math.abs(moved.x - alone.x)).toBeGreaterThan(30)

  await setElapsed(page, 1_050)
  let followed = await readVisitor(page)
  if (followed.phase === 'walking') {
    if (followed.walkEndsAtMs === null) {
      throw new Error('the walk to the moved desk has no end')
    }
    await setElapsed(page, followed.walkEndsAtMs + 200)
    followed = await readVisitor(page)
  }
  expect(followed.phase).toBe('using')
  expect(followed.targetId).toBe(moved.id)
  expect(followed.roomId).toBe('living-room')
  expect(Math.abs(followed.feetX - (moved.x + moved.width / 2))).toBeLessThan(moved.width + 40)
  expect(Math.abs(followed.feetX - (alone.x + alone.width / 2))).toBeGreaterThan(18)
})
