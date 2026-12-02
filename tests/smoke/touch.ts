import type { CDPSession, Page } from '@playwright/test'

export interface Point {
  x: number
  y: number
}

interface TouchPoint extends Point {
  id: number
}

async function dispatch(cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: TouchPoint[]): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
}

export async function drag(
  page: Page,
  cdp: CDPSession,
  from: Point,
  to: Point,
  durationMs: number,
  beforeRelease?: () => Promise<void>,
): Promise<void> {
  const steps = Math.max(2, Math.round(durationMs / 16))
  await dispatch(cdp, 'touchStart', [{ ...from, id: 1 }])
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps
    await dispatch(cdp, 'touchMove', [
      { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, id: 1 },
    ])
    await page.waitForTimeout(durationMs / steps)
  }
  if (beforeRelease) {
    await beforeRelease()
  }
  await dispatch(cdp, 'touchEnd', [])
}

/**
 * Move a finger from one point to another and release it.
 * Three events are enough to lift a piece out of the tray. There is no
 * per-step sleep: the call ends when the browser has taken the events.
 * Timed flicks still go through {@link drag}.
 */
export async function dragTo(
  cdp: CDPSession,
  from: Point,
  to: Point,
  beforeRelease?: () => Promise<void>,
): Promise<void> {
  const steps = 3
  await dispatch(cdp, 'touchStart', [{ ...from, id: 1 }])
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps
    await dispatch(cdp, 'touchMove', [
      { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, id: 1 },
    ])
  }
  if (beforeRelease) {
    await beforeRelease()
  }
  await dispatch(cdp, 'touchEnd', [])
}

export async function pinch(
  page: Page,
  cdp: CDPSession,
  center: Point,
  startGap: number,
  endGap: number,
  durationMs: number,
): Promise<void> {
  const steps = Math.max(2, Math.round(durationMs / 16))
  const fingers = (gap: number): TouchPoint[] => [
    { x: center.x - gap / 2, y: center.y, id: 1 },
    { x: center.x + gap / 2, y: center.y, id: 2 },
  ]
  await dispatch(cdp, 'touchStart', fingers(startGap))
  for (let step = 1; step <= steps; step += 1) {
    const gap = startGap + (endGap - startGap) * (step / steps)
    await dispatch(cdp, 'touchMove', fingers(gap))
    await page.waitForTimeout(durationMs / steps)
  }
  await dispatch(cdp, 'touchEnd', [])
}

export async function hold(page: Page, cdp: CDPSession, point: Point, durationMs: number): Promise<void> {
  await dispatch(cdp, 'touchStart', [{ ...point, id: 1 }])
  await page.waitForTimeout(durationMs)
  await dispatch(cdp, 'touchEnd', [])
}

export async function tap(page: Page, cdp: CDPSession, point: Point): Promise<void> {
  await dispatch(cdp, 'touchStart', [{ ...point, id: 1 }])
  await page.waitForTimeout(40)
  await dispatch(cdp, 'touchEnd', [])
}
