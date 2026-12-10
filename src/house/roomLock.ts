/**
 * Hold one room in frame.
 *
 * The room nearest the middle of the screen is the one that is held. The
 * camera then glides until that room covers the view. While it is held,
 * dragging and pinching leave the camera alone.
 */
import type { PixelRect, PlacedPixelRoom } from './layout'

/** Big enough for a small thumb, and past the 64 CSS px main-button minimum. */
export const LOCK_BUTTON_CSS_PX = 72

/** Inset from the screen edges so the button sits in the corner, still in thumb reach. */
export const LOCK_BUTTON_MARGIN_CSS_PX = 16

/** The glide onto a room. Short enough to feel like a glide, long enough to follow. */
export const FRAME_GLIDE_MS = 400

/** The glide that shows a room just bought. Long enough to follow, then it stops. */
export const REVEAL_GLIDE_MS = 700

/** How long the room stays lit after a tap, so the tap is visible and then gone. */
export const TAP_HIGHLIGHT_MS = 380

/** A finger can wobble this far and still count as a tap. */
export const TAP_SLOP_CSS_PX = 24

export interface RoomFrame {
  zoom: number
  scrollX: number
  scrollY: number
}

export function lockButtonRect(viewWidth: number, viewHeight: number): PixelRect {
  const size = LOCK_BUTTON_CSS_PX
  return {
    x: Math.max(0, viewWidth - LOCK_BUTTON_MARGIN_CSS_PX - size),
    y: Math.max(0, viewHeight - LOCK_BUTTON_MARGIN_CSS_PX - size),
    width: size,
    height: size,
  }
}

export function pointInRect(x: number, y: number, rect: PixelRect): boolean {
  return x >= rect.x && y >= rect.y && x <= rect.x + rect.width && y <= rect.y + rect.height
}

/** World point at the middle of the screen. Zoom does not move that point. */
export function screenCenterWorld(scrollX: number, scrollY: number, viewWidth: number, viewHeight: number): { x: number; y: number } {
  return {
    x: scrollX + viewWidth / 2,
    y: scrollY + viewHeight / 2,
  }
}

/**
 * Distance from a point to a rectangle, or 0 when the point is inside.
 * The room with the smallest distance is the one nearest the middle.
 */
export function distanceToRect(x: number, y: number, rect: PixelRect): number {
  const dx = Math.max(rect.x - x, 0, x - (rect.x + rect.width))
  const dy = Math.max(rect.y - y, 0, y - (rect.y + rect.height))
  return Math.hypot(dx, dy)
}

export function roomNearestMiddle(
  rooms: readonly PlacedPixelRoom[],
  worldX: number,
  worldY: number,
): PlacedPixelRoom | null {
  let nearest: PlacedPixelRoom | null = null
  let nearestDistance = Number.POSITIVE_INFINITY
  for (const placed of rooms) {
    const distance = distanceToRect(worldX, worldY, placed.rect)
    if (distance < nearestDistance) {
      nearest = placed
      nearestDistance = distance
    }
  }
  return nearest
}

/**
 * Camera zoom and scroll that put this room over the whole view.
 *
 * Phaser zooms around the screen centre, and the world point there is
 * `scroll + view / 2`. Covering the view means the visible world is no
 * larger than the room on either axis, with the room's middle at the
 * screen's middle.
 */
export function frameRoomOnScreen(rect: PixelRect, viewWidth: number, viewHeight: number): RoomFrame {
  const safeWidth = Math.max(viewWidth, 1)
  const safeHeight = Math.max(viewHeight, 1)
  const zoom = Math.max(safeWidth / rect.width, safeHeight / rect.height)
  return {
    zoom,
    scrollX: rect.x + rect.width / 2 - safeWidth / 2,
    scrollY: rect.y + rect.height / 2 - safeHeight / 2,
  }
}
