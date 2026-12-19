/**
 * Drag a piece that is already standing.
 *
 * A press that moves picks the piece up. It sits a little above the finger,
 * with a shadow under it, and the camera stays still. Lifting the finger on
 * a free floor spot, in any room, sets it down. A bad spot slides it home.
 * A press on empty space is not a pickup. Nothing here is saved.
 */

import { worldClamp } from '../house/layout'

/** A grey block smaller than a thumb still has a touch target this wide. */
export const MIN_PIECE_TOUCH_CSS_PX = 48

/** How far a carried piece sits above the finger, in CSS pixels. */
export const CARRY_LIFT_CSS_PX = 36

/** How long a piece takes to settle on the floor, or to slide home. */
export const CARRY_SLIDE_MS = 320

export interface PieceFootprint {
  id: string
  left: number
  top: number
  width: number
  height: number
}

export interface CarryFrame {
  left: number
  top: number
  shadowX: number
  shadowY: number
  shadowWidth: number
  shadowHeight: number
  /** World pixels between the block and the finger. Zero once it has settled. */
  lift: number
  shadowAlpha: number
}

/**
 * The piece under a finger in world pixels.
 * A point on a block beats a point that only lands in another block's padding.
 * Padding brings a small block up to {@link MIN_PIECE_TOUCH_CSS_PX}.
 */
export function pieceUnderPoint(
  pieces: readonly PieceFootprint[],
  worldX: number,
  worldY: number,
  zoom: number,
): string | null {
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY)) {
    return null
  }

  const safeZoom = zoom > 0 && Number.isFinite(zoom) ? zoom : 1
  const minWorld = MIN_PIECE_TOUCH_CSS_PX / safeZoom
  let onBlock: { id: string; distance: number } | null = null
  let onPad: { id: string; distance: number } | null = null

  for (const piece of pieces) {
    if (!(piece.width > 0) || !(piece.height > 0)) {
      continue
    }
    if (!Number.isFinite(piece.left) || !Number.isFinite(piece.top)) {
      continue
    }

    const centerX = piece.left + piece.width / 2
    const centerY = piece.top + piece.height / 2
    const distance = (worldX - centerX) ** 2 + (worldY - centerY) ** 2
    if (inside(piece.left, piece.top, piece.width, piece.height, worldX, worldY)) {
      if (!onBlock || distance < onBlock.distance) {
        onBlock = { id: piece.id, distance }
      }
      continue
    }

    const padX = Math.max(0, (minWorld - piece.width) / 2)
    const padY = Math.max(0, (minWorld - piece.height) / 2)
    if (inside(piece.left - padX, piece.top - padY, piece.width + padX * 2, piece.height + padY * 2, worldX, worldY)) {
      if (!onPad || distance < onPad.distance) {
        onPad = { id: piece.id, distance }
      }
    }
  }

  return onBlock?.id ?? onPad?.id ?? null
}

/**
 * The block a little above where it would stand under the finger.
 * `unliftedLeft` and `unliftedTop` keep the grab point, so the piece does not jump.
 * The shadow sits on that unlifted spot.
 */
export function carryFollowFrame(
  width: number,
  height: number,
  unliftedLeft: number,
  unliftedTop: number,
  zoom: number,
): CarryFrame {
  const safeZoom = zoom > 0 && Number.isFinite(zoom) ? zoom : 1
  const lift = CARRY_LIFT_CSS_PX / safeZoom
  const safeWidth = width > 0 ? width : 1
  const safeHeight = height > 0 ? height : 1
  const shadowHeight = Math.max(Math.min(safeHeight * 0.22, worldClamp(28)), worldClamp(10))
  return {
    left: unliftedLeft,
    top: unliftedTop - lift,
    shadowX: unliftedLeft + safeWidth / 2,
    shadowY: unliftedTop + safeHeight - shadowHeight / 2,
    shadowWidth: Math.max(safeWidth * 0.72, worldClamp(12)),
    shadowHeight,
    lift,
    shadowAlpha: 0.4,
  }
}

/**
 * Ease from the lifted spot back onto a floor spot.
 * `t` is 0 at the lift and 1 when the piece has arrived.
 */
export function carrySlideFrame(
  from: { left: number; top: number; lift: number },
  to: { left: number; top: number },
  width: number,
  height: number,
  t: number,
): CarryFrame {
  const eased = easeOutCubic(t)
  const left = from.left + (to.left - from.left) * eased
  const top = from.top + (to.top - from.top) * eased
  const lift = Math.max(0, from.lift) * (1 - eased)
  const safeWidth = width > 0 ? width : 1
  const safeHeight = height > 0 ? height : 1
  const shadowHeight = Math.max(Math.min(safeHeight * 0.22, worldClamp(28)), worldClamp(10))
  return {
    left,
    top,
    shadowX: left + safeWidth / 2,
    shadowY: top + safeHeight + lift - shadowHeight / 2,
    shadowWidth: Math.max(safeWidth * 0.72, worldClamp(12)),
    shadowHeight,
    lift,
    shadowAlpha: 0.4 * (1 - eased),
  }
}

function inside(left: number, top: number, width: number, height: number, x: number, y: number): boolean {
  return x >= left && x <= left + width && y >= top && y <= top + height
}

function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return 1 - (1 - clamped) ** 3
}
