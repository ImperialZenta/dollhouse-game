import { mkdir } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'

interface DollSnapshot {
  roomId: string
  colours: { skin: string; hair: string; top: string; dress: string; shoes: string; accessory: string }
  pieces: { hair: string; top: string; dress: string; shoes: string; accessory: string }
}

const LAYERS = ['skin', 'hair', 'top', 'dress', 'shoes', 'accessory'] as const

async function readWorn(page: Page): Promise<DollSnapshot> {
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

async function sample(page: Page, part: (typeof LAYERS)[number]): Promise<string> {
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

async function samples(page: Page): Promise<Record<(typeof LAYERS)[number], string>> {
  const read = {} as Record<(typeof LAYERS)[number], string>
  for (const part of LAYERS) {
    read[part] = await sample(page, part)
  }
  return read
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

test('pick a piece from each slot, then see her in the living room', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')

  const maker = page.locator('#doll-maker')
  await expect(maker).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()
  await expect(page.getByLabel('Your doll')).toBeVisible()

  const skin = page.getByRole('group', { name: 'Skin' }).getByRole('button')
  await expect(skin).toHaveCount(3)
  await expect(page.getByRole('group', { name: 'Skin' }).locator('[aria-pressed="true"]')).toHaveCount(1)
  await expectMainSize(skin)

  const slots = page.getByRole('group', { name: 'Outfit parts' }).getByRole('button')
  await expect(slots).toHaveCount(5)
  await expectMainSize(slots)
  await expect(page.getByRole('button', { name: 'Dress', exact: true })).toHaveAttribute('aria-pressed', 'true')

  const dress = page.getByRole('group', { name: 'Dress pieces' })
  const dressTiles = dress.getByRole('button')
  await expect(dressTiles).toHaveCount(3)
  await expect(dress.locator('[aria-pressed="true"]')).toHaveCount(1)
  await expectMainSize(dressTiles)

  const before = await samples(page)
  const nextDress = dressTiles.nth(1)
  const dressColour = await nextDress.getAttribute('data-colour')
  const dressId = await nextDress.getAttribute('data-piece')
  if (!dressColour || !dressId) {
    throw new Error('the dress piece is missing its id')
  }
  await nextDress.tap()
  await expect(nextDress).toHaveAttribute('aria-pressed', 'true')
  await expect(dress.locator('[aria-pressed="true"]')).toHaveCount(1)
  const afterDress = await samples(page)
  expect(afterDress.dress).toBe(dressColour)
  expect(afterDress.skin).toBe(before.skin)
  expect(afterDress.hair).toBe(before.hair)
  expect(afterDress.top).toBe(before.top)
  expect(afterDress.shoes).toBe(before.shoes)
  expect(afterDress.accessory).toBe(before.accessory)

  await page.getByRole('button', { name: 'Shoes', exact: true }).tap()
  await expect(page.getByRole('group', { name: 'Dress pieces' })).toHaveCount(0)
  const shoes = page.getByRole('group', { name: 'Shoes pieces' })
  const shoeTiles = shoes.getByRole('button')
  await expect(shoeTiles).toHaveCount(3)
  await expect(shoes.locator('[aria-pressed="true"]')).toHaveCount(1)
  await expectMainSize(shoeTiles)
  const nextShoes = shoeTiles.nth(1)
  const shoesColour = await nextShoes.getAttribute('data-colour')
  const shoesId = await nextShoes.getAttribute('data-piece')
  if (!shoesColour || !shoesId) {
    throw new Error('the shoes piece is missing its id')
  }
  await nextShoes.tap()
  await expect(nextShoes).toHaveAttribute('aria-pressed', 'true')
  expect(await sample(page, 'shoes')).toBe(shoesColour)
  expect(await sample(page, 'dress')).toBe(dressColour)

  await page.getByRole('button', { name: 'Dress', exact: true }).tap()
  await expect(page.getByRole('group', { name: 'Shoes pieces' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Dress pieces' }).locator(`[data-piece="${dressId}"]`)).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  const skinButton = skin.nth(1)
  const skinColour = await skinButton.getAttribute('data-colour')
  if (!skinColour) {
    throw new Error('skin is missing a colour')
  }
  await skinButton.tap()
  await expect(skinButton).toHaveAttribute('aria-pressed', 'true')
  expect(await sample(page, 'skin')).toBe(skinColour)
  expect(await sample(page, 'dress')).toBe(dressColour)

  const done = page.getByRole('button', { name: 'Done' })
  const doneBox = await done.boundingBox()
  if (!doneBox) {
    throw new Error('Done has no box')
  }
  expect(doneBox.width).toBeGreaterThanOrEqual(64)
  expect(doneBox.height).toBeGreaterThanOrEqual(64)
  await page.screenshot({ path: 'artifacts/smoke/10-doll-maker.png' })

  await done.tap()
  await expect(maker).toBeHidden()
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: unknown } | null } }
    ).__stage
    return stage?.readDoll()?.doll !== null && stage?.readDoll()?.doll !== undefined
  })

  const worn = await readWorn(page)
  expect(worn.roomId).toBe('living-room')
  expect(worn.colours.skin).toBe(skinColour)
  expect(worn.colours.dress).toBe(dressColour)
  expect(worn.colours.shoes).toBe(shoesColour)
  expect(worn.colours.hair).toBe(before.hair)
  expect(worn.pieces.dress).toBe(dressId)
  expect(worn.pieces.shoes).toBe(shoesId)
  expect(worn.pieces.hair).toBe('hair-bob')
  await page.screenshot({ path: 'artifacts/smoke/11-doll-wearing-choices.png' })

  const stored = await page.evaluate((key) => ({
    keys: Object.keys(localStorage),
    session: sessionStorage.length,
  }), SAVE_STORAGE_KEY)
  expect(stored.session).toBe(0)
  expect(stored.keys).toEqual([SAVE_STORAGE_KEY])
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeHidden()
  await expect.poll(async () => readWorn(page)).toMatchObject({
    roomId: 'living-room',
    colours: { skin: skinColour, dress: dressColour, shoes: shoesColour, hair: before.hair },
    pieces: { dress: dressId, shoes: shoesId, hair: 'hair-bob' },
  })
})
