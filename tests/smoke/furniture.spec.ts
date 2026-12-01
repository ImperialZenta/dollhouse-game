import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { drag } from './touch'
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
