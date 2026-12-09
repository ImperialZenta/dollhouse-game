/**
 * Grow my house opens one card for the Reading Nook.
 *
 * The picture, name, cost and fame total are on the card. Buy stays grey
 * until fame covers the cost. A tap never spends fame; that is DH-027.
 */
import type { SideMenu } from '../hud/sideMenu'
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
}

export function installShop(data: unknown, cost: number, menu: SideMenu): ShopView {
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

  const cards = upgrades.map((upgrade) => upgradeCard(upgrade))
  for (const card of cards) {
    list.append(card.root)
  }

  panel.append(close, list)
  menu.add(button)
  document.body.append(panel)

  let fame = 0

  const paint = (): void => {
    for (const card of cards) {
      const offer = shopOffer(card.upgrade, cost, fame)
      card.cost.textContent = offer.costLine
      card.total.textContent = offer.totalLine
      card.root.dataset.cost = String(offer.cost)
      card.root.dataset.fame = String(offer.fame)
      if (offer.shortfallLine) {
        card.shortfall.hidden = false
        card.shortfall.textContent = offer.shortfallLine
        card.root.dataset.shortfall = String(offer.shortfall)
      } else {
        card.shortfall.hidden = true
        card.shortfall.textContent = ''
        card.root.dataset.shortfall = '0'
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
  }
}

interface UpgradeCard {
  upgrade: HouseUpgrade
  root: HTMLElement
  cost: HTMLElement
  total: HTMLElement
  shortfall: HTMLElement
  buy: HTMLButtonElement
}

function upgradeCard(upgrade: HouseUpgrade): UpgradeCard {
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

  copy.append(name, cost, total, shortfall)

  const buy = document.createElement('button')
  buy.type = 'button'
  buy.className = 'shop-buy'
  buy.id = 'shop-buy'
  buy.textContent = SHOP_BUY_LABEL
  buy.style.minWidth = `${SHOP_BUY_CSS_PX}px`
  buy.style.minHeight = `${SHOP_BUY_CSS_PX}px`
  buy.addEventListener('click', (event) => {
    event.preventDefault()
  })

  root.append(picture, copy, buy)
  return { upgrade, root, cost, total, shortfall, buy }
}
