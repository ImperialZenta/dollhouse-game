import { describe, expect, it } from 'vitest'
import { SNAP_GAP_CSS_PX, SNAP_REACH_CSS_PX, weakSnapBeside } from './snap'
import type { PieceFootprint } from './move'

const table: PieceFootprint = { id: 'table', left: 200, top: 80, width: 120, height: 70 }
const chair: PieceFootprint = { id: 'chair', left: 40, top: 100, width: 48, height: 50 }

function beside(left: number, top = chair.top): PieceFootprint {
  return { ...chair, left, top }
}

describe('weak snap beside another piece', () => {
  it('leaves a piece alone when it is not really close', () => {
    const pose = weakSnapBeside(chair, [table], 1)
    expect(pose.snapped).toBe(false)
    expect(pose.left).toBe(chair.left)
    expect(pose.top).toBe(chair.top)
  })

  it('snaps flush with a little space when the piece is really close', () => {
    const rawGap = SNAP_REACH_CSS_PX / 2
    const close = beside(table.left - chair.width - rawGap)
    const pose = weakSnapBeside(close, [table], 1)
    expect(pose.snapped).toBe(true)
    expect(pose.top).toBe(close.top)
    expect(table.left - (pose.left + chair.width)).toBeCloseTo(SNAP_GAP_CSS_PX)
    expect(Math.abs(pose.left - close.left)).toBeLessThanOrEqual(SNAP_REACH_CSS_PX)
  })

  it('snaps along an edge when the pieces only partly overlap in height', () => {
    const short = beside(table.left - chair.width - 6, table.top + table.height - 10)
    const pose = weakSnapBeside(short, [table], 1)
    expect(pose.snapped).toBe(true)
    expect(table.left - (pose.left + short.width)).toBeCloseTo(SNAP_GAP_CSS_PX)
  })

  it('lets go when the piece is pulled just a little farther apart', () => {
    const apart = beside(table.left - chair.width - (SNAP_REACH_CSS_PX + 4))
    const pose = weakSnapBeside(apart, [table], 1)
    expect(pose.snapped).toBe(false)
    expect(pose.left).toBe(apart.left)
  })

  it('pulls a small overlap out to the same gap instead of jumping across the piece', () => {
    const overlapping = beside(table.left - chair.width + 10)
    const pose = weakSnapBeside(overlapping, [table], 1)
    expect(pose.snapped).toBe(true)
    expect(table.left - (pose.left + chair.width)).toBeCloseTo(SNAP_GAP_CSS_PX)
  })

  it('does not jump when the piece is buried in another piece', () => {
    const buried = beside(table.left + 20)
    const pose = weakSnapBeside(buried, [table], 1)
    expect(pose.snapped).toBe(false)
    expect(pose.left).toBe(buried.left)
  })

  it('does not snap to a piece that is not along the edge', () => {
    const above = beside(table.left - chair.width - 4, table.top - chair.height - 4)
    const pose = weakSnapBeside(above, [table], 1)
    expect(pose.snapped).toBe(false)
  })

  it('keeps the little space in world pixels when the camera is zoomed', () => {
    const zoom = 2
    const reach = SNAP_REACH_CSS_PX / zoom
    const close = beside(table.left - chair.width - reach / 2)
    const pose = weakSnapBeside(close, [table], zoom)
    expect(pose.snapped).toBe(true)
    expect(table.left - (pose.left + chair.width)).toBeCloseTo(SNAP_GAP_CSS_PX / zoom)
  })

  it('picks the nearer side and will not land on a third piece', () => {
    const rightSide = beside(table.left + table.width + 6)
    const pose = weakSnapBeside(rightSide, [table], 1)
    expect(pose.snapped).toBe(true)
    expect(pose.left - (table.left + table.width)).toBeCloseTo(SNAP_GAP_CSS_PX)

    const blocker: PieceFootprint = {
      id: 'lamp',
      left: table.left - SNAP_GAP_CSS_PX - chair.width,
      top: chair.top,
      width: chair.width,
      height: chair.height,
    }
    const blocked = weakSnapBeside(beside(table.left - chair.width - 6), [table, blocker], 1)
    expect(blocked.snapped).toBe(false)
  })
})
