import { expect, test, type Page, type Request } from '@playwright/test'
import { requestLeavesTheGame } from '../../src/privacy/guard'
import { SAVE_STORAGE_KEY } from '../../src/save/progress'
import { finishDollMaker } from './finishDollMaker'
import { tapHouseAction } from './houseActions'

interface BrowserData {
  local: string[]
  session: string[]
  cookie: string
  databases: string[]
  caches: string[]
  workers: number
}

async function readBrowserData(page: Page): Promise<BrowserData> {
  return page.evaluate(async () => {
    const listed = indexedDB.databases ? await indexedDB.databases() : []
    const cacheNames = 'caches' in window ? await caches.keys() : []
    const workers = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : []
    return {
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      cookie: document.cookie,
      databases: listed.map((db) => db.name ?? ''),
      caches: cacheNames,
      workers: workers.length,
    }
  })
}

const GAME_ORIGIN = 'http://127.0.0.1:4173'

test('the built game only requests its own files and stores the save', async ({ page }) => {
  const outside: string[] = []
  const seen: string[] = []
  const note = (url: string) => {
    seen.push(url)
    if (requestLeavesTheGame(url, GAME_ORIGIN)) outside.push(url)
  }

  page.on('request', (request: Request) => {
    note(request.url())
  })
  page.on('websocket', (socket) => {
    note(socket.url())
  })

  await page.goto('/')
  await finishDollMaker(page)
  await expect(page.locator('#game canvas')).toBeVisible()
  await tapHouseAction(page, 'Furniture')
  await expect(page.locator('#furniture-tray')).toBeVisible()
  await page.locator('#furniture-close').tap()
  await expect(page.locator('#furniture-tray')).toBeHidden()

  expect(seen.length).toBeGreaterThan(0)
  expect(outside).toEqual([])

  await expect.poll(async () => (await readBrowserData(page)).local).toEqual([SAVE_STORAGE_KEY])
  const stored = await readBrowserData(page)
  expect(stored.session).toEqual([])
  expect(stored.cookie).toBe('')
  expect(stored.databases).toEqual([])
  expect(stored.caches).toEqual([])
  expect(stored.workers).toBe(0)
})
