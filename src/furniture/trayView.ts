/**
 * The Furniture button lives in the side menu. The tray sits along the bottom.
 *
 * A swipe along the strip scrolls the pieces. A tap on a piece closes the
 * tray and waits for a floor tap. The card stays in the tray, so the same
 * piece can be placed again. Nothing is saved.
 */
import type { SideMenu } from '../hud/sideMenu'
import { TAP_SLOP_CSS_PX } from '../house/roomLock'
import { furnitureBasePath } from './art'
import { parseItems, type FurnitureItem } from './items'
import {
  CLOSE_BUTTON_CSS_PX,
  CLOSE_BUTTON_LABEL,
  FURNITURE_BUTTON_CSS_PX,
  FURNITURE_BUTTON_LABEL,
  pictureBlockCss,
  trayScrollAfterDrag,
} from './tray'

export interface PlacementHost {
  /** Remember the piece until a floor tap or a cancel. */
  arm(itemId: string): void
  clear(): void
  /** The scene calls this with null after a piece lands, or when arming changes. */
  watch(listener: (itemId: string | null) => void): void
}

export function installFurnitureTray(data: unknown, menu: SideMenu, host: PlacementHost): void {
  const root = document.body
  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'furniture-button'
  button.textContent = FURNITURE_BUTTON_LABEL
  button.setAttribute('aria-expanded', 'false')
  button.setAttribute('aria-controls', 'furniture-tray')
  button.style.minWidth = `${FURNITURE_BUTTON_CSS_PX}px`
  button.style.minHeight = `${FURNITURE_BUTTON_CSS_PX}px`

  const tray = document.createElement('div')
  tray.id = 'furniture-tray'
  tray.hidden = true
  tray.setAttribute('role', 'region')
  tray.setAttribute('aria-label', FURNITURE_BUTTON_LABEL)

  const close = document.createElement('button')
  close.type = 'button'
  close.id = 'furniture-close'
  close.textContent = CLOSE_BUTTON_LABEL
  close.setAttribute('aria-label', CLOSE_BUTTON_LABEL)
  close.style.minWidth = `${CLOSE_BUTTON_CSS_PX}px`
  close.style.minHeight = `${CLOSE_BUTTON_CSS_PX}px`

  const strip = document.createElement('div')
  strip.id = 'furniture-strip'

  const row = document.createElement('div')
  row.className = 'furniture-row'
  row.setAttribute('role', 'list')
  row.setAttribute('aria-label', 'Furniture pieces')

  let items: FurnitureItem[]
  try {
    items = parseItems(data)
  } catch (error) {
    items = []
    const message = document.createElement('p')
    message.className = 'furniture-error'
    message.textContent = error instanceof Error ? error.message : 'Could not read items.json'
    row.append(message)
  }

  for (const item of items) {
    row.append(pieceCard(item))
  }

  strip.append(row)
  tray.append(close, strip)
  menu.add(button)
  root.append(tray)

  let chosen: string | null = null

  const paintChosen = (itemId: string | null): void => {
    if (itemId) {
      button.dataset.placing = itemId
    } else {
      delete button.dataset.placing
    }
    for (const card of row.querySelectorAll('.furniture-piece')) {
      if (!(card instanceof HTMLElement)) {
        continue
      }
      card.setAttribute('aria-pressed', card.dataset.item === itemId ? 'true' : 'false')
    }
  }

  const applyChosen = (itemId: string | null, tellScene: boolean): void => {
    chosen = itemId
    paintChosen(itemId)
    if (!tellScene) {
      return
    }
    if (itemId) {
      host.arm(itemId)
      return
    }
    host.clear()
  }

  host.watch((itemId) => {
    if (itemId === chosen) {
      return
    }
    applyChosen(itemId, false)
  })

  const setOpen = (open: boolean): void => {
    tray.hidden = !open
    button.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (open) {
      strip.scrollLeft = 0
    }
  }

  bindStrip(strip, (itemId) => {
    if (chosen === itemId) {
      applyChosen(null, true)
      return
    }
    applyChosen(itemId, true)
    setOpen(false)
  })

  button.addEventListener('click', () => {
    setOpen(tray.hidden)
  })
  close.addEventListener('click', () => {
    applyChosen(null, true)
    setOpen(false)
  })
}

function pieceCard(item: FurnitureItem): HTMLDivElement {
  const card = document.createElement('div')
  card.className = 'furniture-piece'
  card.setAttribute('role', 'listitem')
  card.setAttribute('aria-pressed', 'false')
  card.dataset.item = item.id
  card.style.minWidth = '64px'

  const picture = document.createElement('span')
  picture.className = 'furniture-picture'
  picture.setAttribute('aria-hidden', 'true')
  picture.dataset.colour = item.colour

  const art = document.createElement('img')
  art.className = 'furniture-art'
  art.src = furnitureBasePath(item.id)
  art.alt = ''
  art.draggable = false
  art.dataset.item = item.id

  const block = document.createElement('span')
  block.className = 'furniture-block'
  block.dataset.colour = item.colour
  const box = pictureBlockCss(item.size)
  block.style.width = `${box.width}px`
  block.style.height = `${box.height}px`
  block.style.backgroundColor = item.colour
  block.hidden = true

  const showFallback = (): void => {
    art.hidden = true
    block.hidden = false
    picture.dataset.fallback = 'grey-box'
  }
  art.addEventListener('error', showFallback)
  if (art.complete && art.naturalWidth === 0) {
    showFallback()
  }

  picture.append(art, block)

  const name = document.createElement('span')
  name.className = 'furniture-name'
  name.textContent = item.name

  card.append(picture, name)
  return card
}

interface StripGesture {
  id: number
  x: number
  y: number
  scroll: number
  itemId: string | null
}

function bindStrip(strip: HTMLElement, onTap: (itemId: string) => void): void {
  let gesture: StripGesture | null = null

  strip.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
      return
    }
    const card = event.target instanceof Element ? event.target.closest('.furniture-piece') : null
    gesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scroll: strip.scrollLeft,
      itemId: card instanceof HTMLElement ? (card.dataset.item ?? null) : null,
    }
    event.preventDefault()
    strip.setPointerCapture(event.pointerId)
  })

  strip.addEventListener('pointermove', (event) => {
    if (!gesture || event.pointerId !== gesture.id) {
      return
    }
    const maxScroll = strip.scrollWidth - strip.clientWidth
    strip.scrollLeft = trayScrollAfterDrag(gesture.scroll, event.clientX - gesture.x, maxScroll)
  })

  const end = (event: PointerEvent): void => {
    if (!gesture || event.pointerId !== gesture.id) {
      return
    }
    const travel = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y)
    const itemId = gesture.itemId
    gesture = null
    if (event.type === 'pointercancel' || !itemId || travel > TAP_SLOP_CSS_PX) {
      return
    }
    onTap(itemId)
  }

  strip.addEventListener('pointerup', end)
  strip.addEventListener('pointercancel', end)
}
