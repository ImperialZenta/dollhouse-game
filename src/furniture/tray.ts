/**
 * Layout for the furniture tray.
 *
 * The tray is a horizontal strip. A swipe moves it with the finger so a piece
 * that starts off to the side can be brought on screen. Piece width stays at
 * least 64 CSS px, and the Furniture and Close buttons do too.
 */
import type { ItemSize } from './items'

/** Main buttons are at least 64 CSS px. This one matches the lock button. */
export const FURNITURE_BUTTON_CSS_PX = 72

/** The close control is a main button for the open tray. */
export const CLOSE_BUTTON_CSS_PX = 64

/** Each piece is wider than the 64 CSS px minimum so the name fits beside the picture. */
export const PIECE_CSS_PX = 104

export const PIECE_MIN_CSS_PX = 64

export const PIECE_GAP_CSS_PX = 12

/** The grey-box picture inside a piece. */
export const PICTURE_FRAME_CSS_PX = 72

export const FURNITURE_BUTTON_LABEL = 'Furniture'

export const CLOSE_BUTTON_LABEL = 'Close'

export function trayContentWidth(
  count: number,
  pieceCssPx = PIECE_CSS_PX,
  gapCssPx = PIECE_GAP_CSS_PX,
): number {
  if (count <= 0) {
    return 0
  }
  return count * pieceCssPx + (count - 1) * gapCssPx
}

export function trayMaxScroll(contentWidth: number, viewWidth: number): number {
  return Math.max(0, contentWidth - Math.max(0, viewWidth))
}

/**
 * `fingerDx` is the finger's movement in CSS pixels, positive to the right.
 * The pieces follow the finger.
 */
export function trayScrollAfterDrag(scroll: number, fingerDx: number, maxScroll: number): number {
  const limit = Math.max(0, maxScroll)
  return Math.min(limit, Math.max(0, scroll - fingerDx))
}

export function pieceSpan(
  index: number,
  pieceCssPx = PIECE_CSS_PX,
  gapCssPx = PIECE_GAP_CSS_PX,
): { left: number; right: number } {
  const left = Math.max(0, index) * (pieceCssPx + gapCssPx)
  return { left, right: left + pieceCssPx }
}

/** Smallest scroll that puts the piece fully inside the strip, when the strip can hold it. */
export function scrollToRevealPiece(
  index: number,
  scroll: number,
  viewWidth: number,
  count: number,
  pieceCssPx = PIECE_CSS_PX,
  gapCssPx = PIECE_GAP_CSS_PX,
): number {
  const span = pieceSpan(index, pieceCssPx, gapCssPx)
  const maxScroll = trayMaxScroll(trayContentWidth(count, pieceCssPx, gapCssPx), viewWidth)
  const view = Math.max(0, viewWidth)
  if (span.left < scroll) {
    return trayScrollAfterDrag(span.left, 0, maxScroll)
  }
  if (span.right > scroll + view) {
    return trayScrollAfterDrag(span.right - view, 0, maxScroll)
  }
  return trayScrollAfterDrag(scroll, 0, maxScroll)
}

/**
 * Grey-box block inside the picture frame. The longer side of the piece
 * fills most of the frame, so a bed reads wider than a lamp.
 */
export function pictureBlockCss(size: ItemSize, frameCssPx = PICTURE_FRAME_CSS_PX): { width: number; height: number } {
  const frame = Math.max(frameCssPx, 1)
  const longest = Math.max(size.width, size.height, 0.01)
  const scale = (frame * 0.78) / longest
  const cap = frame * 0.78
  return {
    width: Math.min(cap, Math.max(18, size.width * scale)),
    height: Math.min(cap, Math.max(18, size.height * scale)),
  }
}
