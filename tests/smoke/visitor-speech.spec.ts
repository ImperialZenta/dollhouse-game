import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'
import { tapHouseAction } from './houseActions'
import { standFloorY } from './floorStand'

interface SpeechBubble {
  text: string
  mood: 'happy' | 'kind'
  fontPx: number
  facePx: number
  x: number
  y: number
}

interface VisitorReadout {
  id: string
  phase: 'door' | 'walking' | 'using' | 'looking' | 'settled'
  speechMs: number
  walkEndsAtMs: number | null
  bubble: SpeechBubble | null
}

interface RoomBox {
  id: string
  x: number
  y: number
  width: number
  height: number
}

const SCOLD = /\b(fail|failed|wrong|bad|sad|disappointed|scold|empty|none left|oh no|try again|hate|ugly)\b/i

async function openHouse(page: Page): Promise<void> {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readVisitor?: () => unknown } }).__stage
    return typeof stage?.readVisitor === 'function'
  })
  await setElapsed(page, 0)
}

async function setElapsed(page: Page, ms: number): Promise<void> {
  await page.evaluate((elapsed) => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed: (timeMs: number) => void } }).__stage
    stage?.setVisitElapsed(elapsed)
  }, ms)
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

async function placeLamp(page: Page, room: RoomBox): Promise<void> {
  await tapHouseAction(page, 'Furniture')
  await page.locator('.furniture-piece[data-item="lamp"]').tap()
  const side = Math.max(96, Math.min(room.width * 0.06, 288))
  const back = Math.max(112, room.height * 0.14)
  const floorY = standFloorY(room)
  const spot = {
    x: room.x + side + (room.width - side * 2) * 0.62,
    y: (room.y + back + floorY) / 2,
  }
  const cdp = await page.context().newCDPSession(page)
  await tap(page, cdp, await project(page, spot.x, spot.y))
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const stage = (window as unknown as { __stage?: { readPieces?: () => { itemId: string }[] } }).__stage
        return stage?.readPieces?.().some((piece) => piece.itemId === 'lamp') ?? false
      }),
    )
    .toBe(true)
}

function requireBubble(visitor: VisitorReadout): SpeechBubble {
  if (!visitor.bubble) {
    throw new Error('the speech bubble is missing')
  }
  return visitor.bubble
}

test('a happy bubble names the lamp while she uses it', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)
  const rooms = await readRooms(page)
  const living = rooms.find((room) => room.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  await placeLamp(page, living)

  await setElapsed(page, 30_000)
  const arrived = await readVisitor(page)
  expect(arrived.id).toBe('lila')
  expect(arrived.phase).toBe('door')
  expect(arrived.bubble).toBeNull()

  await setElapsed(page, 31_000)
  const walking = await readVisitor(page)
  expect(walking.phase).toBe('walking')
  expect(walking.bubble).toBeNull()
  if (walking.walkEndsAtMs === null) {
    throw new Error('the walk to the lamp has no end')
  }

  await setElapsed(page, walking.walkEndsAtMs + 80)
  const using = await readVisitor(page)
  expect(using.phase).toBe('using')
  const bubble = requireBubble(using)
  expect(bubble.text).toBe('Ooh, a cosy lamp!')
  expect(bubble.mood).toBe('happy')
  expect(bubble.fontPx).toBeGreaterThanOrEqual(20)
  expect(bubble.facePx).toBeGreaterThanOrEqual(48)
  expect(bubble.text).not.toMatch(SCOLD)
  const onScreen = await project(page, bubble.x, bubble.y)
  const view = page.viewportSize()
  if (!view) {
    throw new Error('the viewport is missing')
  }
  expect(onScreen.x).toBeGreaterThan(48)
  expect(onScreen.x).toBeLessThan(view.width - 48)
  expect(onScreen.y).toBeGreaterThan(20)
  expect(onScreen.y).toBeLessThan(view.height - 20)
  await page.screenshot({ path: 'artifacts/smoke/21-visitor-happy-bubble.png' })

  await setElapsed(page, walking.walkEndsAtMs + using.speechMs + 40)
  const quiet = await readVisitor(page)
  expect(quiet.phase).toBe('using')
  expect(quiet.bubble).toBeNull()
})

test('a kind bubble appears when she has nothing she likes', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)
  await setElapsed(page, 30_000)
  expect((await readVisitor(page)).bubble).toBeNull()

  await setElapsed(page, 31_000)
  const walking = await readVisitor(page)
  expect(walking.phase).toBe('walking')
  expect(walking.bubble).toBeNull()
  if (walking.walkEndsAtMs === null) {
    throw new Error('the wander has no end')
  }

  await setElapsed(page, walking.walkEndsAtMs + 80)
  const looking = await readVisitor(page)
  expect(looking.phase).toBe('looking')
  const bubble = requireBubble(looking)
  expect(bubble.text).toBe('What a lovely house!')
  expect(bubble.mood).toBe('kind')
  expect(bubble.fontPx).toBeGreaterThanOrEqual(20)
  expect(bubble.text).not.toMatch(SCOLD)
  await page.screenshot({ path: 'artifacts/smoke/22-visitor-kind-bubble.png' })

  await setElapsed(page, walking.walkEndsAtMs + looking.speechMs + 40)
  const later = await readVisitor(page)
  expect(later.bubble).toBeNull()
  expect(later.phase === 'looking' || later.phase === 'settled').toBe(true)

  const labels = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readDoll: () => { labels: string[] } | null } }).__stage
    return stage?.readDoll()?.labels ?? []
  })
  expect([...labels, bubble.text].join(' ')).not.toMatch(SCOLD)
  await expect(page.locator('[role="alert"]')).toHaveCount(0)
})
