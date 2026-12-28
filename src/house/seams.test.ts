import { describe, expect, it } from 'vitest'
import roomsJson from '../data/rooms.json'
import { layoutHouse, parseHouse, placeHouse, roomFloorLine, roomPaintedFloorLine } from './layout'
import { frontDoorFor } from '../visitors/door'
import {
  SEAM_FRONT_LIP,
  SEAM_PILLAR_CANVAS_HEIGHT,
  SEAM_PILLAR_CANVAS_WIDTH,
  SEAM_PILLAR_WIDTH,
  interiorSeams,
  roomFrontFloorEdge,
} from './seams'

const rooms = parseHouse(roomsJson).rooms

describe('interior seam pillars', () => {
  it('centers a 68 px post on each of the four interior seams, including the locked nook', () => {
    const placed = placeHouse(layoutHouse(rooms))
    const seams = interiorSeams(placed.rooms)
    expect(SEAM_PILLAR_WIDTH).toBe(68)
    expect(SEAM_PILLAR_CANVAS_WIDTH).toBe(100)
    expect(SEAM_PILLAR_CANVAS_HEIGHT).toBe(1070)
    expect(SEAM_FRONT_LIP).toBe(10)
    expect(seams.map((seam) => `${seam.leftId}-${seam.rightId}`)).toEqual([
      'living-room-foyer',
      'foyer-kitchen',
      'bedroom-upper-hall',
      'upper-hall-reading-nook',
    ])

    const foyer = placed.rooms.find((room) => room.room.id === 'foyer')
    const hall = placed.rooms.find((room) => room.room.id === 'upper-hall')
    expect(foyer && hall).toBeTruthy()
    if (!foyer || !hall) {
      return
    }
    expect(seams[0]?.x).toBe(foyer.rect.x)
    expect(seams[1]?.x).toBe(foyer.rect.x + foyer.rect.width)
    expect(seams[2]?.x).toBe(hall.rect.x)
    expect(seams[3]?.x).toBe(hall.rect.x + hall.rect.width)
    expect(placed.rooms.find((room) => room.room.id === 'reading-nook')?.room.locked).toBe(true)

    for (const seam of seams) {
      const left = placed.rooms.find((room) => room.room.id === seam.leftId)
      expect(left).toBeTruthy()
      if (!left) {
        return
      }
      expect(seam.top).toBe(left.rect.y)
      expect(seam.bottom).toBe(roomFrontFloorEdge(left.rect))
      expect(seam.bottom).toBe(roomPaintedFloorLine(left.rect) + SEAM_FRONT_LIP)
      expect(seam.floorY).toBe(roomFloorLine(left.rect))
      expect(seam.bottom).toBeLessThan(left.rect.y + left.rect.height)
      expect(seam.bottom - seam.top).toBe(SEAM_PILLAR_CANVAS_HEIGHT)
      expect(seam.bottom).toBeGreaterThan(seam.floorY)
    }
  })

  it('leaves a clear gap between the foyer front door and the living-room seam pillar', () => {
    const placed = placeHouse(layoutHouse(rooms))
    const door = frontDoorFor(placed.rooms)
    const seam = interiorSeams(placed.rooms)[0]
    expect(door).toBeTruthy()
    expect(seam).toBeTruthy()
    if (!door || !seam) {
      return
    }
    const pillarRight = seam.x + SEAM_PILLAR_WIDTH / 2
    expect(door.slab.x - pillarRight).toBeGreaterThanOrEqual(48)
    const foyer = placed.rooms.find((room) => room.room.id === 'foyer')
    expect(foyer).toBeTruthy()
    if (!foyer) {
      return
    }
    expect(door.slab.x - (foyer.rect.x + 224)).toBe(78)
  })
})
