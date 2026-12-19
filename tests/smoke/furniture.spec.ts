import { readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { SNAP_GAP_CSS_PX, SNAP_REACH_CSS_PX } from '../../src/furniture/snap'
import { parseTints } from '../../src/furniture/tint'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'

const itemsJson = JSON.parse(readFileSync(new URL('../../src/data/items.json', import.meta.url), 'utf8')) as unknown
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
  await expect.poll(async () => (await readCamera(page)).gliding).toBe(false)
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
  await expect.poll(async () =>
    pieces.evaluateAll((elements) =>
      elements.every((element) => {
        const art = element.querySelector('.furniture-art')
        return art instanceof HTMLImageElement && art.complete && art.naturalWidth > 0
      }),
    ),
  ).toBe(true)
  const boxes = await pieces.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect()
      const picture = element.querySelector('.furniture-picture')
      const art = element.querySelector('.furniture-art')
      const name = element.querySelector('.furniture-name')
      const artBox = art instanceof HTMLElement ? art.getBoundingClientRect() : null
      return {
        width: box.width,
        height: box.height,
        name: name?.textContent ?? '',
        colour: picture instanceof HTMLElement ? picture.dataset.colour ?? '' : '',
        artTag: art?.tagName ?? '',
        artWidth: artBox?.width ?? 0,
        artHeight: artBox?.height ?? 0,
        pixelated: art instanceof HTMLElement ? getComputedStyle(art).imageRendering : '',
      }
    }),
  )
  expect(boxes.map((box) => box.name)).toEqual(NAMES)
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(64)
    expect(box.height).toBeGreaterThanOrEqual(64)
    expect(box.colour).toMatch(/^#[0-9a-fA-F]{6}$/)
    expect(box.artTag).toBe('IMG')
    expect(box.artWidth).toBeGreaterThanOrEqual(64)
    expect(box.artHeight).toBeGreaterThanOrEqual(64)
    expect(box.pixelated === 'pixelated' || box.pixelated === 'crisp-edges').toBe(true)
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

async function reloadKeepsPieces(page: Page): Promise<void> {
  const kept = (await readPieces(page)).map((item) => ({
    itemId: item.itemId,
    roomId: item.roomId,
    colour: item.colour,
  }))
  await page.reload()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect.poll(async () => {
    return (await readPieces(page)).map((item) => ({
      itemId: item.itemId,
      roomId: item.roomId,
      colour: item.colour,
    }))
  }).toEqual(kept)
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

  await reloadKeepsPieces(page)
})

interface CarryPose {
  pieceId: string
  phase: 'follow' | 'settle' | 'return'
  x: number
  y: number
  width: number
  height: number
  lift: number
  shadow: boolean
}

async function readCarry(page: Page): Promise<CarryPose | null> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readCarry?: () => CarryPose | null } }).__stage
    return stage?.readCarry?.() ?? null
  })
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomBox[] } }).__stage
    return stage?.readRooms() ?? []
  })
}

function onScreen(point: { x: number; y: number }, view: { width: number; height: number }): boolean {
  return point.x >= 170 && point.y >= 24 && point.x <= view.width - 24 && point.y <= view.height - 24
}

test('drag a placed piece to another spot, and slide it back from a bad one', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(0)
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }

  const furniture = page.getByRole('button', { name: 'Furniture' })
  const piece = (itemId: string) => page.locator(`.furniture-piece[data-item="${itemId}"]`)
  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is not on screen')
  }

  const cdp = await page.context().newCDPSession(page)
  const chairWorld = openFloor(bedroom, 0.28)
  const lampWorld = openFloor(bedroom, 0.78)
  await furniture.tap()
  await piece('chair').tap()
  await tap(page, cdp, await project(page, chairWorld.x, chairWorld.y))
  await expect.poll(async () => (await readPieces(page)).length).toBe(1)
  await furniture.tap()
  await piece('lamp').tap()
  await tap(page, cdp, await project(page, lampWorld.x, lampWorld.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'lamp'])

  const chair = () => readPieces(page).then((pieces) => pieces.find((item) => item.itemId === 'chair'))
  const beforeMove = await chair()
  if (!beforeMove) {
    throw new Error('the chair is not standing')
  }

  const chairFinger = await project(page, beforeMove.x + beforeMove.width / 2, beforeMove.y + beforeMove.height / 2)
  await tap(page, cdp, chairFinger)
  await expect.poll(async () => readCarry(page)).toBeNull()
  const afterTap = await chair()
  expect(afterTap?.roomId).toBe(beforeMove.roomId)
  expect(afterTap?.x).toBeCloseTo(beforeMove.x, 0)

  const lamp = (await readPieces(page)).find((item) => item.itemId === 'lamp')
  if (!lamp) {
    throw new Error('the lamp is not standing')
  }
  let target: { x: number; y: number; roomId: string } | null = null
  for (const room of rooms) {
    if (room.locked) {
      continue
    }
    for (const along of [0.42, 0.58, 0.5]) {
      const world = openFloor(room, along)
      const client = await project(page, world.x, world.y)
      if (!onScreen(client, view)) {
        continue
      }
      const overlapsLamp = Math.abs(world.x - (lamp.x + lamp.width / 2)) < lamp.width && room.id === lamp.roomId
      const overlapsChair = Math.abs(world.x - (beforeMove.x + beforeMove.width / 2)) < beforeMove.width + 24 && room.id === beforeMove.roomId
      if (overlapsLamp || overlapsChair) {
        continue
      }
      if (!target || room.id !== beforeMove.roomId) {
        target = { ...client, roomId: room.id }
        if (room.id !== beforeMove.roomId) {
          break
        }
      }
    }
    if (target && target.roomId !== beforeMove.roomId) {
      break
    }
  }
  if (!target) {
    throw new Error('no free floor spot is on screen')
  }

  const cameraBefore = await settled(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...chairFinger, id: 1 }] })
  const liftedAt = { x: chairFinger.x + 70, y: chairFinger.y }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...liftedAt, id: 1 }] })
  await expect.poll(async () => (await readCarry(page))?.phase ?? 'down').toBe('follow')
  const lifted = await readCarry(page)
  if (!lifted) {
    throw new Error('the chair did not lift')
  }
  expect(lifted.lift).toBeGreaterThan(0)
  expect(lifted.shadow).toBe(true)
  expect(lifted.y).toBeLessThan(beforeMove.y)
  const stillHome = await chair()
  expect(stillHome?.x).toBeCloseTo(beforeMove.x, 0)
  expect(stillHome?.roomId).toBe(beforeMove.roomId)
  expectCameraStill(await readCamera(page), cameraBefore)
  await page.screenshot({ path: 'artifacts/smoke/furniture-lifted.png' })

  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: target.x, y: target.y, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => readCarry(page)).toBeNull()
  const moved = await chair()
  if (!moved) {
    throw new Error('the chair disappeared')
  }
  expect(moved.roomId).toBe(target.roomId)
  expect(Math.hypot(moved.x - beforeMove.x, moved.y - beforeMove.y)).toBeGreaterThan(20)
  expect(moved.y + moved.height).toBeCloseTo(moved.floorY, 0)
  expectCameraStill(await settled(page), cameraBefore)
  await page.screenshot({ path: 'artifacts/smoke/furniture-moved.png' })

  const movedFinger = await project(page, moved.x + moved.width / 2, moved.y + moved.height / 2)
  const lampNow = (await readPieces(page)).find((item) => item.itemId === 'lamp')
  if (!lampNow) {
    throw new Error('the lamp disappeared')
  }
  const badSpot = { x: view.width / 2, y: 36 }
  if (!onScreen(movedFinger, view)) {
    throw new Error('the moved chair is off screen')
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...movedFinger, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: movedFinger.x + 60, y: movedFinger.y, id: 1 }],
  })
  await expect.poll(async () => (await readCarry(page))?.phase ?? 'down').toBe('follow')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...badSpot, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => readCarry(page)).toBeNull()
  const returned = await chair()
  expect(returned?.roomId).toBe(moved.roomId)
  expect(returned?.x).toBeCloseTo(moved.x, 0)
  expect(returned?.y).toBeCloseTo(moved.y, 0)
  expect((await readPieces(page)).find((item) => item.itemId === 'lamp')?.x).toBeCloseTo(lampNow.x, 0)
  await page.screenshot({ path: 'artifacts/smoke/furniture-slid-back.png' })

  const standing = await readPieces(page)
  let emptyFrom: { x: number; y: number } | null = null
  for (const room of rooms) {
    if (room.locked) {
      continue
    }
    for (const along of [0.15, 0.5, 0.85]) {
      const world = openFloor(room, along)
      const blocked = standing.some(
        (item) => item.roomId === room.id && Math.abs(world.x - (item.x + item.width / 2)) < item.width / 2 + 36,
      )
      const client = await project(page, world.x, world.y)
      if (!blocked && onScreen(client, view) && client.x - 120 >= 170) {
        emptyFrom = client
        break
      }
    }
    if (emptyFrom) {
      break
    }
  }
  if (!emptyFrom) {
    throw new Error('no empty floor is on screen')
  }
  const piecesBeforeScroll = await readPieces(page)
  const beforeScroll = await settled(page)
  await drag(page, cdp, emptyFrom, { x: emptyFrom.x - 120, y: emptyFrom.y }, 400)
  const afterScroll = await settled(page)
  expect(afterScroll.scrollX).toBeGreaterThan(beforeScroll.scrollX + 40)
  expect(await readCarry(page)).toBeNull()
  const piecesAfterScroll = await readPieces(page)
  expect(piecesAfterScroll.map((item) => item.itemId).sort()).toEqual(piecesBeforeScroll.map((item) => item.itemId).sort())
  for (const item of piecesBeforeScroll) {
    const after = piecesAfterScroll.find((candidate) => candidate.itemId === item.itemId)
    expect(after?.roomId).toBe(item.roomId)
    expect(after?.x).toBeCloseTo(item.x, 0)
  }

  await reloadKeepsPieces(page)
})

test('a weak snap lets pieces sit flush, and a small pull lets go', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(0)
  await tapToPlay(page)

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }
  const rooms = await readRooms(page)
  let room: RoomBox | null = null
  let chairWorld: { x: number; y: number } | null = null
  let tableWorld: { x: number; y: number } | null = null
  let openWorld: { x: number; y: number } | null = null
  for (const candidate of rooms) {
    if (candidate.locked) {
      continue
    }
    const chairSpot = openFloor(candidate, 0.34)
    const tableSpot = openFloor(candidate, 0.68)
    const openSpot = openFloor(candidate, 0.16)
    const chairClient = await project(page, chairSpot.x, chairSpot.y)
    const tableClient = await project(page, tableSpot.x, tableSpot.y)
    const openClient = await project(page, openSpot.x, openSpot.y)
    if (onScreen(chairClient, view) && onScreen(tableClient, view) && onScreen(openClient, view)) {
      room = candidate
      chairWorld = chairSpot
      tableWorld = tableSpot
      openWorld = openSpot
      break
    }
  }
  if (!room || !chairWorld || !tableWorld || !openWorld) {
    throw new Error('no room has the chair, the table, and an open spot on screen')
  }

  const cdp = await page.context().newCDPSession(page)
  const furniture = page.getByRole('button', { name: 'Furniture' })
  const card = (itemId: string) => page.locator(`.furniture-piece[data-item="${itemId}"]`)
  await furniture.tap()
  await card('chair').tap()
  await tap(page, cdp, await project(page, chairWorld.x, chairWorld.y))
  await expect.poll(async () => (await readPieces(page)).length).toBe(1)
  await furniture.tap()
  await card('table').tap()
  await tap(page, cdp, await project(page, tableWorld.x, tableWorld.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'table'])

  const chair = () => readPieces(page).then((pieces) => pieces.find((item) => item.itemId === 'chair'))
  const table = () => readPieces(page).then((pieces) => pieces.find((item) => item.itemId === 'table'))
  const before = await chair()
  const tableBefore = await table()
  if (!before || !tableBefore) {
    throw new Error('the chair and table are not standing')
  }
  const zoom = (await readCamera(page)).zoom
  const reach = SNAP_REACH_CSS_PX / zoom
  const gap = SNAP_GAP_CSS_PX / zoom
  expect(tableBefore.x - (before.x + before.width)).toBeGreaterThan(reach + gap)

  const grab = await project(page, before.x + before.width / 2, before.y + before.height / 2)
  const begin = { x: grab.x + 48, y: grab.y }
  if (!onScreen(begin, view)) {
    throw new Error('the chair grab is off screen')
  }
  const cameraBefore = await settled(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...grab, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...begin, id: 1 }] })
  await expect.poll(async () => (await readCarry(page))?.phase ?? 'down').toBe('follow')
  const lifted = await readCarry(page)
  if (!lifted) {
    throw new Error('the chair did not lift')
  }
  expect(lifted.lift).toBeGreaterThan(0)
  expect(lifted.x).toBeCloseTo(before.x, 0)
  expectCameraStill(await readCamera(page), cameraBefore)

  const worldBegin = await unproject(page, begin.x, begin.y)
  const offsetX = before.x - worldBegin.x
  const moveToRawLeft = async (rawLeft: number) => {
    const finger = await project(page, rawLeft - offsetX, worldBegin.y)
    if (!onScreen(finger, view)) {
      throw new Error('the snap finger is off screen')
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, id: 1 }] })
    await expect.poll(async () => readCarry(page)).not.toBeNull()
    return readCarry(page)
  }

  const close = await moveToRawLeft(tableBefore.x - before.width - reach / 2)
  if (!close) {
    throw new Error('the chair left the finger')
  }
  const closeGap = tableBefore.x - (close.x + close.width)
  expect(Math.abs(closeGap - gap)).toBeLessThan(2)
  expect(closeGap).toBeLessThan(reach)

  const apartRaw = tableBefore.x - before.width - (reach + 16 / zoom)
  const apart = await moveToRawLeft(apartRaw)
  if (!apart) {
    throw new Error('the chair left the finger')
  }
  const apartGap = tableBefore.x - (apart.x + apart.width)
  expect(apartGap).toBeGreaterThan(reach)
  expect(Math.abs(apart.x - apartRaw)).toBeLessThan(3)

  const flush = await moveToRawLeft(tableBefore.x - before.width - reach / 2)
  if (!flush) {
    throw new Error('the chair left the finger')
  }
  expect(Math.abs(tableBefore.x - (flush.x + flush.width) - gap)).toBeLessThan(2)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => readCarry(page)).toBeNull()
  const landed = await chair()
  if (!landed) {
    throw new Error('the chair disappeared')
  }
  expect(Math.abs(tableBefore.x - (landed.x + landed.width) - gap)).toBeLessThan(2)
  expect(landed.y + landed.height).toBeCloseTo(landed.floorY, 0)
  expect(landed.roomId).toBe(before.roomId)
  expect(landed.colour).toMatch(/^#[0-9a-fA-F]{6}$/)
  expect((await table())?.x).toBeCloseTo(tableBefore.x, 0)

  const home = landed
  const homeFinger = await project(page, home.x + home.width / 2, home.y + home.height / 2)
  const buried = await project(page, tableBefore.x + tableBefore.width / 2, tableBefore.y + tableBefore.height / 2)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...homeFinger, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: homeFinger.x + 48, y: homeFinger.y, id: 1 }],
  })
  await expect.poll(async () => (await readCarry(page))?.phase ?? 'down').toBe('follow')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...buried, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => readCarry(page)).toBeNull()
  const returned = await chair()
  expect(returned?.x).toBeCloseTo(home.x, 0)
  expect(returned?.y).toBeCloseTo(home.y, 0)

  const open = await project(page, openWorld.x, openWorld.y)
  const again = await project(page, home.x + home.width / 2, home.y + home.height / 2)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...again, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: again.x + 48, y: again.y, id: 1 }],
  })
  await expect.poll(async () => (await readCarry(page))?.phase ?? 'down').toBe('follow')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...open, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(async () => readCarry(page)).toBeNull()
  const dropped = await chair()
  if (!dropped) {
    throw new Error('the open-floor drop lost the chair')
  }
  expect(Math.abs(dropped.x - home.x)).toBeGreaterThan(reach)
  expect(tableBefore.x - (dropped.x + dropped.width)).toBeGreaterThan(reach)
  expect(dropped.y + dropped.height).toBeCloseTo(dropped.floorY, 0)

  await reloadKeepsPieces(page)
})

async function unproject(page: Page, clientX: number, clientY: number): Promise<{ x: number; y: number }> {
  const origin = await project(page, 0, 0)
  const unitX = await project(page, 100, 0)
  const unitY = await project(page, 0, 100)
  const spanX = unitX.x - origin.x
  const spanY = unitY.y - origin.y
  if (Math.abs(spanX) < 0.001 || Math.abs(spanY) < 0.001) {
    throw new Error('the stage projection is flat')
  }
  return {
    x: ((clientX - origin.x) / spanX) * 100,
    y: ((clientY - origin.y) / spanY) * 100,
  }
}

interface ScreenBox {
  left: number
  top: number
  width: number
  height: number
}

async function screenBox(page: Page, piece: StandingPiece): Promise<ScreenBox> {
  const box = await page.evaluate(
    ({ x, y, width, height }) => {
      const stage = (window as unknown as {
        __stage?: { project: (worldX: number, worldY: number) => { x: number; y: number } | null }
      }).__stage
      const topLeft = stage?.project(x, y)
      const bottomRight = stage?.project(x + width, y + height)
      if (!topLeft || !bottomRight) {
        return null
      }
      return {
        left: Math.min(topLeft.x, bottomRight.x),
        top: Math.min(topLeft.y, bottomRight.y),
        width: Math.abs(bottomRight.x - topLeft.x),
        height: Math.abs(bottomRight.y - topLeft.y),
      }
    },
    { x: piece.x, y: piece.y, width: piece.width, height: piece.height },
  )
  if (!box) {
    throw new Error('the stage could not project that piece')
  }
  return box
}

test('tap a placed piece, put it away, and place it again', async ({ page }) => {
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
  const tray = page.getByRole('region', { name: 'Furniture' })
  const piece = (itemId: string) => page.locator(`.furniture-piece[data-item="${itemId}"]`)
  const popup = page.locator('#furniture-popup')
  const ring = page.locator('#furniture-ring')
  const putAway = page.getByRole('button', { name: 'Put away' })
  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is not on screen')
  }

  const before = await settled(page)
  const chairSpot = openFloor(bedroom, 0.34)
  const lampSpot = openFloor(bedroom, 0.72)
  const cdp = await page.context().newCDPSession(page)

  await furniture.tap()
  await piece('chair').tap()
  await expect(tray).toBeHidden()
  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId)).toEqual(['chair'])

  await furniture.tap()
  await piece('lamp').tap()
  await tap(page, cdp, await project(page, lampSpot.x, lampSpot.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'lamp'])
  expectCameraStill(await settled(page), before)

  const chair = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!chair) {
    throw new Error('the chair is not standing')
  }
  await tap(page, cdp, await project(page, chair.x + chair.width / 2, chair.y + chair.height / 2))
  await expect(popup).toBeVisible()
  await expect(ring).toBeVisible()
  await expect(putAway).toBeVisible()
  const buttonBox = await putAway.boundingBox()
  if (!buttonBox) {
    throw new Error('Put away has no box')
  }
  expect(buttonBox.width).toBeGreaterThanOrEqual(48)
  expect(buttonBox.height).toBeGreaterThanOrEqual(48)

  const chairOnScreen = await screenBox(page, chair)
  const ringBox = await ring.boundingBox()
  const popupBox = await popup.boundingBox()
  if (!ringBox || !popupBox) {
    throw new Error('the selection chrome has no box')
  }
  expect(ringBox.x).toBeLessThanOrEqual(chairOnScreen.left + 1)
  expect(ringBox.y).toBeLessThanOrEqual(chairOnScreen.top + 1)
  expect(ringBox.x + ringBox.width).toBeGreaterThanOrEqual(chairOnScreen.left + chairOnScreen.width - 1)
  expect(ringBox.y + ringBox.height).toBeGreaterThanOrEqual(chairOnScreen.top + chairOnScreen.height - 1)
  const popupOnRight = popupBox.x >= chairOnScreen.left + chairOnScreen.width - 1
  const popupOnLeft = popupBox.x + popupBox.width <= chairOnScreen.left + 1
  expect(popupOnRight || popupOnLeft).toBe(true)
  expectCameraStill(await settled(page), before)
  await page.screenshot({ path: 'artifacts/smoke/furniture-selected.png' })

  const roof = await project(page, bedroom.x + bedroom.width / 2, bedroom.y - 36)
  await tap(page, cdp, roof)
  await expect(popup).toBeHidden()
  await expect(ring).toBeHidden()
  expect(await readPieces(page)).toHaveLength(2)
  expectCameraStill(await settled(page), before)

  const chairAgain = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!chairAgain) {
    throw new Error('the chair left before Put away')
  }
  await tap(page, cdp, await project(page, chairAgain.x + chairAgain.width / 2, chairAgain.y + chairAgain.height / 2))
  await expect(putAway).toBeVisible()
  await putAway.tap()
  await expect(popup).toBeHidden()
  await expect(ring).toBeHidden()
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId)).toEqual(['lamp'])
  await page.screenshot({ path: 'artifacts/smoke/furniture-put-away.png' })

  await furniture.tap()
  await expect(page.getByRole('list', { name: 'Furniture pieces' }).getByRole('listitem')).toHaveCount(NAMES.length)
  await piece('chair').tap()
  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'lamp'])

  await reloadKeepsPieces(page)
  await expect(popup).toBeHidden()
})

test('tint a placed piece from eight swatches and keep that colour', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { read: () => { zoom: number } | null } }).__stage
    const camera = stage?.read()
    return camera !== null && camera !== undefined && camera.zoom > 0
  })
  await tapToPlay(page)

  const palette = parseTints(itemsJson)
  const blue = palette.find((tint) => tint.name === 'Blue')
  if (!blue) {
    throw new Error('the palette needs Blue')
  }

  const furniture = page.getByRole('button', { name: 'Furniture' })
  const piece = (itemId: string) => page.locator(`.furniture-piece[data-item="${itemId}"]`)
  const popup = page.locator('#furniture-popup')
  const swatches = page.locator('#furniture-popup .furniture-swatch')
  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is not on screen')
  }

  const chairSpot = openFloor(bedroom, 0.34)
  const lampSpot = openFloor(bedroom, 0.72)
  const cdp = await page.context().newCDPSession(page)

  await furniture.tap()
  await piece('chair').tap()
  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId)).toEqual(['chair'])

  await furniture.tap()
  await piece('lamp').tap()
  await tap(page, cdp, await project(page, lampSpot.x, lampSpot.y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId).sort()).toEqual(['chair', 'lamp'])

  const chair = (await readPieces(page)).find((item) => item.itemId === 'chair')
  const lamp = (await readPieces(page)).find((item) => item.itemId === 'lamp')
  if (!chair || !lamp) {
    throw new Error('the chair and lamp are not standing')
  }
  expect(chair.colour).toBe('#8d6a4a')

  await tap(page, cdp, await project(page, chair.x + chair.width / 2, chair.y + chair.height / 2))
  await expect(popup).toBeVisible()
  await expect(swatches).toHaveCount(palette.length)

  const swatchBoxes = await swatches.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect()
      return {
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        colour: element.getAttribute('data-colour') ?? '',
      }
    }),
  )
  expect(swatchBoxes.map((box) => box.colour)).toEqual(palette.map((tint) => tint.colour))
  for (const box of swatchBoxes) {
    expect(box.width).toBeGreaterThanOrEqual(48)
    expect(box.height).toBeGreaterThanOrEqual(48)
  }
  for (let index = 1; index < swatchBoxes.length; index += 1) {
    const previous = swatchBoxes[index - 1]
    const current = swatchBoxes[index]
    if (!previous || !current) {
      throw new Error('a swatch box is missing')
    }
    expect(Math.abs(current.y - previous.y)).toBeLessThan(2)
    expect(current.x).toBeGreaterThan(previous.x + previous.width - 1)
  }

  await page.locator(`.furniture-swatch[data-colour="${blue.colour}"]`).tap()
  await expect.poll(async () => (await readPieces(page)).find((item) => item.itemId === 'chair')?.colour).toBe(blue.colour)
  await expect(page.locator(`.furniture-swatch[data-colour="${blue.colour}"]`)).toHaveAttribute('aria-pressed', 'true')

  const tinted = (await readPieces(page)).find((item) => item.itemId === 'chair')
  const lampStill = (await readPieces(page)).find((item) => item.itemId === 'lamp')
  if (!tinted || !lampStill) {
    throw new Error('the tinted pieces left the room')
  }
  expect(tinted.width).toBe(chair.width)
  expect(tinted.height).toBe(chair.height)
  expect(tinted.x).toBe(chair.x)
  expect(tinted.y).toBe(chair.y)
  expect(lampStill.colour).toBe(lamp.colour)
  expect(lampStill.width).toBe(lamp.width)
  expect(lampStill.height).toBe(lamp.height)
  await page.screenshot({ path: 'artifacts/smoke/furniture-tinted.png' })

  const roof = await project(page, bedroom.x + bedroom.width / 2, bedroom.y - 36)
  await tap(page, cdp, roof)
  await expect(popup).toBeHidden()
  const kept = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!kept) {
    throw new Error('the chair left when the pop-up closed')
  }
  expect(kept.colour).toBe(blue.colour)
  expect(kept.width).toBe(chair.width)
  expect(kept.height).toBe(chair.height)
  const tintSaved = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_STORAGE_KEY)
  expect(tintSaved).toContain(blue.colour)
  expect(await page.evaluate(() => window.localStorage.length)).toBe(1)

  await reloadKeepsPieces(page)
  expect(await page.evaluate(() => window.localStorage.length)).toBe(1)
})

const ITEM_IDS = [
  'bed',
  'table',
  'chair',
  'sofa',
  'lamp',
  'bookshelf',
  'stove',
  'fridge',
  'rug',
  'plant',
  'wardrobe',
  'desk',
] as const

const CANVAS: Record<(typeof ITEM_IDS)[number], { width: number; height: number }> = {
  bed: { width: 96, height: 45 },
  table: { width: 70, height: 38 },
  chair: { width: 32, height: 42 },
  sofa: { width: 102, height: 42 },
  lamp: { width: 22, height: 58 },
  bookshelf: { width: 45, height: 70 },
  stove: { width: 51, height: 48 },
  fridge: { width: 38, height: 67 },
  rug: { width: 83, height: 51 },
  plant: { width: 29, height: 51 },
  wardrobe: { width: 51, height: 70 },
  desk: { width: 64, height: 38 },
}

test('place each catalog piece as its own drawing at native size', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(0)
  await tapToPlay(page)

  const furniture = page.getByRole('button', { name: 'Furniture' })
  const piece = (itemId: string) => page.locator(`.furniture-piece[data-item="${itemId}"]`)
  const rooms = await readRooms(page)
  const openRooms = rooms.filter((room) => !room.locked)
  const cdp = await page.context().newCDPSession(page)

  for (const [index, itemId] of ITEM_IDS.entries()) {
    const room = openRooms[index % openRooms.length]
    if (!room) {
      throw new Error('no open room is on screen')
    }
    const along = 0.22 + (index % 3) * 0.28
    await furniture.tap()
    await piece(itemId).tap()
    await tap(page, cdp, await project(page, openFloor(room, along).x, openFloor(room, along).y))
    const placed = (await readPieces(page)).find((item) => item.itemId === itemId)
    if (!placed) {
      // A crowded floor can refuse a spot. Try the next open room before failing.
      let landed = false
      for (const other of openRooms) {
        for (const spot of [0.3, 0.5, 0.7]) {
          await tap(page, cdp, await project(page, openFloor(other, spot).x, openFloor(other, spot).y))
          if ((await readPieces(page)).some((item) => item.itemId === itemId)) {
            landed = true
            break
          }
        }
        if (landed) {
          break
        }
      }
      if (!landed) {
        throw new Error(`could not place ${itemId}`)
      }
    }
    const standing = (await readPieces(page)).find((item) => item.itemId === itemId)
    if (!standing) {
      throw new Error(`${itemId} is not standing`)
    }
    expect(standing.width).toBe(CANVAS[itemId].width)
    expect(standing.height).toBe(CANVAS[itemId].height)
    expect(standing.y + standing.height).toBeCloseTo(standing.floorY, 0)
    expect(standing.colour).toMatch(/^#[0-9a-fA-F]{6}$/)

    const popup = page.locator('#furniture-popup')
    await tap(page, cdp, await project(page, standing.x + standing.width / 2, standing.y + standing.height / 2))
    await expect(popup).toBeVisible()
    await page.getByRole('button', { name: 'Put away' }).tap()
    await expect.poll(async () => (await readPieces(page)).some((item) => item.itemId === itemId)).toBe(false)
  }
  await page.screenshot({ path: 'artifacts/smoke/furniture-art-placed.png' })
})

test('a missing furniture PNG falls back to the grey-box rectangle', async ({ page }) => {
  await page.route('**/assets/furniture/chair.png', (route) => route.fulfill({ status: 404, body: 'missing' }))
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(0)
  await tapToPlay(page)

  const furniture = page.getByRole('button', { name: 'Furniture' })
  await furniture.tap()
  const chairCard = page.locator('.furniture-piece[data-item="chair"]')
  await expect(chairCard.locator('.furniture-picture')).toHaveAttribute('data-fallback', 'grey-box')
  await expect(chairCard.locator('.furniture-block')).toBeVisible()
  await expect(page.locator('.furniture-piece[data-item="lamp"] .furniture-art')).toBeVisible()

  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is not on screen')
  }
  const cdp = await page.context().newCDPSession(page)
  await chairCard.tap()
  await tap(page, cdp, await project(page, openFloor(bedroom, 0.4).x, openFloor(bedroom, 0.4).y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId)).toEqual(['chair'])
  expect((await readPieces(page))[0]?.colour).toBe('#8d6a4a')
})

test('the rug keeps the catalog hitbox so it can still be selected and put away', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await expect.poll(async () => (await readCamera(page)).zoom).toBeGreaterThan(0)
  await tapToPlay(page)

  const furniture = page.getByRole('button', { name: 'Furniture' })
  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is not on screen')
  }
  const cdp = await page.context().newCDPSession(page)
  await furniture.tap()
  await page.locator('.furniture-piece[data-item="rug"]').tap()
  await tap(page, cdp, await project(page, openFloor(bedroom, 0.45).x, openFloor(bedroom, 0.45).y))
  await expect.poll(async () => (await readPieces(page)).map((item) => item.itemId)).toEqual(['rug'])
  const rug = (await readPieces(page))[0]
  if (!rug) {
    throw new Error('the rug is not standing')
  }
  expect(rug.width).toBe(83)
  expect(rug.height).toBe(51)
  // The drawing is flat and low, but the hitbox stays the catalog rectangle.
  await tap(page, cdp, await project(page, rug.x + rug.width / 2, rug.y + 8))
  await expect(page.locator('#furniture-popup')).toBeVisible()
  await page.getByRole('button', { name: 'Put away' }).tap()
  await expect.poll(async () => (await readPieces(page)).length).toBe(0)
})
