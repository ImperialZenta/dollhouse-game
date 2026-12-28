import { roomFloorLine, roomPaintedFloorLine, type PlacedPixelRoom } from './layout'

/** Shared cutaway post on each interior seam. 0.27 u at 256 px/unit is 68 px. */
export const SEAM_PILLAR_WIDTH = 68

/** Pillar canvas includes the crown and plinth, which sit a little wider than the shaft. */
export const SEAM_PILLAR_CANVAS_WIDTH = 100
/**
 * Ceiling to the front floor edge. Side rooms paint a 10 px lip on the painted
 * floor line, and the slab face starts on the next row. 1060 + 10 = 1070.
 */
export const SEAM_PILLAR_CANVAS_HEIGHT = 1070

/** Front lip under the floor line. The pillar plinth stops at the bottom of this lip. */
export const SEAM_FRONT_LIP = 10

export const SEAM_THRESHOLD_WIDTH = 260
export const SEAM_THRESHOLD_HEIGHT = 26

/** Threshold sits on the floor, behind the doll. */
export const SEAM_THRESHOLD_DEPTH = 4

/** Pillar draws in front of the doll and behind the room labels. */
export const SEAM_PILLAR_DEPTH = 12.5

const INTERIOR_SEAMS: ReadonlyArray<readonly [string, string]> = [
  ['living-room', 'foyer'],
  ['foyer', 'kitchen'],
  ['bedroom', 'upper-hall'],
  ['upper-hall', 'reading-nook'],
]

export interface InteriorSeam {
  leftId: string
  rightId: string
  /** Center of the shared seam. The 68 px pillar is centered here. */
  x: number
  top: number
  /** Front floor edge. The plinth stops here, above the slab face. */
  bottom: number
  floorY: number
}

/** Front floor edge for a room. The seam pillar stops here and does not enter the slab. */
export function roomFrontFloorEdge(rect: PlacedPixelRoom['rect']): number {
  return roomPaintedFloorLine(rect) + SEAM_FRONT_LIP
}

/**
 * The four interior seams, including the Reading Nook while it is still locked.
 * Pathfinding stays on doorwaysFor. These seams are the painted cutaway posts.
 */
export function interiorSeams(rooms: readonly PlacedPixelRoom[]): InteriorSeam[] {
  const found: InteriorSeam[] = []
  for (const [leftId, rightId] of INTERIOR_SEAMS) {
    const left = rooms.find((placed) => placed.room.id === leftId)
    const right = rooms.find((placed) => placed.room.id === rightId)
    if (!left || !right) {
      continue
    }
    found.push({
      leftId,
      rightId,
      x: right.rect.x,
      top: Math.min(left.rect.y, right.rect.y),
      bottom: Math.min(roomFrontFloorEdge(left.rect), roomFrontFloorEdge(right.rect)),
      floorY: roomFloorLine(left.rect),
    })
  }
  return found
}
