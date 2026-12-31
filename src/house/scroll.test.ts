import { describe, expect, it } from 'vitest'
import {
  cameraScrollBounds,
  glideAfterFlick,
  horizontalScrollBounds,
  scrollAfterDrag,
  scrollAfterRedraw,
} from './scroll'

const wideBounds = horizontalScrollBounds(0, 2000, 1000, 400)

describe('scroll bounds', () => {
  it('stops a little past the outer wall, under a quarter of the narrowest room', () => {
    const narrowest = 400
    const bounds = horizontalScrollBounds(0, 2000, 1000, narrowest)
    const pastTheLeftWall = 0 - bounds.min
    const pastTheRightWall = bounds.max - (2000 - 1000)

    expect(pastTheLeftWall).toBeGreaterThan(0)
    expect(pastTheRightWall).toBeGreaterThan(0)
    expect(pastTheLeftWall).toBeLessThan(narrowest / 4)
    expect(pastTheRightWall).toBeLessThan(narrowest / 4)
    expect(pastTheLeftWall).toBe(narrowest / 8)
  })

  it('locks the camera when the view already holds the house', () => {
    const bounds = horizontalScrollBounds(0, 500, 1000, 200)
    expect(bounds.min).toBe(bounds.max)
    expect(bounds.min).toBe((500 - 1000) / 2)
  })

  it('matches the one-axis camera limits at zoom 1', () => {
    const camera = cameraScrollBounds(0, 2000, 1000, 1, 400 / 8)
    expect(camera).toEqual(wideBounds)
  })

  it('keeps the whole house on screen once the view can hold it', () => {
    const bounds = cameraScrollBounds(10, 400, 800, 1, 40)
    expect(bounds.min).toBe(bounds.max)
  })
})

describe('drag', () => {
  it('moves the view with the finger by the same screen distance', () => {
    expect(scrollAfterDrag(200, 80, 1, wideBounds)).toBe(120)
    expect(scrollAfterDrag(200, -40, 1, wideBounds)).toBe(240)
  })

  it('keeps that screen distance when the view is zoomed', () => {
    expect(scrollAfterDrag(200, 80, 2, wideBounds)).toBe(160)
  })

  it('does not drag into an empty void past the edge', () => {
    expect(scrollAfterDrag(wideBounds.min, 500, 1, wideBounds)).toBe(wideBounds.min)
    expect(scrollAfterDrag(wideBounds.max, -500, 1, wideBounds)).toBe(wideBounds.max)
  })
})

describe('flick', () => {
  it('does not glide after a slow lift', () => {
    expect(glideAfterFlick(100, 200, 1, wideBounds)).toBeNull()
  })

  it('glides with the finger and stops within half a second', () => {
    const roomy = { min: -5000, max: 5000 }
    const glide = glideAfterFlick(100, 2000, 1, roomy)

    expect(glide).not.toBeNull()
    expect(glide?.to).toBeLessThan(100)
    expect(glide?.durationMs).toBeLessThanOrEqual(450)
    expect(glide?.durationMs).toBeLessThan(500)
  })

  it('clamps a flick that would leave the house', () => {
    const glide = glideAfterFlick(wideBounds.min + 5, 4000, 1, wideBounds)

    expect(glide?.to).toBe(wideBounds.min)
    expect(glide?.durationMs).toBeLessThanOrEqual(450)
  })
})

describe('redraw', () => {
  it('keeps the exact camera scroll when the view size and zoom stay the same', () => {
    const held = 1936.0416666666672
    const houseWidth = 6170
    const viewWidth = 1280
    const fraction = (held + viewWidth / 2) / houseWidth
    const redrawn = houseWidth * fraction - viewWidth / 2

    expect(redrawn).not.toBe(held)
    expect(scrollAfterRedraw(held, viewWidth, 0.27507163323782235, viewWidth, 0.27507163323782235, redrawn)).toBe(held)
  })

  it('uses the redrawn scroll when the view size changes', () => {
    expect(scrollAfterRedraw(100, 1280, 1, 1024, 1, 140)).toBe(140)
  })
})
