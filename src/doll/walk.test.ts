import { describe, expect, it } from 'vitest'
import roomsJson from '../data/rooms.json'
import {
  doorwaysFor,
  layoutHouse,
  parseRooms,
  placeHouse,
  roomBackDepth,
  roomFloorLine,
  roomSideWidth,
  type PlacedPixelRoom,
} from '../house/layout'
import { ROOM_CROSSING_MS, floorSpotAt, sampleWalk, walkPath, walkSpeed, type WalkPoint } from './walk'

const placement = placeHouse(layoutHouse(parseRooms(roomsJson)), 1280, 800)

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

    const kitchenSpot = floorSpotAt(placement.rooms, kitchen.rect.x + kitchen.rect.width / 2, kitchen.rect.y + kitchen.rect.height * 0.7, 'lower')
    expect(kitchenSpot).toEqual({
      x: kitchen.rect.x + kitchen.rect.width / 2,
      y: roomFloorLine(kitchen.rect),
      roomId: 'kitchen',
    })
  })

  it('treats the doorway opening as floor and the wall above it as a wall', () => {
    const [door] = doorwaysFor(placement.rooms)
    if (!door) {
      throw new Error('the living room and kitchen should share a doorway')
    }
    expect(doorwaysFor(placement.rooms)).toHaveLength(1)
    expect(door.leftId).toBe('living-room')
    expect(door.rightId).toBe('kitchen')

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
    const doorway = path.find((point) => point.x > living.rect.x + living.rect.width && point.x < kitchen.rect.x)
    expect(doorway).toBeDefined()

    const speed = walkSpeed(living.rect.width)
    const arrived = sampleWalk(path, 20_000, speed, 1)
    expect(arrived.walking).toBe(false)
    expect(arrived.roomId).toBe('kitchen')
    expect(arrived.x).toBeCloseTo(to.x)
    expect(arrived.y).toBeCloseTo(roomFloorLine(kitchen.rect))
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

  it('does not build a path through the ceiling to another level', () => {
    const from = spot(living, 0.4)
    const upstairs = spot(room('bedroom'), 0.5)
    expect(walkPath(from, upstairs, placement.rooms)).toEqual([from])
  })
})
