import { DOLL_ART_HEIGHT, DOLL_ART_WIDTH } from './art'
import { LOOK_BUTTON_CSS_PX } from './looks'

/** Room left so 64 CSS px overlay controls still fit. */
export const DRESS_UP_CONTROL_ROOM_CSS_PX = LOOK_BUTTON_CSS_PX

export interface OverlayDollCssSize {
  width: number
  height: number
}

/**
 * Fit the 768 x 1024 drawing to leftover landscape height.
 * Leave 64 CSS px so slot tabs, tiles, swatches and Done stay on screen.
 */
export function overlayDollCssSize(viewWidth: number, viewHeight: number): OverlayDollCssSize {
  const leftover = Math.max(LOOK_BUTTON_CSS_PX, viewHeight - DRESS_UP_CONTROL_ROOM_CSS_PX)
  const maxWidth = Math.max(LOOK_BUTTON_CSS_PX, viewWidth * 0.48)
  let height = leftover
  let width = height * (DOLL_ART_WIDTH / DOLL_ART_HEIGHT)
  if (width > maxWidth) {
    width = maxWidth
    height = width * (DOLL_ART_HEIGHT / DOLL_ART_WIDTH)
  }
  return { width: Math.round(width), height: Math.round(height) }
}
