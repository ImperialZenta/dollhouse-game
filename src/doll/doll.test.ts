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

    for (const view of [
      { width: 1280, height: 800 },
      { width: 1920, height: 1080 },
    ]) {
      const placement = placeHouse(layoutHouse(rooms), view.width, view.height)
      const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
      if (!living) {
        throw new Error('missing living room')
      }

      const { stand } = placeDoll(placement, dollJson)
      expect(stand.roomId).toBe('living-room')
      expect(stand.feetY).toBeCloseTo(roomFloorLine(living.rect))
      expect(stand.floorY).toBe(stand.feetY)
      expect(stand.feetX).toBeGreaterThan(living.rect.x)
      expect(stand.feetX).toBeLessThan(living.rect.x + living.rect.width)
      expect(stand.height / stand.roomHeight).toBeCloseTo(1 / 3, 2)
      expect(stand.roomHeight).toBe(living.rect.height)
    }
  })

  it('uses the same floor line the room paints', () => {
    expect(roomFloorDepth(200)).toBe(20)
    expect(roomFloorDepth(80)).toBe(12)
    expect(roomFloorLine({ x: 10, y: 100, width: 50, height: 200 })).toBe(280)
  })

  it('rejects a doll that is not the doll.json shape', () => {
    expect(() => parseDoll([])).toThrow(/object/)
    expect(() => parseDoll({ id: 'player' })).toThrow(/roomId/)
    expect(() => parseDoll({ ...dollJson, heightOfRoom: 0.9 })).toThrow(/one third/)
    expect(() => parseDoll({ ...dollJson, colours: { ...dollJson.colours, dress: 'pink' } })).toThrow(/dress/)
  })

  it('names a missing room instead of standing nowhere', () => {
    const placement = placeHouse(layoutHouse(rooms), 1280, 800)
    expect(() => placeDoll(placement, { ...dollJson, roomId: 'garden' })).toThrow(/garden/)
  })
})
