/**
 * One-finger camera pan for the dollhouse.
 *
 * The view follows the finger by the same screen distance. Past either outer
 * wall it stops a little beyond the house, never as far as a quarter of the
 * narrowest room. A quick flick then glides to a stop in at most half a second.
 */

/** Half a second, with a frame to spare so the glide has stopped by the time that half second is up. */
export const MAX_GLIDE_MS = 450

/** A little past the outer wall, and always under a quarter of the narrowest room. */
export const EDGE_OVERSCROLL_OF_NARROWEST_ROOM = 1 / 8

/** Screen px/s. Slower lifts stop with the finger; a quicker lift glides. */
export const FLICK_SPEED_PX_PER_SEC = 500

export interface ScrollBounds {
  min: number
  max: number
}

export interface Glide {
  to: number
  durationMs: number
}

export function horizontalScrollBounds(
  houseLeft: number,
  houseWidth: number,
  viewWorldWidth: number,
  narrowestRoomWidth: number,
): ScrollBounds {
  const slack = Math.max(0, narrowestRoomWidth) * EDGE_OVERSCROLL_OF_NARROWEST_ROOM
  const min = houseLeft - slack
  const max = houseLeft + houseWidth - viewWorldWidth + slack
  if (max <= min) {
    const locked = houseLeft + (houseWidth - viewWorldWidth) / 2
    return { min: locked, max: locked }
  }
  return { min, max }
}

/**
 * Scroll limits for one axis of a Phaser camera at any zoom.
 *
 * While the house is larger than the view, the camera may pass the outer wall
 * by `edgeSlack`, and no further. Once the view can hold the whole house on
 * this axis, the camera locks so the house stays fully on screen.
 * At zoom 1, with the house wider than the view, this matches
 * {@link horizontalScrollBounds}.
 */
export function cameraScrollBounds(
  houseStart: number,
  houseSize: number,
  viewPixels: number,
  zoom: number,
  edgeSlack: number,
): ScrollBounds {
  const safeZoom = zoom > 0 ? zoom : 1
  const viewWorld = viewPixels / safeZoom
  const halfView = viewPixels / 2
  const slack = Math.max(0, edgeSlack)

  if (viewWorld >= houseSize) {
    const locked = houseStart + houseSize / 2 - halfView
    return { min: locked, max: locked }
  }

  return {
    min: houseStart - slack - halfView + viewWorld / 2,
    max: houseStart + houseSize + slack - halfView - viewWorld / 2,
  }
}

export function clampScroll(scroll: number, bounds: ScrollBounds): number {
  return Math.min(bounds.max, Math.max(bounds.min, scroll))
}

/**
 * A house redraw keeps the camera where it was when the view size and zoom
 * have not changed. Rebuilding scroll from a centre fraction can move the
 * camera by one float step, which is enough to fail an exact restore check.
 */
export function scrollAfterRedraw(
  rememberedScroll: number | null,
  rememberedViewPixels: number,
  rememberedZoom: number,
  viewPixels: number,
  zoom: number,
  redrawnScroll: number,
): number {
  if (
    rememberedScroll !== null &&
    rememberedViewPixels === viewPixels &&
    rememberedZoom === zoom
  ) {
    return rememberedScroll
  }
  return redrawnScroll
}

/**
 * `fingerDx` is the finger's movement in screen pixels, positive to the right.
 * The house under the finger moves that same screen distance.
 */
export function scrollAfterDrag(scrollX: number, fingerDx: number, zoom: number, bounds: ScrollBounds): number {
  const safeZoom = zoom > 0 ? zoom : 1
  return clampScroll(scrollX - fingerDx / safeZoom, bounds)
}

/**
 * `fingerVelocityPxPerSec` is positive when the finger is moving right.
 * Returns no glide for a slow lift. A flick lasts at most {@link MAX_GLIDE_MS}.
 */
export function glideAfterFlick(
  scrollX: number,
  fingerVelocityPxPerSec: number,
  zoom: number,
  bounds: ScrollBounds,
): Glide | null {
  const safeZoom = zoom > 0 ? zoom : 1
  const speed = Math.abs(fingerVelocityPxPerSec)
  if (speed < FLICK_SPEED_PX_PER_SEC) {
    return null
  }

  const durationMs = Math.min(MAX_GLIDE_MS, Math.max(120, speed * 0.25))
  const scrollVelocity = -fingerVelocityPxPerSec / safeZoom
  // Cubic ease-out starts at three times the average speed, so this distance
  // leaves the glide moving with the finger and then settling.
  const distance = (scrollVelocity * durationMs) / 1000 / 3
  const to = clampScroll(scrollX + distance, bounds)
  if (Math.abs(to - scrollX) < 1) {
    return null
  }

  const fraction = distance === 0 ? 1 : (to - scrollX) / distance
  return {
    to,
    durationMs: Math.min(MAX_GLIDE_MS, Math.max(80, durationMs * Math.abs(fraction))),
  }
}

export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return 1 - (1 - clamped) ** 3
}
