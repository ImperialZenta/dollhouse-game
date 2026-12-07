import { describe, expect, it } from 'vitest'
import { pieceUnderPoint, popupBeside, ringAround, withoutStanding } from './putAway'

const chair = { id: 'standing-1', left: 100, top: 80, width: 40, height: 70 }
const lamp = { id: 'standing-2', left: 200, top: 60, width: 30, height: 90 }

describe('piece under a tap', () => {
  it('hits the piece that contains the point', () => {
    expect(pieceUnderPoint([chair, lamp], 110, 100)).toBe('standing-1')
    expect(pieceUnderPoint([chair, lamp], 215, 100)).toBe('standing-2')
    expect(pieceUnderPoint([chair, lamp], 10, 10)).toBeNull()
  })

  it('counts the edge as part of the piece and lets the later piece win an overlap', () => {
    expect(pieceUnderPoint([chair], 140, 150)).toBe('standing-1')
    const cover = { id: 'standing-3', left: 90, top: 70, width: 40, height: 40 }
    expect(pieceUnderPoint([chair, cover], 110, 90)).toBe('standing-3')
  })
})

describe('put away', () => {
  it('removes the selected piece and leaves the others', () => {
    expect(withoutStanding([chair, lamp], 'standing-1').map((piece) => piece.id)).toEqual(['standing-2'])
    expect(withoutStanding([chair, lamp], 'missing')).toHaveLength(2)
  })
})

describe('selection chrome', () => {
  it('draws the ring outside the piece', () => {
    expect(ringAround(chair, 10)).toEqual({ left: 90, top: 70, width: 60, height: 90 })
  })

  it('sits the pop-up to the right when there is room', () => {
    const anchor = popupBeside(chair, { width: 80, height: 64 }, { width: 800, height: 600 }, 12)
    expect(anchor.left).toBe(152)
    expect(anchor.top).toBe(83)
  })

  it('sits the pop-up to the left when the right side would leave the view', () => {
    const piece = { left: 700, top: 80, width: 80, height: 70 }
    const anchor = popupBeside(piece, { width: 90, height: 64 }, { width: 800, height: 600 }, 12)
    expect(anchor.left).toBe(700 - 12 - 90)
    expect(anchor.left + 90).toBeLessThanOrEqual(800)
  })

  it('keeps the pop-up inside a short view', () => {
    const anchor = popupBeside({ left: 0, top: 0, width: 20, height: 20 }, { width: 100, height: 80 }, { width: 90, height: 50 }, 12)
    expect(anchor.left).toBe(0)
    expect(anchor.top).toBe(0)
  })
})
