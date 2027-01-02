import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import roomsJson from '../data/rooms.json'
import stairsJson from '../data/stairs.json'
import { parseDoll } from '../doll/doll'
import { figureLayout } from '../doll/figure'
import { sampleWalk, walkPath, walkSpeed } from '../doll/walk'
import { frontDoorFor } from '../visitors/door'
import { doorwaysFor, layoutHouse, parseHouse, placeHouse, roomFloorLine } from './layout'
import {
  DEFAULT_RUNNER_COLOUR,
  STAIR_LANDING1_ALONG,
  STAIR_LANDING2_ALONG,
  STAIR_START_ALONG,
  STAIR_WIDTH_OF_DOLL,
  distanceToClimb,
  parseStairLook,
  rectsOverlap,
  stairSolids,
  stairwaysFor,
} from './stairs'

const house = parseHouse(roomsJson)
const placement = placeHouse(layoutHouse(house.rooms))
const doll = parseDoll(dollJson)
const living = placement.rooms.find((placed) => placed.room.id === 'living-room')
const foyer = placement.rooms.find((placed) => placed.room.id === 'foyer')
const bedroom = placement.rooms.find((placed) => placed.room.id === 'bedroom')

function stairs() {
  if (!living) {
    throw new Error('the living room is missing')
  }
  const width = figureLayout(living.rect.height * doll.heightOfRoom).dress.hemWidth * STAIR_WIDTH_OF_DOLL
  return stairwaysFor(placement.rooms, house.connectors, width)
}

describe('foyer staircase look', () => {
  it('keeps the 3-flight switchback and 2 mid-landings', () => {
    const flight = stairs()[0]
    if (!flight || !foyer) {
      throw new Error('the foyer stairs are missing')
    }
    expect(flight.climb.length).toBeGreaterThanOrEqual(5)
    expect(flight.climb.length).toBeLessThan(27)
    expect(flight.climb[0]?.y).toBe(roomFloorLine(foyer.rect))
    expect(flight.climb[0]?.x).toBeGreaterThan(foyer.rect.x + STAIR_START_ALONG)
    const landingYs = new Set(
      flight.climb.filter((_point, index) => index > 0 && index < flight.climb.length - 1).map((entry) => entry.y),
    )
    expect(landingYs.size).toBeGreaterThanOrEqual(2)
    expect(walksOutAndBack(flight.climb)).toBe(false)
  })

  it('keeps flights and mid-landings clear of the interior doorways and the front door', () => {
    const flight = stairs()[0]
    const door = frontDoorFor(placement.rooms)
    if (!flight || !door || !foyer) {
      throw new Error('the foyer stairs or the front door are missing')
    }
    expect(STAIR_LANDING2_ALONG).toBeGreaterThan(door.slab.x + door.slab.width - foyer.rect.x)
    expect(STAIR_LANDING1_ALONG + 150).toBeLessThan(foyer.rect.width - 96)
    const solids = stairSolids(flight)
    expect(solids.length).toBeGreaterThanOrEqual(5)
    for (const solid of solids) {
      expect(rectsOverlap(solid, door.slab)).toBe(false)
      for (const doorway of doorwaysFor(placement.rooms)) {
        expect(rectsOverlap(solid, doorway.opening)).toBe(false)
      }
    }
  })

  it('defaults the runner to soft sage green and reads a swapped colour', () => {
    const look = parseStairLook(stairsJson)
    expect(look.runnerColour).toBe(DEFAULT_RUNNER_COLOUR)
    expect(look.runnerArt).toBe('stairs-runner')
    expect(parseStairLook({ runnerColour: '#c45c78', runnerArt: 'stairs-runner' }).runnerColour).toBe('#c45c78')
  })

  it('starts and ends the climb on the DH-054 floor line', () => {
    const flight = stairs()[0]
    const hall = placement.rooms.find((placed) => placed.room.id === 'upper-hall')
    if (!flight || !foyer || !hall) {
      throw new Error('the foyer stairs or the upper hall are missing')
    }
    expect(roomFloorLine(foyer.rect) - foyer.rect.y).toBe(989)
    expect(roomFloorLine(hall.rect) - hall.rect.y).toBe(989)
    expect(flight.climb[0]?.y).toBe(roomFloorLine(foyer.rect))
    expect(flight.climb[flight.climb.length - 1]?.y).toBe(roomFloorLine(hall.rect))
    expect(flight.column.y).toBe(roomFloorLine(hall.rect))
    expect(flight.column.y + flight.column.height).toBe(roomFloorLine(foyer.rect))
  })

  it('keeps the doll on the stair centre line while she climbs and descends', () => {
    if (!living || !bedroom || !foyer) {
      throw new Error('the house rooms are missing')
    }
    const flight = stairs()[0]
    if (!flight) {
      throw new Error('the foyer stairs are missing')
    }
    const from = {
      x: living.rect.x + living.rect.width * 0.36,
      y: roomFloorLine(living.rect),
      roomId: 'living-room',
    }
    const up = {
      x: bedroom.rect.x + bedroom.rect.width * 0.62,
      y: roomFloorLine(bedroom.rect),
      roomId: 'bedroom',
    }
    const speed = walkSpeed(living.rect.width)
    const climbPath = walkPath(from, up, placement.rooms, [flight])
    const downPath = walkPath(up, from, placement.rooms, [flight])
    expect(onTreads(climbPath, flight, speed)).toBe(true)
    expect(onTreads(downPath, flight, speed)).toBe(true)
  })
})

function onTreads(
  path: ReturnType<typeof walkPath>,
  flight: NonNullable<ReturnType<typeof stairs>[0]>,
  speed: number,
): boolean {
  let sawStair = false
  for (let time = 0; time <= 30_000; time += 40) {
    const sample = sampleWalk(path, time, speed, 1)
    const top = flight.column.y
    const bottom = flight.column.y + flight.column.height
    const onFlight = sample.y < bottom - 4 && sample.y > top + 4
    if (!onFlight) {
      if (sawStair && !sample.walking) {
        break
      }
      continue
    }
    sawStair = true
    if (distanceToClimb(flight.climb, sample.x, sample.y) > 4) {
      return false
    }
  }
  return sawStair
}

function walksOutAndBack(climb: readonly { x: number; y: number }[]): boolean {
  for (let index = 2; index < climb.length; index += 1) {
    const a = climb[index - 2]
    const b = climb[index - 1]
    const c = climb[index]
    if (!a || !b || !c) {
      continue
    }
    if (Math.abs(a.y - b.y) > 1 || Math.abs(b.y - c.y) > 1) {
      continue
    }
    if ((b.x - a.x) * (c.x - b.x) < 0) {
      return true
    }
  }
  return false
}
