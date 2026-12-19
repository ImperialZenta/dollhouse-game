import { describe, expect, it } from 'vitest'
import type { PixelRect } from '../house/layout'
import { lockButtonRect } from '../house/roomLock'
import { famePillRect, rectsOverlap } from './sideMenu'
import {
  RADIAL_ACTION_COUNT,
  RADIAL_BUTTON_CSS_PX,
  plusButtonRect,
  radialActionRect,
  radialMenuFits,
  radialMenuRect,
} from './radialMenu'

function circlesClear(a: PixelRect, b: PixelRect): boolean {
  const dx = a.x + a.width / 2 - (b.x + b.width / 2)
  const dy = a.y + a.height / 2 - (b.y + b.height / 2)
  return Math.hypot(dx, dy) >= (a.width + b.width) / 2
}

const VIEWS = [
  { width: 1280, height: 800 },
  { width: 1024, height: 600 },
  { width: 800, height: 400 },
]

describe('radial action menu', () => {
  it('keeps the plus and each action at least 64 CSS px', () => {
    expect(RADIAL_BUTTON_CSS_PX).toBeGreaterThanOrEqual(64)
    expect(RADIAL_ACTION_COUNT).toBe(3)
  })

  it('puts the closed plus in the bottom-left, clear of fame and the lock', () => {
    for (const view of VIEWS) {
      const plus = plusButtonRect(view.width, view.height)
      const fame = famePillRect(view.width, view.height)
      const lock = lockButtonRect(view.width, view.height)
      expect(plus.x).toBeLessThan(24)
      expect(plus.y).toBeGreaterThan(view.height / 2)
      expect(plus.x + plus.width).toBeLessThan(view.width / 2)
      expect(rectsOverlap(plus, fame)).toBe(false)
      expect(rectsOverlap(plus, lock)).toBe(false)
      expect(radialMenuRect(view.width, view.height, false)).toEqual(plus)
    }
  })

  it('fans three finger-sized actions that stay on screen and off the lock', () => {
    for (const view of VIEWS) {
      expect(radialMenuFits(view.width, view.height)).toBe(true)
      const fame = famePillRect(view.width, view.height)
      const lock = lockButtonRect(view.width, view.height)
      const plus = plusButtonRect(view.width, view.height)
      const open = radialMenuRect(view.width, view.height, true)
      expect(open.width).toBeGreaterThan(plus.width)
      expect(rectsOverlap(open, lock)).toBe(false)
      const actions = Array.from({ length: RADIAL_ACTION_COUNT }, (_, index) =>
        radialActionRect(view.width, view.height, index),
      )
      for (const [index, action] of actions.entries()) {
        expect(action.width).toBeGreaterThanOrEqual(64)
        expect(action.height).toBeGreaterThanOrEqual(64)
        expect(rectsOverlap(action, fame)).toBe(false)
        expect(rectsOverlap(action, lock)).toBe(false)
        expect(circlesClear(action, plus)).toBe(true)
        for (const other of actions.slice(index + 1)) {
          expect(circlesClear(action, other)).toBe(true)
        }
      }
    }
  })
})
