import { describe, expect, it } from 'vitest'
import itemsJson from '../data/items.json'
import { furniturePixelSize } from '../house/layout'
import { furnitureArtUrl, furnitureBaseKey, furnitureTintKey } from './art'
import { parseItems } from './items'

const ITEMS = parseItems(itemsJson)

const CANVAS: Record<string, { width: number; height: number }> = {
  bed: { width: 768, height: 358 },
  table: { width: 563, height: 307 },
  chair: { width: 256, height: 333 },
  sofa: { width: 819, height: 333 },
  lamp: { width: 179, height: 461 },
  bookshelf: { width: 358, height: 563 },
  stove: { width: 410, height: 384 },
  fridge: { width: 307, height: 538 },
  rug: { width: 666, height: 410 },
  plant: { width: 230, height: 410 },
  wardrobe: { width: 410, height: 563 },
  desk: { width: 512, height: 307 },
}

describe('furniture art files', () => {
  it('names a 256 PPU base and tint path for every catalog piece', () => {
    expect(ITEMS).toHaveLength(12)
    for (const item of ITEMS) {
      const canvas = furniturePixelSize(item.size.width, item.size.height)
      expect(canvas).toEqual(CANVAS[item.id])
      expect(furnitureArtUrl(item.id)).toBe(`/assets/furniture/${item.id}.png`)
      expect(furnitureArtUrl(item.id, true)).toBe(`/assets/furniture/${item.id}-tint.png`)
      expect(furnitureBaseKey(item.id)).toBe(`furniture-art-${item.id}`)
      expect(furnitureTintKey(item.id)).toBe(`furniture-art-${item.id}-tint`)
    }
  })
})
