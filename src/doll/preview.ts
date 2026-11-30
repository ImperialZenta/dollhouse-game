import type { DollColours } from './doll'
import { figureLayout } from './figure'
import { DOLL_LAYERS, layerMarks, type DollLayerId, type LayerMark } from './layers'
import { paintLayer, type Pen } from './paint'

export interface SamplePoint {
  x: number
  y: number
}

/**
 * Points inside each layer, in preview-canvas pixels.
 * The maker smoke test reads these so a colour tap has to change the picture,
 * and so the preview is the same layered doll as the one in the house.
 */
export function previewSamples(width: number, height: number): Record<DollLayerId, SamplePoint> {
  const dollHeight = height * 0.86
  const layout = figureLayout(dollHeight)
  const feetY = height * 0.94
  const originX = width / 2
  const samples = {} as Record<DollLayerId, SamplePoint>
  for (const mark of layerMarks(layout)) {
    samples[mark.id] = markToCanvas(mark, originX, feetY, layout.head.cy)
  }
  return samples
}

/** Grey-box doll for the maker. Feet sit near the bottom of the canvas. */
export function paintDollPreview(canvas: HTMLCanvasElement, colours: DollColours): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const samples = previewSamples(canvas.width, canvas.height)
  for (const id of DOLL_LAYERS) {
    const name = id === 'face' ? 'skin' : id
    canvas.dataset[`${name}X`] = String(samples[id].x)
    canvas.dataset[`${name}Y`] = String(samples[id].y)
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = 1
  const dollHeight = canvas.height * 0.86
  const layout = figureLayout(dollHeight)
  ctx.save()
  ctx.translate(canvas.width / 2, canvas.height * 0.94)
  const pen = canvasPen(ctx)
  for (const id of DOLL_LAYERS) {
    if (id === 'hair') {
      ctx.translate(0, layout.head.cy)
    }
    paintLayer(id, pen, layout, colours)
  }
  ctx.restore()
}

function markToCanvas(mark: LayerMark, originX: number, feetY: number, headY: number): SamplePoint {
  const localY = mark.parent === 'head' ? headY + mark.y : mark.y
  return {
    x: Math.round(originX + mark.x),
    y: Math.round(feetY + localY),
  }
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
