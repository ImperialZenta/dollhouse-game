import { expect, test } from '@playwright/test'

test('Vite serves a file under public/assets', async ({ request }) => {
  const response = await request.get('/assets/world-scale.txt')
  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('256 px per world unit')
})

test('Vite serves illustrated furniture art', async ({ request }) => {
  const chair = await request.get('/assets/furniture/chair.png')
  const tint = await request.get('/assets/furniture/chair-tint.png')
  expect(chair.ok()).toBe(true)
  expect(tint.ok()).toBe(true)
  expect(chair.headers()['content-type']).toMatch(/png/)
  expect(tint.headers()['content-type']).toMatch(/png/)
})
