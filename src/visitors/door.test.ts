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

  it('sets the front door on the foyer back wall, with the threshold on the back-wall floor seam', () => {
    const foyer = placement.rooms.find((placed) => placed.room.id === 'foyer')
    if (!door || !living || !foyer) {
      throw new Error('the foyer should have a front door')
    }
    const floorY = roomFloorLine(foyer.rect)
    expect(door.roomId).toBe('foyer')
    expect(door.slab.x).toBe(foyer.rect.x + 302)
    expect(door.slab.x + door.slab.width).toBeLessThanOrEqual(foyer.rect.x + foyer.rect.width)
    expect(door.slab.width).toBe(256)
    expect(door.slab.height).toBe(495)
    expect(door.slab.y).toBe(foyer.rect.y + 398)
    expect(door.slab.y + 450).toBeCloseTo(foyer.rect.y + 848)
    expect(door.stand.y).toBeCloseTo(floorY)
    expect(door.stand.x).toBeGreaterThan(foyer.rect.x)
    expect(door.stand.x).toBeLessThan(foyer.rect.x + foyer.rect.width)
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

  it('keeps the Living room floor open, with the stairs in the central foyer', () => {
    const doll = parseDoll(dollJson)
    const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
    const foyer = placement.rooms.find((placed) => placed.room.id === 'foyer')
    const kitchen = placement.rooms.find((placed) => placed.room.id === 'kitchen')
    if (!door || !living || !foyer || !kitchen) {
      throw new Error('the foyer should have a front door')
    }
    const height = living.rect.height * doll.heightOfRoom
    const hem = figureLayout(height).dress.hemWidth
    const flight = stairwaysFor(placement.rooms, parseHouse(roomsJson).connectors, hem * STAIR_WIDTH_OF_DOLL)[0]
    if (!flight) {
      throw new Error('the foyer stairs should be placed')
    }
    expect(flight.column.x).toBeCloseTo(foyer.rect.x)
    expect(flight.lowerId).toBe('foyer')
    expect(flight.column.x).toBeGreaterThan(living.rect.x + living.rect.width - 2)
    expect(door.stand.x).toBeLessThan(foyer.rect.x + foyer.rect.width)
    const feetX = standClearOfStairs(door.stand.x, foyer.rect.x + foyer.rect.width, null, hem, hem)
    expect(feetX).toBe(door.stand.x)
  })

  it('steps the visitor past a stair column so her name is not on the stairs', () => {
    expect(standClearOfStairs(140, 800, null, 50, 70)).toBe(140)
    expect(standClearOfStairs(140, 800, 180, 50, 80)).toBe(180 + 40 + 8)
    expect(standClearOfStairs(140, 220, 180, 50, 80)).toBe(220 - 40 - 32)
  })
})
