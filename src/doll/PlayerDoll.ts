import Phaser from 'phaser'
import { colourToNumber } from '../house/layout'
import type { DollColours, DollSnapshot, DollStand } from './doll'
import { figureLayout, type DressPart, type FigureLayout, type RectPart } from './figure'
import { idlePose } from './idle'

const OUTLINE = 0x6e5340
const EYE = 0x3f3a34

export interface PlayerDollView {
  applyIdle(timeMs: number): void
  read(): DollSnapshot
}

/**
 * Grey-box doll in world space: a head, a body and a dress.
 * The container sits on the floor line, so zoom and scroll move her with the house.
 */
export function createPlayerDoll(scene: Phaser.Scene, stand: DollStand, colours: DollColours): PlayerDollView {
  const layout = figureLayout(stand.height)
  const container = scene.add.container(stand.feetX, stand.feetY)
  container.setDepth(10)
  container.setName('player-doll')

  const dress = scene.add.graphics()
  paintDress(dress, layout.dress, colourToNumber(colours.dress))
  const body = scene.add.graphics()
  paintBody(body, layout, colourToNumber(colours.body), colourToNumber(colours.skin))

  const head = scene.add.container(0, layout.head.cy)
  const hair = scene.add.graphics()
  paintHair(hair, layout, colourToNumber(colours.hair))
  const face = scene.add.graphics()
  paintFace(face, layout, colourToNumber(colours.skin))
  head.add(hair)
  head.add(face)

  container.add(dress)
  container.add(body)
  container.add(head)

  const headRestY = layout.head.cy
  let sway = 0

  return {
    applyIdle(timeMs: number): void {
      const pose = idlePose(timeMs)
      sway = pose.swayRadians
      container.setRotation(pose.swayRadians)
      head.setY(headRestY + pose.headBob * stand.height)
    },
    read(): DollSnapshot {
      return {
        roomId: stand.roomId,
        feetX: container.x,
        feetY: container.y,
        floorY: stand.floorY,
        height: stand.height,
        roomHeight: stand.roomHeight,
        sway,
      }
    },
  }
}

function paintDress(g: Phaser.GameObjects.Graphics, dress: DressPart, colour: number): void {
  traceDress(g, dress)
  g.fillStyle(colour, 1)
  g.fillPath()
  g.lineStyle(Math.max(2, dress.hemWidth * 0.025), OUTLINE, 1)
  traceDress(g, dress)
  g.strokePath()
}

function traceDress(g: Phaser.GameObjects.Graphics, dress: DressPart): void {
  g.beginPath()
  g.moveTo(-dress.topWidth / 2, dress.topY)
  g.lineTo(dress.topWidth / 2, dress.topY)
  g.lineTo(dress.hemWidth / 2, dress.hemY)
  g.lineTo(-dress.hemWidth / 2, dress.hemY)
  g.closePath()
}

function paintBody(g: Phaser.GameObjects.Graphics, layout: FigureLayout, bodyColour: number, skin: number): void {
  const radius = Math.min(10, layout.arms.left.width * 0.45)
  g.fillStyle(skin, 1)
  fillRound(g, layout.arms.left, radius)
  fillRound(g, layout.arms.right, radius)
  g.fillStyle(bodyColour, 1)
  fillRound(g, layout.body, Math.min(12, layout.body.width * 0.35))
  g.lineStyle(Math.max(2, layout.body.width * 0.08), OUTLINE, 1)
  g.strokeRoundedRect(
    layout.body.x,
    layout.body.y,
    layout.body.width,
    layout.body.height,
    Math.min(12, layout.body.width * 0.35),
  )
}

function fillRound(g: Phaser.GameObjects.Graphics, rect: RectPart, radius: number): void {
  g.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, radius)
}

function paintHair(g: Phaser.GameObjects.Graphics, layout: FigureLayout, colour: number): void {
  g.fillStyle(colour, 1)
  g.fillCircle(0, layout.hair.cy - layout.head.cy, layout.hair.radius)
}

function paintFace(g: Phaser.GameObjects.Graphics, layout: FigureLayout, skin: number): void {
  const radius = layout.head.radius
  g.fillStyle(skin, 1)
  g.fillCircle(0, 0, radius)
  g.lineStyle(Math.max(2, radius * 0.08), OUTLINE, 1)
  g.strokeCircle(0, 0, radius)

  const eyeX = radius * 0.36
  const eyeY = radius * 0.08
  const eyeR = Math.max(2, radius * 0.11)
  g.fillStyle(EYE, 1)
  g.fillCircle(-eyeX, eyeY, eyeR)
  g.fillCircle(eyeX, eyeY, eyeR)

  g.lineStyle(Math.max(2, radius * 0.08), EYE, 1)
  g.beginPath()
  g.arc(0, radius * 0.22, radius * 0.28, 0.4, Math.PI - 0.4, false)
  g.strokePath()
}
