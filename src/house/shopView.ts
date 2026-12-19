/**
 * Grow my house opens one card for the Reading Nook.
 *
 * The picture, name, cost and fame total are on the card. Buy stays grey
 * until fame covers the cost. A tap spends the cost once and opens the room.
 * After that the card says the child has it, and Buy cannot be pressed again.
 */
import type { RadialMenu } from '../hud/radialMenu'
import {
  BUY_READY_BACKGROUND,
  BUY_WAITING_BACKGROUND,
  BUY_WAITING_INK,
  GROW_BUTTON_CSS_PX,
  GROW_BUTTON_LABEL,
  parseUpgrades,
  shopOffer,
  SHOP_BUY_CSS_PX,
  SHOP_BUY_LABEL,
  SHOP_CLOSE_CSS_PX,
  SHOP_CLOSE_LABEL,
  SHOP_INK,
  type HouseUpgrade,
} from './shop'

export interface ShopView {
  setFame(fame: number): void
  setOwned(ids: readonly string[]): void
}

export interface ShopBuyer {
  buy(upgradeId: string): boolean
}

export function installShop(data: unknown, cost: number, menu: RadialMenu, buyer: ShopBuyer): ShopView {
  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'grow-house-button'
  button.textContent = GROW_BUTTON_LABEL
  button.setAttribute('aria-expanded', 'false')
  button.setAttribute('aria-controls', 'shop-panel')
  button.style.minWidth = `${GROW_BUTTON_CSS_PX}px`
  button.style.minHeight = `${GROW_BUTTON_CSS_PX}px`

  const panel = document.createElement('div')
  panel.id = 'shop-panel'
  panel.hidden = true
  panel.setAttribute('role', 'region')
  panel.setAttribute('aria-label', GROW_BUTTON_LABEL)

  const close = document.createElement('button')
  close.type = 'button'
  close.id = 'shop-close'
  close.textContent = SHOP_CLOSE_LABEL
  close.setAttribute('aria-label', SHOP_CLOSE_LABEL)
  close.style.minWidth = `${SHOP_CLOSE_CSS_PX}px`
  close.style.minHeight = `${SHOP_CLOSE_CSS_PX}px`

  const list = document.createElement('div')
  list.className = 'shop-cards'

  let upgrades: HouseUpgrade[] = []
  try {
    upgrades = parseUpgrades(data)
  } catch (error) {
    const message = document.createElement('p')
    message.className = 'shop-error'
    message.textContent = error instanceof Error ? error.message : 'Could not read upgrades.json'
    list.append(message)
  }

  let requestClose = (): void => {}
  const cards = upgrades.map((upgrade) =>
    upgradeCard(
      upgrade,
      (upgradeId) => buyer.buy(upgradeId),
      () => requestClose(),
    ),
  )
  for (const card of cards) {
    list.append(card.root)
  }

  panel.append(close, list)
  menu.add(button)
  document.body.append(panel)

  let fame = 0
  let ownedIds: readonly string[] = []

  const paint = (): void => {
    for (const card of cards) {
      const owned = ownedIds.includes(card.upgrade.id)
      const offer = shopOffer(card.upgrade, cost, fame, owned)
      card.cost.textContent = offer.costLine
      card.total.textContent = offer.totalLine
      card.root.dataset.cost = String(offer.cost)
      card.root.dataset.fame = String(offer.fame)
      card.root.dataset.owned = owned ? 'true' : 'false'
      if (offer.shortfallLine) {
        card.shortfall.hidden = false
        card.shortfall.textContent = offer.shortfallLine
        card.root.dataset.shortfall = String(offer.shortfall)
      } else {
        card.shortfall.hidden = true
        card.shortfall.textContent = ''
        card.root.dataset.shortfall = '0'
      }
      if (offer.ownedLine) {
        card.owned.hidden = false
        card.owned.textContent = offer.ownedLine
      } else {
        card.owned.hidden = true
        card.owned.textContent = ''
      }
      card.buy.disabled = !offer.affordable
      card.buy.style.backgroundColor = offer.affordable ? BUY_READY_BACKGROUND : BUY_WAITING_BACKGROUND
      card.buy.style.color = offer.affordable ? SHOP_INK : BUY_WAITING_INK
      card.buy.style.borderColor = offer.affordable ? SHOP_INK : BUY_WAITING_INK
    }
  }

  const setOpen = (open: boolean): void => {
    panel.hidden = !open
    button.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (open) {
      paint()
    }
  }
  requestClose = () => setOpen(false)

  button.addEventListener('click', () => {
    setOpen(panel.hidden)
  })
  close.addEventListener('click', () => {
    setOpen(false)
  })
  paint()

  return {
    setFame(next: number): void {
      fame = next
      paint()
    },
    setOwned(ids: readonly string[]): void {
      ownedIds = ids
      paint()
    },
  }
}

interface UpgradeCard {
  upgrade: HouseUpgrade
  root: HTMLElement
  cost: HTMLElement
  total: HTMLElement
  shortfall: HTMLElement
  owned: HTMLElement
  buy: HTMLButtonElement
}

function upgradeCard(upgrade: HouseUpgrade, onBuy: (upgradeId: string) => boolean, closePanel: () => void): UpgradeCard {
  const root = document.createElement('article')
  root.className = 'shop-card'
  root.dataset.upgrade = upgrade.id

  const picture = document.createElement('div')
  picture.className = 'shop-picture'
  picture.setAttribute('aria-hidden', 'true')

  const room = document.createElement('span')
  room.className = 'shop-room'
  room.style.backgroundColor = upgrade.colour
  const windowLeft = document.createElement('span')
  windowLeft.className = 'shop-window'
  const windowRight = document.createElement('span')
  windowRight.className = 'shop-window'
  room.append(windowLeft, windowRight)
  picture.append(room)

  const copy = document.createElement('div')
  copy.className = 'shop-copy'

  const name = document.createElement('h2')
  name.className = 'shop-name'
  name.textContent = upgrade.name

  const cost = document.createElement('p')
  cost.className = 'shop-cost'

  const total = document.createElement('p')
  total.className = 'shop-total'

  const shortfall = document.createElement('p')
  shortfall.className = 'shop-shortfall'

  const owned = document.createElement('p')
  owned.className = 'shop-owned'
  owned.hidden = true

  copy.append(name, cost, total, shortfall, owned)

  const buy = document.createElement('button')
  buy.type = 'button'
  buy.className = 'shop-buy'
  buy.id = 'shop-buy'
  buy.textContent = SHOP_BUY_LABEL
  buy.style.minWidth = `${SHOP_BUY_CSS_PX}px`
  buy.style.minHeight = `${SHOP_BUY_CSS_PX}px`
  buy.addEventListener('click', (event) => {
    event.preventDefault()
    if (buy.disabled) {
      return
    }
    if (onBuy(upgrade.id)) {
      closePanel()
    }
  })

  root.append(picture, copy, buy)
  return { upgrade, root, cost, total, shortfall, owned, buy }
}
