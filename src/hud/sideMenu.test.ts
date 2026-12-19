import { describe, expect, it } from 'vitest'
import { lockButtonRect } from '../house/roomLock'
import { FAME_READOUT_CSS_PX, famePillRect, rectsOverlap } from './sideMenu'
import { plusButtonRect } from './radialMenu'

describe('fame pill', () => {
  it('is a compact top-left pill, clear of the plus and the lock', () => {
    expect(FAME_READOUT_CSS_PX).toBeGreaterThanOrEqual(48)

    for (const view of [
      { width: 1280, height: 800 },
      { width: 1024, height: 600 },
      { width: 800, height: 400 },
    ]) {
      const fame = famePillRect(view.width, view.height)
      const plus = plusButtonRect(view.width, view.height)
      const lock = lockButtonRect(view.width, view.height)
      expect(fame.x).toBeLessThan(24)
      expect(fame.y).toBeLessThan(24)
      expect(fame.height).toBeGreaterThanOrEqual(48)
      expect(fame.x + fame.width).toBeLessThan(view.width / 2)
      expect(rectsOverlap(fame, plus)).toBe(false)
      expect(rectsOverlap(fame, lock)).toBe(false)
    }
  })
})
