import { expect, type Page } from '@playwright/test'

export async function tapToPlay(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Tap to play' })
  await expect(button).toBeVisible()
  await button.tap()
  await expect(button).toBeHidden()
}
