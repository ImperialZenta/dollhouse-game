import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { drag, tap } from './touch'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

interface Camera {
  scrollX: number
  scrollY: number
  zoom: number
  locked: boolean
  gliding: boolean
}

const NAMES = ['Bed', 'Table', 'Chair', 'Sofa', 'Lamp', 'Bookshelf', 'Stove', 'Fridge', 'Rug', 'Plant', 'Wardrobe', 'Desk']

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

async function settled(page: Page): Promise<Camera> {
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { gliding: boolean } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.gliding === false
  })
  return readCamera(page)
}

test('open the furniture tray, swipe through every piece, and close it', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { zoom: number } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.zoom > 0
  })
  await tapToPlay(page)

  const furniture = page.getByRole('button', { name: 'Furniture' })
  await expect(furniture).toBeVisible()
  const buttonBox = await furniture.boundingBox()
  if (!buttonBox) {
    throw new Error('the furniture button has no box')
  }
  expect(buttonBox.width).toBeGreaterThanOrEqual(64)
  expect(buttonBox.height).toBeGreaterThanOrEqual(64)

  const tray = page.getByRole('region', { name: 'Furniture' })
  await expect(tray).toBeHidden()

  const before = await settled(page)
  await furniture.tap()
  await expect(tray).toBeVisible()
  await expect(furniture).toHaveAttribute('aria-expanded', 'true')
  const opened = await settled(page)
  expect(opened).toEqual(before)

  const pieces = page.getByRole('list', { name: 'Furniture pieces' }).getByRole('listitem')
  await expect(pieces).toHaveCount(NAMES.length)
  const boxes = await pieces.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect()
      const block = element.querySelector('.furniture-block')
      const name = element.querySelector('.furniture-name')
      return {
        width: box.width,
        height: box.height,
        name: name?.textContent ?? '',
        colour: block instanceof HTMLElement ? block.dataset.colour ?? '' : '',
      }
    }),
  )
  expect(boxes.map((box) => box.name)).toEqual(NAMES)
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(64)
    expect(box.height).toBeGreaterThanOrEqual(64)
    expect(box.colour).toMatch(/^#[0-9a-fA-F]{6}$/)
  }
  await page.screenshot({ path: 'artifacts/smoke/furniture-open.png' })

  const strip = page.locator('#furniture-strip')
  const stripBox = await strip.boundingBox()
  if (!stripBox) {
    throw new Error('the furniture strip has no box')
  }
  const cdp = await page.context().newCDPSession(page)
  await drag(
    page,
    cdp,
    { x: stripBox.x + stripBox.width - 30, y: stripBox.y + stripBox.height / 2 },
    { x: stripBox.x + 30, y: stripBox.y + stripBox.height / 2 },
    500,
  )
  const scrolled = await strip.evaluate((element) => element.scrollLeft)
  expect(scrolled).toBeGreaterThan(40)

  await strip.evaluate((element) => {
    element.scrollLeft = element.scrollWidth
  })
  const last = pieces.last()
  await expect(last).toBeVisible()
  const reached = await last.evaluate((element) => {
    const piece = element.getBoundingClientRect()
    const parent = element.closest('#furniture-strip')?.getBoundingClientRect()
    if (!parent) {
      return false
    }
    return piece.left >= parent.left - 1 && piece.right <= parent.right + 1
  })
  expect(reached).toBe(true)
  await page.screenshot({ path: 'artifacts/smoke/furniture-scrolled.png' })

  const still = await settled(page)
  expect(still.scrollX).toBeCloseTo(before.scrollX, 0)
  expect(still.scrollY).toBeCloseTo(before.scrollY, 0)
  expect(still.zoom).toBeCloseTo(before.zoom, 2)

  await page.getByRole('button', { name: 'Close' }).tap()
  await expect(tray).toBeHidden()
  await expect(furniture).toHaveAttribute('aria-expanded', 'false')

  await furniture.tap()
  await expect(tray).toBeVisible()
  await furniture.tap()
  await expect(tray).toBeHidden()
  const closed = await settled(page)
  expect(closed.scrollX).toBeCloseTo(before.scrollX, 0)
  expect(closed.scrollY).toBeCloseTo(before.scrollY, 0)
  expect(closed.zoom).toBeCloseTo(before.zoom, 2)
})

interface RoomBox {
  id: string
  locked: boolean
  x: number
  y: number
  width: number
  height: number
}

interface StandingPiece {
  itemId: string
  roomId: string
  x: number
  y: number
  width: number
  height: number
  floorY: number
  colour: string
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
      const stage = (window as unknown as {
        __stage?: { project: (worldX: number, worldY: number) => { x: number; y: number } | null }
      }).__stage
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
  const side = Math.max(12, Math.min(room.width * 0.06, 36))
  const back = Math.max(14, room.height * 0.14)
  const floorDepth = Math.max(12, room.height * 0.1)
  const floorY = room.y + room.height - floorDepth
  const innerLeft = room.x + side
  const innerWidth = Math.max(0, room.width - side * 2)
  return {
    x: innerLeft + innerWidth * along,
    y: (room.y + back + floorY) / 2,
  }
}

function expectCameraStill(now: Camera, before: Camera): void {
  expect(now.scrollX).toBeCloseTo(before.scrollX, 0)
  expect(now.scrollY).toBeCloseTo(before.scrollY, 0)
  expect(now.zoom).toBeCloseTo(before.zoom, 2)
  expect(now.gliding).toBe(false)
}

test('tap a piece, then tap a free floor spot, and ignore a bad spot', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { zoom: number } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.zoom > 0
  })
  await tapToPlay(page)
  const furniture = page.getByRole('button', { name: 'Furniture' })
  await furniture.tap()
  const tray = page.getByRole('region', { name: 'Furniture' })
  await expect(tray).toBeVisible()

  const piece = (itemId: string) => page.locator(`.furniture-piece[data-item="${itemId}"]`)
  const rooms = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomBox[] } }).__stage
    return stage?.readRooms() ?? []
  })
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  const nook = rooms.find((room) => room.id === 'reading-nook')
  if (!bedroom || !nook) {
    throw new Error('the bedroom and reading nook are not on screen')
  }

  const before = await settled(page)
  const chairSpot = openFloor(bedroom, 0.34)
  const lampSpot = openFloor(bedroom, 0.72)
  const cdp = await page.context().newCDPSession(page)

  await piece('chair').tap()
  await expect(tray).toBeHidden()
  await expect(furniture).toHaveAttribute('data-placing', 'chair')
  await expect(page.locator('.furniture-ghost')).toHaveCount(0)
  expectCameraStill(await settled(page), before)

  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  await expect.poll(async () => (await readPieces(page)).length).toBe(1)
  const placedChair = await readPieces(page)
  expect(placedChair[0]?.itemId).toBe('chair')
  expect(placedChair[0]?.roomId).toBe('bedroom')
  expect(placedChair[0]?.colour).toBe('#8d6a4a')
  expect((placedChair[0]?.y ?? 0) + (placedChair[0]?.height ?? 0)).toBeCloseTo(placedChair[0]?.floorY ?? -1, 0)
  await expect(furniture).not.toHaveAttribute('data-placing')
  await expect(tray).toBeHidden()
  expectCameraStill(await settled(page), before)
  await page.screenshot({ path: 'artifacts/smoke/furniture-placed.png' })

  await furniture.tap()
  await expect(tray).toBeVisible()
  await expect(page.getByRole('list', { name: 'Furniture pieces' }).getByRole('listitem')).toHaveCount(NAMES.length)
  await piece('lamp').tap()
  await expect(tray).toBeHidden()
  await tap(page, cdp, await project(page, lampSpot.x, lampSpot.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'lamp'])
  expect((await readPieces(page)).every((item) => item.roomId === 'bedroom')).toBe(true)

  await furniture.tap()
  await piece('chair').tap()
  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  await expect(furniture).toHaveAttribute('data-placing', 'chair')
  expect(await readPieces(page)).toHaveLength(2)
  await expect(page.locator('[role="alert"], .furniture-error')).toHaveCount(0)

  const roof = await project(page, bedroom.x + bedroom.width / 2, bedroom.y - 36)
  await tap(page, cdp, roof)
  expect(await readPieces(page)).toHaveLength(2)
  const locked = openFloor(nook, 0.5)
  await tap(page, cdp, await project(page, locked.x, locked.y))
  expect(await readPieces(page)).toHaveLength(2)
  await expect(furniture).toHaveAttribute('data-placing', 'chair')
  await expect(page.locator('[role="alert"], .furniture-error')).toHaveCount(0)
  expectCameraStill(await settled(page), before)

  await furniture.tap()
  await expect(tray).toBeVisible()
  await piece('chair').tap()
  await expect(furniture).not.toHaveAttribute('data-placing')
  await expect(tray).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).tap()
  await expect(tray).toBeHidden()
  await tap(page, cdp, await project(page, lampSpot.x, lampSpot.y))
  expect(await readPieces(page)).toHaveLength(2)

  await furniture.tap()
  await piece('table').tap()
  await expect(furniture).toHaveAttribute('data-placing', 'table')
  await furniture.tap()
  await page.getByRole('button', { name: 'Close' }).tap()
  await expect(tray).toBeHidden()
  await expect(furniture).not.toHaveAttribute('data-placing')
  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  expect(await readPieces(page)).toHaveLength(2)

  await page.reload()
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { zoom: number } | null; readPieces?: () => StandingPiece[] } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.zoom > 0 && (stage?.readPieces?.().length ?? 0) === 0
  })
  expect(await readPieces(page)).toEqual([])
})
