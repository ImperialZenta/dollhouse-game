import { expect, test } from '@playwright/test'

test('Vite serves a file under public/assets', async ({ request }) => {
  const response = await request.get('/assets/world-scale.txt')
  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('256 px per world unit')
})

test('Vite serves the foyer stair runner layer', async ({ request }) => {
  const stairs = await request.get('/assets/house/stairs.png')
  const runner = await request.get('/assets/house/stairs-runner.png')
  expect(stairs.ok()).toBe(true)
  expect(runner.ok()).toBe(true)
  expect(stairs.headers()['content-type']).toMatch(/png/)
  expect(runner.headers()['content-type']).toMatch(/png/)
})

test('Vite serves the unlocked upper-hall room art', async ({ request }) => {
  const hall = await request.get('/assets/rooms/upper-hall.png')
  const openHint = await request.get('/assets/rooms/upper-hall-nook-open.png')
  expect(hall.ok()).toBe(true)
  expect(openHint.ok()).toBe(true)
  expect(hall.headers()['content-type']).toMatch(/png/)
  expect(openHint.headers()['content-type']).toMatch(/png/)
})

test('Vite serves illustrated furniture art', async ({ request }) => {
  const chair = await request.get('/assets/furniture/chair.png')
  const tint = await request.get('/assets/furniture/chair-tint.png')
  expect(chair.ok()).toBe(true)
  expect(tint.ok()).toBe(true)
  expect(chair.headers()['content-type']).toMatch(/png/)
  expect(tint.headers()['content-type']).toMatch(/png/)
})
