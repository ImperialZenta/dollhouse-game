import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import itemsJson from '../../src/data/items.json'
import { furniturePixelSize } from '../../src/house/layout'
import { furnitureBasePath, furnitureTintPath } from '../../src/furniture/art'
import { parseItems } from '../../src/furniture/items'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function pngSize(path: string): { width: number; height: number; alpha: boolean } {
  const bytes = readFileSync(path)
  expect(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true)
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    alpha: bytes[25] === 6,
  }
}

describe('furniture art files', () => {
  it('ships a base and tint PNG for every catalog piece at the 32 PPU canvas', () => {
    for (const item of parseItems(itemsJson)) {
      const canvas = furniturePixelSize(item.size.width, item.size.height)
      const base = pngSize(join(root, 'public', furnitureBasePath(item.id).slice(1)))
      const tint = pngSize(join(root, 'public', furnitureTintPath(item.id).slice(1)))
      expect(base).toEqual({ width: canvas.width, height: canvas.height, alpha: true })
      expect(tint).toEqual({ width: canvas.width, height: canvas.height, alpha: true })
    }
  })
})
