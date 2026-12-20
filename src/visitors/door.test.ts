import { describe, expect, it } from 'vitest'
import roomsJson from '../data/rooms.json'
import dollJson from '../data/doll.json'
import { parseDoll } from '../doll/doll'
import { figureLayout } from '../doll/figure'
import { layoutHouse, parseHouse, placeHouse, roomFloorLine, type PlacedPixelRoom } from '../house/layout'
import { STAIR_WIDTH_OF_DOLL, stairwaysFor } from '../house/stairs'
import { frontDoorFor, standClearOfStairs } from './door'

describe('front door', () => {
  const placement = placeHouse(layoutHouse(parseHouse(roomsJson).rooms))
  const door = frontDoorFor(placement.rooms)
  const living = placement.rooms.find((placed) => placed.room.id === 'living-room')

  it('sets the front door into the outer left side wall, with its bottom on the lower floor line', () => {
    if (!door || !living) {
      throw new Error('the living room should have a front door')
    }
    const floorY = roomFloorLine(living.rect)
    expect(door.roomId).toBe('living-room')
    expect(door.slab.x).toBeGreaterThanOrEqual(0)
    expect(door.slab.x + door.slab.width).toBeLessThanOrEqual(living.rect.x)
    expect(door.slab.y + door.slab.height).toBeCloseTo(floorY)
    expect(door.stand.y).toBeCloseTo(floorY)
    expect(door.stand.x).toBeGreaterThan(living.rect.x)
    expect(door.stand.x).toBeLessThan(living.rect.x + living.rect.width)
    expect(door.bell.y).toBeGreaterThan(door.slab.y)
    expect(door.bell.y).toBeLessThan(door.slab.y + door.bell.radius)
    expect(door.bell.x).toBeCloseTo(door.slab.x + door.slab.width / 2)
    expect(door.bell.radius).toBeGreaterThanOrEqual(128)
  })

  it('has no front door when every downstairs room is locked', () => {
    const locked: PlacedPixelRoom = {
      room: {
        id: 'cellar',
        name: 'Cellar',
        level: 'lower',
        size: { width: 4, height: 3 },
        colour: '#aaaaaa',
        locked: true,
      },
      rect: { x: 0, y: 0, width: 200, height: 160 },
    }
    expect(frontDoorFor([locked])).toBeNull()
  })

  it('keeps the Living room floor open, with the stairs in the outer right wall', () => {
    const doll = parseDoll(dollJson)
    const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
    const kitchen = placement.rooms.find((placed) => placed.room.id === 'kitchen')
    if (!door || !living || !kitchen) {
      throw new Error('the living room should have a front door')
    }
    const height = living.rect.height * doll.heightOfRoom
    const hem = figureLayout(height).dress.hemWidth
    const flight = stairwaysFor(placement.rooms, parseHouse(roomsJson).connectors, hem * STAIR_WIDTH_OF_DOLL)[0]
    if (!flight) {
      throw new Error('the right-wall stairs should be placed')
    }
    expect(flight.column.x).toBeGreaterThanOrEqual(kitchen.rect.x + kitchen.rect.width)
    expect(flight.lowerId).toBe('kitchen')
    expect(door.stand.x).toBeLessThan(living.rect.x + living.rect.width)
    const feetX = standClearOfStairs(door.stand.x, living.rect.x + living.rect.width, null, hem, hem)
    expect(feetX).toBe(door.stand.x)
  })

  it('steps the visitor past a stair column so her name is not on the stairs', () => {
    expect(standClearOfStairs(140, 800, null, 50, 70)).toBe(140)
    expect(standClearOfStairs(140, 800, 180, 50, 80)).toBe(180 + 40 + 8)
    expect(standClearOfStairs(140, 220, 180, 50, 80)).toBe(220 - 40 - 32)
  })
})
