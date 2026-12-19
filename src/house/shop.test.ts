import { describe, expect, it } from 'vitest'
import fameJson from '../data/fame.json'
import roomsJson from '../data/rooms.json'
import upgradesJson from '../data/upgrades.json'
import { fameConfig } from '../fame/fame'
import { lockButtonRect } from './roomLock'
import { plusButtonRect } from '../hud/radialMenu'
import { famePillRect, rectsOverlap } from '../hud/sideMenu'
import {
  BUY_WAITING_BACKGROUND,
  BUY_WAITING_INK,
  GROW_BUTTON_CSS_PX,
  isFlatGrey,
  parseUpgrades,
  OWNED_LINE,
  purchaseUpgrade,
  shopOffer,
  shopPanelRect,
  SHOP_BUY_CSS_PX,
  SHOP_CLOSE_CSS_PX,
  SHOP_INK,
} from './shop'

describe('fame shop', () => {
  it('reads the one Reading Nook upgrade, and the cost from fame.json', () => {
    const upgrades = parseUpgrades(upgradesJson)
    expect(upgrades).toEqual([
      {
        id: 'reading-nook',
        name: 'Add the Reading Nook',
        colour: '#a9b4c9',
      },
    ])
    const nook = roomsJson.rooms.find((room) => room.id === 'reading-nook')
    expect(nook?.colour).toBe(upgrades[0]?.colour)
    expect(fameConfig.readingNookCost).toBe(30)
    expect(fameJson.readingNookCost).toBe(30)

    const offer = shopOffer(upgrades[0]!, fameConfig.readingNookCost, 15)
    expect(offer.cost).toBe(fameJson.readingNookCost)
    expect(offer.shortfall).toBe(15)
    expect(offer.shortfallLine).toBe('15 more fame')
    expect(offer.costLine).toBe('Costs 30 fame')
    expect(offer.totalLine).toBe('You have 15 fame')
    expect(offer.affordable).toBe(false)
    expect(offer.owned).toBe(false)
    expect(offer.ownedLine).toBeNull()
  })

  it('hides the shortfall once fame covers the cost', () => {
    const [upgrade] = parseUpgrades(upgradesJson)
    expect(upgrade).toBeDefined()
    const exact = shopOffer(upgrade!, 30, 30)
    expect(exact.shortfallLine).toBeNull()
    expect(exact.affordable).toBe(true)
    expect(exact.totalLine).toBe('You have 30 fame')

    const extra = shopOffer(upgrade!, 30, 40)
    expect(extra.shortfall).toBe(0)
    expect(extra.shortfallLine).toBeNull()
    expect(shopOffer(upgrade!, 30, 0).shortfallLine).toBe('30 more fame')
    expect(shopOffer(upgrade!, 30, 1).shortfallLine).toBe('29 more fame')
  })

  it('spends the cost once and then says the room is already bought', () => {
    const first = purchaseUpgrade(30, [], 'reading-nook', 30)
    expect(first).toEqual({ bought: true, fame: 0, ownedIds: ['reading-nook'] })
    const extra = purchaseUpgrade(40, [], 'reading-nook', 30)
    expect(extra).toEqual({ bought: true, fame: 10, ownedIds: ['reading-nook'] })

    const again = purchaseUpgrade(10, ['reading-nook'], 'reading-nook', 30)
    expect(again).toEqual({ bought: false, reason: 'owned' })
    expect(purchaseUpgrade(29, [], 'reading-nook', 30)).toEqual({ bought: false, reason: 'short' })

    const [upgrade] = parseUpgrades(upgradesJson)
    const owned = shopOffer(upgrade!, 30, 0, true)
    expect(owned.ownedLine).toBe(OWNED_LINE)
    expect(owned.shortfallLine).toBeNull()
    expect(owned.affordable).toBe(false)
    expect(owned.totalLine).toBe('You have 0 fame')
  })

  it('keeps Buy grey, not red, while fame is short', () => {
    expect(GROW_BUTTON_CSS_PX).toBeGreaterThanOrEqual(64)
    expect(SHOP_CLOSE_CSS_PX).toBeGreaterThanOrEqual(64)
    expect(SHOP_BUY_CSS_PX).toBeGreaterThanOrEqual(64)
    expect(isFlatGrey(BUY_WAITING_BACKGROUND)).toBe(true)
    expect(isFlatGrey(BUY_WAITING_INK)).toBe(true)
    expect(isFlatGrey('#e23b3b')).toBe(false)
    expect(isFlatGrey('#ff0000')).toBe(false)
    expect(SHOP_INK).toBe('#3f3a34')
  })

  it('rejects a second price on the upgrade', () => {
    expect(() =>
      parseUpgrades({
        upgrades: [{ id: 'reading-nook', name: 'Add the Reading Nook', colour: '#a9b4c9', cost: 30 }],
      }),
    ).toThrow(/unknown fields: cost/)
  })

  it('sits clear of the fame pill, the plus button and the lock', () => {
    for (const view of [
      { width: 1280, height: 800 },
      { width: 1024, height: 600 },
      { width: 800, height: 400 },
    ]) {
      const panel = shopPanelRect(view.width, view.height)
      const fame = famePillRect(view.width, view.height)
      const plus = plusButtonRect(view.width, view.height)
      const lock = lockButtonRect(view.width, view.height)
      expect(panel.width).toBeGreaterThan(200)
      expect(panel.height).toBeGreaterThan(64)
      expect(rectsOverlap(panel, fame)).toBe(false)
      expect(rectsOverlap(panel, plus)).toBe(false)
      expect(rectsOverlap(panel, lock)).toBe(false)
    }
  })
})
