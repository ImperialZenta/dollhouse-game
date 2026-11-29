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
  clampScroll,
  easeOutCubic,
  glideAfterFlick,
  horizontalScrollBounds,
  scrollAfterDrag,
  type ScrollBounds,
} from '../house/scroll'

const FRAME_COLOUR = 0x6e5340
const ROOF_COLOUR = 0x7d5a40
const FLOOR_COLOUR = 0x5c4636
const LABEL_COLOUR = '#3f3a34'
const LABEL_FONT = 'Georgia, "Palatino Linotype", serif'

const FLICK_SAMPLE_MS = 90

interface FlickSample {
  x: number
  time: number
}

export class StageScene extends Phaser.Scene {
  private placement: HousePlacement | null = null
  private bounds: ScrollBounds | null = null
  private focusFraction = 0.5
  private draggingId: number | null = null
  private lastPointerX = 0
  private flickSamples: FlickSample[] = []
  private glide: { from: number; to: number; startedAt: number; duration: number } | null = null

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
    if (!this.glide || !this.bounds) {
      return
    }

    if (this.glide.startedAt < 0) {
      this.glide.startedAt = time
    }

    const t = Math.min(1, (time - this.glide.startedAt) / this.glide.duration)
    this.cameras.main.scrollX = this.glide.from + (this.glide.to - this.glide.from) * easeOutCubic(t)
    this.cameras.main.scrollY = 0
    if (t >= 1) {
      this.cameras.main.scrollX = this.glide.to
      this.glide = null
    }
  }

  private onResize = (): void => {
    this.rememberFocus()
    this.stopDragging()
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
    if (!this.bounds || pointer.button !== 0) {
      return
    }

    if (this.pointersDown() > 1) {
      this.stopDragging()
      return
    }

    this.glide = null
    this.draggingId = pointer.id
    this.lastPointerX = pointer.position.x
    this.flickSamples = [{ x: pointer.position.x, time: pointer.event.timeStamp }]
  }

  private onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (this.draggingId === null || pointer.id !== this.draggingId || !pointer.isDown || !this.bounds) {
      return
    }

    if (this.pointersDown() > 1) {
      this.stopDragging()
      return
    }

    const fingerDx = pointer.position.x - this.lastPointerX
    this.lastPointerX = pointer.position.x
    this.flickSamples.push({ x: pointer.position.x, time: pointer.event.timeStamp })
    if (this.flickSamples.length > 12) {
      this.flickSamples.shift()
    }
    this.cameras.main.scrollX = scrollAfterDrag(this.cameras.main.scrollX, fingerDx, this.cameras.main.zoom, this.bounds)
    this.cameras.main.scrollY = 0
  }

  private onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (this.draggingId === null || pointer.id !== this.draggingId || !this.bounds) {
      return
    }

    this.flickSamples.push({ x: pointer.position.x, time: pointer.event.timeStamp })
    const velocity = fingerVelocity(this.flickSamples, pointer.event.timeStamp)
    const glide = glideAfterFlick(this.cameras.main.scrollX, velocity, this.cameras.main.zoom, this.bounds)
    this.draggingId = null
    this.flickSamples = []
    if (!glide) {
      this.glide = null
      return
    }

    this.glide = {
      from: this.cameras.main.scrollX,
      to: glide.to,
      startedAt: -1,
      duration: glide.durationMs,
    }
  }

  private stopDragging(): void {
    this.draggingId = null
    this.flickSamples = []
    this.glide = null
  }

  private pointersDown(): number {
    let count = 0
    for (const pointer of this.input.manager.pointers) {
      if (pointer.isDown) {
        count += 1
      }
    }
    return count
  }

  private drawHouse = (): void => {
    this.children.removeAll(true)

    try {
      const viewWidth = this.scale.width
      const placement = placeHouse(layoutHouse(parseRooms(roomsJson)), viewWidth, this.scale.height)
      const narrowest = placement.rooms.reduce((narrowestWidth, placed) => Math.min(narrowestWidth, placed.rect.width), Number.POSITIVE_INFINITY)
      this.placement = placement
      this.bounds = horizontalScrollBounds(placement.house.x, placement.house.width, viewWidth / (this.cameras.main.zoom || 1), narrowest)
      this.drawFrame(placement)
      for (const placed of placement.rooms) {
        this.drawRoom(placed.room, placed.rect)
      }
      this.applyFocus()
    } catch (error) {
      this.placement = null
      this.bounds = null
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
    if (!this.placement || this.placement.house.width <= 0) {
      return
    }

    const viewWorldWidth = this.scale.width / (this.cameras.main.zoom || 1)
    const center = this.cameras.main.scrollX + viewWorldWidth / 2
    this.focusFraction = (center - this.placement.house.x) / this.placement.house.width
  }

  private applyFocus(): void {
    if (!this.placement || !this.bounds) {
      return
    }

    const viewWorldWidth = this.scale.width / (this.cameras.main.zoom || 1)
    const center = this.placement.house.x + this.focusFraction * this.placement.house.width
    this.cameras.main.scrollX = clampScroll(center - viewWorldWidth / 2, this.bounds)
    this.cameras.main.scrollY = 0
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

function fingerVelocity(samples: readonly FlickSample[], now: number): number {
  const recent = samples.filter((sample) => now - sample.time >= 0 && now - sample.time <= FLICK_SAMPLE_MS)
  let end = recent.length - 1
  while (end > 0) {
    const current = recent[end]
    const previous = recent[end - 1]
    if (!current || !previous || current.x !== previous.x) {
      break
    }
    end -= 1
  }

  const last = recent[end]
  const first = recent[0]
  if (!first || !last || last.time <= first.time || now - last.time > FLICK_SAMPLE_MS) {
    return 0
  }

  return ((last.x - first.x) / (last.time - first.time)) * 1000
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
