/**
 * Collapsible radial action menu in the bottom-left corner.
 *
 * Closed, it is one plus button. Open, that button becomes × and Dress up,
 * Furniture, Grow my house and Settings fan out in an arc. Fame stays a pill
 * at the top left. The room-lock padlock stays in the bottom-right corner.
 */
import type { PixelRect } from '../house/layout'
import { lockButtonRect } from '../house/roomLock'
import { famePillRect, rectsOverlap } from './sideMenu'

/** Main buttons. Past the 64 CSS px minimum. */
export const RADIAL_BUTTON_CSS_PX = 72

export const RADIAL_MARGIN_CSS_PX = 16

/** Distance from the plus centre to each action centre. */
export const RADIAL_FAN_RADIUS_CSS_PX = 176

export const RADIAL_ACTION_COUNT = 4

/**
 * Fan from nearly right of the plus toward straight up, so the arc stays
 * in the bottom-left and clear of the lock.
 */
export const RADIAL_ANGLES_DEG: readonly number[] = [12, 38, 64, 90]

export const RADIAL_OPEN_LABEL = 'Open house actions'

export const RADIAL_CLOSE_LABEL = 'Close house actions'

export interface RadialMenu {
  element: HTMLElement
  add(control: HTMLElement): void
  close(): void
  isOpen(): boolean
}

export function plusButtonRect(viewWidth: number, viewHeight: number): PixelRect {
  const size = RADIAL_BUTTON_CSS_PX
  return {
    x: Math.min(RADIAL_MARGIN_CSS_PX, Math.max(0, viewWidth - size)),
    y: Math.max(0, viewHeight - RADIAL_MARGIN_CSS_PX - size),
    width: Math.min(size, viewWidth),
    height: Math.min(size, viewHeight),
  }
}

export function radialActionRect(viewWidth: number, viewHeight: number, index: number): PixelRect {
  const plus = plusButtonRect(viewWidth, viewHeight)
  const angle = ((RADIAL_ANGLES_DEG[index] ?? 90) * Math.PI) / 180
  const cx = plus.x + plus.width / 2 + RADIAL_FAN_RADIUS_CSS_PX * Math.cos(angle)
  const cy = plus.y + plus.height / 2 - RADIAL_FAN_RADIUS_CSS_PX * Math.sin(angle)
  const size = RADIAL_BUTTON_CSS_PX
  return {
    x: cx - size / 2,
    y: cy - size / 2,
    width: size,
    height: size,
  }
}

/** Closed plus, or the plus plus the fanned actions. Labels sit inside each circle. */
export function radialMenuRect(viewWidth: number, viewHeight: number, open: boolean): PixelRect {
  const plus = plusButtonRect(viewWidth, viewHeight)
  if (!open) {
    return plus
  }
  let left = plus.x
  let top = plus.y
  let right = plus.x + plus.width
  let bottom = plus.y + plus.height
  for (let index = 0; index < RADIAL_ACTION_COUNT; index += 1) {
    const action = radialActionRect(viewWidth, viewHeight, index)
    left = Math.min(left, action.x)
    top = Math.min(top, action.y)
    right = Math.max(right, action.x + action.width)
    bottom = Math.max(bottom, action.y + action.height)
  }
  return { x: left, y: top, width: right - left, height: bottom - top }
}

export function radialMenuFits(viewWidth: number, viewHeight: number): boolean {
  const fame = famePillRect(viewWidth, viewHeight)
  const lock = lockButtonRect(viewWidth, viewHeight)
  const plus = plusButtonRect(viewWidth, viewHeight)
  if (plus.width < 64 || plus.height < 64) {
    return false
  }
  if (rectsOverlap(plus, fame) || rectsOverlap(plus, lock)) {
    return false
  }
  for (let index = 0; index < RADIAL_ACTION_COUNT; index += 1) {
    const action = radialActionRect(viewWidth, viewHeight, index)
    if (action.width < 64 || action.height < 64) {
      return false
    }
    if (action.x < 0 || action.y < 0 || action.x + action.width > viewWidth || action.y + action.height > viewHeight) {
      return false
    }
    if (rectsOverlap(action, fame) || rectsOverlap(action, lock) || rectsOverlap(action, plus)) {
      return false
    }
  }
  return true
}

export function createRadialMenu(parent: ParentNode = document.body): RadialMenu {
  const scrim = document.createElement('div')
  scrim.id = 'radial-scrim'
  scrim.hidden = true
  scrim.setAttribute('aria-hidden', 'true')

  const menu = document.createElement('nav')
  menu.id = 'radial-menu'
  menu.setAttribute('aria-label', 'House actions')

  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.id = 'radial-toggle'
  toggle.setAttribute('aria-expanded', 'false')
  toggle.setAttribute('aria-controls', 'radial-actions')
  toggle.setAttribute('aria-label', RADIAL_OPEN_LABEL)
  toggle.textContent = '+'

  const actions = document.createElement('div')
  actions.id = 'radial-actions'
  actions.hidden = true

  menu.append(toggle, actions)
  parent.append(scrim, menu)

  let open = false
  const added: HTMLElement[] = []

  const layout = (): void => {
    const viewWidth = window.innerWidth
    const viewHeight = window.innerHeight
    added.forEach((control, index) => {
      const box = radialActionRect(viewWidth, viewHeight, index)
      control.style.left = `${box.x}px`
      control.style.top = `${box.y}px`
    })
  }

  const setOpen = (next: boolean): void => {
    open = next
    actions.hidden = !open
    scrim.hidden = !open
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false')
    toggle.setAttribute('aria-label', open ? RADIAL_CLOSE_LABEL : RADIAL_OPEN_LABEL)
    toggle.textContent = open ? '\u00d7' : '+'
    menu.classList.toggle('is-open', open)
    if (open) {
      layout()
    }
  }

  toggle.addEventListener('click', () => {
    setOpen(!open)
  })
  scrim.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    event.stopPropagation()
    setOpen(false)
  })
  actions.addEventListener('click', (event) => {
    const target = event.target
    if (target instanceof Element && target.closest('button')) {
      setOpen(false)
    }
  })
  window.addEventListener('resize', () => {
    if (open) {
      layout()
    }
  })

  return {
    element: menu,
    add(control: HTMLElement): void {
      decorateAction(control)
      added.push(control)
      actions.append(control)
      if (open) {
        layout()
      }
    },
    close(): void {
      setOpen(false)
    },
    isOpen(): boolean {
      return open
    },
  }
}

function decorateAction(control: HTMLElement): void {
  if (!(control instanceof HTMLButtonElement)) {
    return
  }
  control.classList.add('radial-action')
  control.style.minWidth = `${RADIAL_BUTTON_CSS_PX}px`
  control.style.minHeight = `${RADIAL_BUTTON_CSS_PX}px`
  if (control.id === 'dress-up-button') {
    control.setAttribute('aria-label', 'Dress up')
    control.replaceChildren(dressIcon(), actionLabel('Dress up'))
    return
  }
  if (control.id === 'furniture-button') {
    control.setAttribute('aria-label', 'Furniture')
    control.replaceChildren(furnitureIcon(), actionLabel('Furniture'))
    return
  }
  if (control.id === 'grow-house-button') {
    control.setAttribute('aria-label', 'Grow my house')
    control.replaceChildren(houseIcon(), actionLabel('Grow'))
    return
  }
  if (control.id === 'house-gear') {
    control.setAttribute('aria-label', 'Settings')
    const icon = control.querySelector('.gear-icon')
    control.replaceChildren(icon ?? gearFallback(), actionLabel('Settings'))
  }
}

function actionLabel(text: string): HTMLSpanElement {
  const label = document.createElement('span')
  label.className = 'radial-label'
  label.textContent = text
  return label
}

function dressIcon(): SVGSVGElement {
  const svg = svgIcon('radial-icon')
  const bodice = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
  bodice.setAttribute('points', '24,12 40,12 44,26 20,26')
  bodice.setAttribute('fill', '#3f3a34')
  const skirt = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
  skirt.setAttribute('points', '20,26 44,26 52,52 12,52')
  skirt.setAttribute('fill', '#3f3a34')
  svg.append(bodice, skirt)
  return svg
}

function furnitureIcon(): SVGSVGElement {
  const svg = svgIcon('radial-icon')
  const seat = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  seat.setAttribute('x', '14')
  seat.setAttribute('y', '28')
  seat.setAttribute('width', '36')
  seat.setAttribute('height', '10')
  seat.setAttribute('rx', '2')
  seat.setAttribute('fill', '#3f3a34')
  const back = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  back.setAttribute('x', '14')
  back.setAttribute('y', '12')
  back.setAttribute('width', '8')
  back.setAttribute('height', '26')
  back.setAttribute('rx', '2')
  back.setAttribute('fill', '#3f3a34')
  const legLeft = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  legLeft.setAttribute('x', '16')
  legLeft.setAttribute('y', '38')
  legLeft.setAttribute('width', '6')
  legLeft.setAttribute('height', '14')
  legLeft.setAttribute('fill', '#3f3a34')
  const legRight = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  legRight.setAttribute('x', '42')
  legRight.setAttribute('y', '38')
  legRight.setAttribute('width', '6')
  legRight.setAttribute('height', '14')
  legRight.setAttribute('fill', '#3f3a34')
  svg.append(back, seat, legLeft, legRight)
  return svg
}

function houseIcon(): SVGSVGElement {
  const svg = svgIcon('radial-icon')
  const roof = document.createElementNS('http://www.w3.org/2000/svg', 'polygon')
  roof.setAttribute('points', '32,10 54,28 10,28')
  roof.setAttribute('fill', '#3f3a34')
  const body = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  body.setAttribute('x', '16')
  body.setAttribute('y', '28')
  body.setAttribute('width', '32')
  body.setAttribute('height', '24')
  body.setAttribute('fill', '#3f3a34')
  const door = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
  door.setAttribute('x', '28')
  door.setAttribute('y', '36')
  door.setAttribute('width', '8')
  door.setAttribute('height', '16')
  door.setAttribute('fill', '#efe4d2')
  svg.append(roof, body, door)
  return svg
}

function gearFallback(): SVGSVGElement {
  const svg = svgIcon('gear-icon')
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  ring.setAttribute('cx', '32')
  ring.setAttribute('cy', '32')
  ring.setAttribute('r', '14')
  ring.setAttribute('fill', 'none')
  ring.setAttribute('stroke', '#3f3a34')
  ring.setAttribute('stroke-width', '8')
  svg.append(ring)
  return svg
}

function svgIcon(className: string): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', className)
  svg.setAttribute('viewBox', '0 0 64 64')
  svg.setAttribute('width', '36')
  svg.setAttribute('height', '36')
  svg.setAttribute('aria-hidden', 'true')
  return svg
}
