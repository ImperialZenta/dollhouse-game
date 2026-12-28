import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import roomsJson from '../data/rooms.json'
import { layoutHouse, parseHouse, placeHouse, roomFloorDepth, roomFloorLine } from '../house/layout'
import { parseDoll, placeDoll } from './doll'

const rooms = parseHouse(roomsJson).rooms

describe('doll.json', () => {
  it('stands one doll in the living room, about a third of the room, on the floor', () => {
    const doll = parseDoll(dollJson)
    expect(doll.id).toBe('player')
    expect(doll.roomId).toBe('living-room')
    expect(doll.heightOfRoom).toBeCloseTo(1 / 3, 2)

    const placement = placeHouse(layoutHouse(rooms))
    const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
    if (!living) {
      throw new Error('missing living room')
    }

    const { stand } = placeDoll(placement, dollJson)
    expect(stand.roomId).toBe('living-room')
    expect(stand.feetY).toBeCloseTo(roomFloorLine(living.rect))
    expect(stand.feetY).toBeCloseTo(living.rect.y + 989)
    expect(stand.floorY).toBe(stand.feetY)
    expect(stand.feetX).toBeGreaterThan(living.rect.x)
    expect(stand.feetX).toBeLessThan(living.rect.x + living.rect.width)
    expect(stand.height / stand.roomHeight).toBeCloseTo(1 / 3, 2)
    expect(stand.roomHeight).toBe(living.rect.height)
    expect(stand.height).toBe(392)
    expect(stand.roomHeight).toBe(1178)
  })

  it('uses the same floor line the room paints', () => {
    expect(roomFloorDepth(200)).toBe(96)
    expect(roomFloorDepth(80)).toBe(96)
    expect(roomFloorLine({ x: 10, y: 100, width: 50, height: 200 })).toBe(204)
  })

  it('rejects a doll that is not the doll.json shape', () => {
    expect(() => parseDoll([])).toThrow(/object/)
    expect(() => parseDoll({ id: 'player' })).toThrow(/roomId/)
    expect(() => parseDoll({ ...dollJson, heightOfRoom: 0.9 })).toThrow(/one third/)
    expect(() => parseDoll({ ...dollJson, colours: { ...dollJson.colours, dress: 'pink' } })).toThrow(/dress/)
  })

  it('names a missing room instead of standing nowhere', () => {
    const placement = placeHouse(layoutHouse(rooms))
    expect(() => placeDoll(placement, { ...dollJson, roomId: 'garden' })).toThrow(/garden/)
  })
})
