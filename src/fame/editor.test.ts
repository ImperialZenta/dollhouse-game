import { describe, expect, it } from 'vitest'
import { lockButtonRect } from '../house/roomLock'
import { rectsOverlap, sideMenuRect } from '../hud/sideMenu'
import { createWallet, setFame } from './fame'
import {
  FAME_EDITOR_BUTTON_CSS_PX,
  fameEditorHeight,
  fameEditorRect,
  fameEditorRequested,
  parseFameAmount,
  TOP_UP_FAME,
  topUpFame,
} from './editor'

describe('debug fame editor', () => {
  it('opens only when the address includes ?debug=1', () => {
    expect(fameEditorRequested('')).toBe(false)
    expect(fameEditorRequested('?stageHook=1')).toBe(false)
    expect(fameEditorRequested('?debug=0')).toBe(false)
    expect(fameEditorRequested('?debug=true')).toBe(false)
    expect(fameEditorRequested('?debug')).toBe(false)
    expect(fameEditorRequested('?Debug=1')).toBe(false)
    expect(fameEditorRequested('?debug=1')).toBe(true)
    expect(fameEditorRequested('?stageHook=1&debug=1')).toBe(true)
  })

  it('reads a whole fame amount from the field', () => {
    expect(parseFameAmount('30')).toBe(30)
    expect(parseFameAmount(' 5 ')).toBe(5)
    expect(parseFameAmount('0')).toBe(0)
    expect(parseFameAmount('')).toBeNull()
    expect(parseFameAmount('-1')).toBeNull()
    expect(parseFameAmount('1.5')).toBeNull()
    expect(parseFameAmount('10 fame')).toBeNull()
  })

  it('sets the wallet and tops it up by 10', () => {
    const empty = createWallet()
    const set = setFame(empty, 30)
    expect(empty.fame).toBe(0)
    expect(set.fame).toBe(30)

    const five = setFame(createWallet(), 5)
    const topped = topUpFame(five)
    expect(five.fame).toBe(5)
    expect(topped.fame).toBe(15)
    expect(TOP_UP_FAME).toBe(10)
    expect(setFame(createWallet(), 0).fame).toBe(0)
  })

  it('rejects a fame total that is not a whole number of 0 or more', () => {
    const wallet = createWallet()
    expect(() => setFame(wallet, -1)).toThrow(/whole number/)
    expect(() => setFame(wallet, 1.5)).toThrow(/whole number/)
    expect(wallet.fame).toBe(0)
  })

  it('sits top-right with finger-sized buttons, clear of the menu and the lock', () => {
    expect(FAME_EDITOR_BUTTON_CSS_PX).toBeGreaterThanOrEqual(48)
    expect(fameEditorHeight()).toBeGreaterThan(0)

    for (const view of [
      { width: 1280, height: 800 },
      { width: 1024, height: 600 },
      { width: 800, height: 400 },
    ]) {
      const editor = fameEditorRect(view.width, view.height)
      const menu = sideMenuRect(view.width, view.height, 2)
      const lock = lockButtonRect(view.width, view.height)
      expect(editor.width).toBeGreaterThan(0)
      expect(editor.height).toBe(fameEditorHeight())
      expect(editor.x).toBeGreaterThanOrEqual(menu.x + menu.width)
      expect(editor.y).toBeLessThan(24)
      expect(editor.y + editor.height).toBeLessThan(view.height / 3)
      expect(rectsOverlap(editor, menu)).toBe(false)
      expect(rectsOverlap(editor, lock)).toBe(false)
    }
  })
})
