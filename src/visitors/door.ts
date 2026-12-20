import {
  doorwayAboveFloor,
  roomFloorLine,
  roomSideWidth,
  worldClamp,
  type PixelRect,
  type PlacedPixelRoom,
} from '../house/layout'

export interface FrontDoor {
  roomId: string
  /** The door slab, set into the outer left side wall. */
  slab: PixelRect
  /** Feet on the floor, just inside the door. */
  stand: { x: number; y: number }
  /** Center of the doorbell icon, over the top of the door. */
  bell: { x: number; y: number; radius: number }
}

/**
 * The front door sits in the outer left side wall of the leftmost unlocked
 * downstairs room. In the shipped house that room is the Living room.
 * Visitors enter and leave at that left wall doorway.
 */
export function frontDoorFor(rooms: readonly PlacedPixelRoom[]): FrontDoor | null {
  const lower = rooms
    .filter((placed) => placed.room.level === 'lower' && !placed.room.locked)
    .slice()
    .sort((a, b) => a.rect.x - b.rect.x)
  const placed = lower[0]
  if (!placed) {
    return null
  }

  const rect = placed.rect
  const floorY = roomFloorLine(rect)
  const doorHeight = Math.round(Math.max(worldClamp(36), doorwayAboveFloor(rect.height)))
  const doorWidth = Math.round(Math.max(worldClamp(28), Math.min(worldClamp(72), rect.width * 0.1)))
  const wallWidth = Math.max(rect.x, doorWidth + worldClamp(16))
  const x = Math.max(worldClamp(8), Math.round((wallWidth - doorWidth) / 2))
  const y = floorY - doorHeight
  const radius = Math.max(worldClamp(16), Math.min(worldClamp(26), doorWidth * 0.42))
  const standX = Math.min(
    rect.x + rect.width - worldClamp(4),
    Math.max(rect.x + roomSideWidth(rect.width), rect.x + Math.max(worldClamp(8), doorWidth * 0.45)),
  )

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
