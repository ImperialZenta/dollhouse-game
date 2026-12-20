import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import roomsJson from '../data/rooms.json'
import visitorsJson from '../data/visitors.json'
import { parseDoll } from '../doll/doll'
import { figureLayout } from '../doll/figure'
import { walkSpeed } from '../doll/walk'
import { layoutHouse, parseHouse, placeHouse, roomFloorLine, unlockOwnedRooms } from '../house/layout'
import { STAIR_WIDTH_OF_DOLL, stairwaysFor } from '../house/stairs'
import { frontDoorFor, standClearOfStairs } from './door'
import {
  LOOK_TURN_MS,
  beginVisit,
  doorPassage,
  feetOnStairs,
  likesTags,
  stepActivity,
  type VisitActivity,
  type VisitPiece,
  type VisitWorld,
} from './taste'
import { parseVisitors } from './visitors'

function houseWorld(pieces: readonly VisitPiece[]): { world: VisitWorld; doorX: number } {
  const house = parseHouse(roomsJson)
  const placement = placeHouse(layoutHouse(house.rooms))
  const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
  if (!living) {
    throw new Error('the living room is missing')
  }
  const height = living.rect.height * parseDoll(dollJson).heightOfRoom
  const stairs = stairwaysFor(placement.rooms, house.connectors, figureLayout(height).dress.hemWidth * STAIR_WIDTH_OF_DOLL)
  const door = frontDoorFor(placement.rooms)
  const flight = stairs.find((stair) => stair.lowerId === 'foyer')
  if (!door || !flight) {
    throw new Error('the front door or the stairs are missing')
  }
  const rules = parseVisitors(visitorsJson)
  const foyer = placement.rooms.find((placed) => placed.room.id === 'foyer')
  if (!foyer) {
    throw new Error('the foyer is missing')
  }
  const feetX = standClearOfStairs(door.stand.x, foyer.rect.x + foyer.rect.width, null, 40, 40)
  const world: VisitWorld = {
    rooms: placement.rooms,
    stairs,
    pieces,
    likes: ['books'],
    door: { x: feetX, y: door.stand.y, roomId: door.roomId },
    doorSlab: { x: door.slab.x, width: door.slab.width },
    bodyWidth: figureLayout(height).dress.hemWidth,
    livingRoomId: 'living-room',
    speed: walkSpeed(living.rect.width),
    useMs: rules.useMs,
    lookMs: rules.lookAroundMs,
    maxStops: rules.maxStops,
    goodbyeMs: rules.speech.speechMs,
    fadeMs: rules.fadeMs,
    enterAtMs: rules.doorbellMs,
    besideGap: 13,
  }
  return { world, doorX: feetX }
}

function piece(id: string, roomId: string, left: number, tags: string[]): VisitPiece {
  return { id, roomId, left, width: 32, tags }
}

function at(activity: VisitActivity, elapsed: number, world: VisitWorld): VisitActivity {
  return stepActivity(activity, elapsed, world)
}

describe('a visitor goes to the things she likes', () => {
  it('matches tastes to item tags and ignores a tag she does not like', () => {
    expect(likesTags(['books'], ['books'])).toBe(true)
    expect(likesTags(['books'], ['cozy', 'sittable'])).toBe(false)
    expect(likesTags(['cozy'], ['cozy', 'sittable'])).toBe(true)
  })

  it('walks into the Reading Nook when a liked piece is there', () => {
    const house = parseHouse(roomsJson)
    const openRooms = unlockOwnedRooms(house.rooms, ['reading-nook'])
    const placement = placeHouse(layoutHouse(openRooms))
    const built = houseWorld([])
    const nook = placement.rooms.find((placed) => placed.room.id === 'reading-nook')
    const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
    if (!nook || !living) {
      throw new Error('the Reading Nook is missing')
    }
    const height = living.rect.height * parseDoll(dollJson).heightOfRoom
    const stairs = stairwaysFor(placement.rooms, house.connectors, figureLayout(height).dress.hemWidth * STAIR_WIDTH_OF_DOLL)
    const shelf = piece('shelf', 'reading-nook', nook.rect.x + nook.rect.width * 0.55, ['books'])
    const world: VisitWorld = {
      ...built.world,
      rooms: placement.rooms,
      stairs,
      pieces: [shelf],
    }
    let visit = beginVisit(world.door, 0)
    visit = at(visit, world.enterAtMs, world)
    expect(visit.phase).toBe('walking')
    expect(visit.targetId).toBe('shelf')
    const ends = visit.walkEndsAtMs
    if (ends === null) {
      throw new Error('the walk into the Reading Nook has no end')
    }
    visit = at(visit, ends + 100, world)
    expect(visit.phase).toBe('using')
    expect(visit.feet.roomId).toBe('reading-nook')
  })

  it('walks upstairs to a bookshelf, uses it for about four seconds, and the path uses the stairs', () => {
    const built = houseWorld([])
    const bedroom = built.world.rooms.find((placed) => placed.room.id === 'bedroom')
    if (!bedroom) {
      throw new Error('the bedroom is missing')
    }
    const shelf = piece('shelf', 'bedroom', bedroom.rect.x + bedroom.rect.width * 0.62, ['books'])
    const world = { ...built.world, pieces: [shelf] }
    let visit = beginVisit(world.door, 0)

    visit = at(visit, 0, world)
    expect(visit.phase).toBe('door')
    visit = at(visit, world.enterAtMs - 1, world)
    expect(visit.phase).toBe('door')
    expect(visit.feet.x).toBeCloseTo(world.door.x, 0)

    visit = at(visit, world.enterAtMs, world)
    expect(visit.phase).toBe('walking')
    expect(visit.targetId).toBe('shelf')
    expect(visit.crossedStairs).toBe(true)
    expect(visit.feet.y).toBeCloseTo(world.door.y, 0)
    const ends = visit.walkEndsAtMs
    if (ends === null) {
      throw new Error('the walk to the bookshelf has no end')
    }

    let sawStairs = false
    for (let step = 1; step < 16; step += 1) {
      const sample = at(visit, world.enterAtMs + ((ends - world.enterAtMs) * step) / 16, world)
      if (feetOnStairs(sample.feet, world.stairs)) {
        sawStairs = true
      }
    }
    expect(sawStairs).toBe(true)

    visit = at(visit, ends + 100, world)
    expect(visit.phase).toBe('using')
    expect(visit.using).toBe(true)
    expect(visit.feet.roomId).toBe('bedroom')
    expect(visit.feet.y).toBeCloseTo(roomFloorLine(bedroom.rect), 0)
    expect(visit.feet.x < shelf.left || visit.feet.x > shelf.left + shelf.width).toBe(true)

    visit = at(visit, ends + world.useMs - 50, world)
    expect(visit.phase).toBe('using')
    expect(visit.targetId).toBe('shelf')

    visit = at(visit, ends + world.useMs + 50, world)
    expect(visit.phase).toBe('settled')
    expect(visit.using).toBe(false)
    expect(visit.usedIds).toEqual(['shelf'])
  })

  it('visits the nearest liked pieces and stops at three', () => {
    const built = houseWorld([])
    const living = built.world.rooms.find((placed) => placed.room.id === 'living-room')
    if (!living) {
      throw new Error('the living room is missing')
    }
    const spots = [0.42, 0.58, 0.74, 0.9]
    const pieces = spots.map((along, index) =>
      piece(`book-${index + 1}`, 'living-room', living.rect.x + living.rect.width * along, ['books']),
    )
    const world = { ...built.world, pieces }
    let visit = beginVisit(world.door, 0)
    const seen: string[] = []

    visit = at(visit, world.enterAtMs, world)
    for (let stop = 0; stop < 4; stop += 1) {
      const ends = visit.walkEndsAtMs
      if (visit.phase !== 'walking' || ends === null || !visit.targetId) {
        break
      }
      seen.push(visit.targetId)
      visit = at(visit, ends + 100, world)
      expect(visit.phase).toBe('using')
      visit = at(visit, ends + world.useMs + 20, world)
    }

    expect(seen).toEqual(['book-4', 'book-3', 'book-2'])
    expect(visit.usedIds).toEqual(['book-4', 'book-3', 'book-2'])
    expect(visit.phase).toBe('settled')
    expect(visit.usedIds).not.toContain('book-1')
  })

  it('wanders to the middle of the Living room and looks around when nothing matches', () => {
    const built = houseWorld([])
    const living = built.world.rooms.find((placed) => placed.room.id === 'living-room')
    const kitchen = built.world.rooms.find((placed) => placed.room.id === 'kitchen')
    if (!living || !kitchen) {
      throw new Error('the downstairs rooms are missing')
    }
    const stove = piece('stove', 'kitchen', kitchen.rect.x + kitchen.rect.width * 0.4, ['kitchen'])
    const world = { ...built.world, pieces: [stove] }
    let visit = beginVisit(world.door, 0)

    visit = at(visit, world.enterAtMs, world)
    expect(visit.phase).toBe('walking')
    expect(visit.targetId).toBeNull()
    expect(visit.crossedStairs).toBe(false)
    const ends = visit.walkEndsAtMs
    if (ends === null) {
      throw new Error('the wander has no end')
    }

    visit = at(visit, ends + 100, world)
    expect(visit.phase).toBe('looking')
    expect(visit.looking).toBe(true)
    expect(visit.using).toBe(false)
    expect(visit.feet.roomId).toBe('living-room')
    expect(visit.feet.x).toBeCloseTo(living.rect.x + living.rect.width / 2, 0)
    expect(visit.feet.y).toBeCloseTo(roomFloorLine(living.rect), 0)
    expect(visit.facing).toBe(1)

    visit = at(visit, ends + LOOK_TURN_MS + 20, world)
    expect(visit.phase).toBe('looking')
    expect(visit.facing).toBe(-1)

    visit = at(visit, ends + world.lookMs + 20, world)
    expect(visit.phase).toBe('settled')
    expect(visit.looking).toBe(false)
    expect(visit.usedIds).toEqual([])
  })

  it('heads for a moved piece, or a nearer one', () => {
    const built = houseWorld([])
    const living = built.world.rooms.find((placed) => placed.room.id === 'living-room')
    if (!living) {
      throw new Error('the living room is missing')
    }
    const far = piece('far', 'living-room', living.rect.x + living.rect.width * 0.18, ['books'])
    const near = piece('near', 'living-room', living.rect.x + living.rect.width * 0.82, ['books'])
    let world = { ...built.world, pieces: [far] }
    let visit = beginVisit(world.door, 0)
    visit = at(visit, world.enterAtMs, world)
    expect(visit.targetId).toBe('far')
    const oldAim = visit.aimX

    const moved = { ...far, left: far.left + 40 }
    world = { ...world, pieces: [moved] }
    visit = at(visit, world.enterAtMs + 80, world)
    expect(visit.targetId).toBe('far')
    expect(visit.phase).toBe('walking')
    expect(visit.aimX).not.toBe(oldAim)
    expect((visit.aimX ?? 0) > (oldAim ?? 0)).toBe(true)

    world = { ...world, pieces: [moved, near] }
    visit = at(visit, world.enterAtMs + 160, world)
    expect(visit.targetId).toBe('near')
    expect(visit.phase).toBe('walking')
  })

  it('goes to a liked piece that appears while she is looking around', () => {
    const built = houseWorld([])
    const living = built.world.rooms.find((placed) => placed.room.id === 'living-room')
    if (!living) {
      throw new Error('the living room is missing')
    }
    let world = { ...built.world, pieces: [] as VisitPiece[] }
    let visit = beginVisit(world.door, 0)
    visit = at(visit, world.enterAtMs, world)
    const ends = visit.walkEndsAtMs
    if (ends === null) {
      throw new Error('the wander has no end')
    }
    visit = at(visit, ends + 200, world)
    expect(visit.phase).toBe('looking')

    const shelf = piece('shelf', 'living-room', living.rect.x + living.rect.width * 0.7, ['books'])
    world = { ...world, pieces: [shelf] }
    visit = at(visit, ends + 400, world)
    expect(visit.phase).toBe('walking')
    expect(visit.targetId).toBe('shelf')
  })

  it('says goodbye, walks back to the front door, and fades out', () => {
    const built = houseWorld([])
    const bedroom = built.world.rooms.find((placed) => placed.room.id === 'bedroom')
    if (!bedroom) {
      throw new Error('the bedroom is missing')
    }
    const shelf = piece('shelf', 'bedroom', bedroom.rect.x + bedroom.rect.width * 0.62, ['books'])
    const world = { ...built.world, pieces: [shelf] }
    let visit = beginVisit(world.door, 0)
    visit = at(visit, world.enterAtMs, world)
    const ends = visit.walkEndsAtMs
    if (ends === null) {
      throw new Error('the walk to the bookshelf has no end')
    }

    visit = at(visit, ends + world.useMs + 40, world)
    expect(visit.phase).toBe('settled')
    expect(visit.usedIds).toEqual(['shelf'])

    visit = at(visit, ends + world.useMs + world.goodbyeMs - 20, world)
    expect(visit.phase).toBe('settled')

    visit = at(visit, ends + world.useMs + world.goodbyeMs + 30, world)
    expect(visit.phase).toBe('leaving')
    expect(visit.crossedStairs).toBe(true)
    const back = visit.walkEndsAtMs
    if (back === null) {
      throw new Error('the walk to the door has no end')
    }

    const pass = doorPassage(world.door.x, world.doorSlab, world.bodyWidth)
    expect(pass.meetX).toBeLessThan(world.door.x)
    expect(pass.throughX).toBeLessThan(world.doorSlab.x)

    visit = at(visit, back + 30, world)
    expect(visit.phase).toBe('fading')
    expect(visit.feet.roomId).toBe(world.door.roomId)
    expect(visit.feet.x).toBeLessThan(world.door.x)
    expect(visit.feet.x).toBeLessThanOrEqual(pass.meetX + 2)
    expect(visit.feet.x).toBeGreaterThan(pass.throughX)
    expect(visit.fade).toBeGreaterThan(0)
    expect(visit.fade).toBeLessThan(1)

    const mid = at(visit, back + world.fadeMs / 2, world)
    expect(mid.phase).toBe('fading')
    expect(mid.fade).toBeGreaterThan(0.4)
    expect(mid.fade).toBeLessThan(0.6)
    expect(Math.abs(mid.feet.x - (world.doorSlab.x + world.doorSlab.width / 2))).toBeLessThan(world.bodyWidth)

    visit = at(visit, back + world.fadeMs + 20, world)
    expect(visit.phase).toBe('gone')
    expect(visit.leftAtMs).toBe(back + world.fadeMs)
    expect(visit.fade).toBe(1)
    expect(Math.abs(visit.feet.x - pass.throughX)).toBeLessThan(2)
    expect(visit.feet.x).toBeLessThan(world.doorSlab.x)
  })

  it('leaves from the Living room when nothing matches, without skipping goodbye', () => {
    const built = houseWorld([])
    const world = { ...built.world, pieces: [] as VisitPiece[] }
    let visit = beginVisit(world.door, 0)
    visit = at(visit, world.enterAtMs, world)
    const ends = visit.walkEndsAtMs
    if (ends === null) {
      throw new Error('the wander has no end')
    }

    visit = at(visit, ends + world.lookMs + world.goodbyeMs + world.fadeMs + 50_000, world)
    expect(visit.phase).toBe('gone')
    const leftAt = visit.leftAtMs
    if (leftAt === null) {
      throw new Error('she left without a time')
    }
    expect(leftAt).toBeGreaterThan(ends + world.lookMs + world.goodbyeMs)
    const pass = doorPassage(world.door.x, world.doorSlab, world.bodyWidth)
    expect(Math.abs(visit.feet.x - pass.throughX)).toBeLessThan(2)
    expect(visit.feet.x).toBeLessThan(world.doorSlab.x)
  })
})
