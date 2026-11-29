/**
 * Tap-to-walk on one floor.
 *
 * A floor tap is the open floor of an unlocked room, or the doorway into the
 * next room on that level. Walls, the ceiling and the space outside the house
 * are not destinations. She crosses a room's width in about two and a half
 * seconds, eases in and out, and a new tap continues from where she is.
 */
import {
  doorwaysFor,
  roomBackDepth,
  roomFloorLine,
  roomSideWidth,
  type Doorway,
  type PixelRect,
  type PlacedPixelRoom,
  type RoomLevel,
} from '../house/layout'

/** Crossing one room width takes this long. Inside the two-to-three-second brief. */
export const ROOM_CROSSING_MS = 2500

export type Facing = -1 | 1

export interface WalkPoint {
  x: number
  y: number
  roomId: string
}

export interface WalkSample {
  x: number
  y: number
  roomId: string
  facing: Facing
  walking: boolean
}

/** Pixels per millisecond that cross `roomWidthPx` in {@link ROOM_CROSSING_MS}. */
export function walkSpeed(roomWidthPx: number): number {
  if (!(roomWidthPx > 0)) {
    return 0
  }
  return roomWidthPx / ROOM_CROSSING_MS
}

/**
 * The floor spot under a tap, or null when the tap is a wall, a ceiling,
 * another level, a locked room, or outside the house.
 */
export function floorSpotAt(
  rooms: readonly PlacedPixelRoom[],
  x: number,
  y: number,
  level: RoomLevel,
): WalkPoint | null {
  for (const placed of rooms) {
    if (placed.room.locked || placed.room.level !== level) {
      continue
    }
    if (inRoomFloor(placed.rect, x, y)) {
      return { x, y: roomFloorLine(placed.rect), roomId: placed.room.id }
    }
  }

  for (const door of doorwaysFor(rooms)) {
    const left = rooms.find((placed) => placed.room.id === door.leftId)
    if (!left || left.room.level !== level) {
      continue
    }
    if (!inRect(x, y, door.opening)) {
      continue
    }
    return {
      x,
      y: door.floorY,
      roomId: x < door.x ? door.leftId : door.rightId,
    }
  }

  return null
}

/** Path along the floor. A different room on this level is reached through its doorway. */
export function walkPath(from: WalkPoint, spot: WalkPoint, rooms: readonly PlacedPixelRoom[]): WalkPoint[] {
  if (from.roomId === spot.roomId || Math.hypot(spot.x - from.x, spot.y - from.y) < 0.5) {
    if (Math.hypot(spot.x - from.x, spot.y - from.y) < 0.5) {
      return [from]
    }
    return [from, spot]
  }

  const route = doorwayRoute(from.roomId, spot.roomId, doorwaysFor(rooms))
  if (!route) {
    return [from]
  }

  const points: WalkPoint[] = [from]
  let currentId = from.roomId
  for (const door of route) {
    const forward = door.leftId === currentId
    const nextId = forward ? door.rightId : door.leftId
    points.push({ x: door.x, y: door.floorY, roomId: nextId })
    currentId = nextId
  }
  points.push(spot)
  return points
}

/**
 * Position along a path. At 0 she has turned but not stepped.
 * At {@link ROOM_CROSSING_MS} for a one-room-width path, she is on the spot.
 */
export function sampleWalk(
  path: readonly WalkPoint[],
  elapsedMs: number,
  speedPxPerMs: number,
  facing: Facing,
): WalkSample {
  const start = path[0]
  if (!start) {
    return { x: 0, y: 0, roomId: '', facing, walking: false }
  }

  const end = path[path.length - 1] ?? start
  const total = pathLength(path)
  const turned = facingAlong(path, facing)
  if (path.length < 2 || total < 0.5 || !(speedPxPerMs > 0)) {
    return { x: start.x, y: start.y, roomId: start.roomId, facing: turned, walking: false }
  }

  const duration = total / speedPxPerMs
  const t = Math.max(0, elapsedMs) / duration
  if (t >= 1 || elapsedMs >= duration - 0.05) {
    return { x: end.x, y: end.y, roomId: end.roomId, facing: turned, walking: false }
  }

  const travelled = smoothstep(t) * total
  let remaining = travelled
  let prev = start
  for (let index = 1; index < path.length; index += 1) {
    const next = path[index]
    if (!next) {
      break
    }
    const dx = next.x - prev.x
    const dy = next.y - prev.y
    const length = Math.hypot(dx, dy)
    if (length < 0.001) {
      prev = next
      continue
    }
    if (remaining <= length) {
      const along = remaining / length
      return {
        x: prev.x + dx * along,
        y: prev.y + dy * along,
        roomId: along === 0 ? prev.roomId : next.roomId,
        facing: segmentFacing(dx, turned),
        walking: true,
      }
    }
    remaining -= length
    prev = next
  }

  return { x: end.x, y: end.y, roomId: end.roomId, facing: turned, walking: false }
}

function inRoomFloor(rect: PixelRect, x: number, y: number): boolean {
  const floorY = roomFloorLine(rect)
  const bottom = rect.y + rect.height
  const inRoomX = x >= rect.x && x <= rect.x + rect.width
  const onFloorBand = y >= floorY && y <= bottom
  const side = roomSideWidth(rect.width)
  const inOpenX = x >= rect.x + side && x <= rect.x + rect.width - side
  const inOpenY = y >= rect.y + roomBackDepth(rect.height) && y < floorY
  return inRoomX && (onFloorBand || (inOpenX && inOpenY))
}

function inRect(x: number, y: number, rect: PixelRect): boolean {
  return x >= rect.x && y >= rect.y && x <= rect.x + rect.width && y <= rect.y + rect.height
}

function doorwayRoute(fromId: string, toId: string, doors: readonly Doorway[]): Doorway[] | null {
  const queue: { id: string; path: Doorway[] }[] = [{ id: fromId, path: [] }]
  const seen = new Set<string>([fromId])

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) {
      break
    }
    if (current.id === toId) {
      return current.path
    }
    for (const door of doors) {
      const nextId = door.leftId === current.id ? door.rightId : door.rightId === current.id ? door.leftId : null
      if (!nextId || seen.has(nextId)) {
        continue
      }
      seen.add(nextId)
      queue.push({ id: nextId, path: [...current.path, door] })
    }
  }

  return null
}

function pathLength(path: readonly WalkPoint[]): number {
  let total = 0
  for (let index = 1; index < path.length; index += 1) {
    const prev = path[index - 1]
    const next = path[index]
    if (prev && next) {
      total += Math.hypot(next.x - prev.x, next.y - prev.y)
    }
  }
  return total
}

function facingAlong(path: readonly WalkPoint[], fallback: Facing): Facing {
  for (let index = 1; index < path.length; index += 1) {
    const prev = path[index - 1]
    const next = path[index]
    if (!prev || !next) {
      continue
    }
    const dx = next.x - prev.x
    if (Math.abs(dx) > 0.5) {
      return dx > 0 ? 1 : -1
    }
  }
  return fallback
}

function segmentFacing(dx: number, fallback: Facing): Facing {
  if (Math.abs(dx) <= 0.5) {
    return fallback
  }
  return dx > 0 ? 1 : -1
}

function smoothstep(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return clamped * clamped * (3 - 2 * clamped)
}
