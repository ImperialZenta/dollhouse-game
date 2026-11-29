import { describe, expect, it } from 'vitest'
import roomsJson from '../data/rooms.json'
import { colourToNumber, layoutHouse, parseRooms, placeHouse, type RoomRecord } from './layout'

const rooms = parseRooms(roomsJson)

function placed(id: string) {
  const found = layoutHouse(rooms).rooms.find((entry) => entry.room.id === id)
  if (!found) {
    throw new Error(`missing room ${id}`)
  }
  return found
}

describe('rooms.json layout', () => {
  it('stacks two levels: bedroom and the locked nook above living room and kitchen', () => {
    expect(rooms.map((room) => room.id)).toEqual(['living-room', 'kitchen', 'bedroom', 'reading-nook'])

    const living = placed('living-room')
    const kitchen = placed('kitchen')
    const bedroom = placed('bedroom')
    const nook = placed('reading-nook')

    expect(living.room.level).toBe('lower')
    expect(kitchen.room.level).toBe('lower')
    expect(bedroom.room.level).toBe('upper')
    expect(nook.room.level).toBe('upper')
    expect(nook.room.locked).toBe(true)
    expect(living.room.locked).toBe(false)

    expect(kitchen.rect.x).toBeGreaterThan(living.rect.x)
    expect(living.rect.y).toBeCloseTo(kitchen.rect.y)
    expect(nook.rect.x).toBeGreaterThan(bedroom.rect.x)
    expect(bedroom.rect.y).toBeCloseTo(nook.rect.y)
    expect(bedroom.rect.y).toBeLessThan(living.rect.y)
    expect(nook.room.name).toBe('Reading Nook')
    expect(colourToNumber(living.room.colour)).toBe(0xf0c36a)
  })

  it('shows a name and colour change from the room data', () => {
    const edited: RoomRecord[] = rooms.map((room) =>
      room.id === 'kitchen' ? { ...room, name: 'Pantry', colour: '#112233' } : room,
    )
    const kitchen = layoutHouse(edited).rooms.find((entry) => entry.room.id === 'kitchen')

    expect(kitchen?.room.name).toBe('Pantry')
    expect(kitchen?.room.colour).toBe('#112233')
  })

  it('places a house wider than the screen so there is somewhere to scroll', () => {
    const viewWidth = 1280
    const viewHeight = 800
    const placedHouse = placeHouse(layoutHouse(rooms), viewWidth, viewHeight)

    expect(placedHouse.house.width).toBeGreaterThan(viewWidth)
    expect(placedHouse.rooms).toHaveLength(4)
  })

  it('rejects a room list that is not the rooms.json shape', () => {
    expect(() => parseRooms({ rooms: [] })).toThrow(/list of rooms/)
    expect(() => parseRooms([{ id: 'hall' }])).toThrow(/name/)
  })
})
