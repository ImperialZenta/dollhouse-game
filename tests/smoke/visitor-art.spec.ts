import { expect, test, type Page } from '@playwright/test'
import { finishDollMaker } from './finishDollMaker'
import { tapToPlay } from './tapToPlay'

async function readVisitorArtOrder(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { readVisitorArtOrder: () => string[] } }).__stage
    return stage?.readVisitorArtOrder() ?? []
  })
}

test('a visiting doll wears clothes and shoes in front of her body', async ({ page }) => {
  await page.goto('/?stageHook=1')
  await finishDollMaker(page)
  await tapToPlay(page)
  await page.waitForFunction(() => {
    const stage = (
      window as unknown as {
        __stage?: { readDoll: () => { doll: unknown } | null; presentVisitor: (id: string) => void }
      }
    ).__stage
    return Boolean(stage?.readDoll()?.doll) && typeof stage?.presentVisitor === 'function'
  })

  await page.evaluate(() => {
    const stage = (window as unknown as { __stage?: { presentVisitor: (id: string) => void } }).__stage
    stage?.presentVisitor('lila')
  })
  await page.waitForFunction(() => {
    const stage = (window as unknown as { __stage?: { readVisitor: () => { id: string } | null } }).__stage
    return stage?.readVisitor()?.id === 'lila'
  })

  const order = await readVisitorArtOrder(page)
  expect(order).toEqual(['body', 'dress', 'shoes', 'top', 'hair', 'face', 'accessory'])
  expect(order.indexOf('dress')).toBeGreaterThan(order.indexOf('body'))
  expect(order.indexOf('shoes')).toBeGreaterThan(order.indexOf('body'))
})
