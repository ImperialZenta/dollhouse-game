import Phaser from 'phaser'
import roomsJson from '../data/rooms.json'
import {
  colourToNumber,
  darken,
  layoutHouse,
  parseRooms,
  placeHouse,
  type HousePlacement,
  type PixelRect,
  type RoomRecord,
} from '../house/layout'
import {
  EDGE_OVERSCROLL_OF_NARROWEST_ROOM,
  cameraScrollBounds,
  clampScroll,
  easeOutCubic,
  glideAfterFlick,
  scrollAfterDrag,
  type ScrollBounds,
} from '../house/scroll'
import {
  clampZoom,
  scrollKeepingWorldUnderScreen,
  worldUnderScreen,
  zoomAfterPinch,
  zoomLimits,
  type ZoomLimits,
} from '../house/zoom'

const FRAME_COLOUR = 0x6e5340
const ROOF_COLOUR = 0x7d5a40
const FLOOR_COLOUR = 0x5c4636
const LABEL_COLOUR = '#3f3a34'
const LABEL_FONT = 'Georgia, "Palatino Linotype", serif'

const FLICK_SAMPLE_MS = 90

interface FlickSample {
  x: number
  y: number
  time: number
}

interface PinchGesture {
  ids: [number, number]
  startZoom: number
  startDistance: number
  worldX: number
  worldY: number
}

interface GlideState {
  fromX: number
  fromY: number
  toX: number
  toY: number
  startedAt: number
  durationX: number
  durationY: number
}

export class StageScene extends Phaser.Scene {
  private placement: HousePlacement | null = null
  private boundsX: ScrollBounds | null = null
  private boundsY: ScrollBounds | null = null
  private zoomLimit: ZoomLimits = { min: 1, max: 1 }
  private focusFractionX = 0.5
  private focusFractionY = 0.5
  private draggingId: number | null = null
  private lastPointerX = 0
  private lastPointerY = 0
  private flickSamples: FlickSample[] = []
  private glide: GlideState | null = null
  private pinch: PinchGesture | null = null

  constructor() {
    super('stage')
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#d9d3c7')
    this.drawHouse()
    this.scale.on('resize', this.onResize)
    this.input.on('pointerdown', this.onPointerDown)
    this.input.on('pointermove', this.onPointerMove)
    this.input.on('pointerup', this.onPointerUp)
    this.input.on('pointerupoutside', this.onPointerUp)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown)
  }

  update(time: number): void {
    if (!this.glide) {
      return
    }

    if (this.glide.startedAt < 0) {
      this.glide.startedAt = time
    }

    const elapsed = time - this.glide.startedAt
    const tx = this.glide.durationX <= 0 ? 1 : Math.min(1, elapsed / this.glide.durationX)
    const ty = this.glide.durationY <= 0 ? 1 : Math.min(1, elapsed / this.glide.durationY)
    this.cameras.main.scrollX = this.glide.fromX + (this.glide.toX - this.glide.fromX) * easeOutCubic(tx)
    this.cameras.main.scrollY = this.glide.fromY + (this.glide.toY - this.glide.fromY) * easeOutCubic(ty)
    if (tx >= 1 && ty >= 1) {
      this.cameras.main.scrollX = this.glide.toX
      this.cameras.main.scrollY = this.glide.toY
      this.glide = null
    }
  }

  private onResize = (): void => {
    this.rememberFocus()
    this.stopGestures()
    this.drawHouse()
  }

  private onShutdown = (): void => {
    this.scale.off('resize', this.onResize)
    this.input.off('pointerdown', this.onPointerDown)
    this.input.off('pointermove', this.onPointerMove)
    this.input.off('pointerup', this.onPointerUp)
    this.input.off('pointerupoutside', this.onPointerUp)
  }

  private onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (!this.boundsX || !this.boundsY || pointer.button !== 0) {
      return
    }

    if (this.pointersDown() > 1) {
      this.stopDragging()
      this.beginPinch()
      return
    }

    if (this.pinch) {
      return
    }

    this.glide = null
    this.draggingId = pointer.id
    this.lastPointerX = pointer.position.x
    this.lastPointerY = pointer.position.y
    this.flickSamples = [{ x: pointer.position.x, y: pointer.position.y, time: pointer.event.timeStamp }]
  }

  private onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (this.pinch) {
      this.updatePinch()
      return
    }

    if (this.pointersDown() > 1) {
      this.stopDragging()
      this.beginPinch()
      this.updatePinch()
      return
    }

    if (this.draggingId === null || pointer.id !== this.draggingId || !pointer.isDown || !this.boundsX || !this.boundsY) {
      return
    }

    const fingerDx = pointer.position.x - this.lastPointerX
    const fingerDy = pointer.position.y - this.lastPointerY
    this.lastPointerX = pointer.position.x
    this.lastPointerY = pointer.position.y
    this.flickSamples.push({ x: pointer.position.x, y: pointer.position.y, time: pointer.event.timeStamp })
    if (this.flickSamples.length > 12) {
      this.flickSamples.shift()
    }
    const zoom = this.cameras.main.zoom
    this.cameras.main.scrollX = scrollAfterDrag(this.cameras.main.scrollX, fingerDx, zoom, this.boundsX)
    this.cameras.main.scrollY = scrollAfterDrag(this.cameras.main.scrollY, fingerDy, zoom, this.boundsY)
  }

  private onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (this.pinch) {
      if (!this.pinchPointers()) {
        this.pinch = null
      }
      return
    }

    if (this.draggingId === null || pointer.id !== this.draggingId || !this.boundsX || !this.boundsY) {
      return
    }

    this.flickSamples.push({ x: pointer.position.x, y: pointer.position.y, time: pointer.event.timeStamp })
    const zoom = this.cameras.main.zoom
    const glideX = glideAfterFlick(
      this.cameras.main.scrollX,
      fingerVelocity(this.flickSamples, pointer.event.timeStamp, 'x'),
      zoom,
      this.boundsX,
    )
    const glideY = glideAfterFlick(
      this.cameras.main.scrollY,
      fingerVelocity(this.flickSamples, pointer.event.timeStamp, 'y'),
      zoom,
      this.boundsY,
    )
    this.draggingId = null
    this.flickSamples = []
    if (!glideX && !glideY) {
      this.glide = null
      return
    }

    this.glide = {
      fromX: this.cameras.main.scrollX,
      fromY: this.cameras.main.scrollY,
      toX: glideX ? glideX.to : this.cameras.main.scrollX,
      toY: glideY ? glideY.to : this.cameras.main.scrollY,
      startedAt: -1,
      durationX: glideX ? glideX.durationMs : 0,
      durationY: glideY ? glideY.durationMs : 0,
    }
  }

  private beginPinch(): void {
    const down = this.downPointers()
    const first = down[0]
    const second = down[1]
    if (!first || !second) {
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const midX = (first.position.x + second.position.x) / 2
    const midY = (first.position.y + second.position.y) / 2
    const distance = Math.hypot(first.position.x - second.position.x, first.position.y - second.position.y)
    this.pinch = {
      ids: [first.id, second.id],
      startZoom: zoom,
      startDistance: Math.max(distance, 1),
      worldX: worldUnderScreen(this.cameras.main.scrollX, midX, this.scale.width, zoom),
      worldY: worldUnderScreen(this.cameras.main.scrollY, midY, this.scale.height, zoom),
    }
    this.glide = null
  }

  private updatePinch(): void {
    const pair = this.pinchPointers()
    if (!pair || !this.pinch) {
      this.pinch = null
      return
    }

    const [first, second] = pair
    const midX = (first.position.x + second.position.x) / 2
    const midY = (first.position.y + second.position.y) / 2
    const distance = Math.hypot(first.position.x - second.position.x, first.position.y - second.position.y)
    const zoom = zoomAfterPinch(this.pinch.startZoom, this.pinch.startDistance, distance, this.zoomLimit)
    this.cameras.main.setZoom(zoom)
    this.refreshBounds()
    if (!this.boundsX || !this.boundsY) {
      return
    }

    this.cameras.main.scrollX = clampScroll(
      scrollKeepingWorldUnderScreen(this.pinch.worldX, midX, this.scale.width, zoom),
      this.boundsX,
    )
    this.cameras.main.scrollY = clampScroll(
      scrollKeepingWorldUnderScreen(this.pinch.worldY, midY, this.scale.height, zoom),
      this.boundsY,
    )
  }

  private pinchPointers(): [Phaser.Input.Pointer, Phaser.Input.Pointer] | null {
    if (!this.pinch) {
      return null
    }

    const first = this.pointerById(this.pinch.ids[0])
    const second = this.pointerById(this.pinch.ids[1])
    if (!first || !second || !first.isDown || !second.isDown) {
      return null
    }
    return [first, second]
  }

  private stopDragging(): void {
    this.draggingId = null
    this.flickSamples = []
    this.glide = null
  }

  private stopGestures(): void {
    this.stopDragging()
    this.pinch = null
  }

  private pointersDown(): number {
    return this.downPointers().length
  }

  private downPointers(): Phaser.Input.Pointer[] {
    const down: Phaser.Input.Pointer[] = []
    for (const pointer of this.input.manager.pointers) {
      if (pointer.isDown) {
        down.push(pointer)
      }
    }
    return down
  }

  private pointerById(id: number): Phaser.Input.Pointer | undefined {
    for (const pointer of this.input.manager.pointers) {
      if (pointer.id === id) {
        return pointer
      }
    }
    return undefined
  }

  private drawHouse = (): void => {
    this.children.removeAll(true)

    try {
      const viewWidth = this.scale.width
      const placement = placeHouse(layoutHouse(parseRooms(roomsJson)), viewWidth, this.scale.height)
      this.placement = placement
      this.zoomLimit = zoomLimits(
        viewWidth,
        this.scale.height,
        placement.house.width,
        placement.house.height,
        tallestRoomHeight(placement),
      )
      this.cameras.main.setZoom(clampZoom(this.cameras.main.zoom || 1, this.zoomLimit))
      this.refreshBounds()
      this.drawFrame(placement)
      for (const placed of placement.rooms) {
        this.drawRoom(placed.room, placed.rect)
      }
      this.applyFocus()
    } catch (error) {
      this.placement = null
      this.boundsX = null
      this.boundsY = null
      const message = error instanceof Error ? error.message : 'Could not read rooms.json'
      this.add
        .text(this.scale.width / 2, this.scale.height / 2, message, {
          fontFamily: LABEL_FONT,
          fontSize: '28px',
          color: LABEL_COLOUR,
          align: 'center',
          wordWrap: { width: Math.max(this.scale.width - 64, 64) },
        })
        .setOrigin(0.5)
    }
  }

  private rememberFocus(): void {
    if (!this.placement || this.placement.house.width <= 0 || this.placement.house.height <= 0) {
      return
    }

    const centerX = this.cameras.main.scrollX + this.scale.width / 2
    const centerY = this.cameras.main.scrollY + this.scale.height / 2
    this.focusFractionX = (centerX - this.placement.house.x) / this.placement.house.width
    this.focusFractionY = (centerY - this.placement.house.y) / this.placement.house.height
  }

  private applyFocus(): void {
    if (!this.placement || !this.boundsX || !this.boundsY) {
      return
    }

    const centerX = this.placement.house.x + this.focusFractionX * this.placement.house.width
    const centerY = this.placement.house.y + this.focusFractionY * this.placement.house.height
    this.cameras.main.scrollX = clampScroll(centerX - this.scale.width / 2, this.boundsX)
    this.cameras.main.scrollY = clampScroll(centerY - this.scale.height / 2, this.boundsY)
  }

  private refreshBounds(): void {
    if (!this.placement) {
      this.boundsX = null
      this.boundsY = null
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const { house, rooms } = this.placement
    let narrowest = Number.POSITIVE_INFINITY
    let shortest = Number.POSITIVE_INFINITY
    for (const placed of rooms) {
      narrowest = Math.min(narrowest, placed.rect.width)
      shortest = Math.min(shortest, placed.rect.height)
    }
    this.boundsX = cameraScrollBounds(
      house.x,
      house.width,
      this.scale.width,
      zoom,
      narrowest * EDGE_OVERSCROLL_OF_NARROWEST_ROOM,
    )
    this.boundsY = cameraScrollBounds(
      house.y,
      house.height,
      this.scale.height,
      zoom,
      shortest * EDGE_OVERSCROLL_OF_NARROWEST_ROOM,
    )
  }

  private drawFrame(placement: HousePlacement): void {
    const { house, rooms } = placement
    this.add.rectangle(house.x, house.y, house.width, house.height, FRAME_COLOUR).setOrigin(0, 0)

    const topOfRooms = Math.min(...rooms.map((placed) => placed.rect.y))
    const bottomOfRooms = Math.max(...rooms.map((placed) => placed.rect.y + placed.rect.height))
    const roof = this.add.graphics()
    roof.fillStyle(ROOF_COLOUR, 1)
    roof.fillTriangle(house.x, topOfRooms, house.x + house.width / 2, house.y, house.x + house.width, topOfRooms)

    const floorGap = gapBetweenLevels(rooms)
    if (floorGap) {
      this.add.rectangle(house.x, floorGap.top, house.width, floorGap.height, FLOOR_COLOUR).setOrigin(0, 0)
    }

    this.add.rectangle(house.x, bottomOfRooms, house.width, house.y + house.height - bottomOfRooms, FLOOR_COLOUR).setOrigin(0, 0)
  }

  private drawRoom(room: RoomRecord, rect: PixelRect): void {
    const colour = colourToNumber(room.colour)
    const wall = darken(colour, 0.34)
    const alpha = room.locked ? 0.45 : 1
    const backDepth = Math.max(14, rect.height * 0.14)
    const sideWidth = Math.max(12, Math.min(rect.width * 0.06, 36))
    const floorDepth = Math.max(12, rect.height * 0.1)

    this.add.rectangle(rect.x, rect.y, rect.width, rect.height, colour, alpha).setOrigin(0, 0)
    this.add.rectangle(rect.x, rect.y, rect.width, backDepth, wall, alpha).setOrigin(0, 0)
    this.add.rectangle(rect.x, rect.y, sideWidth, rect.height, wall, alpha).setOrigin(0, 0)
    this.add.rectangle(rect.x + rect.width - sideWidth, rect.y, sideWidth, rect.height, wall, alpha).setOrigin(0, 0)
    this.add.rectangle(rect.x, rect.y + rect.height - floorDepth, rect.width, floorDepth, wall, alpha).setOrigin(0, 0)

    if (room.locked) {
      this.add.rectangle(rect.x, rect.y, rect.width, rect.height, 0x5c5853, 0.4).setOrigin(0, 0)
      this.drawPadlock(rect.x + rect.width / 2, rect.y + rect.height * 0.56, Math.min(rect.width, rect.height) * 0.2)
    }

    const fontSize = Math.round(Math.min(Math.max(rect.height * 0.13, 26), 64))
    this.add
      .text(rect.x + rect.width / 2, rect.y + rect.height * (room.locked ? 0.32 : 0.48), room.locked ? `${room.name}\nLocked` : room.name, {
        fontFamily: LABEL_FONT,
        fontSize: `${fontSize}px`,
        color: LABEL_COLOUR,
        align: 'center',
        wordWrap: { width: Math.max(rect.width - sideWidth * 2 - 12, 48) },
      })
      .setOrigin(0.5)
      .setResolution(Math.min(window.devicePixelRatio || 1, 2))
  }

  private drawPadlock(x: number, y: number, size: number): void {
    const lock = this.add.graphics()
    const bodyWidth = size * 0.9
    const bodyHeight = size * 0.64
    lock.fillStyle(0x3f3a34, 1)
    lock.fillRoundedRect(x - bodyWidth / 2, y, bodyWidth, bodyHeight, Math.max(4, size * 0.14))
    lock.lineStyle(Math.max(5, size * 0.14), 0x3f3a34, 1)
    lock.beginPath()
    lock.arc(x, y, size * 0.34, Math.PI, 0, false)
    lock.strokePath()
    lock.fillStyle(0xe4d3b8, 1)
    lock.fillCircle(x, y + bodyHeight * 0.42, Math.max(3, size * 0.08))
  }
}

function fingerVelocity(samples: readonly FlickSample[], now: number, axis: 'x' | 'y'): number {
  const recent = samples.filter((sample) => now - sample.time >= 0 && now - sample.time <= FLICK_SAMPLE_MS)
  let end = recent.length - 1
  while (end > 0) {
    const current = recent[end]
    const previous = recent[end - 1]
    if (!current || !previous || current[axis] !== previous[axis]) {
      break
    }
    end -= 1
  }

  const last = recent[end]
  const first = recent[0]
  if (!first || !last || last.time <= first.time || now - last.time > FLICK_SAMPLE_MS) {
    return 0
  }

  return ((last[axis] - first[axis]) / (last.time - first.time)) * 1000
}

function tallestRoomHeight(placement: HousePlacement): number {
  return placement.rooms.reduce((tallest, placed) => Math.max(tallest, placed.rect.height), 0)
}

function gapBetweenLevels(rooms: HousePlacement['rooms']): { top: number; height: number } | null {
  const upperBottoms = rooms.filter((placed) => placed.room.level === 'upper').map((placed) => placed.rect.y + placed.rect.height)
  const lowerTops = rooms.filter((placed) => placed.room.level === 'lower').map((placed) => placed.rect.y)
  if (upperBottoms.length === 0 || lowerTops.length === 0) {
    return null
  }

  const top = Math.max(...upperBottoms)
  const bottom = Math.min(...lowerTops)
  return { top, height: Math.max(bottom - top, 0) }
}
