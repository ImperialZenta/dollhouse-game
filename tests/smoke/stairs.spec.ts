import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { tap } from './touch'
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
  locked: boolean
  x: number
  y: number
  width: number
  height: number
}

interface StairShaft {
  id: string
  lowerId: string
  upperId: string
  x: number
  y: number
  width: number
  height: number
  climb: { x: number; y: number }[]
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

async function readStairs(page: Page): Promise<StairShaft[]> {
  const stairs = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readStairs: () => StairShaft[] } }).__stage
    return stage?.readStairs() ?? []
  })
  if (stairs.length === 0) {
    throw new Error('the stairs are missing. Open the preview with ?stageHook.')
  }
  return stairs
}

function worldToScreen(worldX: number, worldY: number, camera: Camera, view: { width: number; height: number }): { x: number; y: number } {
  const zoom = camera.zoom > 0 ? camera.zoom : 1
  return {
    x: view.width / 2 + (worldX - camera.scrollX - view.width / 2) * zoom,
    y: view.height / 2 + (worldY - camera.scrollY - view.height / 2) * zoom,
  }
}

async function track(
  page: Page,
  ms: number,
  onSample?: (sample: DollSnapshot) => Promise<void>,
): Promise<DollSnapshot[]> {
  const samples: DollSnapshot[] = []
  const start = Date.now()
  let sawWalking = false
  while (Date.now() - start < ms) {
    const sample = await readDoll(page)
    samples.push(sample)
    if (onSample) {
      await onSample(sample)
    }
    if (sample.walking) {
      sawWalking = true
    }
    if (sawWalking && !sample.walking) {
      break
    }
    await page.waitForTimeout(40)
  }
  return samples
}

test('she climbs the foyer stairs to the Bedroom while the Reading Nook stays locked', async ({ page }) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
  })

  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: unknown } | null; readStairs: () => unknown[] } }
    ).__stage
    return Boolean(stage?.readDoll()?.doll) && (stage?.readStairs().length ?? 0) > 0
  })
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  const cdp = await page.context().newCDPSession(page)
  const rooms = await readRooms(page)
  const living = rooms.find((placed) => placed.id === 'living-room')
  const foyer = rooms.find((placed) => placed.id === 'foyer')
  const kitchen = rooms.find((placed) => placed.id === 'kitchen')
  const bedroom = rooms.find((placed) => placed.id === 'bedroom')
  const hall = rooms.find((placed) => placed.id === 'upper-hall')
  const nook = rooms.find((placed) => placed.id === 'reading-nook')
  const stairs = await readStairs(page)
  const flight = stairs[0]
  if (!living || !foyer || !kitchen || !bedroom || !hall || !nook || !flight) {
    throw new Error('the house or the stairway is missing')
  }
  expect(stairs).toHaveLength(1)
  expect(flight.lowerId).toBe('foyer')
  expect(flight.upperId).toBe('upper-hall')
  expect(flight.x).toBeGreaterThanOrEqual(living.x + living.width - 2)
  expect(flight.x + flight.width).toBeLessThanOrEqual(kitchen.x + 2)
  expect(nook.locked).toBe(true)
  expect(flight.y).toBeCloseTo(hall.y + 989, 0)
  expect(flight.y + flight.height).toBeCloseTo(foyer.y + 989, 0)

  const floorTap = async (worldX: number, worldY: number) => {
    const camera = await readCamera(page)
    const screen = worldToScreen(worldX, worldY, camera, view)
    expect(screen.x).toBeGreaterThan(8)
    expect(screen.x).toBeLessThan(view.width - 8)
    expect(screen.y).toBeGreaterThan(8)
    expect(screen.y).toBeLessThan(view.height - 8)
    await tap(page, cdp, screen)
  }

  const bedroomX = bedroom.x + bedroom.width * 0.62
  const bedroomY = bedroom.y + bedroom.height * 0.62
  await floorTap(bedroomX, bedroomY)
  const goingUp = await track(page, 45_000)
  expect(goingUp.some((sample) => inShaft(sample, flight))).toBe(true)
  expect(noLeap(goingUp, flight.height)).toBe(true)
  expect(feetTouchStairs(goingUp, flight)).toBe(true)
  await page.screenshot({ path: 'artifacts/smoke/13-stairs-climb.png' })
  const upstairs = goingUp[goingUp.length - 1]
  if (!upstairs) {
    throw new Error('the climb produced no samples')
  }
  expect(upstairs.walking).toBe(false)
  expect(upstairs.roomId).toBe('bedroom')
  expect(upstairs.feetX).toBeCloseTo(bedroomX, 0)
  expect(upstairs.feetY).toBeCloseTo(upstairs.floorY, 0)
  expect(upstairs.floorY).toBeCloseTo(bedroom.y + 989, 0)
  expect(errors).toEqual([])

  const nookX = nook.x + nook.width * 0.5
  const nookY = nook.y + nook.height * 0.62
  await floorTap(nookX, nookY)
  await page.waitForTimeout(800)
  const afterNookTap = await readDoll(page)
  expect(afterNookTap.roomId).toBe('bedroom')
  expect(afterNookTap.walking).toBe(false)

  const kitchenX = kitchen.x + kitchen.width * 0.45
  const kitchenY = kitchen.y + kitchen.height * 0.62
  await floorTap(kitchenX, kitchenY)
  const goingDown = await track(page, 45_000)
  expect(goingDown.some((sample) => inShaft(sample, flight))).toBe(true)
  expect(noLeap(goingDown, flight.height)).toBe(true)
  expect(feetTouchStairs(goingDown, flight)).toBe(true)
  const downstairs = goingDown[goingDown.length - 1]
  if (!downstairs) {
    throw new Error('the descent produced no samples')
  }
  expect(downstairs.walking).toBe(false)
  expect(downstairs.roomId).toBe('kitchen')
  expect(downstairs.feetX).toBeCloseTo(kitchenX, 0)
  expect(downstairs.feetY).toBeCloseTo(downstairs.floorY, 0)
  await page.screenshot({ path: 'artifacts/smoke/14-stairs-kitchen.png' })

  await floorTap(bedroomX, bedroomY)
  const lowerY = flight.y + flight.height
  const upperY = flight.y
  let onTheWay: DollSnapshot | null = null
  const started = Date.now()
  while (Date.now() - started < 20_000) {
    const sample = await readDoll(page)
    const climbed = (lowerY - sample.feetY) / Math.max(lowerY - upperY, 1)
    if (sample.walking && climbed > 0.18 && climbed < 0.42 && inShaft(sample, flight)) {
      onTheWay = sample
      break
    }
    await page.waitForTimeout(30)
  }
  if (!onTheWay) {
    throw new Error('she did not pass the lower half of the stairs')
  }

  const livingX = living.x + living.width * 0.72
  await floorTap(livingX, living.y + living.height * 0.62)

  const finish: DollSnapshot[] = []
  const finishStart = Date.now()
  while (Date.now() - finishStart < 45_000) {
    const sample = await readDoll(page)
    finish.push(sample)
    const atSpot = Math.abs(sample.feetX - livingX) < 30 && Math.abs(sample.feetY - lowerY) < 8
    if (atSpot && !sample.walking) {
      break
    }
    await page.waitForTimeout(40)
  }
  expect(reachedLowerFloorBeforeSpot(finish, lowerY, livingX)).toBe(true)
  expect(noLeap(finish, flight.height)).toBe(true)
  const home = finish[finish.length - 1]
  if (!home) {
    throw new Error('the retarget produced no samples')
  }
  expect(home.walking).toBe(false)
  expect(home.roomId).toBe('living-room')
  expect(home.feetX).toBeCloseTo(livingX, 0)
  expect(home.feetY).toBeCloseTo(home.floorY, 0)
  expect(home.floorY).toBeCloseTo(living.y + 989, 0)
  expect(errors).toEqual([])
  await page.screenshot({ path: 'artifacts/smoke/15-stairs-retarget.png' })

  const runner = await page.evaluate(() => {
    const stage = (
      window as unknown as {
        __stage?: { readRunner: () => { colour: string; defaultColour: string } | null }
      }
    ).__stage
    return stage?.readRunner() ?? null
  })
  expect(runner?.defaultColour).toBe('#8fa88a')
  expect(runner?.colour).toBe('#8fa88a')
  await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { setRunnerColour: (colour: string) => void } }).__stage
    stage?.setRunnerColour('#c45c78')
  })
  const recoloured = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readRunner: () => { colour: string } | null } }
    ).__stage
    return stage?.readRunner()?.colour ?? null
  })
  expect(recoloured).toBe('#c45c78')
})

test('the upper foyer floor has no railing left of the stair top, and the stair newel stays', async ({ page }) => {
  await page.goto('/assets/rooms/upper-hall.png')
  const hall = await samplePng(page, [
    [500, 1040],
    [700, 1048],
    [900, 1020],
    [414, 1040],
    [1062, 1040],
  ])
  for (const pixel of hall) {
    expect(pixel.a).toBe(255)
    // The old balustrade used dark rail and spindle wood around rgb(96,62,34) and rgb(146,98,54).
    expect(pixel.r).toBeGreaterThan(170)
    expect(pixel.g).toBeGreaterThan(120)
  }

  await page.goto('/assets/house/stairs.png')
  const newel = await samplePng(page, [
    [1130, 80],
    [1130, 110],
  ])
  for (const pixel of newel) {
    expect(pixel.a).toBe(255)
    expect(pixel.r).toBeGreaterThan(90)
    expect(pixel.g).toBeGreaterThan(60)
  }
})

async function samplePng(
  page: Page,
  points: readonly (readonly [number, number])[],
): Promise<{ r: number; g: number; b: number; a: number }[]> {
  return page.evaluate(async (samplePoints) => {
    const image = document.querySelector('img')
    if (!image) {
      throw new Error('the art image is missing')
    }
    if (!image.complete) {
      await image.decode()
    }
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('the art canvas is missing')
    }
    context.drawImage(image, 0, 0)
    return samplePoints.map(([x, y]) => {
      const pixel = context.getImageData(x, y, 1, 1).data
      return { r: pixel[0] ?? 0, g: pixel[1] ?? 0, b: pixel[2] ?? 0, a: pixel[3] ?? 0 }
    })
  }, points)
}

function feetTouchStairs(samples: readonly DollSnapshot[], flight: StairShaft): boolean {
  let saw = false
  for (const sample of samples) {
    if (!inShaft(sample, flight)) {
      continue
    }
    saw = true
    if (distanceToClimb(flight.climb, sample.feetX, sample.feetY) > 6) {
      return false
    }
  }
  return saw
}

function distanceToClimb(climb: readonly { x: number; y: number }[], x: number, y: number): number {
  let best = Number.POSITIVE_INFINITY
  for (let index = 1; index < climb.length; index += 1) {
    const start = climb[index - 1]
    const end = climb[index]
    if (!start || !end) {
      continue
    }
    const dx = end.x - start.x
    const dy = end.y - start.y
    const denom = dx * dx + dy * dy
    let along = 0
    if (denom > 0.0001) {
      along = ((x - start.x) * dx + (y - start.y) * dy) / denom
      along = Math.min(1, Math.max(0, along))
    }
    best = Math.min(best, Math.hypot(x - (start.x + dx * along), y - (start.y + dy * along)))
  }
  return best
}

function inShaft(sample: DollSnapshot, flight: StairShaft): boolean {
  const insideX = sample.feetX >= flight.x - 2 && sample.feetX <= flight.x + flight.width + 2
  const betweenFloors = sample.feetY < flight.y + flight.height - 4 && sample.feetY > flight.y + 4
  return insideX && betweenFloors
}

function reachedLowerFloorBeforeSpot(samples: readonly DollSnapshot[], lowerY: number, spotX: number): boolean {
  for (const sample of samples) {
    const atSpot = Math.abs(sample.feetX - spotX) < 30 && Math.abs(sample.feetY - lowerY) < 8
    if (atSpot) {
      return false
    }
    if (Math.abs(sample.feetY - lowerY) < 24 && Math.abs(sample.feetX - spotX) > 40) {
      return true
    }
  }
  return false
}

function noLeap(samples: readonly DollSnapshot[], stairHeight: number): boolean {
  for (let index = 1; index < samples.length; index += 1) {
    const prev = samples[index - 1]
    const next = samples[index]
    if (!prev || !next) {
      return false
    }
    if (Math.hypot(next.feetX - prev.feetX, next.feetY - prev.feetY) > stairHeight * 0.55) {
      return false
    }
  }
  return true
}
