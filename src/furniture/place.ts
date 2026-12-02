/**
 * Where a piece from the tray may stand.
 *
 * Furniture stands on a room's floor. The floor is the same area a doll can
 * be sent to: the open part of an unlocked room, or the floor band along the
 * bottom. A spot fits when the whole piece sits inside that room and does not
 * overlap a piece already there. Touching edges is allowed. The tray keeps
 * every card, so each drop can place another copy. Nothing here is saved.
 */
import { roomBackDepth, roomFloorDepth, roomSideWidth } from '../house/layout'

export interface FloorRoom {
  id: string
  locked: boolean
  x: number
  y: number
  width: number
  height: number
}

export interface OccupiedSpan {
  roomId: string
  left: number
  width: number
}

export interface PlacementSpot {
  fits: boolean
  roomId: string | null
  /** Left edge in world pixels if the piece is centered on the finger. */
  left: number
  floorY: number
}

/** Soft slide back to the tray: 0 at the drop, past 1 near the end, then 1. */
export function returnProgress(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  const overshoot = 1.15
  const cubic = overshoot + 1
  return 1 + cubic * (clamped - 1) ** 3 + overshoot * (clamped - 1) ** 2
}

export function placementSpot(
  rooms: readonly FloorRoom[],
  occupied: readonly OccupiedSpan[],
  pieceWidth: number,
  worldX: number,
  worldY: number,
): PlacementSpot {
  const width = Number.isFinite(pieceWidth) ? pieceWidth : 0
  const left = (Number.isFinite(worldX) ? worldX : 0) - width / 2
  const room = rooms.find((candidate) => pointOnRoomFloor(candidate, worldX, worldY))
  if (!room || !(width > 0)) {
    return { fits: false, roomId: room?.id ?? null, left, floorY: Number.isFinite(worldY) ? worldY : 0 }
  }

  const floorY = room.y + room.height - roomFloorDepth(room.height)
  const right = left + width
  const inside = left >= room.x - 0.01 && right <= room.x + room.width + 0.01
  const clear = !occupied.some(
    (span) => span.roomId === room.id && rangesOverlap(span.left, span.left + span.width, left, right),
  )
  return { fits: inside && clear, roomId: room.id, left, floorY }
}

function pointOnRoomFloor(room: FloorRoom, x: number, y: number): boolean {
  if (room.locked || !(room.width > 0) || !(room.height > 0)) {
    return false
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return false
  }

  const floorY = room.y + room.height - roomFloorDepth(room.height)
  const bottom = room.y + room.height
  const inRoomX = x >= room.x && x <= room.x + room.width
  const onFloorBand = y >= floorY && y <= bottom
  const side = roomSideWidth(room.width)
  const inOpenX = x >= room.x + side && x <= room.x + room.width - side
  const inOpenY = y >= room.y + roomBackDepth(room.height) && y < floorY
  return inRoomX && (onFloorBand || (inOpenX && inOpenY))
}

function rangesOverlap(aLeft: number, aRight: number, bLeft: number, bRight: number): boolean {
  return aLeft < bRight - 0.5 && bLeft < aRight - 0.5
}
