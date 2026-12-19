/**
 * A small grey-box sparkle when a bought room opens.
 * A handful of simple stars, then they fade. No art files.
 */
import { worldClamp, type PixelRect } from './layout'

/** Long enough to see, and a little longer than the glide onto the room. */
export const SPARKLE_MS = 1400

export const SPARKLE_COUNT = 5

export interface SparkleMark {
  x: number
  y: number
  size: number
}

/** Stars around the middle of the room, all inside its walls. */
export function sparkleMarks(rect: PixelRect): SparkleMark[] {
  const cx = rect.x + rect.width * 0.5
  const cy = rect.y + rect.height * 0.42
  const reach = Math.min(rect.width, rect.height) * 0.18
  const size = Math.max(worldClamp(8), Math.min(rect.width, rect.height) * 0.04)
  return Array.from({ length: SPARKLE_COUNT }, (_, index) => {
    const angle = (Math.PI * 2 * index) / SPARKLE_COUNT - Math.PI / 2
    return {
      x: cx + Math.cos(angle) * reach,
      y: cy + Math.sin(angle) * reach * 0.72,
      size,
    }
  })
}

/** 1 at the start, 0 once {@link SPARKLE_MS} has passed. */
export function sparkleAlpha(elapsedMs: number): number {
  if (!(elapsedMs > 0)) {
    return 1
  }
  if (elapsedMs >= SPARKLE_MS) {
    return 0
  }
  return 1 - elapsedMs / SPARKLE_MS
}
