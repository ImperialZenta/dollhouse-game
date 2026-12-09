/**
 * Putting a placed piece back in the tray.
 *
 * A tap on a standing piece selects it. A ring marks it, and a small pop-up
 * sits beside it with Put away. Tapping empty space clears the selection.
 * The tray already keeps every card, so a piece that leaves the room can be
 * placed again. Nothing here is saved.
 */

/** The acceptance floor for the Put away control. */
export const PUT_AWAY_MIN_CSS_PX = 48

/** Drawn size. A child taps this, so it meets the main-button minimum too. */
export const PUT_AWAY_BUTTON_CSS_PX = 64

export const PUT_AWAY_LABEL = 'Put away'

export const POPUP_GAP_CSS_PX = 12

export const RING_PAD_CSS_PX = 10

export interface AxisBox {
  left: number
  top: number
  width: number
  height: number
}

export function pieceUnderPoint(pieces: readonly (AxisBox & { id: string })[], x: number, y: number): string | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null
  }
  for (let index = pieces.length - 1; index >= 0; index -= 1) {
    const piece = pieces[index]
    if (!piece || !(piece.width > 0) || !(piece.height > 0)) {
      continue
    }
    const right = piece.left + piece.width
    const bottom = piece.top + piece.height
    if (x >= piece.left && x <= right && y >= piece.top && y <= bottom) {
      return piece.id
    }
  }
  return null
}

/** Drop one standing piece. The others stay in order. */
export function withoutStanding<T extends { id: string }>(pieces: readonly T[], id: string): T[] {
  return pieces.filter((piece) => piece.id !== id)
}

/** Oval around the piece, in the same pixels as the piece box. */
export function ringAround(piece: AxisBox, pad = RING_PAD_CSS_PX): AxisBox {
  const extra = Number.isFinite(pad) ? pad : 0
  return {
    left: piece.left - extra,
    top: piece.top - extra,
    width: Math.max(0, piece.width) + extra * 2,
    height: Math.max(0, piece.height) + extra * 2,
  }
}

/**
 * Put the pop-up beside the piece, on the right when it fits, otherwise on the left.
 * The result stays inside the view.
 */
export function popupBeside(
  piece: AxisBox,
  popup: { width: number; height: number },
  view: { width: number; height: number },
  gap = POPUP_GAP_CSS_PX,
): { left: number; top: number } {
  const popupWidth = Math.max(0, popup.width)
  const popupHeight = Math.max(0, popup.height)
  const viewWidth = Math.max(0, view.width)
  const viewHeight = Math.max(0, view.height)
  const space = Number.isFinite(gap) ? gap : 0
  const rightLeft = piece.left + piece.width + space
  const leftLeft = piece.left - space - popupWidth
  let left = rightLeft
  if (rightLeft + popupWidth > viewWidth && leftLeft >= 0) {
    left = leftLeft
  }
  const maxLeft = Math.max(0, viewWidth - popupWidth)
  const maxTop = Math.max(0, viewHeight - popupHeight)
  const centeredTop = piece.top + piece.height / 2 - popupHeight / 2
  return {
    left: clamp(left, 0, maxLeft),
    top: clamp(centeredTop, 0, maxTop),
  }
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }
  return Math.min(max, Math.max(min, value))
}
