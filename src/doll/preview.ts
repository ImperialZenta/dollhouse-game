import { colourToNumber } from '../house/layout'
import type { DollColours } from './doll'
import { figureLayout } from './figure'
import { paintBody, paintDress, paintFace, paintHair, type Pen } from './paint'

export interface SamplePoint {
  x: number
  y: number
}

/**
 * Points inside the hair, the face and the skirt, in preview-canvas pixels.
 * The maker smoke test reads these so a colour tap has to change the picture.
 */
export function previewSamples(width: number, height: number): { hair: SamplePoint; skin: SamplePoint; dress: SamplePoint } {
  const dollHeight = height * 0.86
  const layout = figureLayout(dollHeight)
  const feetY = height * 0.94
  const x = Math.round(width / 2)
  return {
    hair: { x, y: Math.round(feetY + layout.hair.cy - layout.hair.radius * 0.93) },
    skin: { x, y: Math.round(feetY + layout.head.cy) },
    dress: { x, y: Math.round(feetY + layout.dress.topY / 2) },
  }
}

/** Grey-box doll for the maker. Feet sit near the bottom of the canvas. */
export function paintDollPreview(canvas: HTMLCanvasElement, colours: DollColours): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const samples = previewSamples(canvas.width, canvas.height)
  canvas.dataset.hairX = String(samples.hair.x)
  canvas.dataset.hairY = String(samples.hair.y)
  canvas.dataset.skinX = String(samples.skin.x)
  canvas.dataset.skinY = String(samples.skin.y)
  canvas.dataset.dressX = String(samples.dress.x)
  canvas.dataset.dressY = String(samples.dress.y)

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = 1
  const dollHeight = canvas.height * 0.86
  const layout = figureLayout(dollHeight)
  ctx.save()
  ctx.translate(canvas.width / 2, canvas.height * 0.94)
  const pen = canvasPen(ctx)
  paintDress(pen, layout.dress, colourToNumber(colours.dress))
  paintBody(pen, layout, colourToNumber(colours.body), colourToNumber(colours.skin))
  ctx.translate(0, layout.head.cy)
  paintHair(pen, layout, colourToNumber(colours.hair))
  paintFace(pen, layout, colourToNumber(colours.skin))
  ctx.restore()
}

function canvasPen(ctx: CanvasRenderingContext2D): Pen {
  return {
    fillStyle(colour: number, alpha: number): void {
      ctx.fillStyle = cssColour(colour)
      ctx.globalAlpha = alpha
    },
    lineStyle(width: number, colour: number, alpha: number): void {
      ctx.strokeStyle = cssColour(colour)
      ctx.lineWidth = width
      ctx.globalAlpha = alpha
    },
    fillRoundedRect(x: number, y: number, width: number, height: number, radius: number): void {
      ctx.beginPath()
      ctx.roundRect(x, y, width, height, radius)
      ctx.fill()
    },
    strokeRoundedRect(x: number, y: number, width: number, height: number, radius: number): void {
      ctx.beginPath()
      ctx.roundRect(x, y, width, height, radius)
      ctx.stroke()
    },
    fillCircle(x: number, y: number, radius: number): void {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
    },
    strokeCircle(x: number, y: number, radius: number): void {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.stroke()
    },
    beginPath(): void {
      ctx.beginPath()
    },
    moveTo(x: number, y: number): void {
      ctx.moveTo(x, y)
    },
    lineTo(x: number, y: number): void {
      ctx.lineTo(x, y)
    },
    arc(x: number, y: number, radius: number, start: number, end: number, anticlockwise: boolean): void {
      ctx.arc(x, y, radius, start, end, anticlockwise)
    },
    closePath(): void {
      ctx.closePath()
    },
    fillPath(): void {
      ctx.fill()
    },
    strokePath(): void {
      ctx.stroke()
    },
  }
}

function cssColour(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`
}
