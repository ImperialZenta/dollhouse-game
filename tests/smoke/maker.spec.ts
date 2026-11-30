import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

interface DollSnapshot {
  roomId: string
  colours: { skin: string; hair: string; dress: string; body: string }
}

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

async function sample(page: Page, part: 'skin' | 'hair' | 'dress'): Promise<string> {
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

test('make a doll, then see her in the living room', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?stageHook=1')

  const maker = page.locator('#doll-maker')
  await expect(maker).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()
  await expect(page.getByLabel('Your doll')).toBeVisible()

  for (const part of ['Skin', 'Hair', 'Dress'] as const) {
    const row = page.getByRole('group', { name: part })
    const buttons = row.getByRole('button')
    const count = part === 'Skin' ? 3 : 4
    await expect(buttons).toHaveCount(count)
    const pressed = row.locator('[aria-pressed="true"]')
    await expect(pressed).toHaveCount(1)
    const boxes = await buttons.evaluateAll((elements) =>
      elements.map((element) => {
        const box = element.getBoundingClientRect()
        return { width: box.width, height: box.height }
      }),
    )
    for (const box of boxes) {
      expect(box.width).toBeGreaterThanOrEqual(64)
      expect(box.height).toBeGreaterThanOrEqual(64)
    }
  }

  const done = page.getByRole('button', { name: 'Done' })
  const doneBox = await done.boundingBox()
  if (!doneBox) {
    throw new Error('Done has no box')
  }
  expect(doneBox.width).toBeGreaterThanOrEqual(64)
  expect(doneBox.height).toBeGreaterThanOrEqual(64)

  const picks = [
    { part: 'skin' as const, label: 'Skin' },
    { part: 'hair' as const, label: 'Hair' },
    { part: 'dress' as const, label: 'Dress' },
  ]
  const chosen: Record<'skin' | 'hair' | 'dress', string> = { skin: '', hair: '', dress: '' }
  for (const pick of picks) {
    const button = page.getByRole('group', { name: pick.label }).getByRole('button').nth(1)
    const colour = await button.getAttribute('data-colour')
    if (!colour) {
      throw new Error(`${pick.label} is missing a colour`)
    }
    await button.tap()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('group', { name: pick.label }).locator('[aria-pressed="true"]')).toHaveCount(1)
    expect(await sample(page, pick.part)).toBe(colour)
    chosen[pick.part] = colour
  }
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
  expect(worn.colours.skin).toBe(chosen.skin)
  expect(worn.colours.hair).toBe(chosen.hair)
  expect(worn.colours.dress).toBe(chosen.dress)
  await page.screenshot({ path: 'artifacts/smoke/11-doll-wearing-choices.png' })

  const stored = await page.evaluate(() => localStorage.length + sessionStorage.length)
  expect(stored).toBe(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Make your doll' })).toBeVisible()
  await expect(page.locator('#doll-maker .look-swatch')).toHaveCount(11)
})
