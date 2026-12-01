import { describe, expect, it } from 'vitest'
import { lockButtonRect } from '../house/roomLock'
import {
  FAME_READOUT_CSS_PX,
  rectsOverlap,
  SIDE_MENU_BUTTON_CSS_PX,
  SIDE_MENU_WIDTH_CSS_PX,
  sideMenuRect,
} from './sideMenu'

describe('side menu', () => {
  it('is a slim left rail with finger-sized controls, clear of the lock', () => {
    expect(SIDE_MENU_WIDTH_CSS_PX).toBeLessThanOrEqual(140)
    expect(FAME_READOUT_CSS_PX).toBeGreaterThanOrEqual(48)
    expect(SIDE_MENU_BUTTON_CSS_PX).toBeGreaterThanOrEqual(64)

    for (const view of [
      { width: 1280, height: 800 },
      { width: 1024, height: 600 },
      { width: 800, height: 400 },
    ]) {
      const menu = sideMenuRect(view.width, view.height, 1)
      const lock = lockButtonRect(view.width, view.height)
      expect(menu.x).toBeLessThan(24)
      expect(menu.y).toBeLessThan(24)
      expect(menu.width).toBeLessThan(view.width / 4)
      expect(menu.x + menu.width).toBeLessThan(view.width / 2)
      expect(rectsOverlap(menu, lock)).toBe(false)
    }
  })
})
