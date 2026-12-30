import { describe, expect, it } from 'vitest'
import { DOLL_ART_HEIGHT, DOLL_ART_WIDTH } from './art'
import { DRESS_UP_CONTROL_ROOM_CSS_PX, overlayDollCssSize } from './overlay'

describe('dress-up overlay doll size', () => {
  it('fits the 768 x 1024 drawing to leftover landscape height', () => {
    const size = overlayDollCssSize(1280, 800)
    expect(DRESS_UP_CONTROL_ROOM_CSS_PX).toBe(64)
    expect(size.height).toBe(800 - 64)
    expect(size.width).toBe(Math.round((800 - 64) * (DOLL_ART_WIDTH / DOLL_ART_HEIGHT)))
    expect(size.height).toBeLessThanOrEqual(800 - 64)
  })

  it('keeps the 768 x 1024 aspect when leftover height is the limit', () => {
    const size = overlayDollCssSize(1280, 800)
    expect(size.width / size.height).toBeCloseTo(DOLL_ART_WIDTH / DOLL_ART_HEIGHT, 2)
  })
})
