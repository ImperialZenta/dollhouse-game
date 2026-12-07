import { describe, expect, it } from 'vitest'
import {
  CARRY_LIFT_CSS_PX,
  carryFollowFrame,
  carrySlideFrame,
  pieceUnderPoint,
  type PieceFootprint,
} from './move'

const chair: PieceFootprint = { id: 'chair', left: 100, top: 80, width: 40, height: 50 }
const sofa: PieceFootprint = { id: 'sofa', left: 200, top: 70, width: 160, height: 70 }

describe('piece under a finger', () => {
  it('hits the block, and misses empty floor', () => {
    expect(pieceUnderPoint([chair], 120, 100, 1)).toBe('chair')
    expect(pieceUnderPoint([chair], 20, 100, 1)).toBeNull()
    expect(pieceUnderPoint([chair], Number.NaN, 100, 1)).toBeNull()
  })

  it('pads a small block out to a 48 CSS px touch target', () => {
    const zoom = 1
    const pad = (48 - chair.width) / 2
    expect(pieceUnderPoint([chair], chair.left - pad, chair.top + chair.height / 2, zoom)).toBe('chair')
    expect(pieceUnderPoint([chair], chair.left - pad - 2, chair.top + chair.height / 2, zoom)).toBeNull()
  })

  it('keeps a point on a block even when another block center is closer', () => {
    const beside: PieceFootprint = { id: 'chair', left: sofa.left - 41, top: 80, width: 40, height: 50 }
    const onSofaEdge = sofa.left + 2
    expect(pieceUnderPoint([beside, sofa], onSofaEdge, sofa.top + 20, 1)).toBe('sofa')
  })

  it('uses the nearer center when only the padding overlaps', () => {
    const narrow: PieceFootprint = { id: 'chair', left: 100, top: 80, width: 30, height: 40 }
    const lamp: PieceFootprint = { id: 'lamp', left: 140, top: 80, width: 30, height: 40 }
    expect(pieceUnderPoint([narrow, lamp], 134, 100, 1)).toBe('chair')
    expect(pieceUnderPoint([narrow, lamp], 136, 100, 1)).toBe('lamp')
  })
})

describe('carry pose', () => {
  it('lifts the block slightly and leaves the shadow on the unlifted spot', () => {
    const frame = carryFollowFrame(80, 40, 160, 260, 1)
    expect(frame.left).toBeCloseTo(160)
    expect(frame.top).toBeCloseTo(260 - CARRY_LIFT_CSS_PX)
    expect(frame.shadowX).toBeCloseTo(200)
    expect(frame.shadowY).toBeLessThan(300)
    expect(frame.shadowY).toBeGreaterThan(280)
    expect(frame.lift).toBeCloseTo(CARRY_LIFT_CSS_PX)
    expect(frame.shadowAlpha).toBeGreaterThan(0)
  })

  it('keeps the lift the same size on screen when the camera is zoomed', () => {
    expect(carryFollowFrame(80, 40, 0, 0, 2).lift).toBeCloseTo(CARRY_LIFT_CSS_PX / 2)
  })

  it('slides onto the floor spot and drops the shadow at the end', () => {
    const from = { left: 10, top: 20, lift: 30 }
    const to = { left: 110, top: 80 }
    const start = carrySlideFrame(from, to, 40, 20, 0)
    expect(start.left).toBeCloseTo(10)
    expect(start.top).toBeCloseTo(20)
    expect(start.lift).toBeCloseTo(30)
    expect(start.shadowY).toBeLessThan(20 + 20 + 30)
    expect(start.shadowY).toBeGreaterThan(20 + 20 + 30 - 16)

    const end = carrySlideFrame(from, to, 40, 20, 1)
    expect(end.left).toBeCloseTo(110)
    expect(end.top).toBeCloseTo(80)
    expect(end.lift).toBeCloseTo(0)
    expect(end.shadowAlpha).toBeCloseTo(0)
  })
})
