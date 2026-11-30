import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { drag, pinch } from './touch'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface Camera {
  zoom: number
  gliding: boolean
}

interface DollSnapshot {
  roomId: string
  feetX: number
  feetY: number
  floorY: number
  height: number
  roomHeight: number
  sway: number
}

interface DollReadout {
  doll: DollSnapshot | null
  labels: string[]
}

async function readDoll(page: Page): Promise<DollReadout> {
  const readout = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readDoll: () => DollReadout | null } }).__stage
    return stage?.readDoll() ?? null
  })
  if (!readout?.doll) {
    throw new Error('the doll is missing. Open the preview with ?stageHook.')
  }
  return readout
}

async function readZoom(page: Page): Promise<number> {
  const zoom = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { read: () => Camera | null } }).__stage
    return stage?.read()?.zoom ?? null
  })
  if (zoom === null) {
    throw new Error('window.__stage is missing. Open the preview with ?stageHook.')
  }
  return zoom
}

test('a doll stands in the living room and scales with the house', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readDoll: () => DollReadout | null } }).__stage
    return stage?.readDoll()?.doll !== null && stage?.readDoll()?.doll !== undefined
  })
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  const first = await readDoll(page)
  const doll = first.doll
  if (!doll) {
    throw new Error('the doll is missing')
  }
  expect(doll.roomId).toBe('living-room')
  expect(doll.feetY).toBeCloseTo(doll.floorY, 1)
  expect(doll.height / doll.roomHeight).toBeGreaterThan(0.3)
  expect(doll.height / doll.roomHeight).toBeLessThan(0.36)
  const labels = first.labels.join('\n')
  expect(labels).toMatch(/Living room/)
  expect(labels).not.toMatch(/hunger|thirst|stamina|energy|mood|meter/i)
  await page.screenshot({ path: 'artifacts/smoke/06-doll.png' })

  const sways: number[] = []
  for (let sample = 0; sample < 5; sample += 1) {
    const readout = await readDoll(page)
    const standing = readout.doll
    if (!standing) {
      throw new Error('the doll disappeared while idling')
    }
    sways.push(standing.sway)
    expect(standing.feetX).toBeCloseTo(doll.feetX, 1)
    expect(standing.feetY).toBeCloseTo(doll.feetY, 1)
    await page.waitForTimeout(200)
  }
  expect(new Set(sways.map((sway) => sway.toFixed(4))).size).toBeGreaterThan(1)
  await page.screenshot({ path: 'artifacts/smoke/07-doll-idle.png' })

  const cdp = await page.context().newCDPSession(page)
  const center = { x: view.width / 2, y: view.height / 2 }
  const beforeZoom = await readZoom(page)
  await pinch(page, cdp, center, 140, 320, 400)
  const zoomed = await readDoll(page)
  const zoomedDoll = zoomed.doll
  if (!zoomedDoll) {
    throw new Error('the doll disappeared after zoom')
  }
  expect(await readZoom(page)).toBeGreaterThan(beforeZoom + 0.05)
  expect(zoomedDoll.feetX).toBeCloseTo(doll.feetX, 1)
  expect(zoomedDoll.feetY).toBeCloseTo(doll.floorY, 1)
  expect(zoomedDoll.height).toBeCloseTo(doll.height, 1)
  await page.screenshot({ path: 'artifacts/smoke/08-doll-zoomed.png' })

  await drag(page, cdp, center, { x: center.x + 140, y: center.y }, 400)
  const scrolled = await readDoll(page)
  const scrolledDoll = scrolled.doll
  if (!scrolledDoll) {
    throw new Error('the doll disappeared after scrolling')
  }
  expect(scrolledDoll.feetX).toBeCloseTo(doll.feetX, 1)
  expect(scrolledDoll.feetY).toBeCloseTo(doll.floorY, 1)
  await page.screenshot({ path: 'artifacts/smoke/09-doll-scrolled.png' })
})
