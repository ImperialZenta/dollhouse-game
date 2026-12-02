import { describe, expect, it } from 'vitest'
import { placementSpot, returnProgress, type FloorRoom, type OccupiedSpan } from './place'

const bedroom: FloorRoom = { id: 'bedroom', locked: false, x: 100, y: 40, width: 400, height: 200 }
const nook: FloorRoom = { id: 'reading-nook', locked: true, x: 520, y: 40, width: 260, height: 200 }

function spot(x: number, y: number, width = 80, occupied: readonly OccupiedSpan[] = []) {
  return placementSpot([bedroom, nook], occupied, width, x, y)
}

describe('placement spot', () => {
  it('fits a piece centered on empty open floor', () => {
    const placed = spot(250, 160)
    expect(placed.fits).toBe(true)
    expect(placed.roomId).toBe('bedroom')
    expect(placed.left).toBeCloseTo(210)
    expect(placed.floorY).toBeCloseTo(220)
  })

  it('fits on the floor band as well as the open room', () => {
    expect(spot(250, 230).fits).toBe(true)
  })

  it('refuses the ceiling, the side wall, a locked room, and the space outside', () => {
    expect(spot(250, 50).fits).toBe(false)
    expect(spot(110, 160).fits).toBe(false)
    expect(spot(640, 160).fits).toBe(false)
    expect(spot(640, 160).roomId).toBeNull()
    expect(spot(20, 160).fits).toBe(false)
    expect(spot(20, 160).roomId).toBeNull()
  })

  it('refuses a piece that hangs off the room or overlaps another', () => {
    expect(spot(120, 230, 80).fits).toBe(false)
    expect(spot(120, 230, 80).roomId).toBe('bedroom')

    const taken: OccupiedSpan[] = [{ roomId: 'bedroom', left: 210, width: 80 }]
    expect(spot(250, 160, 80, taken).fits).toBe(false)
    expect(spot(330, 160, 80, taken).fits).toBe(true)
  })

  it('lets two pieces touch without counting that as overlap', () => {
    const taken: OccupiedSpan[] = [{ roomId: 'bedroom', left: 160, width: 80 }]
    expect(spot(280, 160, 80, taken).fits).toBe(true)
  })
})

describe('return to the tray', () => {
  it('starts at the drop, overshoots softly, and ends on the tray', () => {
    expect(returnProgress(0)).toBeCloseTo(0)
    expect(returnProgress(1)).toBeCloseTo(1)
    expect(returnProgress(0.72)).toBeGreaterThan(1)
    expect(returnProgress(-1)).toBeCloseTo(0)
    expect(returnProgress(2)).toBeCloseTo(1)
  })
})
