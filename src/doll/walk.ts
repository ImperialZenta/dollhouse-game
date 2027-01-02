/**
 * Tap-to-walk on the floors, and up or down the stairs.
 *
 * A floor tap is the open floor of an unlocked room, or the doorway into the
 * next room on that level. Walls, the ceiling and the space outside the house
 * are not destinations. Another level is reached only along the stair flight
 * in the room data. She crosses a room's width in about two and a half
 * seconds, eases in and out, and a new tap continues from where she is.
 * On the stairs, that tap waits until she reaches the nearer end.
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
import type { Stairway } from '../house/stairs'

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
 * a locked room, or outside the house.
 * Pass a level to ignore every other floor.
 */
export function floorSpotAt(
  rooms: readonly PlacedPixelRoom[],
  x: number,
  y: number,
  level?: RoomLevel,
): WalkPoint | null {
  for (const placed of rooms) {
    if (placed.room.locked || (level !== undefined && placed.room.level !== level)) {
      continue
    }
    if (inRoomFloor(placed.rect, x, y)) {
      return { x, y: roomFloorLine(placed.rect), roomId: placed.room.id }
    }
  }

  for (const door of doorwaysFor(rooms)) {
    const left = rooms.find((placed) => placed.room.id === door.leftId)
    if (!left || (level !== undefined && left.room.level !== level)) {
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

/**
 * Path along the floors and, when the spot is on another level, the stairs.
 * A point already on the stairs finishes at the nearer end before the new spot.
 * With no stairway, another level has no path.
 */
export function walkPath(
  from: WalkPoint,
  spot: WalkPoint,
  rooms: readonly PlacedPixelRoom[],
  stairs: readonly Stairway[] = [],
): WalkPoint[] {
  const riding = locateOnStair(from, stairs)
  if (riding) {
    const end = riding.t <= 0.5 ? 'lower' : 'upper'
    const toward = pointsToward(riding, end)
    const endPoint = toward[toward.length - 1]
    if (!endPoint) {
      return [from]
    }
    const rest = walkPath(endPoint, spot, rooms, stairs)
    return dedupePoints([from, ...toward, ...rest.slice(1)])
  }

  const startId = roomAtFeet(rooms, from)
  if (startId === spot.roomId || Math.hypot(spot.x - from.x, spot.y - from.y) < 0.5) {
    if (Math.hypot(spot.x - from.x, spot.y - from.y) < 0.5) {
      return [from]
    }
    return [{ ...from, roomId: startId }, spot]
  }

  const route = routeBetween(startId, spot.roomId, doorwaysFor(rooms), stairs)
  if (!route) {
    return [from]
  }

  const points: WalkPoint[] = [{ ...from, roomId: startId }]
  for (const step of route) {
    if (step.kind === 'door') {
      points.push({ x: step.door.x, y: step.door.floorY, roomId: step.to })
    } else {
      points.push(...climbPoints(step.stair, step.direction))
    }
  }
  points.push(spot)
  return dedupePoints(points)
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
  let held = turned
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
    held = segmentFacing(dx, held)
    if (remaining <= length) {
      const along = remaining / length
      return {
        x: prev.x + dx * along,
        y: prev.y + dy * along,
        roomId: along === 0 ? prev.roomId : next.roomId,
        facing: held,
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

interface DoorLink {
  kind: 'door'
  to: string
  door: Doorway
}

interface StairLink {
  kind: 'stair'
  to: string
  stair: Stairway
  direction: 'up' | 'down'
}

type RouteLink = DoorLink | StairLink

interface StairPlace {
  stair: Stairway
  /** 0 at the lower foot, 1 at the upper head. */
  t: number
  segment: number
}

function routeBetween(
  fromId: string,
  toId: string,
  doors: readonly Doorway[],
  stairs: readonly Stairway[],
): RouteLink[] | null {
  const links = new Map<string, RouteLink[]>()
  const add = (from: string, link: RouteLink) => {
    const list = links.get(from) ?? []
    list.push(link)
    links.set(from, list)
  }
  for (const door of doors) {
    add(door.leftId, { kind: 'door', to: door.rightId, door })
    add(door.rightId, { kind: 'door', to: door.leftId, door })
  }
  for (const stair of stairs) {
    add(stair.lowerId, { kind: 'stair', to: stair.upperId, stair, direction: 'up' })
    add(stair.upperId, { kind: 'stair', to: stair.lowerId, stair, direction: 'down' })
  }

  const queue: { id: string; path: RouteLink[] }[] = [{ id: fromId, path: [] }]
  const seen = new Set<string>([fromId])
  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) {
      break
    }
    if (current.id === toId) {
      return current.path
    }
    for (const link of links.get(current.id) ?? []) {
      if (seen.has(link.to)) {
        continue
      }
      seen.add(link.to)
      queue.push({ id: link.to, path: [...current.path, link] })
    }
  }

  return null
}

function climbPoints(stair: Stairway, direction: 'up' | 'down'): WalkPoint[] {
  const climb = direction === 'up' ? stair.climb : [...stair.climb].reverse()
  const staying = direction === 'up' ? stair.lowerId : stair.upperId
  const arriving = direction === 'up' ? stair.upperId : stair.lowerId
  return climb.map((point, index) => ({
    x: point.x,
    y: point.y,
    roomId: index === climb.length - 1 ? arriving : staying,
  }))
}

function pointsToward(place: StairPlace, end: 'lower' | 'upper'): WalkPoint[] {
  const { stair, segment } = place
  const staying = end === 'upper' ? stair.lowerId : stair.upperId
  const arriving = end === 'upper' ? stair.upperId : stair.lowerId
  const vertices = end === 'upper' ? stair.climb.slice(segment + 1) : stair.climb.slice(0, segment + 1).reverse()
  return vertices.map((point, index) => ({
    x: point.x,
    y: point.y,
    roomId: index === vertices.length - 1 ? arriving : staying,
  }))
}

/** A point on the flight, not the foot or the head. Those two are floor spots. */
function locateOnStair(point: WalkPoint, stairs: readonly Stairway[]): StairPlace | null {
  let best: StairPlace & { distance: number } | null = null
  for (const stair of stairs) {
    const foot = stair.climb[0]
    const head = stair.climb[stair.climb.length - 1]
    if (!foot || !head) {
      continue
    }
    const top = Math.min(foot.y, head.y)
    const bottom = Math.max(foot.y, head.y)
    if (point.y > bottom - 8 || point.y < top + 8) {
      continue
    }
    const hit = projectClimb(stair.climb, point.x, point.y)
    if (!hit || hit.distance > 6 || hit.t <= 0.001 || hit.t >= 0.999) {
      continue
    }
    if (!best || hit.distance < best.distance) {
      best = { stair, t: hit.t, segment: hit.segment, distance: hit.distance }
    }
  }
  return best
}

function projectClimb(
  climb: readonly { x: number; y: number }[],
  x: number,
  y: number,
): { t: number; distance: number; segment: number } | null {
  let total = 0
  const lengths: number[] = []
  for (let index = 1; index < climb.length; index += 1) {
    const prev = climb[index - 1]
    const next = climb[index]
    if (!prev || !next) {
      continue
    }
    const length = Math.hypot(next.x - prev.x, next.y - prev.y)
    lengths.push(length)
    total += length
  }
  if (!(total > 0)) {
    return null
  }

  let best = { distance: Number.POSITIVE_INFINITY, t: 0, segment: 0 }
  let walked = 0
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index] ?? 0
    const start = climb[index]
    const end = climb[index + 1]
    if (!start || !end) {
      continue
    }
    const dx = end.x - start.x
    const dy = end.y - start.y
    const denom = dx * dx + dy * dy
    let along = 0
    if (denom > 0.0001) {
      along = ((x - start.x) * dx + (y - start.y) * dy) / denom
      along = Math.min(1, Math.max(0, along))
    }
    const px = start.x + dx * along
    const py = start.y + dy * along
    const distance = Math.hypot(x - px, y - py)
    const t = (walked + length * along) / total
    if (distance < best.distance) {
      best = { distance, t, segment: index }
    }
    walked += length
  }
  return best
}

function roomAtFeet(rooms: readonly PlacedPixelRoom[], point: WalkPoint): string {
  const matches: string[] = []
  for (const placed of rooms) {
    if (placed.room.locked) {
      continue
    }
    const floorY = roomFloorLine(placed.rect)
    if (Math.abs(point.y - floorY) > 1.5) {
      continue
    }
    if (point.x < placed.rect.x - 1 || point.x > placed.rect.x + placed.rect.width + 1) {
      continue
    }
    matches.push(placed.room.id)
  }
  if (matches.includes(point.roomId)) {
    return point.roomId
  }
  if (matches[0]) {
    return matches[0]
  }

  for (const door of doorwaysFor(rooms)) {
    if (Math.abs(point.y - door.floorY) > 1.5) {
      continue
    }
    const opening = door.opening
    if (point.x < opening.x - 1 || point.x > opening.x + opening.width + 1) {
      continue
    }
    return point.x < door.x ? door.leftId : door.rightId
  }
  return point.roomId
}

function dedupePoints(points: readonly WalkPoint[]): WalkPoint[] {
  const out: WalkPoint[] = []
  for (const point of points) {
    const prev = out[out.length - 1]
    if (prev && Math.hypot(point.x - prev.x, point.y - prev.y) < 0.5) {
      continue
    }
    out.push(point)
  }
  return out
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
