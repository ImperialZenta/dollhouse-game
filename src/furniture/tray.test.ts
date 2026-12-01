import { describe, expect, it } from 'vitest'
import itemsJson from '../data/items.json'
import { parseItems } from './items'
import {
  CLOSE_BUTTON_CSS_PX,
  FURNITURE_BUTTON_CSS_PX,
  PIECE_CSS_PX,
  PIECE_MIN_CSS_PX,
  pictureBlockCss,
  pieceSpan,
  scrollToRevealPiece,
  trayContentWidth,
  trayMaxScroll,
  trayScrollAfterDrag,
} from './tray'

describe('furniture tray', () => {
  it('keeps the buttons and each piece at least 64 CSS px', () => {
    expect(FURNITURE_BUTTON_CSS_PX).toBeGreaterThanOrEqual(64)
    expect(CLOSE_BUTTON_CSS_PX).toBeGreaterThanOrEqual(64)
    expect(PIECE_CSS_PX).toBeGreaterThanOrEqual(PIECE_MIN_CSS_PX)
    expect(PIECE_MIN_CSS_PX).toBeGreaterThanOrEqual(64)
  })

  it('scrolls with the finger so every shipped piece can come fully on screen', () => {
    const count = parseItems(itemsJson).length
    const view = 480
    expect(trayContentWidth(count)).toBeGreaterThan(view)
    expect(trayMaxScroll(trayContentWidth(count), view)).toBeGreaterThan(0)
    expect(trayScrollAfterDrag(0, -120, trayMaxScroll(trayContentWidth(count), view))).toBe(120)
    expect(trayScrollAfterDrag(40, 10, 1000)).toBe(30)
    expect(trayScrollAfterDrag(0, 30, 1000)).toBe(0)

    for (let index = 0; index < count; index += 1) {
      const scroll = scrollToRevealPiece(index, 0, view, count)
      const span = pieceSpan(index)
      expect(span.left).toBeGreaterThanOrEqual(scroll - 0.01)
      expect(span.right).toBeLessThanOrEqual(scroll + view + 0.01)
    }
  })

  it('draws a wide piece wider than a tall one inside the same frame', () => {
    const bed = pictureBlockCss({ width: 3, height: 1.4 })
    const lamp = pictureBlockCss({ width: 0.7, height: 1.8 })
    expect(bed.width).toBeGreaterThan(bed.height)
    expect(lamp.height).toBeGreaterThan(lamp.width)
    expect(bed.width).toBeGreaterThan(lamp.width)
  })
})
