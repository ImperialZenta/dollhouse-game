import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'
import { tapHouseAction } from './houseActions'
import { standFloorY } from './floorStand'

interface FameDisplay {
  fame: number
  x: number
  y: number
  width: number
  height: number
}

interface VisitorSnap {
  phase: string
  feetX: number
  feetY: number
  walkEndsAtMs: number | null
  speechMs: number
  fadeMs: number
  lookAroundMs: number
  useMs: number
}

interface StarSnap {
  text: string
  x: number
  y: number
}

interface LeaveSnap {
  fame: number
  star: StarSnap | null
  bar: { x: number; y: number; width: number; height: number }
  body: { x: number; y: number } | null
}

interface RoomBox {
  id: string
  x: number
  y: number
  width: number
  height: number
}

async function openHouse(page: Page): Promise<void> {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readVisitor?: () => unknown; readFame?: () => unknown } }).__stage
    return typeof stage?.readVisitor === 'function' && typeof stage?.readFame === 'function'
  })
  await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed: (ms: number) => void } }).__stage
    stage?.setVisitElapsed(0)
  })
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomBox[] } }).__stage
    return stage?.readRooms() ?? []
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

async function placePiece(page: Page, itemId: string, room: RoomBox, across: number): Promise<void> {
  await tapHouseAction(page, 'Furniture')
  await page.locator(`.furniture-piece[data-item="${itemId}"]`).tap()
  const side = Math.max(96, Math.min(room.width * 0.06, 288))
  const back = Math.max(112, room.height * 0.14)
  const floorY = standFloorY(room)
  const spot = {
    x: room.x + side + (room.width - side * 2) * across,
    y: (room.y + back + floorY) / 2,
  }
  const cdp = await page.context().newCDPSession(page)
  await tap(page, cdp, await project(page, spot.x, spot.y))
  await expect
    .poll(async () =>
      page.evaluate((id) => {
        const stage = (window as unknown as { __stage?: { readPieces?: () => { itemId: string }[] } }).__stage
        return stage?.readPieces?.().some((piece) => piece.itemId === id) ?? false
      }, itemId),
    )
    .toBe(true)
}

test('a happy visit pays two liked pieces with a rising star', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)
  const rooms = await readRooms(page)
  const living = rooms.find((room) => room.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  await placePiece(page, 'lamp', living, 0.28)
  await placePiece(page, 'plant', living, 0.74)

  const left = await page.evaluate(() => {
    const stage = (
      window as unknown as {
        __stage?: {
          readVisitor: () => VisitorSnap | null
          readFame: () => FameDisplay | null
          setVisitElapsed: (ms: number) => void
          project: (x: number, y: number) => { x: number; y: number } | null
          readVisitClock: () => { elapsedMs: number; nextArrivesAtMs: number | null }
        }
      }
    ).__stage
    if (!stage?.readVisitClock || !stage.readVisitor || !stage.setVisitElapsed || !stage.project || !stage.readFame) {
      return null
    }
    const nextVisitMs = (visitor: VisitorSnap, elapsedMs: number): number => {
      if ((visitor.phase === 'walking' || visitor.phase === 'leaving') && visitor.walkEndsAtMs !== null) {
        return visitor.walkEndsAtMs + 40
      }
      if (visitor.phase === 'using') {
        return elapsedMs + visitor.useMs + 40
      }
      if (visitor.phase === 'looking') {
        return elapsedMs + visitor.lookAroundMs + 40
      }
      if (visitor.phase === 'settled') {
        return elapsedMs + visitor.speechMs + 40
      }
      if (visitor.phase === 'fading') {
        return elapsedMs + visitor.fadeMs + 40
      }
      if (visitor.phase === 'door') {
        return elapsedMs + 1100
      }
      return elapsedMs + 400
    }
    const clock = stage.readVisitClock()
    let elapsed = clock.elapsedMs
    if (!stage.readVisitor() && clock.nextArrivesAtMs !== null) {
      elapsed = clock.nextArrivesAtMs
      stage.setVisitElapsed(elapsed)
    }
    let body: { x: number; y: number } | null = null
    for (let guard = 0; guard < 80; guard += 1) {
      const visitor = stage.readVisitor()
      if (!visitor) {
        break
      }
      const feet = stage.project(visitor.feetX, visitor.feetY)
      if (feet) {
        body = feet
      }
      const next = nextVisitMs(visitor, elapsed)
      elapsed = next > elapsed ? next : elapsed + 200
      stage.setVisitElapsed(elapsed)
    }
    const fame = stage.readFame()
    const star = document.getElementById('fame-float')
    const bar = document.getElementById('fame-readout')
    if (!fame || !bar) {
      return null
    }
    const box = bar.getBoundingClientRect()
    const starBox = star?.getBoundingClientRect()
    return {
      fame: fame.fame,
      star:
        star && starBox
          ? { text: star.textContent ?? '', x: starBox.left + starBox.width / 2, y: starBox.top + starBox.height / 2 }
          : null,
      bar: { x: box.left, y: box.top, width: box.width, height: box.height },
      body,
    } satisfies LeaveSnap
  })

  if (!left) {
    throw new Error('the visit did not finish')
  }
  if (!left.star || !left.body) {
    throw new Error('the floating star should rise as she leaves')
  }
  expect(left.fame).toBe(0)
  expect(left.star.text).toBe('+10 ★')
  expect(Math.abs(left.star.x - left.body.x)).toBeLessThan(48)
  expect(left.star.y).toBeLessThan(left.body.y)
  expect(left.star.y).toBeGreaterThan(left.bar.y + left.bar.height)
  await page.screenshot({ path: 'artifacts/smoke/25-visit-fame-star.png' })

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const stage = (window as unknown as { __stage?: { readFame: () => FameDisplay | null } }).__stage
        return stage?.readFame()?.fame ?? -1
      }),
    )
    .toBe(10)
  await expect.poll(async () => page.locator('#fame-float').count()).toBe(0)
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 10')
  await page.screenshot({ path: 'artifacts/smoke/26-visit-fame-counted.png' })
})

const SCOLD = /\b(fail|failed|failure|wrong|bad|sad|disappointed|scold|empty|none|nothing|oh no|try again|hate|ugly|sorry)\b/i

test('a quiet visit pays the config amount with a warm goodbye', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)

  const left = await page.evaluate(() => {
    const stage = (
      window as unknown as {
        __stage?: {
          readVisitor: () => (VisitorSnap & {
            usedIds: string[]
            bubble: { text: string; mood: string } | null
          }) | null
          readFame: () => FameDisplay | null
          setVisitElapsed: (ms: number) => void
          project: (x: number, y: number) => { x: number; y: number } | null
          readVisitClock: () => { elapsedMs: number; nextArrivesAtMs: number | null }
        }
      }
    ).__stage
    if (!stage?.readVisitClock || !stage.readVisitor || !stage.setVisitElapsed || !stage.project || !stage.readFame) {
      return null
    }
    const nextVisitMs = (visitor: VisitorSnap, elapsedMs: number): number => {
      if ((visitor.phase === 'walking' || visitor.phase === 'leaving') && visitor.walkEndsAtMs !== null) {
        return visitor.walkEndsAtMs + 40
      }
      if (visitor.phase === 'using') {
        return elapsedMs + visitor.useMs + 40
      }
      if (visitor.phase === 'looking') {
        return elapsedMs + visitor.lookAroundMs + 40
      }
      if (visitor.phase === 'settled') {
        return elapsedMs + visitor.speechMs + 40
      }
      if (visitor.phase === 'fading') {
        return elapsedMs + visitor.fadeMs + 40
      }
      if (visitor.phase === 'door') {
        return elapsedMs + 1100
      }
      return elapsedMs + 400
    }
    const clock = stage.readVisitClock()
    let elapsed = clock.elapsedMs
    if (!stage.readVisitor() && clock.nextArrivesAtMs !== null) {
      elapsed = clock.nextArrivesAtMs
      stage.setVisitElapsed(elapsed)
    }
    let body: { x: number; y: number } | null = null
    let goodbye: { text: string; mood: string } | null = null
    const lines: string[] = []
    let used = 0
    for (let guard = 0; guard < 80; guard += 1) {
      const visitor = stage.readVisitor()
      if (!visitor) {
        break
      }
      used = Math.max(used, visitor.usedIds.length)
      if (visitor.bubble) {
        lines.push(visitor.bubble.text)
        if (visitor.phase === 'settled') {
          goodbye = { text: visitor.bubble.text, mood: visitor.bubble.mood }
        }
      }
      const feet = stage.project(visitor.feetX, visitor.feetY)
      if (feet) {
        body = feet
      }
      const next = nextVisitMs(visitor, elapsed)
      elapsed = next > elapsed ? next : elapsed + 200
      stage.setVisitElapsed(elapsed)
    }
    const fame = stage.readFame()
    const star = document.getElementById('fame-float')
    const bar = document.getElementById('fame-readout')
    if (!fame || !bar) {
      return null
    }
    const box = bar.getBoundingClientRect()
    const starBox = star?.getBoundingClientRect()
    const starColor = star ? getComputedStyle(star).color : ''
    return {
      fame: fame.fame,
      used,
      goodbye,
      lines,
      pageText: document.body.innerText,
      star:
        star && starBox
          ? {
              text: star.textContent ?? '',
              x: starBox.left + starBox.width / 2,
              y: starBox.top + starBox.height / 2,
              color: starColor,
            }
          : null,
      bar: { x: box.left, y: box.top, width: box.width, height: box.height },
      body,
    }
  })

  if (!left) {
    throw new Error('the quiet visit did not finish')
  }
  if (!left.star || !left.body || !left.goodbye) {
    throw new Error('the quiet visit should say goodbye and show the rising star')
  }
  expect(left.used).toBe(0)
  expect(left.goodbye.text).toBe('Goodbye, and thank you!')
  expect(left.goodbye.mood).toBe('happy')
  expect(left.lines.join(' ')).not.toMatch(SCOLD)
  expect(left.pageText).not.toMatch(SCOLD)
  expect(left.fame).toBe(0)
  expect(left.star.text).toBe('+1 ★')
  expect(left.star.color).toBe('rgb(226, 179, 64)')
  expect(Math.abs(left.star.x - left.body.x)).toBeLessThan(48)
  expect(left.star.y).toBeLessThan(left.body.y)
  expect(left.star.y).toBeGreaterThan(left.bar.y + left.bar.height)
  await page.screenshot({ path: 'artifacts/smoke/31-quiet-visit-star.png' })

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const stage = (window as unknown as { __stage?: { readFame: () => FameDisplay | null } }).__stage
        return stage?.readFame()?.fame ?? -1
      }),
    )
    .toBe(1)
  await expect.poll(async () => page.locator('#fame-float').count()).toBe(0)
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 1')
  await page.screenshot({ path: 'artifacts/smoke/32-quiet-visit-counted.png' })
})
