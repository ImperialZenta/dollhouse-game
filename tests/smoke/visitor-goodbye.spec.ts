import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface SpeechBubble {
  text: string
  mood: 'happy' | 'kind'
  fontPx: number
}

interface VisitorReadout {
  id: string
  phase: 'door' | 'walking' | 'using' | 'looking' | 'settled' | 'leaving' | 'fading' | 'gone'
  speechMs: number
  fadeMs: number
  lookAroundMs: number
  alpha: number
  feetX: number
  feetY: number
  door: { x: number; y: number; width: number; height: number }
  walkEndsAtMs: number | null
  bubble: SpeechBubble | null
}

interface VisitClockReadout {
  phase: 'first' | 'after-leave'
  presentId: string | null
  nextArrivesAtMs: number | null
}

const SCOLD = /\b(fail|failed|wrong|bad|sad|disappointed|scold|empty|none left|oh no|try again|hate|ugly)\b/i

async function openHouse(page: Page): Promise<void> {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readVisitor?: () => unknown; readVisitClock?: () => unknown } }).__stage
    return typeof stage?.readVisitor === 'function' && typeof stage?.readVisitClock === 'function'
  })
  await setElapsed(page, 0)
}

async function setElapsed(page: Page, ms: number): Promise<void> {
  await page.evaluate((elapsed) => {
    const stage = (window as unknown as { __stage?: { setVisitElapsed: (timeMs: number) => void } }).__stage
    stage?.setVisitElapsed(elapsed)
  }, ms)
}

async function readVisitor(page: Page): Promise<VisitorReadout | null> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readVisitor: () => VisitorReadout | null } }).__stage
    return stage?.readVisitor() ?? null
  })
}

async function readClock(page: Page): Promise<VisitClockReadout> {
  const clock = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readVisitClock: () => VisitClockReadout | null } }
    ).__stage
    return stage?.readVisitClock() ?? null
  })
  if (!clock) {
    throw new Error('the visit clock is missing')
  }
  return clock
}

function requireVisitor(visitor: VisitorReadout | null, why: string): VisitorReadout {
  if (!visitor) {
    throw new Error(why)
  }
  return visitor
}

test('she says goodbye, fades at the front door, and the next countdown starts', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await openHouse(page)

  await setElapsed(page, 30_000)
  const arrived = requireVisitor(await readVisitor(page), 'Lila should be at the door')
  expect(arrived.id).toBe('lila')
  expect(arrived.phase).toBe('door')
  expect(arrived.bubble).toBeNull()
  const doorX = arrived.feetX
  const doorY = arrived.feetY

  await setElapsed(page, 31_000)
  const walking = requireVisitor(await readVisitor(page), 'she should be walking in')
  expect(walking.phase).toBe('walking')
  if (walking.walkEndsAtMs === null) {
    throw new Error('the wander has no end')
  }

  await setElapsed(page, walking.walkEndsAtMs + 80)
  const looking = requireVisitor(await readVisitor(page), 'she should be looking around')
  expect(looking.phase).toBe('looking')
  expect(looking.bubble?.text).toBe('What a lovely house!')

  await setElapsed(page, walking.walkEndsAtMs + looking.lookAroundMs + 80)
  const goodbye = requireVisitor(await readVisitor(page), 'she should be saying goodbye')
  expect(goodbye.phase).toBe('settled')
  expect(goodbye.id).toBe('lila')
  if (!goodbye.bubble) {
    throw new Error('the goodbye bubble is missing')
  }
  expect(goodbye.bubble.text).toMatch(/goodbye/i)
  expect(goodbye.bubble.text).toMatch(/thank you/i)
  expect(goodbye.bubble.mood).toBe('happy')
  expect(goodbye.bubble.fontPx).toBeGreaterThanOrEqual(20)
  expect(goodbye.bubble.text).not.toMatch(SCOLD)
  await page.screenshot({ path: 'artifacts/smoke/23-visitor-goodbye.png' })

  await setElapsed(page, walking.walkEndsAtMs + looking.lookAroundMs + goodbye.speechMs + 80)
  const leaving = requireVisitor(await readVisitor(page), 'she should be walking to the door')
  expect(leaving.phase).toBe('leaving')
  expect(leaving.bubble).toBeNull()
  if (leaving.walkEndsAtMs === null) {
    throw new Error('the walk to the door has no end')
  }

  await setElapsed(page, leaving.walkEndsAtMs + Math.floor(leaving.fadeMs / 2))
  const fading = requireVisitor(await readVisitor(page), 'she should be fading in the doorway')
  expect(fading.phase).toBe('fading')
  expect(fading.alpha).toBeGreaterThan(0.4)
  expect(fading.alpha).toBeLessThan(0.6)
  expect(fading.feetX).toBeLessThan(doorX)
  const doorMid = fading.door.x + fading.door.width / 2
  expect(Math.abs(fading.feetX - doorMid)).toBeLessThan(fading.door.width)
  expect(Math.abs(fading.feetY - doorY)).toBeLessThan(2)
  await page.screenshot({ path: 'artifacts/smoke/24-visitor-fade.png' })

  await setElapsed(page, leaving.walkEndsAtMs + leaving.fadeMs + 40)
  expect(await readVisitor(page)).toBeNull()
  const clock = await readClock(page)
  expect(clock.presentId).toBeNull()
  expect(clock.phase).toBe('after-leave')
  if (clock.nextArrivesAtMs === null) {
    throw new Error('the next arrival has no time')
  }

  await setElapsed(page, clock.nextArrivesAtMs - 1)
  expect(await readVisitor(page)).toBeNull()
  const stillWaiting = await readClock(page)
  expect(stillWaiting.phase).toBe('after-leave')
  expect(stillWaiting.presentId).toBeNull()

  await setElapsed(page, clock.nextArrivesAtMs)
  const next = requireVisitor(await readVisitor(page), 'the next visitor should be at the door')
  expect(next.id).toBe('nia')
  expect(next.phase).toBe('door')
  expect(next.bubble).toBeNull()
  expect(Math.abs(next.feetX - doorX)).toBeLessThan(2)
  expect(Math.abs(next.feetY - doorY)).toBeLessThan(2)
})
