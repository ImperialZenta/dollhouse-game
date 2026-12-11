import Phaser from 'phaser'
import type { DollSnapshot, DollStand } from './doll'
import { figureLayout } from './figure'
import { idlePose, usingPose } from './idle'
import { SIT_FACING, SIT_HEIGHT_SCALE } from './sit'
import { DOLL_LAYERS, layerMarks, layerParent, type DollLayerId, type LayerPoint } from './layers'
import { copyLook, type DollLook } from './looks'
import { paintLayer, type Pen } from './paint'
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
  /** A simple using movement while she stays beside a liked piece. */
  using?: boolean
  /** Looking left and right when nothing matches her tastes. */
  looking?: boolean
  /** Seated on a piece, facing the open front of the room. */
  sitting?: boolean
}

export interface PlayerDollView {
  applyIdle(timeMs: number): void
  setPose(pose: DollPose): void
  /** 1 is solid. The goodbye fade turns a visitor down to 0. */
  setAlpha(alpha: number): void
  read(): DollSnapshot
  /** World position of one point on each layer. Gameplay does not call this. */
  readLayers(): LayerPoint[]
  destroy(): void
}

/**
 * Grey-box doll in world space, drawn as separate layers on one container.
 * The container sits on the floor line, so zoom, scroll, walking and climbing
 * move every layer together. The head only bobs while she is standing still.
 */
export function createPlayerDoll(
  scene: Phaser.Scene,
  stand: DollStand,
  look: DollLook,
  facing: Facing,
  objectName = 'player-doll',
): PlayerDollView {
  const layout = figureLayout(stand.height)
  const container = scene.add.container(stand.feetX, stand.feetY)
  container.setDepth(10)
  container.setScale(facing, 1)
  container.setName(objectName)

  const worn = copyLook(look)
  const marks = layerMarks(layout)
  const nodes = new Map<DollLayerId, Phaser.GameObjects.Graphics>()
  const head = scene.add.container(0, layout.head.cy)
  head.setName('doll-layer-head')

  for (const id of DOLL_LAYERS) {
    const layer = scene.add.graphics()
    layer.setName(`doll-layer-${id}`)
    paintLayer(id, penFor(layer), layout, worn.colours, worn.shapes, worn.dyes)
    nodes.set(id, layer)
    if (layerParent(id) === 'head') {
      head.add(layer)
    } else {
      container.add(layer)
    }
  }
  container.add(head)

  const headRestY = layout.head.cy
  const shoes = nodes.get('shoes') ?? null
  let sway = 0
  let walking = false
  let roomId = stand.roomId
  let floorY = stand.floorY
  let height = stand.height
  let roomHeight = stand.roomHeight
  let facingNow: Facing = facing
  let using = false
  let looking = false
  let sitting = false

  return {
    setPose(pose: DollPose): void {
      sitting = pose.sitting === true
      container.setPosition(pose.feetX, pose.feetY)
      const scaleY = sitting ? SIT_HEIGHT_SCALE : 1
      container.setScale(sitting ? SIT_FACING : pose.facing, scaleY)
      const drop = sitting ? Math.max(0, pose.floorY - pose.feetY) : 0
      shoes?.setY(scaleY > 0 ? drop / scaleY : 0)
      walking = pose.walking
      using = pose.using === true
      looking = pose.looking === true
      roomId = pose.roomId
      floorY = pose.floorY
      height = pose.height
      roomHeight = pose.roomHeight
      facingNow = sitting ? SIT_FACING : pose.facing
    },
    setAlpha(alpha: number): void {
      container.setAlpha(alpha)
    },
    applyIdle(timeMs: number): void {
      if (using && !walking) {
        const pose = usingPose(timeMs)
        sway = pose.swayRadians
        container.setRotation(pose.swayRadians)
        head.setY(headRestY + pose.headBob * height)
        return
      }
      if (walking) {
        sway = 0
        container.setRotation(0)
        head.setY(headRestY)
        return
      }
      const pose = idlePose(timeMs)
      sway = pose.swayRadians * (looking ? 1.4 : 1)
      container.setRotation(sway)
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
        sitting,
        colours: { ...worn.colours },
        pieces: { ...worn.pieces },
        dyes: {
          hair: [...worn.dyes.hair],
          top: [...worn.dyes.top],
          dress: [...worn.dyes.dress],
          shoes: [...worn.dyes.shoes],
          accessory: [...worn.dyes.accessory],
        },
      }
    },
    readLayers(): LayerPoint[] {
      return marks.map((mark) => {
        const node = nodes.get(mark.id)
        if (!node) {
          throw new Error(`doll layer ${mark.id} is missing`)
        }
        const point = node.getWorldTransformMatrix().transformPoint(mark.x, mark.y)
        return { id: mark.id, x: point.x, y: point.y }
      })
    },
    destroy(): void {
      container.destroy(true)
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
