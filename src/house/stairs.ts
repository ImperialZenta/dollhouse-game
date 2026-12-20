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
 */
function switchbackClimb(left: number, _width: number, lowerY: number, upperY: number): StairPoint[] {
  // Painted switchback sits to the right of the foyer door so a visitor can stand beside the door.
  const startX = left + 680
  const leftX = left + 620
  const rightX = left + 1190
  const climb: StairPoint[] = [{ x: startX, y: lowerY }]

  addFlight(climb, startX, rightX, lowerY, lowerY - STAIR_FLIGHT_RISE_PX)
  const landing1Y = lowerY - STAIR_FLIGHT_RISE_PX
  climb.push({ x: rightX, y: landing1Y })

  addFlight(climb, rightX, leftX, landing1Y, lowerY - STAIR_FLIGHT_RISE_PX * 2)
  const landing2Y = lowerY - STAIR_FLIGHT_RISE_PX * 2
  climb.push({ x: leftX, y: landing2Y })

  addFlight(climb, leftX, rightX, landing2Y, upperY)
  const last = climb[climb.length - 1]
  if (last) {
    last.x = rightX
    last.y = upperY
  }
  return climb
}

function addFlight(climb: StairPoint[], fromX: number, toX: number, fromY: number, toY: number): void {
  for (let step = 1; step <= STAIR_RISERS_PER_FLIGHT; step += 1) {
    const t = step / STAIR_RISERS_PER_FLIGHT
    climb.push({
      x: fromX + (toX - fromX) * t,
      y: fromY + (toY - fromY) * t,
    })
  }
}
