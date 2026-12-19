import { expect, test } from '@playwright/test'

test('Vite serves a file under public/assets', async ({ request }) => {
  const response = await request.get('/assets/world-scale.txt')
  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('32 px per world unit')
})
