import { mkdir } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { standFloorY } from './floorStand'
import { openHouseActions } from './houseActions'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'

interface Camera {
  scrollX: number
  scrollY: number
  zoom: number
}

interface RoomBox {
  id: string
  x: number
  y: number
  width: number
  height: number
}

interface DollLookRead {
  pieces: { hair: string; dress: string }
  sitting: boolean
}

interface StandingPiece {
  itemId: string
  x: number
  y: number
  width: number
  height: number
}

async function expectMainSize(buttons: Locator): Promise<void> {
  const boxes = await buttons.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect()
      return { width: box.width, height: box.height }
    }),
  )
  expect(boxes.length).toBeGreaterThan(0)
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(64)
    expect(box.height).toBeGreaterThanOrEqual(64)
  }
}

async function readCamera(page: Page): Promise<Camera> {
  const camera = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { read: () => Camera | null } }).__stage
    return stage?.read() ?? null
  })
  if (!camera) {
    throw new Error('the camera is missing')
  }
  return camera
}

async function readDoll(page: Page): Promise<DollLookRead> {
  const doll = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollLookRead | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll ?? null
  })
  if (!doll) {
    throw new Error('the doll is missing')
  }
  return doll
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms: () => RoomBox[] } }).__stage
    return stage?.readRooms() ?? []
  })
}

async function readPieces(page: Page): Promise<StandingPiece[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readPieces: () => StandingPiece[] } }).__stage
    return stage?.readPieces() ?? []
  })
}

async function project(page: Page, worldX: number, worldY: number): Promise<{ x: number; y: number }> {
  const point = await page.evaluate(
    ({ x, y }) => {
      const stage = (
        window as unknown as { __stage?: { project: (worldX: number, worldY: number) => { x: number; y: number } | null } }
      ).__stage
      return stage?.project(x, y) ?? null
    },
    { x: worldX, y: worldY },
  )
  if (!point) {
    throw new Error('the stage cannot project that spot')
  }
  return point
}

function openFloor(room: RoomBox, along: number): { x: number; y: number } {
  const side = Math.max(96, Math.min(room.width * 0.06, 288))
  const back = Math.max(112, room.height * 0.14)
  const floorY = standFloorY(room)
  const innerLeft = room.x + side
  const innerWidth = Math.max(0, room.width - side * 2)
  return {
    x: innerLeft + innerWidth * along,
    y: (room.y + back + floorY) / 2,
  }
}

async function sampleDress(page: Page): Promise<string> {
  const colour = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#doll-preview')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      return null
    }
    const x = Number(canvas.dataset.dressX)
    const y = Number(canvas.dataset.dressY)
    const pixel = ctx.getImageData(x, y, 1, 1).data
    const channel = (value: number | undefined) => (value ?? 0).toString(16).padStart(2, '0')
    return `#${channel(pixel[0])}${channel(pixel[1])}${channel(pixel[2])}`
  })
  if (!colour) {
    throw new Error('the overlay doll picture is missing')
  }
  return colour
}

test('first start opens the full-screen dress-up overlay', async ({ page }) => {
  await mkdir('/opt/cursor/artifacts', { recursive: true })
  await page.goto('/?stageHook=1')
  const overlay = page.locator('#doll-maker')
  await expect(overlay).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dress up' })).toBeVisible()
  await expect(page.locator('#doll-preview')).toHaveAttribute('data-pose', 'stand')
  await expect.poll(async () => page.locator('#doll-preview').evaluate((node) => (node as HTMLCanvasElement).width)).toBe(768)
  await expect(page.locator('#doll-preview')).toHaveJSProperty('height', 1024)

  const dollBox = await page.locator('#doll-preview').boundingBox()
  const controls = await page.locator('.doll-maker-copy').boundingBox()
  if (!dollBox || !controls) {
    throw new Error('the overlay layout is missing')
  }
  expect(dollBox.x + dollBox.width).toBeLessThanOrEqual(controls.x + 1)
  expect(dollBox.height).toBeGreaterThan(700)
  expect(dollBox.height).toBeLessThanOrEqual(800 - 64 + 1)
  expect(Math.abs(dollBox.width / dollBox.height - 768 / 1024)).toBeLessThan(0.02)

  await expectMainSize(page.getByRole('group', { name: 'Outfit parts' }).getByRole('button'))
  await expectMainSize(page.getByRole('group', { name: 'Dress pieces' }).getByRole('button'))
  await expectMainSize(page.getByRole('group', { name: 'Skin' }).getByRole('button'))
  await expectMainSize(page.getByRole('group', { name: 'Bodice', exact: true }).getByRole('button'))
  const done = page.getByRole('button', { name: 'Done' })
  const doneBox = await done.boundingBox()
  if (!doneBox) {
    throw new Error('Done has no box')
  }
  expect(doneBox.width).toBeGreaterThanOrEqual(64)
  expect(doneBox.height).toBeGreaterThanOrEqual(64)

  await page.screenshot({ path: '/opt/cursor/artifacts/dh-052-first-start-overlay.png' })
})

test('Dress up changes the overlay doll first, then Done keeps the house', async ({ page }) => {
  await mkdir('/opt/cursor/artifacts', { recursive: true })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)

  const living = (await readRooms(page)).find((room) => room.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  await openHouseActions(page)
  await page.getByRole('button', { name: 'Furniture', exact: true }).tap()
  await page.locator('.furniture-piece[data-item="chair"]').tap()
  const chairSpot = openFloor(living, 0.55)
  const cdp = await page.context().newCDPSession(page)
  await tap(page, cdp, await project(page, chairSpot.x, chairSpot.y))
  await expect.poll(async () => (await readPieces(page)).some((item) => item.itemId === 'chair')).toBe(true)

  const chair = (await readPieces(page)).find((item) => item.itemId === 'chair')
  if (!chair) {
    throw new Error('the chair is not standing')
  }
  await tap(page, cdp, await project(page, chair.x + chair.width / 2, chair.y + chair.height / 2))
  await page.getByRole('button', { name: 'Sit' }).tap()
  await expect.poll(async () => (await readDoll(page)).sitting).toBe(true)

  const beforeLook = await readDoll(page)
  const beforeCamera = await readCamera(page)
  const beforePieces = await readPieces(page)

  await openHouseActions(page)
  await page.getByRole('button', { name: 'Dress up', exact: true }).tap()
  await expect(page.locator('#doll-maker')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dress up' })).toBeVisible()
  await expect(page.locator('#doll-preview')).toHaveAttribute('data-pose', 'stand')
  await page.screenshot({ path: '/opt/cursor/artifacts/dh-052-dress-up-from-house.png' })

  const beforeDress = await sampleDress(page)
  await page.locator('.piece-tile[data-piece="dress-straight"]').tap()
  await expect.poll(async () => sampleDress(page)).not.toBe(beforeDress)
  expect((await readDoll(page)).pieces.dress).toBe(beforeLook.pieces.dress)
  expect((await readDoll(page)).sitting).toBe(true)

  await page.getByRole('button', { name: 'Done' }).tap()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect.poll(async () => (await readDoll(page)).pieces.dress).toBe('dress-straight')
  expect((await readDoll(page)).sitting).toBe(true)
  expect(await readCamera(page)).toEqual(beforeCamera)
  expect(await readPieces(page)).toEqual(beforePieces)
})
