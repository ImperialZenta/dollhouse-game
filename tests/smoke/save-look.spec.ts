import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'
import { finishDollMaker } from './finishDollMaker'
import { openHouseActions } from './houseActions'
import { tapToPlay } from './tapToPlay'

interface WornLook {
  colours: { skin: string; hair: string; dress: string }
  pieces: { hair: string; dress: string }
  dyes: { hair: string[]; dress: string[] }
}

async function readWorn(page: Page): Promise<WornLook> {
  const doll = await page.evaluate(() => {
    const stage = (
      window as unknown as {
        __stage?: { readDoll?: () => { doll: WornLook | null } | null }
      }
    ).__stage
    return stage?.readDoll?.()?.doll ?? null
  })
  if (!doll) {
    throw new Error('the doll is missing')
  }
  return doll
}

async function readSaveLooks(page: Page): Promise<WornLook> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_STORAGE_KEY)
  if (!raw) {
    throw new Error('the save record is missing')
  }
  const parsed = JSON.parse(raw) as { doll: { looks: WornLook } }
  return parsed.doll.looks
}

test('wardrobe pieces and dyes stay in the one save after a reload', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await expect(page.locator('#doll-maker')).toBeVisible()

  await page.locator('#slot-hair').tap()
  await page.locator('.piece-tile[data-piece="hair-bun"]').tap()
  await page.locator('.look-swatch[data-piece="hair-bun"][data-colour="#3d6f99"]').tap()
  await page.locator('#slot-dress').tap()
  await page.locator('.piece-tile[data-piece="dress-straight"]').tap()
  await page.getByRole('button', { name: 'Done' }).tap()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await tapToPlay(page)

  await expect.poll(async () => (await readWorn(page)).pieces.hair).toBe('hair-bun')
  const saved = await readSaveLooks(page)
  expect(saved.pieces.hair).toBe('hair-bun')
  expect(saved.pieces.dress).toBe('dress-straight')
  expect(saved.dyes.hair).toEqual(['#3d6f99'])
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([SAVE_STORAGE_KEY])

  await page.reload()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeHidden()
  await expect.poll(async () => {
    const worn = await readWorn(page)
    return worn.pieces.hair === 'hair-bun' && worn.pieces.dress === 'dress-straight' && worn.dyes.hair[0] === '#3d6f99'
  }).toBe(true)
  await page.screenshot({ path: 'artifacts/smoke/38-reload-look.png' })
})

test('an older colour save opens a wearable doll without the maker', async ({ page }) => {
  await page.addInitScript((key) => {
    const record = {
      version: 1,
      doll: {
        looks: {
          colours: {
            skin: '#c68642',
            body: '#f4efe6',
            hair: '#a33b24',
            dress: '#3d6f99',
          },
        },
        spot: { room: 'living-room', along: 0.36, facing: 1 },
      },
      pieces: [],
      fame: 0,
      upgrade: [],
    }
    localStorage.setItem(key, JSON.stringify(record))
  }, SAVE_STORAGE_KEY)

  const errors: string[] = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
  })
  await page.goto('/?stageHook=1')
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeHidden()
  await expect.poll(async () => {
    const worn = await readWorn(page)
    return worn.colours.skin === '#c68642' && worn.colours.hair === '#a33b24' && worn.pieces.dress === 'dress-straight'
  }).toBe(true)
  expect(errors).toEqual([])
})

test('Dress up reopens the maker on the current look and Done keeps the house', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)

  await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { presentVisitor?: (id: string) => void } }).__stage
    stage?.presentVisitor?.('lila')
  })

  await openHouseActions(page)
  const dress = page.getByRole('button', { name: 'Dress up' })
  await expect(dress).toBeVisible()
  const box = await dress.boundingBox()
  if (!box) {
    throw new Error('Dress up has no box')
  }
  expect(box.width).toBeGreaterThanOrEqual(64)
  expect(box.height).toBeGreaterThanOrEqual(64)
  await dress.tap()
  await expect(page.locator('#doll-maker')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()

  await expect(page.locator('#piece-grid [data-piece="dress-flare"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#slot-hair').tap()
  await page.locator('.piece-tile[data-piece="hair-ponytail"]').tap()
  await page.getByRole('button', { name: 'Done' }).tap()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect(page.locator('#radial-toggle')).toBeVisible()

  await expect.poll(async () => (await readWorn(page)).pieces.hair).toBe('hair-ponytail')
  const saved = await readSaveLooks(page)
  expect(saved.pieces.hair).toBe('hair-ponytail')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([SAVE_STORAGE_KEY])
})
