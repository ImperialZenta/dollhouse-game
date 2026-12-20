import { describe, expect, it } from 'vitest'
import roomsJson from '../data/rooms.json'
import { layoutHouse, parseHouse, placeHouse } from './layout'
import { frontDoorFor } from '../visitors/door'
import {
  SEAM_PILLAR_CANVAS_HEIGHT,
  SEAM_PILLAR_CANVAS_WIDTH,
  SEAM_PILLAR_WIDTH,
  interiorSeams,
} from './seams'

const rooms = parseHouse(roomsJson).rooms

describe('interior seam pillars', () => {
  it('centers a 68 px post on each of the four interior seams, including the locked nook', () => {
    const placed = placeHouse(layoutHouse(rooms))
    const seams = interiorSeams(placed.rooms)
    expect(SEAM_PILLAR_WIDTH).toBe(68)
    expect(SEAM_PILLAR_CANVAS_WIDTH).toBe(100)
    expect(SEAM_PILLAR_CANVAS_HEIGHT).toBe(1178)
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
  })
})
