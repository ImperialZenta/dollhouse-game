import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import roomsJson from '../data/rooms.json'
import { parseDoll } from './doll'
import { figureLayout } from './figure'
import {
  doorwaysFor,
  layoutHouse,
  parseHouse,
  placeHouse,
  unlockOwnedRooms,
  roomBackDepth,
  roomFloorLine,
  roomSideWidth,
  type PlacedPixelRoom,
} from '../house/layout'
import { STAIR_WIDTH_OF_DOLL, stairwaysFor, type Stairway } from '../house/stairs'
import { ROOM_CROSSING_MS, floorSpotAt, sampleWalk, walkPath, walkSpeed, type WalkPoint } from './walk'

const house = parseHouse(roomsJson)
const placement = placeHouse(layoutHouse(house.rooms))
const doll = parseDoll(dollJson)

function room(id: string): PlacedPixelRoom {
  const found = placement.rooms.find((placed) => placed.room.id === id)
  if (!found) {
    throw new Error(`missing ${id}`)
  }
  return found
}

function spot(placed: PlacedPixelRoom, along: number): WalkPoint {
  return {
    x: placed.rect.x + placed.rect.width * along,
    y: roomFloorLine(placed.rect),
    roomId: placed.room.id,
  }
}

describe('floor taps', () => {
  const living = room('living-room')
  const kitchen = room('kitchen')
  const bedroom = room('bedroom')
  const nook = room('reading-nook')

  it('takes a floor spot in the room and ignores walls, the ceiling and outside', () => {
    const floorY = roomFloorLine(living.rect)
    const open = floorSpotAt(placement.rooms, living.rect.x + living.rect.width * 0.7, living.rect.y + living.rect.height * 0.65, 'lower')
    expect(open).toEqual({ x: living.rect.x + living.rect.width * 0.7, y: floorY, roomId: 'living-room' })

    const band = floorSpotAt(placement.rooms, living.rect.x + 4, floorY + 4, 'lower')
    expect(band?.roomId).toBe('living-room')
    expect(band?.y).toBeCloseTo(floorY)

    const wall = floorSpotAt(placement.rooms, living.rect.x + 4, living.rect.y + living.rect.height * 0.55, 'lower')
    expect(wall).toBeNull()

    const ceiling = floorSpotAt(placement.rooms, living.rect.x + living.rect.width / 2, living.rect.y + roomBackDepth(living.rect.height) / 2, 'lower')
    expect(ceiling).toBeNull()

    const outside = floorSpotAt(placement.rooms, placement.house.x - 40, placement.house.y + 20, 'lower')
    expect(outside).toBeNull()

    const upstairs = floorSpotAt(placement.rooms, bedroom.rect.x + bedroom.rect.width / 2, roomFloorLine(bedroom.rect) - 20, 'lower')
    expect(upstairs).toBeNull()

    const locked = floorSpotAt(placement.rooms, nook.rect.x + nook.rect.width / 2, roomFloorLine(nook.rect) - 20, 'upper')
    expect(locked).toBeNull()

    const openRooms = placeHouse(layoutHouse(unlockOwnedRooms(house.rooms, ['reading-nook']))).rooms
    const openNook = openRooms.find((placed) => placed.room.id === 'reading-nook')
    if (!openNook) {
      throw new Error('the Reading Nook is missing')
    }
    const bought = floorSpotAt(openRooms, openNook.rect.x + openNook.rect.width / 2, roomFloorLine(openNook.rect) - 20, 'upper')
    expect(bought?.roomId).toBe('reading-nook')

    const kitchenSpot = floorSpotAt(placement.rooms, kitchen.rect.x + kitchen.rect.width / 2, kitchen.rect.y + kitchen.rect.height * 0.7, 'lower')
    expect(kitchenSpot).toEqual({
      x: kitchen.rect.x + kitchen.rect.width / 2,
      y: roomFloorLine(kitchen.rect),
      roomId: 'kitchen',
    })
  })

  it('treats the doorway opening as floor and the wall above it as a wall', () => {
    const door = doorwaysFor(placement.rooms).find((entry) => entry.leftId === 'living-room' && entry.rightId === 'foyer')
    if (!door) {
      throw new Error('the living room and foyer should share a doorway')
    }
    expect(doorwaysFor(placement.rooms).map((entry) => `${entry.leftId}-${entry.rightId}`)).toEqual([
      'bedroom-upper-hall',
      'living-room-foyer',
      'foyer-kitchen',
    ])

    const through = floorSpotAt(placement.rooms, door.x, door.floorY - 8, 'lower')
    expect(through?.y).toBeCloseTo(door.floorY)
    expect(through?.x).toBeCloseTo(door.x)

    const living = room('living-room')
    const above = floorSpotAt(
      placement.rooms,
      living.rect.x + living.rect.width - roomSideWidth(living.rect.width) / 2,
      living.rect.y + roomBackDepth(living.rect.height) + 8,
      'lower',
    )
    expect(above).toBeNull()
  })
})

describe('walking', () => {
  const living = room('living-room')
  const kitchen = room('kitchen')

  it('crosses a room in about two to three seconds and stops on the spot', () => {
    const width = living.rect.width
    const speed = walkSpeed(width)
    const from = spot(living, 0)
    const to = { ...spot(living, 0), x: from.x + width }
    const path = walkPath(from, to, placement.rooms)

    const turned = sampleWalk(path, 0, speed, -1)
    expect(turned.x).toBeCloseTo(from.x)
    expect(turned.facing).toBe(1)
    expect(turned.walking).toBe(true)

    const early = sampleWalk(path, ROOM_CROSSING_MS - 1, speed, 1)
    expect(early.walking).toBe(true)
    expect(early.x).toBeLessThan(to.x)

    const arrived = sampleWalk(path, ROOM_CROSSING_MS, speed, 1)
    expect(arrived.walking).toBe(false)
    expect(arrived.x).toBeCloseTo(to.x)
    expect(arrived.y).toBeCloseTo(to.y)

    expect(ROOM_CROSSING_MS).toBeGreaterThanOrEqual(2000)
    expect(ROOM_CROSSING_MS).toBeLessThanOrEqual(3000)
  })

  it('walks through the doorway into the kitchen', () => {
    const from = spot(living, 0.36)
    const to = spot(kitchen, 0.5)
    const path = walkPath(from, to, placement.rooms)
    expect(path.some((point) => point.roomId === 'foyer')).toBe(true)
    const doorway = path.find((point) => point.x >= living.rect.x + living.rect.width && point.x <= kitchen.rect.x)
    expect(doorway).toBeDefined()

    const speed = walkSpeed(living.rect.width)
    const arrived = sampleWalk(path, 20_000, speed, 1)
    expect(arrived.walking).toBe(false)
    expect(arrived.roomId).toBe('kitchen')
    expect(arrived.x).toBeCloseTo(to.x)
    expect(arrived.y).toBeCloseTo(roomFloorLine(kitchen.rect))
  })

  it('walks upstairs into the Reading Nook once that room is open', () => {
    const open = placeHouse(layoutHouse(unlockOwnedRooms(house.rooms, ['reading-nook'])))
    const nook = open.rooms.find((placed) => placed.room.id === 'reading-nook')
    const livingRoom = open.rooms.find((placed) => placed.room.id === 'living-room')
    if (!nook || !livingRoom) {
      throw new Error('the Reading Nook or Living room is missing')
    }
    const stairs = stairwaysFor(open.rooms, house.connectors, figureLayout(doll.heightOfRoom * livingRoom.rect.height).dress.hemWidth * STAIR_WIDTH_OF_DOLL)
    const from = {
      x: livingRoom.rect.x + livingRoom.rect.width * 0.55,
      y: roomFloorLine(livingRoom.rect),
      roomId: 'living-room',
    }
    const to = {
      x: nook.rect.x + nook.rect.width * 0.6,
      y: roomFloorLine(nook.rect),
      roomId: 'reading-nook',
    }
    const path = walkPath(from, to, open.rooms, stairs)
    const speed = walkSpeed(livingRoom.rect.width)
    const arrived = sampleWalk(path, 60_000, speed, 1)
    expect(arrived.walking).toBe(false)
    expect(arrived.roomId).toBe('reading-nook')
    expect(arrived.x).toBeCloseTo(to.x)
    expect(arrived.y).toBeCloseTo(to.y)
    expect(path.some((point) => point.roomId === 'reading-nook' || point.roomId === 'bedroom')).toBe(true)
  })

  it('changes direction from the current spot with no jump', () => {
    const from = spot(living, 0.2)
    const far = spot(living, 0.85)
    const speed = walkSpeed(living.rect.width)
    const outward = walkPath(from, far, placement.rooms)
    const mid = sampleWalk(outward, 400, speed, 1)
    expect(mid.walking).toBe(true)
    expect(mid.x).toBeGreaterThan(from.x)

    const backTo = spot(living, 0.15)
    const back = walkPath({ x: mid.x, y: mid.y, roomId: mid.roomId }, backTo, placement.rooms)
    const turned = sampleWalk(back, 0, speed, mid.facing)
    expect(turned.x).toBeCloseTo(mid.x)
    expect(turned.y).toBeCloseTo(mid.y)
    expect(turned.facing).toBe(-1)

    const later = sampleWalk(back, 180, speed, mid.facing)
    expect(later.x).toBeLessThan(mid.x)
    expect(Math.abs(later.x - mid.x)).toBeLessThan(living.rect.width * 0.25)
  })

  it('turns back from the doorway without walking on to the door first', () => {
    const from = spot(living, 0.36)
    const kitchenSpot = spot(kitchen, 0.55)
    const outward = walkPath(from, kitchenSpot, placement.rooms)
    const door = outward.find((point) => point.roomId === 'kitchen' && point.x <= kitchen.rect.x + 1)
    if (!door) {
      throw new Error('the path should reach the kitchen doorway')
    }
    const inTheGap = { x: door.x - 12, y: door.y, roomId: 'foyer' }
    const back = spot(living, 0.28)
    const turned = walkPath(inTheGap, back, placement.rooms)
    const next = turned[1]
    expect(next).toBeDefined()
    expect(next && next.x).toBeLessThan(inTheGap.x)
    expect(turned.some((point) => Math.abs(point.x - door.x) < 1 && point !== inTheGap)).toBe(false)
  })

  it('does not build a path through the ceiling when the house has no stairs', () => {
    const from = spot(living, 0.4)
    const upstairs = spot(room('bedroom'), 0.5)
    expect(walkPath(from, upstairs, placement.rooms, [])).toEqual([from])
  })
})

describe('stairs', () => {
  const living = room('living-room')
  const kitchen = room('kitchen')
  const bedroom = room('bedroom')
  const nook = room('reading-nook')
  const stairs = placedStairs()
  const flight = stairs[0]
  if (!flight) {
    throw new Error('the living room stairway is missing')
  }

  it('sets a 3-flight switchback in the central foyer and leaves the Living room floor open', () => {
    const foyer = room('foyer')
    expect(house.connectors).toHaveLength(1)
    expect(stairs).toHaveLength(1)
    expect(flight.lowerId).toBe('foyer')
    expect(flight.upperId).toBe('upper-hall')

    const hem = figureLayout(living.rect.height * doll.heightOfRoom).dress.hemWidth
    expect(flight.column.width).toBeGreaterThan(hem * 2)
    expect(flight.width).toBeGreaterThan(hem)
    expect(flight.climb.length).toBeGreaterThanOrEqual(5)
    expect(flight.climb.length).toBeLessThan(27)

    expect(flight.column.x).toBeCloseTo(foyer.rect.x)
    expect(flight.column.x + flight.column.width).toBeCloseTo(foyer.rect.x + foyer.rect.width)
    expect(flight.column.x).toBeGreaterThan(living.rect.x + living.rect.width - 2)
    expect(flight.column.x + flight.column.width).toBeLessThan(kitchen.rect.x + 2)
    expect(nook.room.locked).toBe(true)
  })

  it('reaches the Bedroom while the Reading Nook is still locked', () => {
    const from = spot(living, 0.36)
    const to = spot(bedroom, 0.62)
    const path = walkPath(from, to, placement.rooms, stairs)
    expect(nook.room.locked).toBe(true)
    expect(path.some((point) => point.roomId === 'reading-nook')).toBe(false)
    expect(path.some((point) => point.roomId === 'foyer' || point.roomId === 'upper-hall')).toBe(true)
    const arrived = sampleWalk(path, 30_000, walkSpeed(living.rect.width), 1)
    expect(arrived.roomId).toBe('bedroom')
    expect(arrived.x).toBeCloseTo(to.x)
  })

  it('walks to the stairs, climbs, and then walks to an upstairs spot', () => {
    const from = spot(living, 0.36)
    const to = spot(bedroom, 0.62)
    const path = walkPath(from, to, placement.rooms, stairs)
    expect(staysOnFloorsOrStairs(path, stairs)).toBe(true)
    expect(climbs(path, flight)).toBe(true)

    const speed = walkSpeed(living.rect.width)
    const started = sampleWalk(path, 0, speed, 1)
    expect(started.x).toBeCloseTo(from.x)
    expect(started.y).toBeCloseTo(from.y)
    expect(started.walking).toBe(true)

    const arrived = sampleWalk(path, 20_000, speed, 1)
    expect(arrived.walking).toBe(false)
    expect(arrived.roomId).toBe('bedroom')
    expect(arrived.x).toBeCloseTo(to.x)
    expect(arrived.y).toBeCloseTo(to.y)
  })

  it('walks to the stairs, descends, and then walks into the kitchen', () => {
    const from = spot(bedroom, 0.7)
    const to = spot(kitchen, 0.45)
    const path = walkPath(from, to, placement.rooms, stairs)
    expect(staysOnFloorsOrStairs(path, stairs)).toBe(true)
    expect(climbs(path, flight)).toBe(true)

    const arrived = sampleWalk(path, 20_000, walkSpeed(bedroom.rect.width), -1)
    expect(arrived.walking).toBe(false)
    expect(arrived.roomId).toBe('kitchen')
    expect(arrived.x).toBeCloseTo(to.x)
    expect(arrived.y).toBeCloseTo(to.y)
  })

  it('finishes to the nearer end of the stairs before taking a new spot', () => {
    const from = spot(living, 0.36)
    const upstairs = spot(bedroom, 0.7)
    const outward = walkPath(from, upstairs, placement.rooms, stairs)
    const speed = walkSpeed(living.rect.width)
    const low = sampleOnFlight(outward, speed, 0.28)
    const high = sampleOnFlight(outward, speed, 0.72)
    expect(low.y).toBeGreaterThan(high.y)

    const kitchenSpot = spot(kitchen, 0.4)
    const downFirst = walkPath({ x: low.x, y: low.y, roomId: low.roomId }, kitchenSpot, placement.rooms, stairs)
    expect(downFirst[0]).toMatchObject({ x: low.x, y: low.y })
    expect(reachesEndBeforeLeaving(downFirst, flight, 'lower')).toBe(true)
    expect(staysOnFloorsOrStairs(downFirst, stairs)).toBe(true)
    const downArrived = sampleWalk(downFirst, 20_000, speed, 1)
    expect(downArrived.roomId).toBe('kitchen')
    expect(downArrived.x).toBeCloseTo(kitchenSpot.x)

    const upFirst = walkPath({ x: high.x, y: high.y, roomId: high.roomId }, kitchenSpot, placement.rooms, stairs)
    expect(upFirst[0]).toMatchObject({ x: high.x, y: high.y })
    expect(reachesEndBeforeLeaving(upFirst, flight, 'upper')).toBe(true)
    expect(staysOnFloorsOrStairs(upFirst, stairs)).toBe(true)
    const upArrived = sampleWalk(upFirst, 20_000, speed, 1)
    expect(upArrived.roomId).toBe('kitchen')
    expect(upArrived.y).toBeCloseTo(kitchenSpot.y)
  })

  it('faces each flight centre line without flipping on each riser', () => {
    const from = spot(living, 0.36)
    const upstairs = spot(bedroom, 0.62)
    const speed = walkSpeed(living.rect.width)
    expect(facingFlipsOnAFlight(walkPath(from, upstairs, placement.rooms, stairs), flight, speed, 1, 'up')).toBe(false)
    expect(facingFlipsOnAFlight(walkPath(upstairs, from, placement.rooms, stairs), flight, speed, -1, 'down')).toBe(false)
    expect(landingTurnsOnce(walkPath(from, upstairs, placement.rooms, stairs), flight, speed, 1)).toBe(true)
  })
})

function placedStairs(): Stairway[] {
  const living = room('living-room')
  const width = figureLayout(living.rect.height * doll.heightOfRoom).dress.hemWidth * STAIR_WIDTH_OF_DOLL
  return stairwaysFor(placement.rooms, house.connectors, width)
}

function staysOnFloorsOrStairs(path: readonly WalkPoint[], stairs: readonly Stairway[]): boolean {
  for (let index = 1; index < path.length; index += 1) {
    const prev = path[index - 1]
    const next = path[index]
    if (!prev || !next) {
      return false
    }
    if (onOneFloor(prev, next) || onFlight(prev, next, stairs)) {
      continue
    }
    return false
  }
  return path.length > 1
}

function onOneFloor(prev: WalkPoint, next: WalkPoint): boolean {
  if (Math.abs(prev.y - next.y) > 1.5) {
    return false
  }
  const rooms = placement.rooms.filter((placed) => !placed.room.locked && Math.abs(roomFloorLine(placed.rect) - prev.y) <= 1.5)
  if (rooms.length === 0) {
    return false
  }
  const minX = Math.min(...rooms.map((placed) => placed.rect.x)) - 2
  const maxX = placement.house.width + 2
  return prev.x >= minX && prev.x <= maxX && next.x >= minX && next.x <= maxX
}

function onFlight(prev: WalkPoint, next: WalkPoint, stairs: readonly Stairway[]): boolean {
  return stairs.some((stair) => pointOnClimb(stair, prev) && pointOnClimb(stair, next))
}

function pointOnClimb(stair: Stairway, point: WalkPoint): boolean {
  for (let index = 1; index < stair.climb.length; index += 1) {
    const start = stair.climb[index - 1]
    const end = stair.climb[index]
    if (!start || !end) {
      continue
    }
    const dx = end.x - start.x
    const dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    if (length < 0.001) {
      continue
    }
    const along = ((point.x - start.x) * dx + (point.y - start.y) * dy) / (length * length)
    if (along < -0.02 || along > 1.02) {
      continue
    }
    const px = start.x + dx * Math.min(1, Math.max(0, along))
    const py = start.y + dy * Math.min(1, Math.max(0, along))
    if (Math.hypot(point.x - px, point.y - py) <= 1.5) {
      return true
    }
  }
  return false
}

function climbs(path: readonly WalkPoint[], stair: Stairway): boolean {
  const foot = stair.climb[0]
  const head = stair.climb[stair.climb.length - 1]
  if (!foot || !head) {
    return false
  }
  return path.some((point) => Math.hypot(point.x - foot.x, point.y - foot.y) < 1.5) &&
    path.some((point) => Math.hypot(point.x - head.x, point.y - head.y) < 1.5)
}

function sampleOnFlight(
  path: readonly WalkPoint[],
  speed: number,
  fraction: number,
): { x: number; y: number; roomId: string } {
  const flight = placedStairs()[0]
  if (!flight) {
    throw new Error('missing stairs')
  }
  const foot = flight.climb[0]
  const head = flight.climb[flight.climb.length - 1]
  if (!foot || !head) {
    throw new Error('missing stair ends')
  }
  const targetY = foot.y + (head.y - foot.y) * fraction
  let elapsed = 0
  let previous = sampleWalk(path, 0, speed, 1)
  for (let step = 0; step < 400; step += 1) {
    elapsed += 40
    const sample = sampleWalk(path, elapsed, speed, 1)
    const crossed = (previous.y - targetY) * (sample.y - targetY) <= 0 && Math.abs(previous.y - sample.y) > 0.5
    if (crossed && pointOnClimb(flight, sample)) {
      return sample
    }
    previous = sample
  }
  throw new Error(`no sample at ${fraction} of the flight`)
}

function facingFlipsOnAFlight(
  path: readonly WalkPoint[],
  stair: Stairway,
  speed: number,
  startFacing: 1 | -1,
  direction: 'up' | 'down',
): boolean {
  const flights = flightBands(stair)
  for (const band of flights) {
    const expected = direction === 'up' ? band.facing : band.facing === 1 ? -1 : 1
    const seen = new Set<number>()
    for (let time = 0; time <= 30_000; time += 20) {
      const sample = sampleWalk(path, time, speed, startFacing)
      if (!sample.walking) {
        if (time > 0) {
          break
        }
        continue
      }
      if (sample.y >= band.top + 8 && sample.y <= band.bottom - 8 && pointOnClimb(stair, sample)) {
        seen.add(sample.facing)
      }
    }
    if (seen.size !== 1) {
      return true
    }
    const only = [...seen][0]
    if (only !== expected) {
      return true
    }
  }
  return false
}

function landingTurnsOnce(
  path: readonly WalkPoint[],
  stair: Stairway,
  speed: number,
  startFacing: 1 | -1,
): boolean {
  const landings = landingYs(stair)
  for (const y of landings) {
    const facings: number[] = []
    for (let time = 0; time <= 30_000; time += 20) {
      const sample = sampleWalk(path, time, speed, startFacing)
      if (!sample.walking) {
        if (time > 0) {
          break
        }
        continue
      }
      if (Math.abs(sample.y - y) <= 2 && pointOnClimb(stair, sample)) {
        if (facings[facings.length - 1] !== sample.facing) {
          facings.push(sample.facing)
        }
      }
    }
    if (facings.length > 2) {
      return false
    }
  }
  return landings.length >= 2
}

function flightBands(stair: Stairway): { top: number; bottom: number; facing: 1 | -1 }[] {
  const bands: { top: number; bottom: number; facing: 1 | -1 }[] = []
  for (let index = 1; index < stair.climb.length; index += 1) {
    const start = stair.climb[index - 1]
    const end = stair.climb[index]
    if (!start || !end) {
      continue
    }
    if (Math.abs(end.y - start.y) < 8) {
      continue
    }
    bands.push({
      top: Math.min(start.y, end.y),
      bottom: Math.max(start.y, end.y),
      facing: end.x >= start.x ? 1 : -1,
    })
  }
  return bands
}

function landingYs(stair: Stairway): number[] {
  const ys = new Set<number>()
  for (let index = 1; index < stair.climb.length - 1; index += 1) {
    const point = stair.climb[index]
    if (point) {
      ys.add(point.y)
    }
  }
  return [...ys]
}

function reachesEndBeforeLeaving(path: readonly WalkPoint[], stair: Stairway, end: 'lower' | 'upper'): boolean {
  const landing = end === 'lower' ? stair.climb[0] : stair.climb[stair.climb.length - 1]
  if (!landing) {
    return false
  }
  let seenLanding = false
  for (const point of path) {
    if (Math.hypot(point.x - landing.x, point.y - landing.y) < 1.5) {
      seenLanding = true
      continue
    }
    if (!seenLanding && !pointOnClimb(stair, point)) {
      return false
    }
    if (seenLanding) {
      continue
    }
  }
  return seenLanding
}
