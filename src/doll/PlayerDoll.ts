import Phaser from 'phaser'
import { colourToNumber } from '../house/layout'
import type { DollColours, DollSnapshot, DollStand } from './doll'
import { figureLayout } from './figure'
import { idlePose } from './idle'
import { paintBody, paintDress, paintFace, paintHair, type Pen } from './paint'
import type { Facing } from './walk'

export interface DollPose {
  feetX: number
  feetY: number
  floorY: number
  roomId: string
  height: number
  roomHeight: number
  facing: Facing
  walking: boolean
}

export interface PlayerDollView {
  applyIdle(timeMs: number): void
  setPose(pose: DollPose): void
  read(): DollSnapshot
}

/**
 * Grey-box doll in world space: a head, a body and a dress.
 * The container sits on the floor line, so zoom and scroll move her with the house.
 */
export function createPlayerDoll(
  scene: Phaser.Scene,
  stand: DollStand,
  colours: DollColours,
  facing: Facing,
): PlayerDollView {
  const layout = figureLayout(stand.height)
  const container = scene.add.container(stand.feetX, stand.feetY)
  container.setDepth(10)
  container.setScale(facing, 1)
  container.setName('player-doll')

  const worn: DollColours = { ...colours }
  const dress = scene.add.graphics()
  paintDress(penFor(dress), layout.dress, colourToNumber(worn.dress))
  const body = scene.add.graphics()
  paintBody(penFor(body), layout, colourToNumber(worn.body), colourToNumber(worn.skin))

  const head = scene.add.container(0, layout.head.cy)
  const hair = scene.add.graphics()
  paintHair(penFor(hair), layout, colourToNumber(worn.hair))
  const face = scene.add.graphics()
  paintFace(penFor(face), layout, colourToNumber(worn.skin))
  head.add(hair)
  head.add(face)

  container.add(dress)
  container.add(body)
  container.add(head)

  const headRestY = layout.head.cy
  let sway = 0
  let walking = false
  let roomId = stand.roomId
  let floorY = stand.floorY
  let height = stand.height
  let roomHeight = stand.roomHeight
  let facingNow: Facing = facing

  return {
    setPose(pose: DollPose): void {
      container.setPosition(pose.feetX, pose.feetY)
      container.setScale(pose.facing, 1)
      walking = pose.walking
      roomId = pose.roomId
      floorY = pose.floorY
      height = pose.height
      roomHeight = pose.roomHeight
      facingNow = pose.facing
    },
    applyIdle(timeMs: number): void {
      if (walking) {
        sway = 0
        container.setRotation(0)
        head.setY(headRestY)
        return
      }
      const pose = idlePose(timeMs)
      sway = pose.swayRadians
      container.setRotation(pose.swayRadians)
      head.setY(headRestY + pose.headBob * height)
    },
    read(): DollSnapshot {
      return {
        roomId,
        feetX: container.x,
        feetY: container.y,
        floorY,
        height,
        roomHeight,
        sway,
        facing: facingNow,
        walking,
        colours: worn,
      }
    },
  }
}

function penFor(g: Phaser.GameObjects.Graphics): Pen {
  return {
    fillStyle(colour: number, alpha: number): void {
      g.fillStyle(colour, alpha)
    },
    lineStyle(width: number, colour: number, alpha: number): void {
      g.lineStyle(width, colour, alpha)
    },
    fillRoundedRect(x: number, y: number, width: number, height: number, radius: number): void {
      g.fillRoundedRect(x, y, width, height, radius)
    },
    strokeRoundedRect(x: number, y: number, width: number, height: number, radius: number): void {
      g.strokeRoundedRect(x, y, width, height, radius)
    },
    fillCircle(x: number, y: number, radius: number): void {
      g.fillCircle(x, y, radius)
    },
    strokeCircle(x: number, y: number, radius: number): void {
      g.strokeCircle(x, y, radius)
    },
    beginPath(): void {
      g.beginPath()
    },
    moveTo(x: number, y: number): void {
      g.moveTo(x, y)
    },
    lineTo(x: number, y: number): void {
      g.lineTo(x, y)
    },
    arc(x: number, y: number, radius: number, start: number, end: number, anticlockwise: boolean): void {
      g.arc(x, y, radius, start, end, anticlockwise)
    },
    closePath(): void {
      g.closePath()
    },
    fillPath(): void {
      g.fillPath()
    },
    strokePath(): void {
      g.strokePath()
    },
  }
}
