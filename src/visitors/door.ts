import {
  roomFloorLine,
  worldClamp,
  type PixelRect,
  type PlacedPixelRoom,
} from '../house/layout'

export interface FrontDoor {
  roomId: string
  /** The door slab, on the back wall of the lower central foyer. */
  slab: PixelRect
  /** Feet on the floor, just inside the door. */
  stand: { x: number; y: number }
  /** Center of the doorbell icon, over the top of the door. */
  bell: { x: number; y: number; radius: number }
}

/**
 * The front door sits on the back wall of the lower foyer.
 * Visitors enter and leave through that foyer doorway.
 */
export function frontDoorFor(rooms: readonly PlacedPixelRoom[]): FrontDoor | null {
  const foyer = rooms.find((placed) => placed.room.id === 'foyer' && !placed.room.locked)
  const placed =
    foyer ??
    rooms
      .filter((entry) => entry.room.level === 'lower' && !entry.room.locked)
      .slice()
      .sort((a, b) => a.rect.x - b.rect.x)[0]
  if (!placed) {
    return null
  }

  const rect = placed.rect
  const floorY = roomFloorLine(rect)
  const doorHeight = 495
  const doorWidth = 256
  // Casing and threshold occupy the top 450 px. Seat that threshold on the back-wall/floor line at y=848.
  // Leave 78 px of clear back wall after the Living Room stub wall ends at x=224.
  const x = Math.round(rect.x + 302)
  const y = rect.y + 398
  const radius = Math.max(worldClamp(16), Math.min(worldClamp(26), doorWidth * 0.42))
  const standX = Math.min(rect.x + rect.width - worldClamp(8), x + doorWidth + worldClamp(18))

  return {
    roomId: placed.room.id,
    slab: { x, y, width: doorWidth, height: doorHeight },
    stand: { x: standX, y: floorY },
    bell: {
      x: x + doorWidth / 2,
      y: y + radius * 0.2,
      radius,
    },
  }
}

/**
 * Keep her body and her name clear of a stair column beside the door.
 * She still stands on this room's floor, as close to the door as that allows.
 */
export function standClearOfStairs(
  standX: number,
  roomRight: number,
  stairRight: number | null,
  bodyWidth: number,
  nameWidth: number,
): number {
  const span = Math.max(bodyWidth, nameWidth, 1)
  let x = standX
  if (stairRight !== null) {
    x = Math.max(x, stairRight + span / 2 + worldClamp(1))
  }
  const limit = Math.max(standX, roomRight - span / 2 - worldClamp(4))
  return Math.min(x, limit)
}
