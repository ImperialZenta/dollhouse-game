/**
 * Slim vertical menu on the left of the landscape screen.
 *
 * Fame, Furniture, and later controls (visitors, shop) are stacked here
 * so they do not sit across the top of the house. Add a control with `add`.
 */
import type { PixelRect } from '../house/layout'

/** Narrow enough to leave the rooms clear, wide enough for a wrapped label. */
export const SIDE_MENU_WIDTH_CSS_PX = 136

export const SIDE_MENU_MARGIN_CSS_PX = 12

export const SIDE_MENU_PAD_CSS_PX = 8

export const SIDE_MENU_GAP_CSS_PX = 8

/** The fame display is a press target, past the 48 CSS px minimum. */
export const FAME_READOUT_CSS_PX = 64

/** Main buttons in the menu. Past the 64 CSS px minimum. */
export const SIDE_MENU_BUTTON_CSS_PX = 72

const BORDER_CSS_PX = 8

export interface SideMenu {
  element: HTMLElement
  add(control: HTMLElement): void
}

export function createSideMenu(parent: ParentNode = document.body): SideMenu {
  const menu = document.createElement('nav')
  menu.id = 'side-menu'
  menu.setAttribute('aria-label', 'House menu')
  parent.append(menu)
  return {
    element: menu,
    add(control: HTMLElement): void {
      menu.append(control)
    },
  }
}

export interface FameReadout {
  element: HTMLElement
  setFame(fame: number): void
}

export function createFameReadout(menu: SideMenu): FameReadout {
  const readout = document.createElement('div')
  readout.id = 'fame-readout'
  readout.className = 'fame-readout'

  const star = document.createElement('span')
  star.className = 'fame-star'
  star.setAttribute('aria-hidden', 'true')
  star.textContent = '\u2605'

  const value = document.createElement('span')
  value.className = 'fame-value'
  value.textContent = '0'

  readout.append(star, value)
  readout.setAttribute('aria-label', 'Fame 0')
  menu.add(readout)

  return {
    element: readout,
    setFame(fame: number): void {
      value.textContent = String(fame)
      readout.setAttribute('aria-label', `Fame ${fame}`)
    },
  }
}

export function sideMenuHeight(buttonCount: number): number {
  const buttons = Math.max(0, buttonCount)
  const items = 1 + buttons
  const gaps = Math.max(0, items - 1) * SIDE_MENU_GAP_CSS_PX
  return BORDER_CSS_PX + SIDE_MENU_PAD_CSS_PX * 2 + FAME_READOUT_CSS_PX + buttons * SIDE_MENU_BUTTON_CSS_PX + gaps
}

/** The menu's place on a landscape screen. It stays on the left and off the lock. */
export function sideMenuRect(viewWidth: number, viewHeight: number, buttonCount: number): PixelRect {
  const width = Math.min(SIDE_MENU_WIDTH_CSS_PX, Math.max(0, viewWidth - SIDE_MENU_MARGIN_CSS_PX))
  const height = Math.min(sideMenuHeight(buttonCount), Math.max(0, viewHeight - SIDE_MENU_MARGIN_CSS_PX))
  return {
    x: Math.min(SIDE_MENU_MARGIN_CSS_PX, Math.max(0, viewWidth - width)),
    y: Math.min(SIDE_MENU_MARGIN_CSS_PX, Math.max(0, viewHeight - height)),
    width,
    height,
  }
}

export function rectsOverlap(a: PixelRect, b: PixelRect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}
