/**
 * Settings button in the radial menu. It opens one menu with Start a new house.
 * The button fills while the finger stays down. Three seconds clears the house.
 * Letting go early empties the fill and clears nothing.
 */
import type { RadialMenu } from '../hud/radialMenu'
import {
  GEAR_BUTTON_CSS_PX,
  GEAR_LABEL,
  NEW_HOUSE_BUTTON_CSS_PX,
  NEW_HOUSE_CLOSE_LABEL,
  NEW_HOUSE_HINT,
  NEW_HOUSE_LABEL,
  beginHouseHold,
  houseHoldProgress,
  houseHoldReady,
  type HouseHold,
} from './newHouse'

export function installNewHouse(menu: RadialMenu, onConfirm: () => void): void {
  const gear = document.createElement('button')
  gear.type = 'button'
  gear.id = 'house-gear'
  gear.setAttribute('aria-label', GEAR_LABEL)
  gear.setAttribute('aria-expanded', 'false')
  gear.setAttribute('aria-controls', 'house-menu')
  gear.style.minWidth = `${GEAR_BUTTON_CSS_PX}px`
  gear.style.minHeight = `${GEAR_BUTTON_CSS_PX}px`

  gear.append(gearIcon())

  const panel = document.createElement('div')
  panel.id = 'house-menu'
  panel.hidden = true
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', GEAR_LABEL)

  const hint = document.createElement('p')
  hint.className = 'new-house-hint'
  hint.textContent = NEW_HOUSE_HINT

  const holdButton = document.createElement('button')
  holdButton.type = 'button'
  holdButton.id = 'start-new-house'
  holdButton.style.minWidth = `${NEW_HOUSE_BUTTON_CSS_PX}px`
  holdButton.style.minHeight = `${NEW_HOUSE_BUTTON_CSS_PX}px`

  const fill = document.createElement('span')
  fill.className = 'new-house-fill'
  fill.setAttribute('aria-hidden', 'true')

  const label = document.createElement('span')
  label.className = 'new-house-label'
  label.textContent = NEW_HOUSE_LABEL

  holdButton.append(fill, label)

  const close = document.createElement('button')
  close.type = 'button'
  close.id = 'house-menu-close'
  close.textContent = NEW_HOUSE_CLOSE_LABEL
  close.style.minWidth = `${NEW_HOUSE_BUTTON_CSS_PX}px`
  close.style.minHeight = `${NEW_HOUSE_BUTTON_CSS_PX}px`

  panel.append(hint, holdButton, close)
  menu.add(gear)
  document.body.append(panel)

  const setOpen = (open: boolean): void => {
    panel.hidden = !open
    gear.setAttribute('aria-expanded', open ? 'true' : 'false')
    if (open) {
      closeOpenPanels()
      placePanel(gear, panel)
    }
  }

  gear.addEventListener('click', () => {
    setOpen(panel.hidden)
  })
  close.addEventListener('click', () => {
    setOpen(false)
  })

  attachHold(holdButton, fill, () => {
    setOpen(false)
    onConfirm()
  })
}

/** A grey-box cog: a ring and eight teeth. Not a picture. */
function gearIcon(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'gear-icon')
  svg.setAttribute('viewBox', '0 0 64 64')
  svg.setAttribute('width', '40')
  svg.setAttribute('height', '40')
  svg.setAttribute('aria-hidden', 'true')

  const teeth = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  teeth.setAttribute('fill', '#3f3a34')
  for (let step = 0; step < 8; step += 1) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    rect.setAttribute('x', '27')
    rect.setAttribute('y', '1')
    rect.setAttribute('width', '10')
    rect.setAttribute('height', '18')
    rect.setAttribute('rx', '2')
    rect.setAttribute('transform', `rotate(${step * 45} 32 32)`)
    teeth.append(rect)
  }

  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  ring.setAttribute('cx', '32')
  ring.setAttribute('cy', '32')
  ring.setAttribute('r', '13')
  ring.setAttribute('fill', '#efe4d2')
  ring.setAttribute('stroke', '#3f3a34')
  ring.setAttribute('stroke-width', '7')

  const hole = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  hole.setAttribute('cx', '32')
  hole.setAttribute('cy', '32')
  hole.setAttribute('r', '5')
  hole.setAttribute('fill', '#efe4d2')

  svg.append(teeth, ring, hole)
  return svg
}

function placePanel(gear: HTMLElement, panel: HTMLElement): void {
  const anchor = document.getElementById('radial-toggle') ?? gear
  const box = anchor.getBoundingClientRect()
  const gap = 12
  const left = box.right + gap
  const width = Math.min(360, Math.max(220, window.innerWidth - left - 16))
  panel.style.left = `${left}px`
  panel.style.width = `${width}px`
  const height = panel.offsetHeight
  const top = Math.max(12, Math.min(box.top - height + box.height, window.innerHeight - height - 16))
  panel.style.top = `${top}px`
}

/** Furniture and Grow my house close so this menu is the one on screen. */
function closeOpenPanels(): void {
  const shop = document.getElementById('shop-panel')
  if (shop && !shop.hidden) {
    document.getElementById('shop-close')?.click()
  }
  const tray = document.getElementById('furniture-tray')
  if (tray && !tray.hidden) {
    document.getElementById('furniture-close')?.click()
  }
}

function attachHold(button: HTMLButtonElement, fill: HTMLElement, onConfirm: () => void): void {
  let hold: HouseHold | null = null
  let frame = 0
  let confirmed = false

  const paint = (amount: number): void => {
    fill.style.transform = `scaleX(${amount})`
  }

  const stopLoop = (): void => {
    if (frame !== 0) {
      window.cancelAnimationFrame(frame)
      frame = 0
    }
  }

  const cancel = (): void => {
    stopLoop()
    hold = null
    confirmed = false
    paint(0)
  }

  const tick = (now: number): void => {
    const current = hold
    if (!current || confirmed) {
      return
    }
    paint(houseHoldProgress(current, now, true))
    if (houseHoldReady(current, now, true)) {
      confirmed = true
      current.confirmed = true
      stopLoop()
      paint(1)
      onConfirm()
      return
    }
    frame = window.requestAnimationFrame(tick)
  }

  const fingerOnButton = (event: PointerEvent): boolean => {
    const box = button.getBoundingClientRect()
    return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
  }

  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
      return
    }
    cancel()
    hold = beginHouseHold(performance.now())
    confirmed = false
    button.setPointerCapture(event.pointerId)
    frame = window.requestAnimationFrame(tick)
  })

  button.addEventListener('pointermove', (event) => {
    if (!hold || confirmed) {
      return
    }
    if (!fingerOnButton(event)) {
      cancel()
    }
  })

  const release = (): void => {
    if (confirmed) {
      hold = null
      confirmed = false
      return
    }
    cancel()
  }

  button.addEventListener('pointerup', release)
  button.addEventListener('pointercancel', release)
}
