import { describe, expect, it } from 'vitest'
import roomsJson from '../data/rooms.json'
import {
  artPixels,
  colourToNumber,
  doorwaysFor,
  doorwayAboveFloor,
  furniturePixelSize,
  layoutHouse,
  parseHouse,
  parseRooms,
  placeHouse,
  roomBackDepth,
  roomFloorDepth,
  roomFloorLine,
  roomPaintedFloorDepth,
  roomPaintedFloorLine,
  roomPixelHeight,
  ROOM_BACK_BASEBOARD_Y,
  roomSideWidth,
  unlockOwnedRooms,
  type RoomRecord,
} from './layout'
import { houseFitZoom } from './zoom'

const rooms = parseHouse(roomsJson).rooms

function placed(id: string) {
  const found = layoutHouse(rooms).rooms.find((entry) => entry.room.id === id)
  if (!found) {
    throw new Error(`missing room ${id}`)
  }
  return found
}

describe('rooms.json layout', () => {
  it('stacks two levels: bedroom and the locked nook above living room and kitchen', () => {
    expect(rooms.map((room) => room.id)).toEqual([
      'living-room',
      'foyer',
      'kitchen',
      'bedroom',
      'upper-hall',
      'reading-nook',
    ])

    const living = placed('living-room')
    const foyer = placed('foyer')
    const kitchen = placed('kitchen')
    const bedroom = placed('bedroom')
    const hall = placed('upper-hall')
    const nook = placed('reading-nook')

    expect(living.room.level).toBe('lower')
    expect(foyer.room.level).toBe('lower')
    expect(kitchen.room.level).toBe('lower')
    expect(bedroom.room.level).toBe('upper')
    expect(hall.room.level).toBe('upper')
    expect(nook.room.level).toBe('upper')
    expect(nook.room.locked).toBe(true)
    expect(living.room.locked).toBe(false)
    expect(foyer.room.locked).toBe(false)
    expect(hall.room.locked).toBe(false)

    expect(foyer.rect.x).toBeGreaterThan(living.rect.x)
    expect(kitchen.rect.x).toBeGreaterThan(foyer.rect.x)
    expect(living.rect.y).toBeCloseTo(kitchen.rect.y)
    expect(hall.rect.x).toBeGreaterThan(bedroom.rect.x)
    expect(nook.rect.x).toBeGreaterThan(hall.rect.x)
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

  it('places the house at 256 pixels per unit, with art-standard room canvases', () => {
    const placedHouse = placeHouse(layoutHouse(rooms))
    const living = placedHouse.rooms.find((entry) => entry.room.id === 'living-room')
    const foyer = placedHouse.rooms.find((entry) => entry.room.id === 'foyer')
    const kitchen = placedHouse.rooms.find((entry) => entry.room.id === 'kitchen')
    const chair = furniturePixelSize(1, 1.3)

    expect(placedHouse.rooms).toHaveLength(6)
    expect(placedHouse.house.width).toBe(6170)
    expect(living?.rect.x).toBe(256)
    expect(living?.rect.width).toBe(2560)
    expect(living?.rect.height).toBe(1178)
    expect(foyer?.rect.x).toBe(2816)
    expect(foyer?.rect.width).toBe(1434)
    expect(kitchen?.rect.x).toBe(4250)
    expect(kitchen?.rect.width).toBe(1664)
    expect(kitchen?.rect.height).toBe(1178)
    expect(chair).toEqual({ width: 256, height: 333 })
    expect(artPixels(10)).toBe(2560)
    expect(roomPixelHeight(4.6)).toBe(1178)
    expect(roomPaintedFloorDepth(1178)).toBe(118)
    expect(roomFloorDepth(1178)).toBe(189)
    expect(roomBackDepth(1178)).toBe(165)
    expect(roomSideWidth(2560)).toBe(154)
    expect(roomSideWidth(1664)).toBe(100)
    expect(doorwayAboveFloor(1178)).toBe(495)
  })

  it('stands furniture and the doll about 1/3 back from the front floor edge', () => {
    const placedHouse = placeHouse(layoutHouse(rooms))
    const living = placedHouse.rooms.find((entry) => entry.room.id === 'living-room')
    expect(living).toBeTruthy()
    if (!living) {
      return
    }

    const front = roomPaintedFloorLine(living.rect)
    const back = living.rect.y + ROOM_BACK_BASEBOARD_Y
    const stand = roomFloorLine(living.rect)
    expect(front - living.rect.y).toBe(1060)
    expect(stand - living.rect.y).toBe(989)
    expect(stand).toBeLessThan(front)
    expect(stand).toBeGreaterThan(back)
    expect((front - stand) / (front - back)).toBeCloseTo(1 / 3, 2)

    for (const placed of placedHouse.rooms) {
      const roomFront = roomPaintedFloorLine(placed.rect)
      const roomBack = placed.rect.y + Math.round(placed.rect.height * (ROOM_BACK_BASEBOARD_Y / 1178))
      const roomStand = roomFloorLine(placed.rect)
      expect(roomStand - placed.rect.y).toBe(989)
      expect((roomFront - roomStand) / (roomFront - roomBack)).toBeCloseTo(1 / 3, 2)
    }
  })

  it('lets the camera fit the house so part of it still runs off a landscape tablet', () => {
    const viewWidth = 1280
    const viewHeight = 800
    const placedHouse = placeHouse(layoutHouse(rooms))
    const zoom = houseFitZoom(viewWidth, viewHeight, placedHouse.house.width, placedHouse.house.height)

    expect(placedHouse.house.width).toBeGreaterThan(viewWidth)
    expect(placedHouse.house.width * zoom).toBeGreaterThan(viewWidth)
    expect(placedHouse.house.height * zoom).toBeGreaterThan(viewHeight * 0.9)
  })

  it('rejects a room list that is not the rooms.json shape', () => {
    expect(() => parseRooms({ rooms: [] })).toThrow(/list of rooms/)
    expect(() => parseRooms([{ id: 'hall' }])).toThrow(/name/)
  })

  it('opens the Reading Nook doorway only after it is bought', () => {
    const locked = placeHouse(layoutHouse(rooms))
    const openRooms = unlockOwnedRooms(rooms, ['reading-nook'])
    expect(openRooms.find((room) => room.id === 'reading-nook')?.locked).toBe(false)
    expect(openRooms.find((room) => room.id === 'bedroom')?.locked).toBe(false)
    expect(rooms.find((room) => room.id === 'reading-nook')?.locked).toBe(true)

    const open = placeHouse(layoutHouse(openRooms))
    const before = doorwaysFor(locked.rooms).map((door) => `${door.leftId}-${door.rightId}`)
    const after = doorwaysFor(open.rooms).map((door) => `${door.leftId}-${door.rightId}`)
    expect(before).toEqual(['bedroom-upper-hall', 'living-room-foyer', 'foyer-kitchen'])
    expect(after).toEqual(['bedroom-upper-hall', 'upper-hall-reading-nook', 'living-room-foyer', 'foyer-kitchen'])
  })

  it('reads the stair connector and rejects one into a locked room', () => {
    expect(parseHouse(roomsJson).connectors).toEqual([
      { id: 'living-room-stairs', lower: 'foyer', upper: 'upper-hall', along: 0.5 },
    ])

    const locked = {
      rooms: parseHouse(roomsJson).rooms,
      connectors: [{ id: 'nook-stairs', kind: 'stairs', lower: 'kitchen', upper: 'reading-nook', along: 0.5 }],
    }
    expect(() => parseHouse(locked)).toThrow(/locked room/)
  })
})
