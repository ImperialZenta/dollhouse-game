/**
 * The Furniture button lives in the side menu. The tray sits along the bottom.
 *
 * Opening and closing the tray does not move the camera. A swipe along the
 * strip scrolls the pieces. Dragging a piece up out of the tray lifts a ghost
 * and holds the camera until the finger goes up. The card stays in the tray,
 * so the same piece can be placed again.
 */
import type { SideMenu } from '../hud/sideMenu'
import { returnProgress } from './place'
import { parseItems, type FurnitureItem } from './items'
import {
  CLOSE_BUTTON_CSS_PX,
  CLOSE_BUTTON_LABEL,
  FURNITURE_BUTTON_CSS_PX,
  FURNITURE_BUTTON_LABEL,
  pictureBlockCss,
  trayScrollAfterDrag,
} from './tray'

export interface PiecePreview {
  fits: boolean
  width: number
  height: number
}

export interface PlacementHost {
  holdCamera(held: boolean): void
  preview(itemId: string, clientX: number, clientY: number, blocked: boolean): PiecePreview | null
  drop(itemId: string, clientX: number, clientY: number, blocked: boolean): boolean
}

const RETURN_MS = 480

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
  bindStrip(strip, tray, host)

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

interface StripGesture {
  id: number
  x: number
  y: number
  scroll: number
  card: HTMLElement | null
  itemId: string | null
}

interface LiveDrag {
  id: number
  itemId: string
  card: HTMLElement
  ghost: HTMLDivElement
}

function bindStrip(strip: HTMLElement, tray: HTMLElement, host: PlacementHost): void {
  let gesture: StripGesture | null = null
  let placing: LiveDrag | null = null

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
      card: card instanceof HTMLElement ? card : null,
      itemId: card instanceof HTMLElement ? (card.dataset.item ?? null) : null,
    }
    strip.setPointerCapture(event.pointerId)
  })

  strip.addEventListener('pointermove', (event) => {
    if (!gesture || event.pointerId !== gesture.id) {
      return
    }
    if (placing && placing.id === event.pointerId) {
      moveGhost(host, placing, event.clientX, event.clientY, tray)
      return
    }
    if (shouldLift(gesture, event, tray)) {
      placing = startLift(host, gesture, event, tray)
      return
    }
    // A sideways swipe still scrolls. Lifting a piece keeps the row where it is.
    if (rising(gesture, event)) {
      return
    }
    const maxScroll = strip.scrollWidth - strip.clientWidth
    strip.scrollLeft = trayScrollAfterDrag(gesture.scroll, event.clientX - gesture.x, maxScroll)
  })

  const end = (event: PointerEvent): void => {
    if (!gesture || event.pointerId !== gesture.id) {
      return
    }
    const drag = placing
    gesture = null
    placing = null
    if (!drag || drag.id !== event.pointerId) {
      return
    }
    finishLift(host, drag, event.clientX, event.clientY, tray)
  }

  strip.addEventListener('pointerup', end)
  strip.addEventListener('pointercancel', end)
}

function fingerTravel(gesture: StripGesture, event: PointerEvent): { risen: number; sideways: number } {
  return {
    risen: gesture.y - event.clientY,
    sideways: Math.abs(event.clientX - gesture.x),
  }
}

/** Upward, and steeper than a sideways swipe, so the row does not slide away. */
function rising(gesture: StripGesture, event: PointerEvent): boolean {
  if (!gesture.card || !gesture.itemId) {
    return false
  }
  const { risen, sideways } = fingerTravel(gesture, event)
  return risen > 10 && risen > sideways * 0.45
}

function shouldLift(gesture: StripGesture, event: PointerEvent, tray: HTMLElement): boolean {
  if (!rising(gesture, event)) {
    return false
  }
  const { risen } = fingerTravel(gesture, event)
  const aboveTray = event.clientY < tray.getBoundingClientRect().top
  return aboveTray && risen > 16
}

function startLift(host: PlacementHost, gesture: StripGesture, event: PointerEvent, tray: HTMLElement): LiveDrag | null {
  if (!gesture.card || !gesture.itemId) {
    return null
  }
  clearReturningGhosts()
  host.holdCamera(true)
  const ghost = createGhost(gesture.card, host, gesture.itemId, event.clientX, event.clientY, tray)
  return { id: gesture.id, itemId: gesture.itemId, card: gesture.card, ghost }
}

function moveGhost(host: PlacementHost, drag: LiveDrag, clientX: number, clientY: number, tray: HTMLElement): void {
  const blocked = pointerBlocked(clientX, clientY, tray)
  const preview = host.preview(drag.itemId, clientX, clientY, blocked)
  if (preview) {
    drag.ghost.dataset.fit = preview.fits ? 'yes' : 'no'
    drag.ghost.style.width = `${preview.width}px`
    drag.ghost.style.height = `${preview.height}px`
  }
  positionGhost(drag.ghost, clientX, clientY)
}

function finishLift(host: PlacementHost, drag: LiveDrag, clientX: number, clientY: number, tray: HTMLElement): void {
  host.holdCamera(false)
  const blocked = pointerBlocked(clientX, clientY, tray)
  const placed = host.drop(drag.itemId, clientX, clientY, blocked)
  if (placed) {
    drag.ghost.remove()
    return
  }
  void slideBack(drag.ghost, drag.card)
}

function createGhost(
  card: HTMLElement,
  host: PlacementHost,
  itemId: string,
  clientX: number,
  clientY: number,
  tray: HTMLElement,
): HTMLDivElement {
  const blocked = pointerBlocked(clientX, clientY, tray)
  const preview = host.preview(itemId, clientX, clientY, blocked)
  const ghost = document.createElement('div')
  ghost.className = 'furniture-ghost'
  ghost.setAttribute('aria-hidden', 'true')
  ghost.dataset.fit = preview?.fits ? 'yes' : 'no'
  const swatch = card.querySelector('.furniture-block')
  const colour = swatch instanceof HTMLElement ? swatch.dataset.colour : undefined
  if (colour) {
    ghost.style.backgroundColor = colour
  }
  ghost.style.width = `${preview?.width ?? 72}px`
  ghost.style.height = `${preview?.height ?? 72}px`
  document.body.append(ghost)
  positionGhost(ghost, clientX, clientY)
  return ghost
}

function positionGhost(ghost: HTMLElement, clientX: number, clientY: number): void {
  const width = Number.parseFloat(ghost.style.width) || 0
  const height = Number.parseFloat(ghost.style.height) || 0
  ghost.style.left = `${clientX - width / 2}px`
  ghost.style.top = `${clientY - height / 2}px`
}

function slideBack(ghost: HTMLElement, card: HTMLElement): Promise<void> {
  const width = Number.parseFloat(ghost.style.width) || 0
  const height = Number.parseFloat(ghost.style.height) || 0
  const from = {
    x: Number.parseFloat(ghost.style.left) || 0,
    y: Number.parseFloat(ghost.style.top) || 0,
  }
  const back = card.getBoundingClientRect()
  const to = {
    x: back.left + back.width / 2 - width / 2,
    y: back.top + back.height / 2 - height / 2,
  }
  ghost.dataset.returning = 'true'
  ghost.dataset.fit = 'no'
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ghost.remove()
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    const started = performance.now()
    const frame = (now: number): void => {
      if (!ghost.isConnected) {
        resolve()
        return
      }
      const t = Math.min(1, (now - started) / RETURN_MS)
      const progress = returnProgress(t)
      ghost.style.left = `${from.x + (to.x - from.x) * progress}px`
      ghost.style.top = `${from.y + (to.y - from.y) * progress}px`
      if (t < 1) {
        requestAnimationFrame(frame)
        return
      }
      ghost.remove()
      resolve()
    }
    requestAnimationFrame(frame)
  })
}

function clearReturningGhosts(): void {
  for (const ghost of document.querySelectorAll('.furniture-ghost[data-returning="true"]')) {
    ghost.remove()
  }
}

function pointerBlocked(clientX: number, clientY: number, tray: HTMLElement): boolean {
  if (clientX < 0 || clientY < 0 || clientX > window.innerWidth || clientY > window.innerHeight) {
    return true
  }
  const hit = document.elementFromPoint(clientX, clientY)
  if (!(hit instanceof Element)) {
    return true
  }
  if (tray.contains(hit)) {
    return true
  }
  return hit.closest('#side-menu, #turn-cover, #doll-maker, #tap-to-play') !== null
}
