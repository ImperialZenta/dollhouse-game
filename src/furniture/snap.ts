/**
 * A weak magnet while a placed piece is dragged.
 *
 * The piece follows the finger. When it is really close to another piece,
 * along either edge, it shifts flush and leaves a little space. A small pull
 * past that reach lets go, so the piece sits apart. It never jumps a wide gap.
 * The drop still lands on the open floor when nothing is that close, and a
 * spot that does not fit still slides home. Nothing here is saved.
 */

import type { PieceFootprint } from './move'

/** Empty space left between two flush edges, in CSS pixels. */
export const SNAP_GAP_CSS_PX = 8

/**
 * How close a dragged piece must be before the magnet takes hold, in CSS pixels.
 * Farther than this, the piece stays where the finger put it.
 */
export const SNAP_REACH_CSS_PX = 20

export interface SnapPose {
  left: number
  top: number
  snapped: boolean
}

/**
 * Shift `moving` flush with the nearest piece when the gap, or a small overlap,
 * is inside the reach. Partial overlap along an edge counts. A wide gap does not.
 */
export function weakSnapBeside(
  moving: PieceFootprint,
  others: readonly PieceFootprint[],
  zoom: number,
): SnapPose {
  const home: SnapPose = { left: moving.left, top: moving.top, snapped: false }
  if (!(moving.width > 0) || !(moving.height > 0)) {
    return home
  }
  if (!Number.isFinite(moving.left) || !Number.isFinite(moving.top)) {
    return home
  }

  const safeZoom = zoom > 0 && Number.isFinite(zoom) ? zoom : 1
  const reach = SNAP_REACH_CSS_PX / safeZoom
  const gap = SNAP_GAP_CSS_PX / safeZoom
  let best: { left: number; shift: number } | null = null

  for (const other of others) {
    if (other.id === moving.id || !(other.width > 0) || !(other.height > 0)) {
      continue
    }
    if (!Number.isFinite(other.left) || !Number.isFinite(other.top)) {
      continue
    }
    if (!alongEdge(moving, other)) {
      continue
    }

    const movingRight = moving.left + moving.width
    const otherRight = other.left + other.width
    const sides = [
      { rawGap: other.left - movingRight, left: other.left - gap - moving.width },
      { rawGap: moving.left - otherRight, left: otherRight + gap },
    ]
    for (const side of sides) {
      if (!Number.isFinite(side.rawGap) || Math.abs(side.rawGap) > reach) {
        continue
      }
      const candidate: PieceFootprint = { ...moving, left: side.left }
      if (overlapsAnother(candidate, others)) {
        continue
      }
      const shift = Math.abs(side.left - moving.left)
      if (!best || shift < best.shift) {
        best = { left: side.left, shift }
      }
    }
  }

  if (!best) {
    return home
  }
  return { left: best.left, top: moving.top, snapped: true }
}

/** Edges count as beside each other when their vertical spans overlap at all. */
function alongEdge(a: PieceFootprint, b: PieceFootprint): boolean {
  return a.top < b.top + b.height && b.top < a.top + a.height
}

function overlapsAnother(candidate: PieceFootprint, others: readonly PieceFootprint[]): boolean {
  const right = candidate.left + candidate.width
  const bottom = candidate.top + candidate.height
  for (const other of others) {
    if (other.id === candidate.id || !(other.width > 0) || !(other.height > 0)) {
      continue
    }
    const otherRight = other.left + other.width
    const otherBottom = other.top + other.height
    const overlapsX = candidate.left < otherRight && other.left < right
    const overlapsY = candidate.top < otherBottom && other.top < bottom
    if (overlapsX && overlapsY) {
      return true
    }
  }
  return false
}
