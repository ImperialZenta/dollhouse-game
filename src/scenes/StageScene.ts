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

const FRAME_COLOUR = 0x6e5340
const ROOF_COLOUR = 0x7d5a40
const FLOOR_COLOUR = 0x5c4636
const LABEL_COLOUR = '#3f3a34'
const LABEL_FONT = 'Georgia, "Palatino Linotype", serif'

export class StageScene extends Phaser.Scene {
  constructor() {
    super('stage')
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#d9d3c7')
    this.drawHouse()
    this.scale.on('resize', this.drawHouse)
  }

  private drawHouse = (): void => {
    this.children.removeAll(true)

    try {
      const placement = placeHouse(layoutHouse(parseRooms(roomsJson)), this.scale.width, this.scale.height)
      this.drawFrame(placement)
      for (const placed of placement.rooms) {
        this.drawRoom(placed.room, placed.rect)
      }
    } catch (error) {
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
