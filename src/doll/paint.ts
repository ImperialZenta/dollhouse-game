import type { DressPart, FigureLayout, RectPart } from './figure'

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

export function paintDress(pen: Pen, dress: DressPart, colour: number): void {
  traceDress(pen, dress)
  pen.fillStyle(colour, 1)
  pen.fillPath()
  pen.lineStyle(Math.max(2, dress.hemWidth * 0.025), OUTLINE, 1)
  traceDress(pen, dress)
  pen.strokePath()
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

export function paintHair(pen: Pen, layout: FigureLayout, colour: number): void {
  pen.fillStyle(colour, 1)
  pen.fillCircle(0, layout.hair.cy - layout.head.cy, layout.hair.radius)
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
