/**
 * Fame pill at the top left of the landscape screen.
 *
 * House actions live in the radial menu. Fame stays a compact pill so it
 * does not sit across the house.
 */
import type { PixelRect } from '../house/layout'

export const FAME_PILL_MARGIN_CSS_PX = 12

/** Compact fame pill. Past the 48 CSS px minimum. */
export const FAME_READOUT_CSS_PX = 64

export const FAME_PILL_WIDTH_CSS_PX = 112

export interface FameReadout {
  element: HTMLElement
  setFame(fame: number): void
}

export function createFameReadout(parent: ParentNode = document.body): FameReadout {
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
  parent.append(readout)

  return {
    element: readout,
    setFame(fame: number): void {
      value.textContent = String(fame)
      readout.setAttribute('aria-label', `Fame ${fame}`)
    },
  }
}

/** Compact fame pill in the top-left corner. */
export function famePillRect(viewWidth: number, viewHeight: number): PixelRect {
  const width = Math.min(FAME_PILL_WIDTH_CSS_PX, Math.max(0, viewWidth - FAME_PILL_MARGIN_CSS_PX))
  const height = Math.min(FAME_READOUT_CSS_PX, Math.max(0, viewHeight - FAME_PILL_MARGIN_CSS_PX))
  return {
    x: Math.min(FAME_PILL_MARGIN_CSS_PX, Math.max(0, viewWidth - width)),
    y: Math.min(FAME_PILL_MARGIN_CSS_PX, Math.max(0, viewHeight - height)),
    width,
    height,
  }
}

export function rectsOverlap(a: PixelRect, b: PixelRect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}
