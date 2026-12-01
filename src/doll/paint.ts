import { colourToNumber } from '../house/layout'
import type { DollColours } from './doll'
import type { DressPart, FigureLayout, RectPart } from './figure'
import type { DollLayerId } from './layers'
import type { AccessoryShape, DressShape, HairShape, PieceShapes, ShoeShape, SlotDyes, TopShape } from './looks'

const OUTLINE = 0x6e5340
const EYE = 0x3f3a34

/** The drawing calls shared by the house doll and the maker preview. */
export interface Pen {
  fillStyle(colour: number, alpha: number): void
  lineStyle(width: number, colour: number, alpha: number): void
  fillRoundedRect(x: number, y: number, width: number, height: number, radius: number): void
  strokeRoundedRect(x: number, y: number, width: number, height: number, radius: number): void
  fillCircle(x: number, y: number, radius: number): void
  strokeCircle(x: number, y: number, radius: number): void
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  arc(x: number, y: number, radius: number, start: number, end: number, anticlockwise: boolean): void
  closePath(): void
  fillPath(): void
  strokePath(): void
}

/**
 * Where the hem dye starts, as a fraction down the skirt.
 * The dress layer sample sits above this for every dress shape.
 */
export const DRESS_HEM_START = 0.72

/** A point inside the hem, above the shoes. */
export const DRESS_HEM_SAMPLE = 0.84

/** Paints one placeholder layer. Callers draw DOLL_LAYERS in order, back to front. */
export function paintLayer(
  id: DollLayerId,
  pen: Pen,
  layout: FigureLayout,
  colours: DollColours,
  shapes: PieceShapes,
  dyes: SlotDyes,
): void {
  if (id === 'shoes') {
    paintShoes(pen, layout, slotColour(colours.shoes, dyes.shoes), shapes.shoes)
    return
  }
  if (id === 'dress') {
    const dress = dyes.dress.length > 0 ? dyes.dress : [colours.dress]
    paintDress(pen, layout.dress, dress.map(colourToNumber), shapes.dress)
    return
  }
  if (id === 'body') {
    paintBody(pen, layout, colourToNumber(colours.body), colourToNumber(colours.skin))
    return
  }
  if (id === 'top') {
    paintTop(pen, layout, slotColour(colours.top, dyes.top), shapes.top)
    return
  }
  if (id === 'hair') {
    paintHair(pen, layout, slotColour(colours.hair, dyes.hair), shapes.hair)
    return
  }
  if (id === 'face') {
    paintFace(pen, layout, colourToNumber(colours.skin))
    return
  }
  paintAccessory(pen, layout, slotColour(colours.accessory, dyes.accessory), shapes.accessory)
}

/** Feet-space y of a point in the hem dye, for the worn dress shape. */
export function dressHemLocalY(dress: DressPart, shape: DressShape): number {
  const worn = dressPart(dress, shape)
  return worn.topY + (worn.hemY - worn.topY) * DRESS_HEM_SAMPLE
}

const STRIPE = 0xf4efe6

export function paintShoes(pen: Pen, layout: FigureLayout, colour: number, shape: ShoeShape): void {
  const radius = Math.min(8, layout.shoes.left.height * 0.45)
  pen.fillStyle(colour, 1)
  fillRound(pen, shoeRect(layout.shoes.left, shape), radius)
  fillRound(pen, shoeRect(layout.shoes.right, shape), radius)
  if (shape === 'sneakers') {
    pen.fillStyle(STRIPE, 1)
    fillRound(pen, stripeRect(layout.shoes.left), Math.min(4, layout.shoes.left.height * 0.2))
    fillRound(pen, stripeRect(layout.shoes.right), Math.min(4, layout.shoes.right.height * 0.2))
  }
}

export function paintTop(pen: Pen, layout: FigureLayout, colour: number, shape: TopShape): void {
  const top = layout.top
  if (shape === 'vest') {
    paintVest(pen, top, colour)
    return
  }
  const worn = shape === 'sweater' ? sweaterRect(top) : top
  const radius = Math.min(10, worn.width * 0.2)
  pen.fillStyle(colour, 1)
  fillRound(pen, worn, radius)
  pen.lineStyle(Math.max(2, worn.width * 0.04), OUTLINE, 1)
  pen.strokeRoundedRect(worn.x, worn.y, worn.width, worn.height, radius)
}

export function paintAccessory(pen: Pen, layout: FigureLayout, colour: number, shape: AccessoryShape): void {
  if (shape === 'flower') {
    paintFlower(pen, layout, colour)
    return
  }
  if (shape === 'band') {
    paintBand(pen, layout, colour)
    return
  }
  const bow = layout.accessory
  const cx = bow.cx
  const cy = bow.cy - layout.head.cy
  const lobe = bow.radius * 0.62
  pen.fillStyle(colour, 1)
  pen.fillCircle(cx - lobe, cy, lobe)
  pen.fillCircle(cx + lobe, cy, lobe)
  pen.fillCircle(cx, cy, bow.radius * 0.38)
  pen.lineStyle(Math.max(2, bow.radius * 0.12), OUTLINE, 1)
  pen.strokeCircle(cx, cy, bow.radius * 0.38)
}

export function paintDress(pen: Pen, dress: DressPart, colours: readonly number[], shape: DressShape): void {
  const worn = dressPart(dress, shape)
  const primary = colours[0]
  if (primary === undefined) {
    return
  }
  const secondary = colours[1]
  if (secondary === undefined) {
    fillDress(pen, worn, primary)
    return
  }
  const splitY = worn.topY + (worn.hemY - worn.topY) * DRESS_HEM_START
  const splitWidth = widthAt(worn.topY, worn.topWidth, worn.hemY, worn.hemWidth, splitY)
  fillBand(pen, worn.topY, worn.topWidth, splitY, splitWidth, primary, worn.hemWidth)
  fillBand(pen, splitY, splitWidth, worn.hemY, worn.hemWidth, secondary, worn.hemWidth)
}

export function paintBody(pen: Pen, layout: FigureLayout, bodyColour: number, skin: number): void {
  const radius = Math.min(10, layout.arms.left.width * 0.45)
  pen.fillStyle(skin, 1)
  fillRound(pen, layout.arms.left, radius)
  fillRound(pen, layout.arms.right, radius)
  pen.fillStyle(bodyColour, 1)
  fillRound(pen, layout.body, Math.min(12, layout.body.width * 0.35))
  pen.lineStyle(Math.max(2, layout.body.width * 0.08), OUTLINE, 1)
  pen.strokeRoundedRect(
    layout.body.x,
    layout.body.y,
    layout.body.width,
    layout.body.height,
    Math.min(12, layout.body.width * 0.35),
  )
}

export function paintHair(pen: Pen, layout: FigureLayout, colour: number, shape: HairShape): void {
  const centreY = layout.hair.cy - layout.head.cy
  pen.fillStyle(colour, 1)
  if (shape === 'bun') {
    pen.fillCircle(0, centreY, layout.hair.radius * 0.78)
    pen.fillCircle(0, centreY - layout.hair.radius * 1.05, layout.hair.radius * 0.42)
    return
  }
  pen.fillCircle(0, centreY, layout.hair.radius)
  if (shape === 'ponytail') {
    const headR = layout.head.radius
    pen.fillRoundedRect(headR * 0.35, centreY + headR * 0.15, headR * 0.55, headR * 2.5, headR * 0.28)
    return
  }
  const lock = layout.sideHair
  pen.fillRoundedRect(lock.x, lock.y - layout.head.cy, lock.width, lock.height, Math.max(2, lock.width * 0.4))
}

export function paintFace(pen: Pen, layout: FigureLayout, skin: number): void {
  const radius = layout.head.radius
  pen.fillStyle(skin, 1)
  pen.fillCircle(0, 0, radius)
  pen.lineStyle(Math.max(2, radius * 0.08), OUTLINE, 1)
  pen.strokeCircle(0, 0, radius)

  const eyeX = radius * 0.36
  const eyeY = radius * 0.08
  const eyeR = Math.max(2, radius * 0.11)
  pen.fillStyle(EYE, 1)
  pen.fillCircle(-eyeX, eyeY, eyeR)
  pen.fillCircle(eyeX, eyeY, eyeR)

  pen.lineStyle(Math.max(2, radius * 0.08), EYE, 1)
  pen.beginPath()
  pen.arc(0, radius * 0.22, radius * 0.28, 0.4, Math.PI - 0.4, false)
  pen.strokePath()
}

function dressPart(dress: DressPart, shape: DressShape): DressPart {
  if (shape === 'straight') {
    return { ...dress, hemWidth: dress.topWidth * 1.12 }
  }
  if (shape === 'full') {
    const drop = dress.hemY - dress.topY
    return {
      topY: dress.topY - drop * 0.22,
      hemY: dress.hemY,
      topWidth: dress.topWidth * 0.9,
      hemWidth: dress.hemWidth * 1.22,
    }
  }
  return dress
}

function sweaterRect(top: RectPart): RectPart {
  return {
    x: top.x - top.width * 0.04,
    y: top.y,
    width: top.width * 1.08,
    height: top.height * 1.5,
  }
}

function paintVest(pen: Pen, top: RectPart, colour: number): void {
  const midX = top.x + top.width / 2
  const topW = top.width
  const hemW = top.width * 0.62
  const y0 = top.y
  const y1 = top.y + top.height
  pen.beginPath()
  pen.moveTo(midX - topW / 2, y0)
  pen.lineTo(midX + topW / 2, y0)
  pen.lineTo(midX + hemW / 2, y1)
  pen.lineTo(midX - hemW / 2, y1)
  pen.closePath()
  pen.fillStyle(colour, 1)
  pen.fillPath()
  pen.lineStyle(Math.max(2, top.width * 0.04), OUTLINE, 1)
  pen.beginPath()
  pen.moveTo(midX - topW / 2, y0)
  pen.lineTo(midX + topW / 2, y0)
  pen.lineTo(midX + hemW / 2, y1)
  pen.lineTo(midX - hemW / 2, y1)
  pen.closePath()
  pen.strokePath()
}

function shoeRect(shoe: RectPart, shape: ShoeShape): RectPart {
  if (shape !== 'boots') {
    return shoe
  }
  const height = shoe.height * 2.7
  return { x: shoe.x, y: shoe.y + shoe.height - height, width: shoe.width, height }
}

function stripeRect(shoe: RectPart): RectPart {
  return {
    x: shoe.x + shoe.width * 0.08,
    y: shoe.y + shoe.height * 0.12,
    width: shoe.width * 0.84,
    height: shoe.height * 0.28,
  }
}

function paintFlower(pen: Pen, layout: FigureLayout, colour: number): void {
  const bow = layout.accessory
  const cx = bow.cx
  const cy = bow.cy - layout.head.cy
  const petal = bow.radius * 0.55
  pen.fillStyle(colour, 1)
  for (let index = 0; index < 5; index += 1) {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2
    pen.fillCircle(cx + Math.cos(angle) * petal, cy + Math.sin(angle) * petal, petal * 0.72)
  }
  pen.fillCircle(cx, cy, bow.radius * 0.42)
  pen.lineStyle(Math.max(2, bow.radius * 0.1), OUTLINE, 1)
  pen.strokeCircle(cx, cy, bow.radius * 0.42)
}

function paintBand(pen: Pen, layout: FigureLayout, colour: number): void {
  const headR = layout.head.radius
  const markX = layout.accessory.cx
  const markY = layout.accessory.cy - layout.head.cy
  const height = headR * 0.32
  const band: RectPart = {
    x: -headR * 1.05,
    y: -headR * 0.78,
    width: headR * 2.1,
    height,
  }
  const knot = headR * 0.22
  pen.fillStyle(colour, 1)
  fillRound(pen, band, height / 2)
  pen.fillCircle(markX, markY, knot)
  pen.lineStyle(Math.max(2, height * 0.14), OUTLINE, 1)
  pen.strokeRoundedRect(band.x, band.y, band.width, band.height, height / 2)
  pen.strokeCircle(markX, markY, knot)
}

function slotColour(fallback: string, dyes: readonly string[]): number {
  return colourToNumber(dyes[0] ?? fallback)
}

function fillDress(pen: Pen, dress: DressPart, colour: number): void {
  traceDress(pen, dress)
  pen.fillStyle(colour, 1)
  pen.fillPath()
  pen.lineStyle(Math.max(2, dress.hemWidth * 0.025), OUTLINE, 1)
  traceDress(pen, dress)
  pen.strokePath()
}

function fillBand(
  pen: Pen,
  topY: number,
  topWidth: number,
  bottomY: number,
  bottomWidth: number,
  colour: number,
  outlineWidth: number,
): void {
  traceBand(pen, topY, topWidth, bottomY, bottomWidth)
  pen.fillStyle(colour, 1)
  pen.fillPath()
  pen.lineStyle(Math.max(2, outlineWidth * 0.025), OUTLINE, 1)
  traceBand(pen, topY, topWidth, bottomY, bottomWidth)
  pen.strokePath()
}

function widthAt(topY: number, topWidth: number, bottomY: number, bottomWidth: number, y: number): number {
  const span = bottomY - topY
  if (span === 0) {
    return topWidth
  }
  const t = (y - topY) / span
  return topWidth + (bottomWidth - topWidth) * t
}

function traceBand(pen: Pen, topY: number, topWidth: number, bottomY: number, bottomWidth: number): void {
  pen.beginPath()
  pen.moveTo(-topWidth / 2, topY)
  pen.lineTo(topWidth / 2, topY)
  pen.lineTo(bottomWidth / 2, bottomY)
  pen.lineTo(-bottomWidth / 2, bottomY)
  pen.closePath()
}

function traceDress(pen: Pen, dress: DressPart): void {
  pen.beginPath()
  pen.moveTo(-dress.topWidth / 2, dress.topY)
  pen.lineTo(dress.topWidth / 2, dress.topY)
  pen.lineTo(dress.hemWidth / 2, dress.hemY)
  pen.lineTo(-dress.hemWidth / 2, dress.hemY)
  pen.closePath()
}

function fillRound(pen: Pen, rect: RectPart, radius: number): void {
  pen.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, radius)
}
