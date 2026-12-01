import { expect, type Page } from '@playwright/test'

/** Accept the doll maker so the house can show. Defaults keep the doll.json colours. */
export async function finishDollMaker(page: Page): Promise<void> {
  const maker = page.locator('#doll-maker')
  await expect(maker).toBeVisible()
  await expect(page.locator('#doll-maker .look-swatch')).toHaveCount(3)
  const tiles = await page.locator('#piece-grid .piece-tile').count()
  expect(tiles).toBeGreaterThanOrEqual(2)
  expect(tiles).toBeLessThanOrEqual(3)
  await expect(page.locator('#piece-grid [aria-pressed="true"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Done' }).tap()
  await expect(maker).toBeHidden()
  await expect(page.getByRole('button', { name: 'Tap to play' })).toBeHidden()
}
