/**
 * The one thing fame can buy.
 *
 * The card's name and grey-box colour live in src/data/upgrades.json.
 * The cost is readingNookCost in src/data/fame.json (FD-03). Buying spends
 * that cost once and opens the Reading Nook. DH-028 records the purchase.
 * A reload still starts without the room until DH-029 reads the save.
 */
import type { PixelRect } from './layout'

/** Main menu button. Past the 64 CSS px minimum. */
export const GROW_BUTTON_CSS_PX = 72

/** Close and Buy are main buttons on the open panel. */
export const SHOP_CLOSE_CSS_PX = 64

export const SHOP_BUY_CSS_PX = 64

export const GROW_BUTTON_LABEL = 'Grow my house'

export const SHOP_CLOSE_LABEL = 'Close'

export const SHOP_BUY_LABEL = 'Buy'

/**
 * Grey fill for Buy while fame is short of the cost.
 * A flat grey, not a warning red.
 */
export const BUY_WAITING_BACKGROUND = '#b7b1a6'

export const BUY_WAITING_INK = '#5c564e'

/** Same brown ink as the rest of the card. The shortfall is not shown in red. */
export const SHOP_INK = '#3f3a34'

/** Cream fill once fame covers the cost and the room is not already bought. */
export const BUY_READY_BACKGROUND = '#efe4d2'

/** What the card says after the room is bought. It cannot be bought again. */
export const OWNED_LINE = 'You have it'

const HEX = /^#[0-9a-fA-F]{6}$/
const UPGRADE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export interface HouseUpgrade {
  id: string
  name: string
  colour: string
}

export interface ShopOffer {
  upgrade: HouseUpgrade
  cost: number
  fame: number
  /** How much fame is still needed. 0 when the child can cover the cost. */
  shortfall: number
  /** True when fame covers the cost and the room is not already bought. */
  affordable: boolean
  /** True after this upgrade has been bought. */
  owned: boolean
  /** Friendly line such as "15 more fame", or null when nothing more is needed. */
  shortfallLine: string | null
  /** "You have it" once the room is bought, otherwise null. */
  ownedLine: string | null
  costLine: string
  totalLine: string
}

export type PurchaseResult =
  | { bought: true; fame: number; ownedIds: string[] }
  | { bought: false; reason: 'owned' | 'short' }

/**
 * Spend the cost once. A second buy, or fame short of the cost, changes nothing.
 */
export function purchaseUpgrade(
  fame: number,
  ownedIds: readonly string[],
  upgradeId: string,
  cost: number,
): PurchaseResult {
  if (!Number.isInteger(fame) || fame < 0) {
    throw new Error('fame must be a whole number of 0 or more')
  }
  if (!Number.isInteger(cost) || cost < 0) {
    throw new Error('upgrade cost must be a whole number of 0 or more')
  }
  if (ownedIds.includes(upgradeId)) {
    return { bought: false, reason: 'owned' }
  }
  if (fame < cost) {
    return { bought: false, reason: 'short' }
  }
  return { bought: true, fame: fame - cost, ownedIds: [...ownedIds, upgradeId] }
}

export function parseUpgrades(data: unknown): HouseUpgrade[] {
  if (!isRecord(data) || !Array.isArray(data.upgrades)) {
    throw new Error('upgrades.json must be a list of upgrades')
  }
  if (data.upgrades.length === 0) {
    throw new Error('upgrades.json needs the one upgrade')
  }

  const upgrades = data.upgrades.map((entry, index) => parseUpgrade(entry, index))
  const seen = new Set<string>()
  for (const upgrade of upgrades) {
    if (seen.has(upgrade.id)) {
      throw new Error(`upgrades.json repeats the id ${upgrade.id}`)
    }
    seen.add(upgrade.id)
  }
  return upgrades
}

/**
 * What the card says for this fame total.
 * Cost comes from fame.json. The upgrade record does not carry a second price.
 */
export function shopOffer(upgrade: HouseUpgrade, cost: number, fame: number, owned = false): ShopOffer {
  if (!Number.isInteger(cost) || cost < 0) {
    throw new Error('upgrade cost must be a whole number of 0 or more')
  }
  if (!Number.isInteger(fame) || fame < 0) {
    throw new Error('fame must be a whole number of 0 or more')
  }
  const shortfall = Math.max(0, cost - fame)
  return {
    upgrade,
    cost,
    fame,
    shortfall,
    affordable: !owned && shortfall === 0,
    owned,
    shortfallLine: owned || shortfall === 0 ? null : `${shortfall} more fame`,
    ownedLine: owned ? OWNED_LINE : null,
    costLine: `Costs ${cost} fame`,
    totalLine: `You have ${fame} fame`,
  }
}

/** True when a #rrggbb colour is a flat grey, not a red warning. */
export function isFlatGrey(hex: string): boolean {
  if (!HEX.test(hex)) {
    return false
  }
  const red = Number.parseInt(hex.slice(1, 3), 16)
  const green = Number.parseInt(hex.slice(3, 5), 16)
  const blue = Number.parseInt(hex.slice(5, 7), 16)
  const spread = Math.max(red, green, blue) - Math.min(red, green, blue)
  return spread <= 24 && red < 210 && green < 210 && blue < 210 && red <= green + 12
}

/** Matches #shop-panel. Tall enough for the one card, short of the lock. */
export const SHOP_PANEL_HEIGHT_CSS_PX = 280

/** Where the panel sits: right of the side menu, above the lock. */
export function shopPanelRect(viewWidth: number, viewHeight: number): PixelRect {
  const left = 164
  const top = 120
  const width = Math.min(620, Math.max(0, viewWidth - left - 24))
  const height = Math.min(SHOP_PANEL_HEIGHT_CSS_PX, Math.max(0, viewHeight - top - 100))
  return { x: left, y: top, width, height }
}

function parseUpgrade(entry: unknown, index: number): HouseUpgrade {
  if (!isRecord(entry)) {
    throw new Error(`upgrades.json upgrade ${index + 1} must be an object`)
  }
  const extra = Object.keys(entry).filter((key) => key !== 'id' && key !== 'name' && key !== 'colour')
  if (extra.length > 0) {
    throw new Error(`upgrades.json upgrade ${index + 1} has unknown fields: ${extra.join(', ')}`)
  }

  const id = requiredString(entry, 'id', index)
  if (!UPGRADE_ID.test(id)) {
    throw new Error(`upgrades.json upgrade ${index + 1} has a bad id`)
  }
  const name = requiredString(entry, 'name', index)
  const colour = requiredString(entry, 'colour', index)
  if (!HEX.test(colour)) {
    throw new Error(`upgrades.json upgrade ${name} needs a #rrggbb colour`)
  }
  return { id, name, colour }
}

function requiredString(entry: Record<string, unknown>, key: string, index: number): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`upgrades.json upgrade ${index + 1} needs a ${key}`)
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
