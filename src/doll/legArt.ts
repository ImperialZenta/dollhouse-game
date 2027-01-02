import { DOLL_ART_HEIGHT, DOLL_ART_HOUSE_SCALE, DOLL_ART_WIDTH } from './art'

export type LegSide = 'left' | 'right'

export interface LegPivot {
  x: number
  y: number
  foot: { x: number; y: number }
}

/** Hip and sole pixels on the 768 x 1024 master, matching public/assets/doll/leg-pivots.json. */
export const LEG_PIVOTS: Record<LegSide, LegPivot> = {
  left: { x: 347, y: 705, foot: { x: 359, y: 1023 } },
  right: { x: 423, y: 705, foot: { x: 454, y: 1014 } },
}

export function legArtUrl(side: LegSide): string {
  return `/assets/doll/leg-${side}.png`
}

export function legArtKey(side: LegSide): string {
  return `doll-art-stand-leg-${side}`
}

export function legArtFiles(): { side: LegSide; url: string }[] {
  return [
    { side: 'left', url: legArtUrl('left') },
    { side: 'right', url: legArtUrl('right') },
  ]
}

/** House-space hip, with the standing body origin at the soles. */
export function legPivotLocal(side: LegSide): { x: number; y: number } {
  const pivot = LEG_PIVOTS[side]
  return {
    x: (pivot.x - DOLL_ART_WIDTH / 2) * DOLL_ART_HOUSE_SCALE,
    y: (pivot.y - DOLL_ART_HEIGHT) * DOLL_ART_HOUSE_SCALE,
  }
}

/** House-space rest sole, facing right. */
export function legFootLocal(side: LegSide): { x: number; y: number } {
  const foot = LEG_PIVOTS[side].foot
  return {
    x: (foot.x - DOLL_ART_WIDTH / 2) * DOLL_ART_HOUSE_SCALE,
    y: (foot.y - DOLL_ART_HEIGHT) * DOLL_ART_HOUSE_SCALE,
  }
}

export function legLengthHouse(side: LegSide): number {
  const hip = legPivotLocal(side)
  const foot = legFootLocal(side)
  return Math.hypot(foot.x - hip.x, foot.y - hip.y)
}

/**
 * Split a standing shoe canvas into left and right pieces on the same master.
 * Each opaque pixel goes to the nearer sole, so overlapping boots stay whole.
 */
export function splitShoeCanvas(source: HTMLCanvasElement, side: LegSide): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = DOLL_ART_WIDTH
  canvas.height = DOLL_ART_HEIGHT
  const ctx = canvas.getContext('2d')
  const src = source.getContext('2d')
  if (!ctx || !src) {
    return canvas
  }
  const pixels = src.getImageData(0, 0, DOLL_ART_WIDTH, DOLL_ART_HEIGHT)
  const data = pixels.data
  const leftSole = soleCentre(data, 'left')
  const rightSole = soleCentre(data, 'right')
  for (let y = 0; y < DOLL_ART_HEIGHT; y += 1) {
    for (let x = 0; x < DOLL_ART_WIDTH; x += 1) {
      const i = (y * DOLL_ART_WIDTH + x) * 4
      if ((data[i + 3] ?? 0) === 0) {
        continue
      }
      const toLeft = Math.hypot(x - leftSole.x, y - leftSole.y)
      const toRight = Math.hypot(x - rightSole.x, y - rightSole.y)
      const mine = side === 'left' ? toLeft <= toRight : toRight < toLeft
      if (!mine) {
        data[i] = 0
        data[i + 1] = 0
        data[i + 2] = 0
        data[i + 3] = 0
      }
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

function soleCentre(data: Uint8ClampedArray, side: LegSide): { x: number; y: number } {
  const fallback = LEG_PIVOTS[side].foot
  let minY = DOLL_ART_HEIGHT
  for (let y = DOLL_ART_HEIGHT - 1; y >= 0; y -= 1) {
    for (let x = 0; x < DOLL_ART_WIDTH; x += 1) {
      if ((data[(y * DOLL_ART_WIDTH + x) * 4 + 3] ?? 0) > 8) {
        minY = y
        break
      }
    }
    if (minY < DOLL_ART_HEIGHT) {
      break
    }
  }
  if (minY >= DOLL_ART_HEIGHT) {
    return fallback
  }
  const bandTop = Math.max(0, minY - 18)
  let sumX = 0
  let sumY = 0
  let count = 0
  const mid = DOLL_ART_WIDTH / 2
  for (let y = bandTop; y <= minY; y += 1) {
    for (let x = 0; x < DOLL_ART_WIDTH; x += 1) {
      if ((data[(y * DOLL_ART_WIDTH + x) * 4 + 3] ?? 0) <= 8) {
        continue
      }
      if (side === 'left' ? x >= mid : x < mid) {
        continue
      }
      sumX += x
      sumY += y
      count += 1
    }
  }
  if (count === 0) {
    return fallback
  }
  return { x: sumX / count, y: sumY / count }
}
