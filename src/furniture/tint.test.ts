import { describe, expect, it } from 'vitest'
import itemsJson from '../data/items.json'
import { applyTint, parseTints, pieceOutlineWidth, PIECE_OUTLINE, SWATCH_CSS_PX, TINT_COUNT } from './tint'

describe('furniture tints', () => {
  const palette = parseTints(itemsJson)

  it('ships eight named colours, each a swatch a child can tap', () => {
    expect(SWATCH_CSS_PX).toBeGreaterThanOrEqual(48)
    expect(palette).toHaveLength(TINT_COUNT)
    for (const tint of palette) {
      expect(tint.name.length).toBeGreaterThan(0)
      expect(tint.colour).toMatch(/^#[0-9a-f]{6}$/)
    }
    expect(new Set(palette.map((tint) => tint.colour)).size).toBe(TINT_COUNT)
  })

  it('changes the fill to a palette colour and ignores anything else', () => {
    const chair = '#8d6a4a'
    const blue = palette.find((tint) => tint.name === 'Blue')
    if (!blue) {
      throw new Error('the palette needs Blue')
    }
    expect(applyTint(chair, blue.colour, palette)).toBe(blue.colour)
    expect(applyTint(chair, blue.colour.toUpperCase(), palette)).toBe(blue.colour)
    expect(applyTint(chair, '#000000', palette)).toBe(chair)
    expect(applyTint(blue.colour, blue.colour, palette)).toBe(blue.colour)
  })

  it('keeps the outline when the fill changes', () => {
    const width = 80
    const before = pieceOutlineWidth(width)
    const fill = applyTint('#8d6a4a', palette[0]?.colour ?? '', palette)
    expect(fill).not.toBe('#8d6a4a')
    expect(pieceOutlineWidth(width)).toBe(before)
    expect(PIECE_OUTLINE).toBe('#3f3a34')
    expect(pieceOutlineWidth(10)).toBe(24)
    expect(pieceOutlineWidth(200)).toBe(24)
  })

  it('rejects a palette that is not eight distinct colours', () => {
    expect(() => parseTints({})).toThrow(/list tints/)
    expect(() => parseTints({ tints: [] })).toThrow(/eight/)
    const short = palette.slice(0, 7).map((tint) => ({ name: tint.name, colour: tint.colour }))
    expect(() => parseTints({ tints: short })).toThrow(/eight/)
    const repeated = palette.map((tint) => ({ name: tint.name, colour: tint.colour }))
    repeated[1] = { name: 'Other', colour: repeated[0]?.colour ?? '#000000' }
    expect(() => parseTints({ tints: repeated })).toThrow(/repeats the tint colour/)
  })
})
