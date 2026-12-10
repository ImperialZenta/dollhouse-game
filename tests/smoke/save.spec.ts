import { readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { parseTints } from '../../src/furniture/tint'
import { SAVE_BLOCKED_NOTE, SAVE_STORAGE_KEY } from '../../src/save/progress'
import { CHECK_MARK } from '../../src/save/saveView'
import { finishDollMaker } from './finishDollMaker'
import { tap } from './touch'
import { tapToPlay } from './tapToPlay'

const itemsJson = JSON.parse(readFileSync(new URL('../../src/data/items.json', import.meta.url), 'utf8')) as unknown
const fameJson = JSON.parse(readFileSync(new URL('../../src/data/fame.json', import.meta.url), 'utf8')) as {
  readingNookCost: number
}

interface RoomBox {
  id: string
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
  colour: string
}

interface SaveRecord {
  version: number
  doll: {
    looks: { colours: { skin: string }; pieces: { dress: string } }
    spot: { room: string; along: number; facing: number }
  }
  pieces: { type: string; room: string; spot: number; colour: string }[]
  fame: number
  upgrade: string[]
}

async function readSave(page: Page): Promise<SaveRecord> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_STORAGE_KEY)
  if (!raw) {
    throw new Error('the save record is missing')
  }
  return JSON.parse(raw) as SaveRecord
}

async function readRooms(page: Page): Promise<RoomBox[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readRooms?: () => RoomBox[] } }).__stage
    return stage?.readRooms?.() ?? []
  })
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

test('a change writes one save and flashes a check, with no network request', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?debug=1&stageHook=1')
  await expect(page.locator('#doll-maker')).toBeVisible()

  const requests: string[] = []
  page.on('request', (request) => {
    requests.push(request.url())
  })
  await page.evaluate(() => {
    const check = document.getElementById('save-check')
    const record = { seen: false, text: '' }
    ;(window as unknown as { __saveFlash?: { seen: boolean; text: string } }).__saveFlash = record
    if (!check) {
      return
    }
    const mark = () => {
      if (!check.hidden) {
        record.seen = true
        record.text = check.textContent ?? ''
      }
    }
    mark()
    new MutationObserver(mark).observe(check, { attributes: true, attributeFilter: ['hidden'] })
  })

  await finishDollMaker(page)
  await tapToPlay(page)
  const check = page.locator('#save-check')
  await expect.poll(async () => {
    return page.evaluate(() => {
      const flash = (window as unknown as { __saveFlash?: { seen: boolean; text: string } }).__saveFlash
      return flash?.seen === true && flash.text
    })
  }).toBe(CHECK_MARK)
  await expect(check).toBeHidden()

  const opened = await readSave(page)
  expect(opened.version).toBe(1)
  expect(opened.doll.looks.colours.skin).toBe('#e8b896')
  expect(opened.doll.looks.pieces.dress.length).toBeGreaterThan(0)
  expect(opened.doll.spot.room).toBe('living-room')
  expect(opened.fame).toBe(0)
  expect(opened.pieces).toEqual([])
  expect(opened.upgrade).toEqual([])
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([SAVE_STORAGE_KEY])
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)

  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  const living = rooms.find((room) => room.id === 'living-room')
  if (!bedroom || !living) {
    throw new Error('the bedroom and living room are not on screen')
  }
  const blue = parseTints(itemsJson).find((tint) => tint.name === 'Blue')
  if (!blue) {
    throw new Error('the palette needs Blue')
  }

  const cdp = await page.context().newCDPSession(page)
  const furniture = page.getByRole('button', { name: 'Furniture' })
  await furniture.tap()
  await page.locator('.furniture-piece[data-item="chair"]').tap()
  await tap(page, cdp, await project(page, openFloor(bedroom, 0.4).x, openFloor(bedroom, 0.4).y))
  await expect.poll(async () => (await readPieces(page)).map((piece) => piece.itemId)).toEqual(['chair'])
  await expect(check).toBeVisible()
  const box = await check.boundingBox()
  if (!box) {
    throw new Error('the check mark has no box')
  }
  expect(box.width).toBeGreaterThanOrEqual(48)
  expect(box.height).toBeGreaterThanOrEqual(48)
  await page.screenshot({ path: 'artifacts/smoke/save-check.png' })

  const chair = (await readPieces(page))[0]
  if (!chair) {
    throw new Error('the chair is not standing')
  }
  await tap(page, cdp, await project(page, chair.x + chair.width / 2, chair.y + chair.height / 2))
  await page.locator(`.furniture-swatch[data-colour="${blue.colour}"]`).tap()
  await expect.poll(async () => (await readPieces(page))[0]?.colour).toBe(blue.colour)
  await tap(page, cdp, await project(page, bedroom.x + bedroom.width / 2, bedroom.y - 36))
  await expect(page.locator('#furniture-popup')).toBeHidden()

  const beforeWalk = await page.evaluate(() => {
    const stage = (window as unknown as {
      __stage?: { readDoll?: () => { doll: { feetX: number; walking: boolean } | null } | null }
    }).__stage
    return stage?.readDoll?.()?.doll ?? null
  })
  if (!beforeWalk) {
    throw new Error('the doll is missing')
  }
  await tap(page, cdp, await project(page, openFloor(living, 0.82).x, openFloor(living, 0.82).y))
  await expect.poll(async () => {
    const doll = await page.evaluate(() => {
      const stage = (window as unknown as {
        __stage?: { readDoll?: () => { doll: { feetX: number; roomId: string; walking: boolean } | null } | null }
      }).__stage
      return stage?.readDoll?.()?.doll ?? null
    })
    return doll !== null && doll.walking === false && doll.roomId === 'living-room' && doll.feetX > beforeWalk.feetX + 30
  }).toBe(true)

  const purse = fameJson.readingNookCost + 10
  await page.locator('#fame-editor-amount').fill(String(purse))
  await page.getByRole('button', { name: 'Set', exact: true }).tap()
  await page.getByRole('button', { name: 'Grow my house' }).tap()
  await page.getByRole('button', { name: 'Buy' }).tap()
  await expect.poll(async () => {
    return page.evaluate(() => {
      const stage = (window as unknown as { __stage?: { read?: () => { gliding: boolean } | null } }).__stage
      return stage?.read?.()?.gliding ?? false
    })
  }).toBe(false)

  const saved = await readSave(page)
  expect(saved.doll.spot.room).toBe('living-room')
  expect(saved.doll.spot.along).toBeGreaterThan(0.5)
  expect(saved.pieces).toEqual([
    expect.objectContaining({ type: 'chair', room: 'bedroom', colour: blue.colour.toLowerCase() }),
  ])
  expect(saved.pieces[0]?.spot).toEqual(expect.any(Number))
  expect(saved.fame).toBe(purse - fameJson.readingNookCost)
  expect(saved.upgrade).toEqual(['reading-nook'])
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([SAVE_STORAGE_KEY])
  expect(requests).toEqual([])
  await expect(check).toBeHidden()
})

test('a blocked store keeps the game playing and shows the note once', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('denied', 'SecurityError')
    }
  })
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)

  const note = page.locator('#save-note')
  await expect(note).toBeVisible()
  await expect(note).toHaveText(SAVE_BLOCKED_NOTE)
  await expect(page.locator('#save-check')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Furniture' })).toBeVisible()

  const rooms = await readRooms(page)
  const bedroom = rooms.find((room) => room.id === 'bedroom')
  if (!bedroom) {
    throw new Error('the bedroom is not on screen')
  }
  const cdp = await page.context().newCDPSession(page)
  await page.getByRole('button', { name: 'Furniture' }).tap()
  await page.locator('.furniture-piece[data-item="lamp"]').tap()
  const spot = openFloor(bedroom, 0.7)
  await tap(page, cdp, await project(page, spot.x, spot.y))
  await expect.poll(async () => (await readPieces(page)).map((piece) => piece.itemId)).toEqual(['lamp'])

  await expect(page.locator('#save-note')).toHaveCount(1)
  await expect(note).toBeVisible()
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})
