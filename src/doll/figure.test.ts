import { describe, expect, it } from 'vitest'
import { figureLayout } from './figure'

describe('doll figure', () => {
  it('stacks a head, a body and a dress, with the hem on the feet', () => {
    const height = 300
    const layout = figureLayout(height)

    expect(layout.hair.cy - layout.hair.radius).toBeCloseTo(-height)
    expect(layout.dress.hemY).toBe(0)
    expect(layout.head.radius).toBeGreaterThan(0)
    expect(layout.body.width).toBeGreaterThan(0)
    expect(layout.body.height).toBeGreaterThan(0)
    expect(layout.dress.hemWidth).toBeGreaterThan(layout.dress.topWidth)
    expect(layout.dress.topY).toBeLessThan(0)

    expect(layout.head.cy).toBeLessThan(layout.body.y)
    expect(layout.body.y).toBeLessThan(layout.dress.topY)
    expect(layout.body.y + layout.body.height).toBeLessThan(layout.dress.hemY)
    expect(layout.arms.left.x).toBeLessThan(layout.body.x)
    expect(layout.arms.right.x).toBeGreaterThan(layout.body.x)
    expect(layout.sideHair.x).toBeGreaterThan(0)
    expect(layout.sideHair.width).toBeGreaterThan(0)

    expect(layout.top.y).toBe(layout.body.y)
    expect(layout.top.y + layout.top.height).toBeGreaterThan(layout.dress.topY)
    expect(layout.top.y + layout.top.height).toBeLessThan(layout.dress.hemY)
    expect(layout.shoes.left.y + layout.shoes.left.height).toBe(0)
    expect(layout.shoes.right.x).toBeGreaterThan(0)
    expect(layout.accessory.cx).toBeLessThan(-layout.head.radius)
  })
})
