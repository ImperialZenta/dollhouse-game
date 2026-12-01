/**
 * The Furniture button lives in the side menu. The tray sits along the bottom.
 *
 * Opening and closing the tray does not move the camera. A swipe on the
 * strip scrolls the pieces. The house scene does not see those touches,
 * because this layer sits above the canvas.
 */
import type { SideMenu } from '../hud/sideMenu'
import { parseItems, type FurnitureItem } from './items'
import {
  CLOSE_BUTTON_CSS_PX,
  CLOSE_BUTTON_LABEL,
  FURNITURE_BUTTON_CSS_PX,
  FURNITURE_BUTTON_LABEL,
  pictureBlockCss,
  trayScrollAfterDrag,
} from './tray'

export function installFurnitureTray(data: unknown, menu: SideMenu): void {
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
  bindStripScroll(strip)

  const setOpen = (open: boolean): void => {
    tray.hidden = !open
    button.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (open) {
      strip.scrollLeft = 0
    }
  }

  button.addEventListener('click', () => {
    setOpen(tray.hidden)
  })
  close.addEventListener('click', () => {
    setOpen(false)
  })
}

function pieceCard(item: FurnitureItem): HTMLDivElement {
  const card = document.createElement('div')
  card.className = 'furniture-piece'
  card.setAttribute('role', 'listitem')
  card.dataset.item = item.id
  card.style.minWidth = '64px'

  const picture = document.createElement('span')
  picture.className = 'furniture-picture'
  picture.setAttribute('aria-hidden', 'true')

  const block = document.createElement('span')
  block.className = 'furniture-block'
  block.dataset.colour = item.colour
  const box = pictureBlockCss(item.size)
  block.style.width = `${box.width}px`
  block.style.height = `${box.height}px`
  block.style.backgroundColor = item.colour
  picture.append(block)

  const name = document.createElement('span')
  name.className = 'furniture-name'
  name.textContent = item.name

  card.append(picture, name)
  return card
}

function bindStripScroll(strip: HTMLElement): void {
  let drag: { id: number; x: number; scroll: number } | null = null

  strip.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
      return
    }
    drag = { id: event.pointerId, x: event.clientX, scroll: strip.scrollLeft }
    strip.setPointerCapture(event.pointerId)
  })

  strip.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) {
      return
    }
    const maxScroll = strip.scrollWidth - strip.clientWidth
    strip.scrollLeft = trayScrollAfterDrag(drag.scroll, event.clientX - drag.x, maxScroll)
  })

  const end = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) {
      return
    }
    drag = null
  }

  strip.addEventListener('pointerup', end)
  strip.addEventListener('pointercancel', end)
}
