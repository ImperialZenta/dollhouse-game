/**
 * Pinch zoom for the dollhouse camera.
 *
 * Two fingers zoom toward the point between them, and that point stays under
 * the fingers. The view cannot zoom out past the whole house, or in past the
 * point where one room fills most of the screen height.
 *
 * Phaser's camera zooms around the centre of the screen. `scroll` is not the
 * world position at the left or top edge once zoom leaves 1. These helpers
 * speak that camera's scroll values directly.
 */

/** At the closest zoom, the tallest room's height is this share of the screen. */
export const CLOSEST_ROOM_HEIGHT_OF_SCREEN = 0.8

export interface ZoomLimits {
  min: number
  max: number
}

/**
 * Camera zoom that fills the landscape tablet with the 256 PPU house
 * and still lets part of the house run off the screen, matching the old
 * fitted start without stretching world pixels.
 */
export function houseFitZoom(
  viewWidth: number,
  viewHeight: number,
  houseWidth: number,
  houseHeight: number,
): number {
  const safeWidth = Math.max(viewWidth, 1)
  const safeHeight = Math.max(viewHeight, 1)
  const safeHouseWidth = Math.max(houseWidth, 1)
  const safeHouseHeight = Math.max(houseHeight, 1)
  let zoom = (safeHeight * 0.96) / safeHouseHeight
  if (safeHouseWidth * zoom < safeWidth * 1.1) {
    const overflow = (safeWidth * 1.14) / safeHouseWidth
    const maxHeight = (safeHeight * 1.08) / safeHouseHeight
    zoom = Math.min(overflow, maxHeight)
  }
  return zoom
}

export function zoomLimits(
  viewWidth: number,
  viewHeight: number,
  houseWidth: number,
  houseHeight: number,
  tallestRoomHeight: number,
): ZoomLimits {
  const fitWidth = houseWidth > 0 ? viewWidth / houseWidth : 1
  const fitHeight = houseHeight > 0 ? viewHeight / houseHeight : 1
  const min = Math.min(fitWidth, fitHeight)
  const roomZoom = tallestRoomHeight > 0 ? (viewHeight * CLOSEST_ROOM_HEIGHT_OF_SCREEN) / tallestRoomHeight : min
  return { min, max: Math.max(min, roomZoom) }
}

export function clampZoom(zoom: number, limits: ZoomLimits): number {
  if (!Number.isFinite(zoom)) {
    return limits.min
  }
  return Math.min(limits.max, Math.max(limits.min, zoom))
}

/**
 * `startDistance` and `distance` are the pixel gaps between the two fingers.
 * Zooming is the ratio of those gaps, clamped to {@link zoomLimits}.
 *
 * Holding a room frames it edge to edge, which can sit closer than the
 * closest pinch. A pinch that starts from that frame eases away from it
 * instead of jumping back to the pinch limit. A pinch that starts inside
 * the limits still stops at those limits.
 */
export function zoomAfterPinch(startZoom: number, startDistance: number, distance: number, limits: ZoomLimits): number {
  if (!(startZoom > 0) || !(startDistance > 0) || !(distance > 0)) {
    return startZoom > limits.max ? startZoom : clampZoom(startZoom, limits)
  }
  const scaled = startZoom * (distance / startDistance)
  const ceiling = Math.max(limits.max, startZoom)
  return Math.min(ceiling, Math.max(limits.min, scaled))
}

/** World position under a screen pixel, for one axis of a Phaser camera. */
export function worldUnderScreen(scroll: number, screen: number, viewPixels: number, zoom: number): number {
  const safeZoom = zoom > 0 ? zoom : 1
  return scroll + viewPixels / 2 + (screen - viewPixels / 2) / safeZoom
}

/** Camera scroll that keeps a world position under the same screen pixel. */
export function scrollKeepingWorldUnderScreen(world: number, screen: number, viewPixels: number, zoom: number): number {
  const safeZoom = zoom > 0 ? zoom : 1
  return world - viewPixels / 2 - (screen - viewPixels / 2) / safeZoom
}
