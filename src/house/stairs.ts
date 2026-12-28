/**
 * The one stair flight, placed from a connector in rooms.json.
 * The central foyer holds a side-view 3-flight switchback, so the doll can
 * reach the Bedroom while the Reading Nook is still locked.
 */
import { roomFloorLine, type PixelRect, type PlacedPixelRoom, type StairConnector } from './layout'

/** The flight's width divided by the doll's widest part (her hem). */
export const STAIR_WIDTH_OF_DOLL = 1.18

/** Three flights of nine risers. */
export const STAIR_RISERS = 27

export const STAIR_FLIGHTS = 3
export const STAIR_RISERS_PER_FLIGHT = 9
export const STAIR_RISE_PX = 47
export const STAIR_TREAD_PX = 43
export const STAIR_FLIGHT_RISE_PX = 423

/** Rails and newels painted above the upper floor line. The shaft itself stays 1268 px. */
export const STAIR_RAIL_OVERHANG = 140

export const STAIR_CANVAS_WIDTH = 1434
export const STAIR_CANVAS_HEIGHT = 1408

/** Foyer-local x of the climb. Kept right of the front door and inset from both interior doorways. */
export const STAIR_START_ALONG = 610
export const STAIR_LANDING1_ALONG = 1110
export const STAIR_LANDING2_ALONG = 730
export const STAIR_ARRIVE_ALONG = 1110
export const STAIR_LANDING_SPAN = 150
export const STAIR_STRINGER_PX = 28
export const STAIR_RAIL_PX = 78

/** Soft sage green. The runner layer tints this greyscale weave. */
export const DEFAULT_RUNNER_COLOUR = '#8fa88a'

export interface StairPoint {
  x: number
  y: number
}

export interface Stairway {
  id: string
  lowerId: string
  upperId: string
  width: number
  /** The shaft from the upper floor line down to the lower floor line. */
  column: PixelRect
  /** Foot on the lower floor, then each riser and tread, ending on the upper floor. */
  climb: StairPoint[]
}

export interface StairLook {
  runnerColour: string
  runnerArt: string
}

export function stairwaysFor(
  rooms: readonly PlacedPixelRoom[],
  connectors: readonly StairConnector[],
  stairWidthPx: number,
): Stairway[] {
  return connectors.map((connector) => placeStair(rooms, connector, stairWidthPx))
}

function roomById(rooms: readonly PlacedPixelRoom[], id: string): PlacedPixelRoom | undefined {
  return rooms.find((placed) => placed.room.id === id)
}

function placeStair(rooms: readonly PlacedPixelRoom[], connector: StairConnector, stairWidthPx: number): Stairway {
  const lower = roomById(rooms, connector.lower)
  const upper = roomById(rooms, connector.upper)
  if (!lower || !upper) {
    throw new Error(`Stairs need rooms ${connector.lower} and ${connector.upper}`)
  }

  const lowerY = roomFloorLine(lower.rect)
  const upperY = roomFloorLine(upper.rect)
  const left = lower.rect.x
  const width = Math.max(lower.rect.width, stairWidthPx)
  const climb = switchbackClimb(left, width, lowerY, upperY)

  return {
    id: connector.id,
    lowerId: lower.room.id,
    upperId: upper.room.id,
    width,
    column: {
      x: left,
      y: Math.min(upperY, lowerY),
      width,
      height: Math.abs(lowerY - upperY),
    },
    climb,
  }
}

/**
 * 27 risers: up-right, landing, up-left, landing, up-right.
 * Flight 1 starts just right of the foyer front door.
 * Landing 2 stays right of that door. Both landings stay inset from the interior doorways.
 */
function switchbackClimb(left: number, _width: number, lowerY: number, upperY: number): StairPoint[] {
  const startX = left + STAIR_START_ALONG
  const landing1X = left + STAIR_LANDING1_ALONG
  const landing2X = left + STAIR_LANDING2_ALONG
  const arriveX = left + STAIR_ARRIVE_ALONG
  const landing1Y = lowerY - STAIR_FLIGHT_RISE_PX
  const landing2Y = landing1Y - STAIR_FLIGHT_RISE_PX
  const climb: StairPoint[] = [{ x: startX, y: lowerY }]

  addFlight(climb, startX, landing1X, lowerY, landing1Y)
  addLanding(climb, landing1X, landing1X + STAIR_LANDING_SPAN * 0.35, landing1Y)

  addFlight(climb, landing1X, landing2X, landing1Y, landing2Y)
  addLanding(climb, landing2X, landing2X - STAIR_LANDING_SPAN * 0.35, landing2Y)

  addFlight(climb, landing2X, arriveX, landing2Y, upperY)
  const last = climb[climb.length - 1]
  if (last) {
    last.x = arriveX
    last.y = upperY
  }
  return climb
}

function addLanding(climb: StairPoint[], fromX: number, toX: number, y: number): void {
  const last = climb[climb.length - 1]
  if (!last || last.x !== fromX || last.y !== y) {
    climb.push({ x: fromX, y })
  }
  if (toX !== fromX) {
    climb.push({ x: toX, y })
    climb.push({ x: fromX, y })
  }
}

function addFlight(climb: StairPoint[], fromX: number, toX: number, fromY: number, toY: number): void {
  const rise = (fromY - toY) / STAIR_RISERS_PER_FLIGHT
  for (let step = 1; step <= STAIR_RISERS_PER_FLIGHT; step += 1) {
    const x0 = fromX + ((toX - fromX) * (step - 1)) / STAIR_RISERS_PER_FLIGHT
    const x1 = fromX + ((toX - fromX) * step) / STAIR_RISERS_PER_FLIGHT
    const y = fromY - rise * step
    climb.push({ x: x0, y })
    climb.push({ x: x1, y })
  }
}

/** Painted solids for the flights, landings, rails and newels, in world pixels. */
export function stairSolids(stair: Stairway): PixelRect[] {
  const left = stair.column.x
  const lowerY = stair.column.y + stair.column.height
  const landing1Y = lowerY - STAIR_FLIGHT_RISE_PX
  const landing2Y = landing1Y - STAIR_FLIGHT_RISE_PX
  const startX = left + STAIR_START_ALONG
  const landing1X = left + STAIR_LANDING1_ALONG
  const landing2X = left + STAIR_LANDING2_ALONG
  const arriveX = left + STAIR_ARRIVE_ALONG
  const land = STAIR_LANDING_SPAN
  return [
    flightBox(startX, landing1X, lowerY, landing1Y),
    flightBox(landing1X, landing2X, landing1Y, landing2Y),
    flightBox(landing2X, arriveX, landing2Y, stair.column.y),
    {
      x: landing1X - 18,
      y: landing1Y - STAIR_RAIL_PX,
      width: land,
      height: STAIR_RAIL_PX + STAIR_STRINGER_PX,
    },
    {
      x: landing2X - land + 18,
      y: landing2Y - STAIR_RAIL_PX,
      width: land,
      height: STAIR_RAIL_PX + STAIR_STRINGER_PX,
    },
  ]
}

function flightBox(fromX: number, toX: number, fromY: number, toY: number): PixelRect {
  const left = Math.min(fromX, toX) - 16
  const right = Math.max(fromX, toX) + 16
  const top = Math.min(fromY, toY) - STAIR_RAIL_PX
  const bottom = Math.max(fromY, toY) + STAIR_STRINGER_PX
  return { x: left, y: top, width: right - left, height: bottom - top }
}

export function rectsOverlap(a: PixelRect, b: PixelRect, pad = 0): boolean {
  return a.x < b.x + b.width + pad && a.x + a.width + pad > b.x && a.y < b.y + b.height + pad && a.y + a.height + pad > b.y
}

/** Distance from a point to the nearest climb segment. Zero means the feet sit on the stair path. */
export function distanceToClimb(climb: readonly StairPoint[], x: number, y: number): number {
  let best = Number.POSITIVE_INFINITY
  for (let index = 1; index < climb.length; index += 1) {
    const start = climb[index - 1]
    const end = climb[index]
    if (!start || !end) {
      continue
    }
    const dx = end.x - start.x
    const dy = end.y - start.y
    const denom = dx * dx + dy * dy
    let along = 0
    if (denom > 0.0001) {
      along = ((x - start.x) * dx + (y - start.y) * dy) / denom
      along = Math.min(1, Math.max(0, along))
    }
    const px = start.x + dx * along
    const py = start.y + dy * along
    best = Math.min(best, Math.hypot(x - px, y - py))
  }
  return best
}

export function parseStairLook(data: unknown): StairLook {
  if (!isRecord(data)) {
    throw new Error('stairs.json must be an object')
  }
  const runnerColour = data.runnerColour
  const runnerArt = data.runnerArt
  if (typeof runnerColour !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(runnerColour)) {
    throw new Error('stairs.json runnerColour must be a #rrggbb colour')
  }
  if (typeof runnerArt !== 'string' || runnerArt.length === 0) {
    throw new Error('stairs.json runnerArt must name the runner layer')
  }
  return { runnerColour: runnerColour.toLowerCase(), runnerArt }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
