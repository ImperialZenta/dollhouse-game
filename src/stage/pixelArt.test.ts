import { expect, it } from 'vitest'
import mainSource from '../main.ts?raw'

it('sets pixelArt and roundPixels in the Phaser config', () => {
  expect(mainSource).toMatch(/pixelArt:\s*false/)
  expect(mainSource).toMatch(/roundPixels:\s*false/)
})
