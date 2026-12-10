import { describe, expect, it } from 'vitest'
import { SPARKLE_COUNT, SPARKLE_MS, sparkleAlpha, sparkleMarks } from './sparkle'

describe('room sparkle', () => {
  it('puts a few small stars inside the room, then fades them', () => {
    const rect = { x: 100, y: 40, width: 320, height: 200 }
    const marks = sparkleMarks(rect)
    expect(marks).toHaveLength(SPARKLE_COUNT)
    for (const mark of marks) {
      expect(mark.size).toBeGreaterThan(0)
      expect(mark.x).toBeGreaterThan(rect.x)
      expect(mark.x).toBeLessThan(rect.x + rect.width)
      expect(mark.y).toBeGreaterThan(rect.y)
      expect(mark.y).toBeLessThan(rect.y + rect.height)
    }
    expect(sparkleAlpha(0)).toBe(1)
    expect(sparkleAlpha(SPARKLE_MS / 2)).toBeCloseTo(0.5)
    expect(sparkleAlpha(SPARKLE_MS)).toBe(0)
  })
})
