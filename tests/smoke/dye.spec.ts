import { mkdir } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'

interface DollSnapshot {
  colours: { dress: string; hair: string; skin: string }
  pieces: { dress: string }
  dyes: { dress: string[] }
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
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return null
    }
    const pixel = ctx.getImageData(x, y, 1, 1).data
    const channel = (value: number | undefined) => (value ?? 0).toString(16).padStart(2, '0')
    return `#${channel(pixel[0])}${channel(pixel[1])}${channel(pixel[2])}`
  }, part)
  if (!colour) {
    throw new Error(`the doll picture has no ${part} sample`)
  }
  return colour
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

test('dye one area of a dress, keep it on that piece, and wear it in the house', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()

  const bodice = page.getByRole('group', { name: 'Bodice', exact: true })
  const hem = page.getByRole('group', { name: 'Hem', exact: true })
  const bodiceButtons = bodice.getByRole('button')
  const hemButtons = hem.getByRole('button')
  await expect(bodiceButtons).toHaveCount(4)
  await expect(hemButtons).toHaveCount(4)
  await expect(bodice.locator('[aria-pressed="true"]')).toHaveCount(1)
  await expect(hem.locator('[aria-pressed="true"]')).toHaveCount(1)
  await expectMainSize(bodiceButtons)
  await expectMainSize(hemButtons)

  const before = {
    skin: await sample(page, 'skin'),
    hair: await sample(page, 'hair'),
    top: await sample(page, 'top'),
    dress: await sample(page, 'dress'),
    dressHem: await sample(page, 'dressHem'),
    shoes: await sample(page, 'shoes'),
    accessory: await sample(page, 'accessory'),
  }
  const hemChoice = hemButtons.nth(1)
  const hemColour = await hemChoice.getAttribute('data-colour')
  if (!hemColour || hemColour === before.dressHem) {
    throw new Error('the hem dye needs a different colour')
  }
  await hemChoice.tap()
  await expect(hemChoice).toHaveAttribute('aria-pressed', 'true')
  await expect(hem.locator('[aria-pressed="true"]')).toHaveCount(1)
  expect(await sample(page, 'dressHem')).toBe(hemColour)
  expect(await sample(page, 'dress')).toBe(before.dress)
  expect(await sample(page, 'skin')).toBe(before.skin)
  expect(await sample(page, 'hair')).toBe(before.hair)
  expect(await sample(page, 'top')).toBe(before.top)
  expect(await sample(page, 'shoes')).toBe(before.shoes)
  expect(await sample(page, 'accessory')).toBe(before.accessory)

  await page.getByRole('button', { name: 'Shoes', exact: true }).tap()
  await expect(bodice).toHaveCount(0)
  const shoeDyes = page.getByRole('group', { name: 'Shoe', exact: true }).getByRole('button')
  await expect(shoeDyes).toHaveCount(4)
  await expectMainSize(shoeDyes)
  await page.getByRole('button', { name: 'Dress', exact: true }).tap()
  await expect(page.getByRole('group', { name: 'Dress pieces' }).locator('[data-piece="dress-flare"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await sample(page, 'dressHem')).toBe(hemColour)
  expect(await sample(page, 'dress')).toBe(before.dress)

  const straight = page.getByRole('group', { name: 'Dress pieces' }).getByRole('button').nth(1)
  await straight.tap()
  const straightBodice = await sample(page, 'dress')
  const straightHem = await sample(page, 'dressHem')
  expect(straightBodice).not.toBe(before.dress)
  expect(straightHem).not.toBe(hemColour)
  await page.locator('#piece-grid [data-piece="dress-flare"]').tap()
  expect(await sample(page, 'dress')).toBe(before.dress)
  expect(await sample(page, 'dressHem')).toBe(hemColour)
  await expect(page.getByRole('group', { name: 'Hem', exact: true }).locator('[aria-pressed="true"]')).toHaveAttribute(
    'data-colour',
    hemColour,
  )

  const done = page.getByRole('button', { name: 'Done' })
  const doneBox = await done.boundingBox()
  const view = page.viewportSize()
  if (!doneBox || !view) {
    throw new Error('Done is not on screen')
  }
  expect(doneBox.y).toBeGreaterThanOrEqual(0)
  expect(doneBox.y + doneBox.height).toBeLessThanOrEqual(view.height)
  await page.screenshot({ path: 'artifacts/smoke/16-dye-maker.png' })

  await done.tap()
  await expect(page.locator('#doll-maker')).toBeHidden()
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll !== null && stage?.readDoll()?.doll !== undefined
  })
  const worn = await page.evaluate(() => {
    const stage = (
      window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
    ).__stage
    return stage?.readDoll()?.doll ?? null
  })
  if (!worn) {
    throw new Error('the doll is missing')
  }
  expect(worn.pieces.dress).toBe('dress-flare')
  expect(worn.colours.dress).toBe(before.dress)
  expect(worn.dyes.dress).toEqual([before.dress, hemColour])
  expect(worn.colours.skin).toBe(before.skin)
  expect(worn.colours.hair).toBe(before.hair)
  await page.screenshot({ path: 'artifacts/smoke/17-dyed-doll.png' })

  const stored = await page.evaluate(() => ({
    keys: Object.keys(localStorage),
    session: sessionStorage.length,
  }))
  expect(stored.session).toBe(0)
  expect(stored.keys).toEqual([SAVE_STORAGE_KEY])
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeHidden()
  await expect.poll(async () => {
    return page.evaluate(() => {
      const stage = (
        window as unknown as { __stage?: { readDoll: () => { doll: DollSnapshot | null } | null } }
      ).__stage
      return stage?.readDoll()?.doll ?? null
    })
  }).toMatchObject({
    pieces: { dress: 'dress-flare' },
    colours: { dress: before.dress, skin: before.skin, hair: before.hair },
    dyes: { dress: [before.dress, hemColour] },
  })
})
