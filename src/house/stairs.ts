/**
 * The one stair flight, placed from a connector in rooms.json.
 * The approved DH-042 direction sets a split switchback into the outer right
 * side wall, so the Living room floor stays open.
 */
import { roomFloorLine, type PixelRect, type PlacedPixelRoom, type StairConnector } from './layout'

/** The flight's width divided by the doll's widest part (her hem). */
export const STAIR_WIDTH_OF_DOLL = 1.18

/** Visual risers on the illustrated switchback. */
export const STAIR_RISERS = 26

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

function unlockedOnLevel(rooms: readonly PlacedPixelRoom[], level: 'lower' | 'upper'): PlacedPixelRoom[] {
  return rooms
    .filter((placed) => placed.room.level === level && !placed.room.locked)
    .slice()
    .sort((a, b) => a.rect.x - b.rect.x)
}

function landingRoom(rooms: readonly PlacedPixelRoom[], level: 'lower' | 'upper'): PlacedPixelRoom {
  const row = unlockedOnLevel(rooms, level)
  const rightmost = row[row.length - 1]
  if (!rightmost) {
    throw new Error(`Stairs need an open ${level} room`)
  }
  return rightmost
}

function placeStair(rooms: readonly PlacedPixelRoom[], connector: StairConnector, stairWidthPx: number): Stairway {
  const lower = landingRoom(rooms, 'lower')
  const upper = landingRoom(rooms, 'upper')

  const lowerY = roomFloorLine(lower.rect)
  const upperY = roomFloorLine(upper.rect)
  const contentRight = Math.max(...rooms.map((placed) => placed.rect.x + placed.rect.width))
  const leftWall = Math.min(...rooms.map((placed) => placed.rect.x))
  const wallLeft = contentRight
  const wallWidth = Math.max(leftWall, stairWidthPx)
  const left = wallLeft
  const width = wallWidth

  const climb = switchbackClimb(left, width, lowerY, upperY, lower.rect.x + lower.rect.width, contentRight)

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

/** 26 risers: 13 up the first flight, a halfway landing, then 13 up the return flight. */
function switchbackClimb(
  left: number,
  width: number,
  lowerY: number,
  upperY: number,
  lowerFootX: number,
  upperHeadX: number,
): StairPoint[] {
  const height = lowerY - upperY
  const half = STAIR_RISERS / 2
  const inset = Math.max(24, width * 0.12)
  const leftX = left + inset
  const rightX = left + width - inset
  const climb: StairPoint[] = [{ x: lowerFootX, y: lowerY }]

  for (let step = 1; step <= half; step += 1) {
    const t = step / half
    climb.push({
      x: leftX + (rightX - leftX) * t,
      y: lowerY - height * 0.5 * t,
    })
  }

  const landingY = lowerY - height * 0.5
  climb.push({ x: rightX, y: landingY })

  for (let step = 1; step <= half; step += 1) {
    const t = step / half
    climb.push({
      x: rightX - (rightX - leftX) * t,
      y: landingY - height * 0.5 * t,
    })
  }

  const last = climb[climb.length - 1]
  if (last) {
    last.x = upperHeadX
    last.y = upperY
  }
  return climb
}
