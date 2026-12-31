import { expect, type Page } from '@playwright/test'

/** Open the radial menu if it is closed. */
export async function openHouseActions(page: Page): Promise<void> {
  const toggle = page.locator('#radial-toggle')
  await expect(toggle).toBeVisible()
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.tap()
  }
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
}

/** Open the radial menu, then tap Dress up, Furniture, Grow my house, or Settings. */
export async function tapHouseAction(page: Page, name: string): Promise<void> {
  await openHouseActions(page)
  await page.getByRole('button', { name, exact: true }).tap()
  await expect(page.locator('#radial-toggle')).toHaveAttribute('aria-expanded', 'false')
}
