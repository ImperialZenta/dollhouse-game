import { mkdir } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tapHouseAction } from './houseActions'

interface FameDisplay {
  fame: number
  x: number
  y: number
  width: number
  height: number
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('the control has no box')
  }
  return box
}

async function readWallet(page: Page): Promise<number> {
  const fame = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readWallet?: () => number } }).__stage
    return stage?.readWallet?.()
  })
  if (fame === undefined) {
    throw new Error('the wallet is missing. Open the preview with ?stageHook.')
  }
  return fame
}

async function readFame(page: Page): Promise<FameDisplay> {
  const bar = await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readFame?: () => FameDisplay | null } }).__stage
    return stage?.readFame?.() ?? null
  })
  if (!bar) {
    throw new Error('the fame display is missing. Open the preview with ?stageHook.')
  }
  return bar
}

async function houseReady(page: Page): Promise<void> {
  const maker = page.locator('#doll-maker')
  if (await maker.isVisible()) {
    await finishDollMaker(page)
  }
  await page.waitForFunction(() => {
    const stage = (window as unknown as {
      __stage?: { readFame?: () => FameDisplay | null; readWallet?: () => number }
    }).__stage
    return stage?.readFame?.() != null && typeof stage.readWallet === 'function'
  })
}

test('no fame editor without the debug flag', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await houseReady(page)

  const editor = page.locator('#fame-editor')
  await expect(editor).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Top up 10' })).toHaveCount(0)

  await page.locator('#fame-readout').tap()
  await tapHouseAction(page, 'Furniture')
  await expect(editor).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Top up 10' })).toHaveCount(0)
  expect(await readWallet(page)).toBe(0)
  expect((await readFame(page)).fame).toBe(0)
})

test('the debug panel sets fame and tops the wallet up by 10', async ({ page }) => {
  await mkdir('artifacts/smoke', { recursive: true })
  await page.goto('/?debug=1&stageHook=1')
  await houseReady(page)

  const editor = page.getByRole('complementary', { name: 'Developer fame editor' })
  await expect(editor).toBeVisible()
  await expect(page.locator('#fame-editor-value')).toHaveText('0')
  await expect(editor).toContainText('Fame')
  expect(await readWallet(page)).toBe(0)

  const set = page.getByRole('button', { name: 'Set', exact: true })
  const topUp = page.getByRole('button', { name: 'Top up 10' })
  await expect(set).toBeDisabled()
  for (const button of [set, topUp]) {
    const box = await boxOf(button)
    expect(box.width).toBeGreaterThanOrEqual(48)
    expect(box.height).toBeGreaterThanOrEqual(48)
  }

  const view = page.viewportSize()
  if (!view) {
    throw new Error('the smoke viewport is missing')
  }
  const editorBox = await boxOf(editor)
  const fameBox = await boxOf(page.locator('#fame-readout'))
  const lock = { x: view.width - 16 - 72, y: view.height - 16 - 72, width: 72, height: 72 }
  expect(overlaps(editorBox, fameBox)).toBe(false)
  expect(overlaps(editorBox, lock)).toBe(false)
  expect(editorBox.x).toBeGreaterThan(view.width / 2)
  expect(editorBox.y + editorBox.height).toBeLessThan(view.height / 3)

  await page.locator('#fame-editor-amount').fill('30')
  await expect(set).toBeEnabled()
  await set.tap()
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 30')
  await expect(page.locator('#fame-editor-value')).toHaveText('30')
  expect(await readWallet(page)).toBe(30)
  expect((await readFame(page)).fame).toBe(30)
  await page.screenshot({ path: 'artifacts/smoke/27-fame-editor.png' })

  await page.locator('#fame-editor-amount').fill('5')
  await set.tap()
  await expect(page.locator('#fame-editor-value')).toHaveText('5')
  expect(await readWallet(page)).toBe(5)

  await topUp.tap()
  await expect(page.locator('#fame-readout')).toHaveAttribute('aria-label', 'Fame 15')
  await expect(page.locator('#fame-editor-value')).toHaveText('15')
  expect(await readWallet(page)).toBe(15)
  expect((await readFame(page)).fame).toBe(15)

  await page.reload()
  await houseReady(page)
  await expect(editor).toBeVisible()
  await expect(page.locator('#fame-editor-value')).toHaveText('15')
  expect(await readWallet(page)).toBe(15)
  expect((await readFame(page)).fame).toBe(15)
})
