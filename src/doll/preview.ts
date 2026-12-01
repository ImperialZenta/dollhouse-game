import type { DollColours } from './doll'
import { figureLayout, type FigureLayout } from './figure'
import { DOLL_LAYERS, layerMarks, type ClothingSlot, type DollLayerId, type LayerMark } from './layers'
import type { DollLook, PieceShapes, SlotDyes } from './looks'
import { dressHemLocalY, paintLayer, type Pen } from './paint'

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
export function paintDollPreview(canvas: HTMLCanvasElement, look: DollLook): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const dollHeight = canvas.height * 0.86
  const layout = figureLayout(dollHeight)
  const samples = previewSamples(canvas.width, canvas.height)
  for (const id of DOLL_LAYERS) {
    const name = id === 'face' ? 'skin' : id
    canvas.dataset[`${name}X`] = String(samples[id].x)
    canvas.dataset[`${name}Y`] = String(samples[id].y)
  }
  if (look.dyes.dress.length > 1) {
    const hemY = dressHemLocalY(layout.dress, look.shapes.dress)
    canvas.dataset.dressHemX = String(Math.round(canvas.width / 2))
    canvas.dataset.dressHemY = String(Math.round(canvas.height * 0.94 + hemY))
  } else {
    delete canvas.dataset.dressHemX
    delete canvas.dataset.dressHemY
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.globalAlpha = 1
  ctx.save()
  ctx.translate(canvas.width / 2, canvas.height * 0.94)
  const pen = canvasPen(ctx)
  for (const id of DOLL_LAYERS) {
    if (id === 'hair') {
      ctx.translate(0, layout.head.cy)
    }
    paintLayer(id, pen, layout, look.colours, look.shapes, look.dyes)
  }
  ctx.restore()
}

const ICON_SCALE: Record<ClothingSlot, number> = {
  hair: 1.55,
  top: 3.1,
  dress: 1.35,
  shoes: 6.4,
  accessory: 4.8,
}

/** One piece, large enough to read inside a wardrobe tile. */
export function paintPieceIcon(
  canvas: HTMLCanvasElement,
  slot: ClothingSlot,
  shape: PieceShapes[ClothingSlot],
  colours: readonly string[],
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }
  const size = canvas.width
  const worn = colours.length > 0 ? colours : ['#000000']
  ctx.clearRect(0, 0, size, size)
  const layout = figureLayout(size * ICON_SCALE[slot])
  const anchor = iconAnchor(slot, layout)
  ctx.save()
  ctx.translate(size / 2 - anchor.x, size / 2 - anchor.y)
  paintLayer(slot, canvasPen(ctx), layout, iconColours(slot, worn[0] ?? '#000000'), iconShapes(slot, shape), iconDyes(slot, worn))
  ctx.restore()
}

function iconAnchor(slot: ClothingSlot, layout: FigureLayout): SamplePoint {
  if (slot === 'hair') {
    return { x: layout.head.radius * 0.15, y: layout.hair.cy - layout.head.cy + layout.hair.radius * 0.35 }
  }
  if (slot === 'top') {
    return { x: 0, y: layout.top.y + layout.top.height / 2 }
  }
  if (slot === 'dress') {
    return { x: 0, y: (layout.dress.topY + layout.dress.hemY) / 2 }
  }
  if (slot === 'shoes') {
    return { x: 0, y: layout.shoes.left.y + layout.shoes.left.height / 2 }
  }
  return { x: layout.accessory.cx, y: layout.accessory.cy - layout.head.cy }
}

function iconDyes(slot: ClothingSlot, colours: readonly string[]): SlotDyes {
  const blank = ['#000000']
  return {
    hair: slot === 'hair' ? colours : blank,
    top: slot === 'top' ? colours : blank,
    dress: slot === 'dress' ? colours : blank,
    shoes: slot === 'shoes' ? colours : blank,
    accessory: slot === 'accessory' ? colours : blank,
  }
}

function iconColours(slot: ClothingSlot, colour: string): DollColours {
  return {
    skin: '#000000',
    body: '#000000',
    hair: slot === 'hair' ? colour : '#000000',
    top: slot === 'top' ? colour : '#000000',
    dress: slot === 'dress' ? colour : '#000000',
    shoes: slot === 'shoes' ? colour : '#000000',
    accessory: slot === 'accessory' ? colour : '#000000',
  }
}

function iconShapes(slot: ClothingSlot, shape: PieceShapes[ClothingSlot]): PieceShapes {
  const shapes: PieceShapes = {
    hair: 'bob',
    top: 'shirt',
    dress: 'flare',
    shoes: 'flats',
    accessory: 'bow',
  }
  if (slot === 'hair') {
    shapes.hair = shape as PieceShapes['hair']
  } else if (slot === 'top') {
    shapes.top = shape as PieceShapes['top']
  } else if (slot === 'dress') {
    shapes.dress = shape as PieceShapes['dress']
  } else if (slot === 'shoes') {
    shapes.shoes = shape as PieceShapes['shoes']
  } else {
    shapes.accessory = shape as PieceShapes['accessory']
  }
  return shapes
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
