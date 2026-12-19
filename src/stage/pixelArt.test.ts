import { expect, it } from 'vitest'
import mainSource from '../main.ts?raw'

it('sets pixelArt and roundPixels in the Phaser config', () => {
  expect(mainSource).toMatch(/pixelArt:\s*true/)
  expect(mainSource).toMatch(/roundPixels:\s*true/)
})

it('loads images with HTMLImageElement so Phaser does not mint blob URLs', () => {
  expect(mainSource).toMatch(/imageLoadType:\s*'HTMLImageElement'/)
})
