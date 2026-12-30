import { readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'

const looksJson = JSON.parse(readFileSync(new URL('../../src/data/looks.json', import.meta.url), 'utf8')) as {
  dyes: string[]
  slots: {
    hair: { id: string }[]
    dress: { id: string }[]
  }
}
import { finishDollMaker } from './finishDollMaker'
import { openHouseActions } from './houseActions'
import { tapToPlay } from './tapToPlay'

interface WornLook {
  colours: { skin: string }
  pieces: { hair: string; top: string; dress: string; shoes: string; accessory: string }
  dyes: { hair: string[]; top: string[]; dress: string[]; shoes: string[]; accessory: string[] }
}

interface SavedOutfits {
  selected: number
  tabs: WornLook[]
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

async function readWorn(page: Page): Promise<WornLook> {
  const doll = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll?: () => { doll: WornLook | null } | null } }
    ).__stage
    return stage?.readDoll?.()?.doll ?? null
  })
  if (!doll) {
    throw new Error('the doll is missing')
  }
  return doll
}

async function readSave(page: Page): Promise<{ looks: WornLook; outfits: SavedOutfits }> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_STORAGE_KEY)
  if (!raw) {
    throw new Error('the save record is missing')
  }
  const parsed = JSON.parse(raw) as { doll: { looks: WornLook; outfits: SavedOutfits } }
  return parsed.doll
}

test('outfit tabs keep each look and Done wears the selected tab', async ({ page }) => {
  await mkdir('/opt/cursor/artifacts', { recursive: true })
  await page.goto('/?stageHook=1')
  await expect(page.locator('#doll-maker')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Outfit tabs' }).getByRole('button')).toHaveCount(3)
  await expect(page.locator('#outfit-tab-1')).toHaveText('1')
  await expect(page.locator('#outfit-tab-2')).toHaveText('2')
  await expect(page.locator('#outfit-tab-3')).toHaveText('3')
  await expectMainSize(page.getByRole('group', { name: 'Outfit tabs' }).getByRole('button'))
  await expectMainSize(page.locator('#outfit-randomize'))
  await page.screenshot({ path: '/opt/cursor/artifacts/dh-039-outfit-tabs-overlay.png' })

  await page.locator('#slot-dress').tap()
  await page.locator('.piece-tile[data-piece="dress-straight"]').tap()
  await page.locator('#outfit-tab-2').tap()
  await expect(page.locator('.piece-tile[data-piece="dress-flare"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.piece-tile[data-piece="dress-full"]').tap()
  await page.locator('#outfit-tab-1').tap()
  await expect(page.locator('.piece-tile[data-piece="dress-straight"]')).toHaveAttribute('aria-pressed', 'true')

  await page.locator('#outfit-tab-2').tap()
  await page.getByRole('button', { name: 'Done' }).tap()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await tapToPlay(page)
  await expect.poll(async () => (await readWorn(page)).pieces.dress).toBe('dress-full')
  const saved = await readSave(page)
  expect(saved.outfits.selected).toBe(1)
  expect(saved.outfits.tabs[0]?.pieces.dress).toBe('dress-straight')
  expect(saved.outfits.tabs[1]?.pieces.dress).toBe('dress-full')
  expect(saved.looks.pieces.dress).toBe('dress-full')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([SAVE_STORAGE_KEY])
})

test('Randomize changes clothes and dyes on the open tab only and leaves skin', async ({ page }) => {
  await mkdir('/opt/cursor/artifacts', { recursive: true })
  await page.goto('/?stageHook=1')
  await page.locator('#slot-hair').tap()
  await page.locator('.piece-tile[data-piece="hair-bun"]').tap()
  await page.locator('#outfit-tab-2').tap()
  await page.locator('.look-swatch[data-part="skin"][data-colour="#6f3d2e"]').tap()
  await page.locator('#outfit-randomize').tap()
  await page.screenshot({ path: '/opt/cursor/artifacts/dh-039-randomize-tab-2.png' })

  const starter = looksJson.slots
  const dyes = looksJson.dyes
  await expect(page.locator('.look-swatch[data-part="skin"][data-colour="#6f3d2e"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.locator('#slot-dress').tap()
  const wornDress = await page.locator('#piece-grid .piece-tile[aria-pressed="true"]').getAttribute('data-piece')
  expect(starter.dress.map((piece) => piece.id)).toContain(wornDress)

  await page.locator('#outfit-tab-1').tap()
  await page.locator('#slot-hair').tap()
  await expect(page.locator('.piece-tile[data-piece="hair-bun"]')).toHaveAttribute('aria-pressed', 'true')

  await page.locator('#outfit-tab-2').tap()
  await page.getByRole('button', { name: 'Done' }).tap()
  await tapToPlay(page)
  const saved = await readSave(page)
  expect(saved.outfits.tabs[0]?.pieces.hair).toBe('hair-bun')
  expect(saved.outfits.tabs[1]?.colours.skin).toBe('#6f3d2e')
  expect(starter.hair.map((piece) => piece.id)).toContain(saved.outfits.tabs[1]?.pieces.hair)
  expect(starter.dress.map((piece) => piece.id)).toContain(saved.outfits.tabs[1]?.pieces.dress)
  for (const colour of saved.outfits.tabs[1]?.dyes.dress ?? []) {
    expect(dyes).toContain(colour)
  }
})

test('saved tabs survive a reload and Dress up reopens them', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await page.locator('#slot-dress').tap()
  await page.locator('.piece-tile[data-piece="dress-straight"]').tap()
  await page.locator('#outfit-tab-2').tap()
  await page.locator('.look-swatch[data-part="skin"][data-colour="#c68642"]').tap()
  await page.locator('.piece-tile[data-piece="dress-full"]').tap()
  await page.getByRole('button', { name: 'Done' }).tap()
  await tapToPlay(page)

  await page.reload()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect.poll(async () => (await readWorn(page)).pieces.dress).toBe('dress-full')
  expect((await readWorn(page)).colours.skin).toBe('#c68642')

  await openHouseActions(page)
  await page.getByRole('button', { name: 'Dress up', exact: true }).tap()
  await expect(page.locator('#outfit-tab-2')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.piece-tile[data-piece="dress-full"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#outfit-tab-1').tap()
  await expect(page.locator('.piece-tile[data-piece="dress-straight"]')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Done' }).tap()
  await expect.poll(async () => (await readWorn(page)).pieces.dress).toBe('dress-straight')
})

test('an older one-look save fills all three tabs', async ({ page }) => {
  await page.addInitScript((key) => {
    const look = {
      colours: {
        skin: '#c68642',
        body: '#f4efe6',
        hair: '#6b4226',
        top: '#6f8fbf',
        dress: '#3d6f99',
        shoes: '#3d342f',
        accessory: '#e0a33a',
      },
      dyes: {
        hair: ['#6b4226'],
        top: ['#6f8fbf'],
        dress: ['#3d6f99', '#3d6f99'],
        shoes: ['#3d342f'],
        accessory: ['#e0a33a'],
      },
      shapes: {
        hair: 'bob',
        top: 'shirt',
        dress: 'straight',
        shoes: 'flats',
        accessory: 'bow',
      },
      pieces: {
        hair: 'hair-bob',
        top: 'top-shirt',
        dress: 'dress-straight',
        shoes: 'shoes-flats',
        accessory: 'accessory-bow',
      },
    }
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        doll: {
          looks: look,
          spot: { room: 'living-room', along: 0.36, facing: 1 },
        },
        pieces: [],
        fame: 0,
        upgrade: [],
      }),
    )
  }, SAVE_STORAGE_KEY)

  const errors: string[] = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
  })
  await page.goto('/?stageHook=1')
  await expect(page.locator('#doll-maker')).toBeHidden()
  await expect.poll(async () => (await readWorn(page)).pieces.dress).toBe('dress-straight')
  expect(errors).toEqual([])

  await openHouseActions(page)
  await page.getByRole('button', { name: 'Dress up', exact: true }).tap()
  await expect(page.locator('.piece-tile[data-piece="dress-straight"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#outfit-tab-2').tap()
  await expect(page.locator('.piece-tile[data-piece="dress-straight"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#outfit-tab-3').tap()
  await expect(page.locator('.piece-tile[data-piece="dress-straight"]')).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([SAVE_STORAGE_KEY])
})
