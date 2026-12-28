import { colourToNumber } from '../house/layout'
import { DOLL_ART_HEM_ROW, DOLL_ART_HEIGHT, DOLL_ART_WIDTH } from './art'
import type { DollLayerId } from './layers'

const OUTLINE_LUMA = 96

export interface DyePaint {
  layer: DollLayerId
  skin: string
  dyes: readonly string[]
}

/**
 * Multiply a dye onto light cloth and leave dark outlines readable.
 * A dress uses the first dye on the bodice and the second on the hem.
 */
export function dyeDollLayer(source: CanvasImageSource, paint: DyePaint): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = DOLL_ART_WIDTH
  canvas.height = DOLL_ART_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return canvas
  }
  ctx.drawImage(source, 0, 0, DOLL_ART_WIDTH, DOLL_ART_HEIGHT)
  const pixels = ctx.getImageData(0, 0, DOLL_ART_WIDTH, DOLL_ART_HEIGHT)
  const data = pixels.data
  const skin = channels(paint.skin)
  const first = channels(paint.dyes[0] ?? '#ffffff')
  const second = channels(paint.dyes[1] ?? paint.dyes[0] ?? '#ffffff')
  for (let y = 0; y < DOLL_ART_HEIGHT; y += 1) {
    for (let x = 0; x < DOLL_ART_WIDTH; x += 1) {
      const i = (y * DOLL_ART_WIDTH + x) * 4
      const alpha = data[i + 3] ?? 0
      if (alpha === 0) {
        continue
      }
      const r = data[i] ?? 0
      const g = data[i + 1] ?? 0
      const b = data[i + 2] ?? 0
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
      if (luma < OUTLINE_LUMA) {
        continue
      }
      const dye = dyeFor(paint.layer, y, skin, first, second)
      data[i] = Math.round((r * dye.r) / 255)
      data[i + 1] = Math.round((g * dye.g) / 255)
      data[i + 2] = Math.round((b * dye.b) / 255)
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

function dyeFor(
  layer: DollLayerId,
  y: number,
  skin: { r: number; g: number; b: number },
  first: { r: number; g: number; b: number },
  second: { r: number; g: number; b: number },
): { r: number; g: number; b: number } {
  if (layer === 'body' || layer === 'face') {
    return skin
  }
  if (layer === 'dress' && y >= DOLL_ART_HEM_ROW) {
    return second
  }
  return first
}

function channels(colour: string): { r: number; g: number; b: number } {
  const value = colourToNumber(colour)
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  }
}
