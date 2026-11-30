import { readFileSync } from 'node:fs'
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
  facing: 1 | -1
  walking: boolean
}

interface LayerPoint {
  id: string
  x: number
  y: number
}

interface RoomRect {
  id: string
  x: number
  y: number
  width: number
  height: number
}

const CLOTHING = ['hair', 'top', 'dress', 'shoes', 'accessory'] as const

const dollColours = JSON.parse(readFileSync(new URL('../../src/data/doll.json', import.meta.url), 'utf8')).colours as Record<
  (typeof CLOTHING)[number],
  string
>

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

async function readPose(page: Page): Promise<{ doll: DollSnapshot; layers: LayerPoint[] }> {
  const pose = await page.evaluate(() => {
    const stage = (
      window as unknown as {
        __stage?: {
          readDoll: () => { doll: DollSnapshot | null } | null
          readLayers: () => LayerPoint[]
        }
      }
    ).__stage
    const doll = stage?.readDoll()?.doll ?? null
    const layers = stage?.readLayers() ?? []
    return doll ? { doll, layers } : null
  })
  if (!pose || pose.layers.length === 0) {
    throw new Error('the doll layers are missing. Open the preview with ?stageHook.')
  }
  return pose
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

function worldToScreen(
  worldX: number,
  worldY: number,
  camera: Camera,
  view: { width: number; height: number },
): { x: number; y: number } {
  const zoom = camera.zoom > 0 ? camera.zoom : 1
  return {
    x: view.width / 2 + (worldX - camera.scrollX - view.width / 2) * zoom,
    y: view.height / 2 + (worldY - camera.scrollY - view.height / 2) * zoom,
  }
}

async function sample(page: Page, part: string): Promise<string> {
  const colour = await page.evaluate((name) => {
    const canvas = document.querySelector<HTMLCanvasElement>('#doll-preview')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      return null
    }
    const x = Number(canvas.dataset[`${name}X`])
    const y = Number(canvas.dataset[`${name}Y`])
    const pixel = ctx.getImageData(x, y, 1, 1).data
    const channel = (value: number | undefined) => (value ?? 0).toString(16).padStart(2, '0')
    return `#${channel(pixel[0])}${channel(pixel[1])}${channel(pixel[2])}`
  }, part)
  if (!colour) {
    throw new Error('the doll picture is missing')
  }
  return colour
}

function offsets(layers: LayerPoint[], doll: DollSnapshot): LayerPoint[] {
  return layers.map((layer) => ({
    id: layer.id,
    x: layer.x - doll.feetX,
    y: layer.y - doll.feetY,
  }))
}

test('the maker and the house doll share locked clothing layers', async ({ page }) => {
  test.setTimeout(90_000)
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')

  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()
  for (const part of CLOTHING) {
    expect(await sample(page, part)).toBe(dollColours[part])
  }
  const places = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#doll-preview')
    if (!canvas) {
      return []
    }
    return ['hair', 'top', 'dress', 'shoes', 'accessory', 'skin'].map((name) => {
      return `${canvas.dataset[`${name}X`]},${canvas.dataset[`${name}Y`]}`
    })
  })
  expect(new Set(places).size).toBe(places.length)
  await page.screenshot({ path: 'artifacts/smoke/14-layered-maker.png' })

  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readLayers: () => unknown[] } }
    ).__stage
    return (stage?.readLayers().length ?? 0) > 0
  })
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }
  const rooms = await readRooms(page)
  const living = rooms.find((placed) => placed.id === 'living-room')
  const bedroom = rooms.find((placed) => placed.id === 'bedroom')
  if (!living || !bedroom) {
    throw new Error('the living room or bedroom is missing')
  }

  const cdp = await page.context().newCDPSession(page)
  const floorTap = async (worldX: number, worldY: number) => {
    const camera = await readCamera(page)
    const screen = worldToScreen(worldX, worldY, camera, view)
    expect(screen.x).toBeGreaterThan(8)
    expect(screen.x).toBeLessThan(view.width - 8)
    expect(screen.y).toBeGreaterThan(8)
    expect(screen.y).toBeLessThan(view.height - 8)
    await tap(page, cdp, screen)
  }

  const start = await readDoll(page)
  expect(start.roomId).toBe('living-room')
  await floorTap(living.x + living.width * 0.82, living.y + living.height * 0.62)
  await page.waitForFunction((fromX) => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    const doll = stage?.readDoll()?.doll
    return Boolean(doll?.walking) && doll !== null && doll !== undefined && Math.abs(doll.feetX - fromX) > 8
  }, start.feetX)
  const movingPose = await readPose(page)
  const moving = movingPose.doll
  const movingLayers = offsets(movingPose.layers, moving)
  expect(movingLayers.map((layer) => layer.id)).toEqual(['body', 'dress', 'shoes', 'top', 'hair', 'face', 'accessory'])

  await page.waitForFunction((fromX) => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    const doll = stage?.readDoll()?.doll
    return Boolean(doll?.walking) && doll !== null && doll !== undefined && Math.abs(doll.feetX - fromX) > 8
  }, moving.feetX)
  const laterPose = await readPose(page)
  const later = laterPose.doll
  expect(later.facing).toBe(moving.facing)
  const laterLayers = offsets(laterPose.layers, later)
  expect(laterLayers.map((layer) => layer.id)).toEqual(movingLayers.map((layer) => layer.id))
  for (let index = 0; index < movingLayers.length; index += 1) {
    const before = movingLayers[index]
    const after = laterLayers[index]
    if (!before || !after) {
      throw new Error('a layer disappeared while walking')
    }
    expect(after.x).toBeCloseTo(before.x, 0)
    expect(after.y).toBeCloseTo(before.y, 0)
  }

  await floorTap(bedroom.x + bedroom.width * 0.62, bedroom.y + bedroom.height * 0.62)
  await page.waitForFunction((floorY) => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    const doll = stage?.readDoll()?.doll
    return Boolean(doll?.walking) && doll !== null && doll !== undefined && Math.abs(doll.feetY - floorY) > 8
  }, start.feetY)
  const climbingPose = await readPose(page)
  const climbing = climbingPose.doll
  const climbingLayers = offsets(climbingPose.layers, climbing)
  await page.waitForFunction((from) => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    const doll = stage?.readDoll()?.doll
    if (!doll?.walking || doll.facing !== from.facing) {
      return false
    }
    return Math.abs(doll.feetX - from.feetX) > 8 || Math.abs(doll.feetY - from.feetY) > 8
  }, { feetX: climbing.feetX, feetY: climbing.feetY, facing: climbing.facing })
  const stillPose = await readPose(page)
  const stillClimbing = stillPose.doll
  expect(stillClimbing.facing).toBe(climbing.facing)
  const stillLayers = offsets(stillPose.layers, stillClimbing)
  for (let index = 0; index < climbingLayers.length; index += 1) {
    const before = climbingLayers[index]
    const after = stillLayers[index]
    if (!before || !after) {
      throw new Error('a layer disappeared while climbing')
    }
    expect(after.x).toBeCloseTo(before.x, 0)
    expect(after.y).toBeCloseTo(before.y, 0)
  }

  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    const doll = stage?.readDoll()?.doll
    return doll?.walking === false && doll.roomId === 'bedroom'
  })
  const arrived = await readDoll(page)
  expect(arrived.roomId).toBe('bedroom')
  expect((await readPose(page)).layers.map((layer) => layer.id)).toEqual(movingLayers.map((layer) => layer.id))
  await page.screenshot({ path: 'artifacts/smoke/15-layered-bedroom.png' })
})
