/**
 * The one stair flight, placed from a connector in rooms.json.
 * It is a little wider than the doll and stays inside the two rooms it joins.
 */
import { roomFloorLine, worldClamp, type PixelRect, type PlacedPixelRoom, type StairConnector } from './layout'

/** The flight's width divided by the doll's widest part (her hem). */
export const STAIR_WIDTH_OF_DOLL = 1.18

const STEP_COUNT = 7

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

function placeStair(rooms: readonly PlacedPixelRoom[], connector: StairConnector, stairWidthPx: number): Stairway {
  const lower = rooms.find((placed) => placed.room.id === connector.lower)
  const upper = rooms.find((placed) => placed.room.id === connector.upper)
  if (!lower || !upper) {
    throw new Error(`Stairs "${connector.id}" join rooms that are not on screen`)
  }

  const lowerY = roomFloorLine(lower.rect)
  const upperY = roomFloorLine(upper.rect)
  const minX = Math.max(lower.rect.x, upper.rect.x)
  const maxX = Math.min(lower.rect.x + lower.rect.width, upper.rect.x + upper.rect.width)
  const span = maxX - minX
  const width = Math.round(Math.min(Math.max(stairWidthPx, worldClamp(8)), Math.max(worldClamp(8), span - worldClamp(8))))
  let left = lower.rect.x + lower.rect.width * connector.along - width / 2
  left = Math.min(maxX - width, Math.max(minX, left))

  const center = left + width / 2
  const climb: StairPoint[] = []
  for (let step = 0; step <= STEP_COUNT; step += 1) {
    const y = lowerY + ((upperY - lowerY) * step) / STEP_COUNT
    climb.push({ x: center, y })
  }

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
