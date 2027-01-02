import Phaser from 'phaser'
import type { DollSnapshot, DollStand } from './doll'
import {
  DOLL_ART_HEIGHT,
  DOLL_ART_HOUSE_SCALE,
  DOLL_ART_SIT_SEAT_ROW,
  DOLL_ART_WIDTH,
  dollArtKey,
  dollArtUrl,
  dollImage,
  dollLayerPiece,
  type DollPoseKind,
} from './art'
import { dyeDollLayer } from './dyeArt'
import { figureLayout } from './figure'
import { hairDrive, restHairSpring, stepHairSpring, type HairSpring } from './hairMotion'
import { hairLayerKey, hairLayerUrl, hairPivot, hairPivotLocal } from './hairPivots'
import { idlePose, usingPose } from './idle'
import { legArtKey, legPivotLocal, splitShoeCanvas, type LegSide } from './legArt'
import { restGait, sampleGait, type FootPose } from './legWalk'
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
  /** Illustrated layers that are showing, back to front. Gameplay does not call this. */
  readArtOrder(): DollLayerId[]
  destroy(): void
}

/**
 * Doll in world space, drawn as separate layers on one container.
 * Illustrated 512 px/unit layers draw at half size when their PNG is present.
 * A missing PNG keeps the grey-box shape for that layer.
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
  const sprites = new Map<DollLayerId, Phaser.GameObjects.Image>()
  let hairBack: Phaser.GameObjects.Image | null = null
  let hairTop: Phaser.GameObjects.Image | null = null
  const legs = new Map<LegSide, Phaser.GameObjects.Image>()
  const shoeHalves = new Map<LegSide, Phaser.GameObjects.Image>()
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
  let poseKind: DollPoseKind = 'stand'
  let hairSpring: HairSpring = restHairSpring()
  let lastIdleMs = -1
  let lastFeetX = stand.feetX
  let lastSpeedX = 0
  let gaitDistance = 0
  let lastGaitX = stand.feetX
  let lastGaitY = stand.feetY
  let gaitDirX: number = facing
  let gaitDirY = 0

  const showPose = (next: DollPoseKind): void => {
    poseKind = next
    for (const id of DOLL_LAYERS) {
      const graphics = nodes.get(id)
      if (id === 'hair' && showHairLayers(scene, container, worn, next, objectName)) {
        graphics?.setVisible(false)
        sprites.get('hair')?.setVisible(false)
        continue
      }
      if (id === 'hair') {
        hairBack?.setVisible(false)
        hairTop?.setVisible(false)
      }
      const sprite = ensureSprite(scene, container, sprites, worn, id, next, objectName)
      if (sprite) {
        graphics?.setVisible(false)
        sprite.setVisible(true)
        placeSprite(sprite, next)
      } else {
        graphics?.setVisible(true)
      }
    }
    stackIllustratedLayers(container, sprites, hairBack, hairTop)
  }

  const showHairLayers = (
    host: Phaser.Scene,
    root: Phaser.GameObjects.Container,
    current: DollLook,
    pose: DollPoseKind,
    name: string,
  ): boolean => {
    const pieceId = current.pieces.hair
    const backKey = dyedHairKey(host, current, pieceId, 'back', pose, name)
    const topKey = dyedHairKey(host, current, pieceId, 'top', pose, name)
    const pivot = hairPivot(pieceId, pose)
    if (!backKey || !topKey || !pivot) {
      return false
    }
    hairBack = ensureNamedSprite(host, root, hairBack, backKey, `${name}-hair-back`)
    hairTop = ensureNamedSprite(host, root, hairTop, topKey, `${name}-hair-top`)
    hairBack.setVisible(true)
    hairTop.setVisible(true)
    placeHairBack(hairBack, pivot, pose, hairSpring.angle)
    placeSprite(hairTop, pose)
    hairTop.setRotation(0)
    return true
  }

  showPose('stand')
  applyLegs()

  return {
    setPose(pose: DollPose): void {
      sitting = pose.sitting === true
      container.setPosition(pose.feetX, pose.feetY)
      const illustratedSit = sitting && spritesHaveSit(worn)
      const scaleY = sitting && !illustratedSit ? SIT_HEIGHT_SCALE : 1
      container.setScale(sitting ? SIT_FACING : pose.facing, scaleY)
      const drop = sitting && !illustratedSit ? Math.max(0, pose.floorY - pose.feetY) : 0
      shoes?.setY(scaleY > 0 ? drop / scaleY : 0)
      showPose(illustratedSit ? 'sit' : 'stand')
      walking = pose.walking
      applyLegs()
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
      stepHair(timeMs)
      applyLegs()
      if (using && !walking) {
        const pose = usingPose(timeMs)
        sway = pose.swayRadians
        container.setRotation(pose.swayRadians)
        head.setY(headRestY + pose.headBob * height)
        bobSprites(sprites, hairTop, pose.headBob * height)
        return
      }
      if (walking) {
        sway = 0
        container.setRotation(0)
        head.setY(headRestY)
        bobSprites(sprites, hairTop, 0)
        return
      }
      const pose = idlePose(timeMs)
      sway = pose.swayRadians * (looking ? 1.4 : 1)
      container.setRotation(sway)
      const bob = sitting ? 0 : pose.headBob * height
      head.setY(headRestY + bob)
      bobSprites(sprites, hairTop, bob)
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
        hairAngle: hairSpring.angle,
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
    readArtOrder(): DollLayerId[] {
      const artSprite = (id: DollLayerId): Phaser.GameObjects.Image | undefined => {
        if (id === 'hair' && hairTop?.visible) {
          return hairTop
        }
        return sprites.get(id)
      }
      const shoeHalf = (): Phaser.GameObjects.Image | undefined => {
        let front: Phaser.GameObjects.Image | undefined
        for (const half of shoeHalves.values()) {
          if (!half.visible) {
            continue
          }
          if (!front || container.getIndex(half) > container.getIndex(front)) {
            front = half
          }
        }
        return front
      }
      const layerSprite = (id: DollLayerId): Phaser.GameObjects.Image | undefined => {
        if (id === 'shoes' && shoeHalf()) {
          return shoeHalf()
        }
        return artSprite(id)
      }
      return DOLL_LAYERS.filter((id) => layerSprite(id)?.visible === true).sort((left, right) => {
        const leftSprite = layerSprite(left)
        const rightSprite = layerSprite(right)
        if (!leftSprite || !rightSprite) {
          return 0
        }
        return container.getIndex(leftSprite) - container.getIndex(rightSprite)
      })
    },
    destroy(): void {
      container.destroy(true)
    },
  }

  function spritesHaveSit(current: DollLook): boolean {
    const layers = DOLL_LAYERS.every((id) => dollImage(dollArtUrl(id, dollLayerPiece(current, id), 'sit')) !== null)
    const hair =
      dollImage(hairLayerUrl(current.pieces.hair, 'top', 'sit')) !== null &&
      dollImage(hairLayerUrl(current.pieces.hair, 'back', 'sit')) !== null
    return layers && hair
  }

  function stepHair(timeMs: number): void {
    const dtMs = lastIdleMs < 0 ? 0 : Math.max(0, timeMs - lastIdleMs)
    lastIdleMs = timeMs
    const dt = dtMs / 1000
    const speedX = dt > 0 ? (container.x - lastFeetX) / dt : 0
    const accelX = dt > 0 ? (speedX - lastSpeedX) / dt : 0
    lastFeetX = container.x
    lastSpeedX = speedX
    const drive = hairDrive({
      walking: walking && !sitting,
      timeMs,
      accelX,
      facing: facingNow,
    })
    hairSpring = stepHairSpring(hairSpring, dt, drive)
    if (hairBack?.visible) {
      const pivot = hairPivot(worn.pieces.hair, poseKind)
      if (pivot) {
        placeHairBack(hairBack, pivot, poseKind, hairSpring.angle)
      }
    }
    hairTop?.setRotation(0)
  }

  function applyLegs(): void {
    const standing = !sitting && poseKind === 'stand'
    const leftKey = dyedLegKey(scene, worn, 'left', objectName)
    const rightKey = dyedLegKey(scene, worn, 'right', objectName)
    if (!standing || !leftKey || !rightKey) {
      hideLegSprites(legs, shoeHalves)
      gaitDistance = 0
      lastGaitX = container.x
      lastGaitY = container.y
      return
    }
    ensureLegSprite(scene, container, legs, 'left', leftKey, `${objectName}-leg-left`)
    ensureLegSprite(scene, container, legs, 'right', rightKey, `${objectName}-leg-right`)
    const shoeKeys = dyedShoeHalfKeys(scene, worn, objectName)
    if (shoeKeys) {
      ensureLegSprite(scene, container, shoeHalves, 'left', shoeKeys.left, `${objectName}-shoe-left`)
      ensureLegSprite(scene, container, shoeHalves, 'right', shoeKeys.right, `${objectName}-shoe-right`)
      sprites.get('shoes')?.setVisible(false)
    }

    const dx = container.x - lastGaitX
    const dy = container.y - lastGaitY
    const moved = Math.hypot(dx, dy)
    if (walking && moved > 0.01) {
      gaitDistance += moved
      gaitDirX = dx
      gaitDirY = dy
    }
    if (!walking) {
      gaitDistance = 0
    }
    lastGaitX = container.x
    lastGaitY = container.y

    const gait =
      walking && gaitDistance > 0
        ? sampleGait({
            distance: gaitDistance,
            feetX: container.x,
            feetY: container.y,
            facing: facingNow,
            dirX: gaitDirX,
            dirY: gaitDirY,
          })
        : restGait(container.x, container.y, facingNow)

    placeLeg(legs.get('left'), 'left', gait.left, facingNow, container)
    placeLeg(legs.get('right'), 'right', gait.right, facingNow, container)
    placeLeg(shoeHalves.get('left'), 'left', gait.left, facingNow, container)
    placeLeg(shoeHalves.get('right'), 'right', gait.right, facingNow, container)
    stackStandingLegs(container, sprites, legs, shoeHalves, hairBack, hairTop)
  }
}

function dyedLegKey(
  scene: Phaser.Scene,
  look: DollLook,
  side: LegSide,
  objectName: string,
): string | null {
  const sourceKey = legArtKey(side)
  if (!scene.textures.exists(sourceKey)) {
    return null
  }
  const dyedKey = `${objectName}-${sourceKey}-${look.colours.skin}`
  if (!scene.textures.exists(dyedKey)) {
    const source = scene.textures.get(sourceKey).getSourceImage()
    if (!(source instanceof HTMLImageElement) && !(source instanceof HTMLCanvasElement)) {
      return null
    }
    const dyed = dyeDollLayer(source, {
      layer: 'body',
      skin: look.colours.skin,
      dyes: [look.colours.skin],
    })
    scene.textures.addCanvas(dyedKey, dyed)
  }
  return dyedKey
}

function dyedShoeHalfKeys(
  scene: Phaser.Scene,
  look: DollLook,
  objectName: string,
): { left: string; right: string } | null {
  const piece = look.pieces.shoes
  const sourceKey = dollArtKey('shoes', piece, 'stand')
  if (!scene.textures.exists(sourceKey)) {
    return null
  }
  const dyedKey = `${objectName}-${sourceKey}-${look.dyes.shoes.join('-')}-${look.colours.skin}`
  if (!scene.textures.exists(dyedKey)) {
    const source = scene.textures.get(sourceKey).getSourceImage()
    if (!(source instanceof HTMLImageElement) && !(source instanceof HTMLCanvasElement)) {
      return null
    }
    const dyed = dyeDollLayer(source, {
      layer: 'shoes',
      skin: look.colours.skin,
      dyes: look.dyes.shoes,
    })
    scene.textures.addCanvas(dyedKey, dyed)
  }
  const leftKey = `${dyedKey}-left`
  const rightKey = `${dyedKey}-right`
  if (!scene.textures.exists(leftKey) || !scene.textures.exists(rightKey)) {
    const dyed = scene.textures.get(dyedKey).getSourceImage()
    if (!(dyed instanceof HTMLCanvasElement)) {
      return null
    }
    if (!scene.textures.exists(leftKey)) {
      scene.textures.addCanvas(leftKey, splitShoeCanvas(dyed, 'left'))
    }
    if (!scene.textures.exists(rightKey)) {
      scene.textures.addCanvas(rightKey, splitShoeCanvas(dyed, 'right'))
    }
  }
  return { left: leftKey, right: rightKey }
}

function ensureLegSprite(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  sprites: Map<LegSide, Phaser.GameObjects.Image>,
  side: LegSide,
  key: string,
  name: string,
): void {
  let sprite = sprites.get(side)
  if (!sprite) {
    sprite = scene.add.image(0, 0, key)
    sprite.setName(name)
    sprites.set(side, sprite)
    container.add(sprite)
  } else {
    sprite.setTexture(key)
  }
  sprite.setVisible(true)
}

function hideLegSprites(
  legs: Map<LegSide, Phaser.GameObjects.Image>,
  shoes: Map<LegSide, Phaser.GameObjects.Image>,
): void {
  for (const sprite of legs.values()) {
    sprite.setVisible(false)
  }
  for (const sprite of shoes.values()) {
    sprite.setVisible(false)
  }
}

function placeLeg(
  sprite: Phaser.GameObjects.Image | undefined,
  side: LegSide,
  foot: FootPose,
  facing: Facing,
  container: Phaser.GameObjects.Container,
): void {
  if (!sprite?.visible) {
    return
  }
  const pivot = legPivotLocal(side)
  sprite.setDisplaySize(DOLL_ART_WIDTH * DOLL_ART_HOUSE_SCALE, DOLL_ART_HEIGHT * DOLL_ART_HOUSE_SCALE)
  sprite.setOrigin(legOriginX(side), legOriginY(side))
  sprite.setPosition(pivot.x, pivot.y)
  sprite.setRotation(facing * foot.angle)
  // Keep the sole on the gait point if the rigid swing leaves a small gap.
  const sole = soleWorld(sprite, side, facing, container)
  const slipX = foot.x - sole.x
  const slipY = foot.y - sole.y
  const slip = Math.hypot(slipX, slipY)
  if (slip > 0.4 && slip <= 2) {
    sprite.setPosition(pivot.x + facing * slipX, pivot.y + slipY)
  }
}

function legOriginX(side: LegSide): number {
  const pivot = legPivotLocal(side)
  return 0.5 + pivot.x / (DOLL_ART_WIDTH * DOLL_ART_HOUSE_SCALE)
}

function legOriginY(side: LegSide): number {
  const pivot = legPivotLocal(side)
  return 1 + pivot.y / (DOLL_ART_HEIGHT * DOLL_ART_HOUSE_SCALE)
}

function soleWorld(
  sprite: Phaser.GameObjects.Image,
  side: LegSide,
  facing: Facing,
  container: Phaser.GameObjects.Container,
): { x: number; y: number } {
  const pivot = legPivotLocal(side)
  const local = {
    x: ((side === 'left' ? 359 : 454) - DOLL_ART_WIDTH / 2) * DOLL_ART_HOUSE_SCALE,
    y: ((side === 'left' ? 1023 : 1014) - DOLL_ART_HEIGHT) * DOLL_ART_HOUSE_SCALE,
  }
  const dx = local.x - pivot.x
  const dy = local.y - pivot.y
  const cos = Math.cos(sprite.rotation)
  const sin = Math.sin(sprite.rotation)
  const rx = dx * cos - dy * sin
  const ry = dx * sin + dy * cos
  return {
    x: container.x + facing * (sprite.x + rx),
    y: container.y + sprite.y + ry,
  }
}

function stackStandingLegs(
  container: Phaser.GameObjects.Container,
  sprites: Map<DollLayerId, Phaser.GameObjects.Image>,
  legs: Map<LegSide, Phaser.GameObjects.Image>,
  shoes: Map<LegSide, Phaser.GameObjects.Image>,
  hairBack: Phaser.GameObjects.Image | null,
  hairTop: Phaser.GameObjects.Image | null,
): void {
  const body = sprites.get('body')
  if (body?.visible) {
    container.bringToTop(body)
  }
  for (const side of ['left', 'right'] as const) {
    const leg = legs.get(side)
    if (leg?.visible) {
      container.bringToTop(leg)
    }
  }
  const dress = sprites.get('dress')
  if (dress?.visible) {
    container.bringToTop(dress)
  }
  for (const side of ['left', 'right'] as const) {
    const shoe = shoes.get(side)
    if (shoe?.visible) {
      container.bringToTop(shoe)
    }
  }
  for (const id of ['top', 'hair', 'face', 'accessory'] as const) {
    if (id === 'hair' && hairBack?.visible && hairTop?.visible) {
      container.bringToTop(hairBack)
      container.bringToTop(hairTop)
      continue
    }
    const sprite = sprites.get(id)
    if (sprite?.visible) {
      container.bringToTop(sprite)
    }
  }
}

function ensureSprite(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  sprites: Map<DollLayerId, Phaser.GameObjects.Image>,
  look: DollLook,
  id: DollLayerId,
  pose: DollPoseKind,
  objectName: string,
): Phaser.GameObjects.Image | null {
  const piece = dollLayerPiece(look, id)
  const sourceKey = dollArtKey(id, piece, pose)
  if (!scene.textures.exists(sourceKey)) {
    sprites.get(id)?.setVisible(false)
    return null
  }
  const dyes = id === 'body' || id === 'face' ? [look.colours.skin] : [...look.dyes[id]]
  const dyedKey = `${objectName}-${sourceKey}-${dyes.join('-')}-${look.colours.skin}`
  if (!scene.textures.exists(dyedKey)) {
    const source = scene.textures.get(sourceKey).getSourceImage()
    if (!(source instanceof HTMLImageElement) && !(source instanceof HTMLCanvasElement)) {
      return null
    }
    const dyed = dyeDollLayer(source, {
      layer: id,
      skin: look.colours.skin,
      dyes: id === 'body' || id === 'face' ? [look.colours.skin] : look.dyes[id],
    })
    scene.textures.addCanvas(dyedKey, dyed)
  }
  let sprite = sprites.get(id)
  if (!sprite) {
    sprite = scene.add.image(0, 0, dyedKey)
    sprite.setName(`doll-art-${id}`)
    sprites.set(id, sprite)
    container.add(sprite)
  } else {
    sprite.setTexture(dyedKey)
  }
  return sprite
}

function placeSprite(sprite: Phaser.GameObjects.Image, pose: DollPoseKind): void {
  sprite.setDisplaySize(DOLL_ART_WIDTH * DOLL_ART_HOUSE_SCALE, DOLL_ART_HEIGHT * DOLL_ART_HOUSE_SCALE)
  if (pose === 'sit') {
    sprite.setOrigin(0.5, DOLL_ART_SIT_SEAT_ROW / DOLL_ART_HEIGHT)
    sprite.setPosition(0, 0)
    return
  }
  sprite.setOrigin(0.5, 1)
  sprite.setPosition(0, 0)
}

function stackIllustratedLayers(
  container: Phaser.GameObjects.Container,
  sprites: Map<DollLayerId, Phaser.GameObjects.Image>,
  hairBack: Phaser.GameObjects.Image | null,
  hairTop: Phaser.GameObjects.Image | null,
): void {
  for (const id of DOLL_LAYERS) {
    if (id === 'hair' && hairBack?.visible && hairTop?.visible) {
      container.bringToTop(hairBack)
      container.bringToTop(hairTop)
      continue
    }
    const sprite = sprites.get(id)
    if (sprite?.visible) {
      container.bringToTop(sprite)
    }
  }
}

function bobSprites(
  sprites: Map<DollLayerId, Phaser.GameObjects.Image>,
  hairTop: Phaser.GameObjects.Image | null,
  bob: number,
): void {
  for (const id of DOLL_LAYERS) {
    if (layerParent(id) !== 'head' || id === 'hair') {
      continue
    }
    sprites.get(id)?.setY(bob)
  }
  hairTop?.setY(0)
}

function dyedHairKey(
  scene: Phaser.Scene,
  look: DollLook,
  pieceId: string,
  part: 'top' | 'back',
  pose: DollPoseKind,
  objectName: string,
): string | null {
  const sourceKey = hairLayerKey(pieceId, part, pose)
  if (!scene.textures.exists(sourceKey)) {
    return null
  }
  const dyes = [...look.dyes.hair]
  const dyedKey = `${objectName}-${sourceKey}-${dyes.join('-')}-${look.colours.skin}`
  if (!scene.textures.exists(dyedKey)) {
    const source = scene.textures.get(sourceKey).getSourceImage()
    if (!(source instanceof HTMLImageElement) && !(source instanceof HTMLCanvasElement)) {
      return null
    }
    const dyed = dyeDollLayer(source, {
      layer: 'hair',
      skin: look.colours.skin,
      dyes: look.dyes.hair,
    })
    scene.textures.addCanvas(dyedKey, dyed)
  }
  return dyedKey
}

function ensureNamedSprite(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  current: Phaser.GameObjects.Image | null,
  key: string,
  name: string,
): Phaser.GameObjects.Image {
  if (!current) {
    const sprite = scene.add.image(0, 0, key)
    sprite.setName(name)
    container.add(sprite)
    return sprite
  }
  current.setTexture(key)
  return current
}

function placeHairBack(
  sprite: Phaser.GameObjects.Image,
  pivot: { x: number; y: number },
  pose: DollPoseKind,
  angle: number,
): void {
  sprite.setDisplaySize(DOLL_ART_WIDTH * DOLL_ART_HOUSE_SCALE, DOLL_ART_HEIGHT * DOLL_ART_HOUSE_SCALE)
  sprite.setOrigin(pivot.x / DOLL_ART_WIDTH, pivot.y / DOLL_ART_HEIGHT)
  const local = hairPivotLocal(pivot, pose)
  sprite.setPosition(local.x, local.y)
  sprite.setRotation(angle)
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
