export const ROOM_LEVELS = ['lower', 'upper'] as const

export type RoomLevel = (typeof ROOM_LEVELS)[number]

export interface RoomSize {
  width: number
  height: number
}

export interface RoomRecord {
  id: string
  name: string
  level: RoomLevel
  size: RoomSize
  colour: string
  locked: boolean
}

/** A stairway between one lower room and one upper room. `along` is its center across the lower room. */
export interface StairConnector {
  id: string
  lower: string
  upper: string
  along: number
}

export interface HouseData {
  rooms: RoomRecord[]
  connectors: StairConnector[]
}

export interface UnitRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PlacedRoom {
  room: RoomRecord
  rect: UnitRect
}

export interface HouseLayout {
  rooms: PlacedRoom[]
  bounds: UnitRect
}

export interface PixelRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PlacedPixelRoom {
  room: RoomRecord
  rect: PixelRect
}

export interface HousePlacement {
  house: PixelRect
  rooms: PlacedPixelRoom[]
}

/** Foyer rooms sit flush against the side columns. The old 0.3 u room gap is gone. */
const ROOM_GAP = 0
const FLOOR_GAP = 0.35
const SIDE_WALL = 1
const ROOF = 0.85
const BASE = 0.5

/** Central foyer and upper hall width. 5.60 u at 256 PPU is 1434 px. */
export const FOYER_WIDTH = 5.6

/** Phaser world pixels for one world unit. Matches docs/04-art-standard.md. */
export const PIXELS_PER_UNIT = 256

/** Runtime pixel clamps were written at 32 PPU. Scale them with the world. */
const CLAMP_SCALE = PIXELS_PER_UNIT / 32

/** Every shipped room is 4.6 units tall. The art canvas is 1178 px. */
const ART_ROOM_HEIGHT_UNITS = 4.6
const ART_ROOM_HEIGHT_PX = 1178

const LEVEL_ORDER: readonly RoomLevel[] = ['upper', 'lower']

/**
 * Nearest whole pixel at 256 PPU. A value of n.5 rounds up, matching the art standard.
 */
export function artPixels(units: number): number {
  return Math.round(units * PIXELS_PER_UNIT)
}

/** Scale a 32 PPU pixel clamp into the current world. */
export function worldClamp(pxAt32: number): number {
  return Math.round(pxAt32 * CLAMP_SCALE)
}

/** Room canvas height at 256 PPU. Widths stay `artPixels`. */
export function roomPixelHeight(units: number): number {
  if (Math.abs(units - ART_ROOM_HEIGHT_UNITS) < 1e-9) {
    return ART_ROOM_HEIGHT_PX
  }
  return artPixels(units)
}

/** Furniture canvas size at 256 PPU, nearest integer. */
export function furniturePixelSize(widthUnits: number, heightUnits: number): { width: number; height: number } {
  return { width: artPixels(widthUnits), height: artPixels(heightUnits) }
}

export function parseRooms(data: unknown): RoomRecord[] {
  if (!Array.isArray(data)) {
    throw new Error('rooms.json must be a list of rooms')
  }

  return data.map((entry, index) => parseRoom(entry, index))
}

/** Rooms, plus the stair connectors. An older list of rooms has no connectors. */
export function parseHouse(data: unknown): HouseData {
  if (Array.isArray(data)) {
    return { rooms: parseRooms(data), connectors: [] }
  }
  if (!isRecord(data) || !Array.isArray(data.rooms)) {
    throw new Error('rooms.json must be a list of rooms')
  }

  const rooms = parseRooms(data.rooms)
  return { rooms, connectors: parseConnectors(data.connectors, rooms) }
}

export function layoutHouse(rooms: readonly RoomRecord[]): HouseLayout {
  const rows = LEVEL_ORDER.map((level) => {
    const onLevel = rooms.filter((room) => room.level === level)
    const height = onLevel.reduce((tallest, room) => Math.max(tallest, room.size.height), 0)
    const width = onLevel.reduce((sum, room, index) => sum + room.size.width + (index > 0 ? ROOM_GAP : 0), 0)
    return { rooms: onLevel, height, width }
  }).filter((row) => row.rooms.length > 0)

  const firstRow = rows[0]
  if (!firstRow) {
    throw new Error('rooms.json has no rooms to show')
  }

  const contentWidth = rows.reduce((widest, row) => Math.max(widest, row.width), 0)
  const placed: PlacedRoom[] = []
  let y = ROOF

  for (const row of rows) {
    let x = SIDE_WALL + (contentWidth - row.width) / 2
    for (const room of row.rooms) {
      placed.push({
        room,
        rect: {
          x,
          y: y + (row.height - room.size.height),
          width: room.size.width,
          height: room.size.height,
        },
      })
      x += room.size.width + ROOM_GAP
    }
    y += row.height + FLOOR_GAP
  }

  y -= FLOOR_GAP

  return {
    rooms: placed,
    bounds: {
      x: 0,
      y: 0,
      width: SIDE_WALL + contentWidth + SIDE_WALL,
      height: y + BASE,
    },
  }
}

/**
 * Place the house in Phaser world pixels at a fixed 256 px per unit.
 * The camera fits that world to the tablet. Room canvases follow the art standard.
 */
export function placeHouse(layout: HouseLayout): HousePlacement {
  const rows = LEVEL_ORDER.map((level) => {
    const onLevel = layout.rooms.filter((placed) => placed.room.level === level)
    const height = onLevel.reduce((tallest, placed) => Math.max(tallest, roomPixelHeight(placed.room.size.height)), 0)
    const width = onLevel.reduce(
      (sum, placed, index) => sum + artPixels(placed.room.size.width) + (index > 0 ? artPixels(ROOM_GAP) : 0),
      0,
    )
    return { rooms: onLevel, height, width }
  }).filter((row) => row.rooms.length > 0)

  const firstRow = rows[0]
  if (!firstRow) {
    throw new Error('rooms.json has no rooms to show')
  }

  const contentWidth = rows.reduce((widest, row) => Math.max(widest, row.width), 0)
  const sideWall = artPixels(SIDE_WALL)
  const roof = artPixels(ROOF)
  const base = artPixels(BASE)
  const roomGap = artPixels(ROOM_GAP)
  const floorGap = artPixels(FLOOR_GAP)
  const placed: PlacedPixelRoom[] = []
  let y = roof

  for (const row of rows) {
    let x = sideWall + (contentWidth - row.width) / 2
    for (const entry of row.rooms) {
      const width = artPixels(entry.room.size.width)
      const height = roomPixelHeight(entry.room.size.height)
      placed.push({
        room: entry.room,
        rect: {
          x,
          y: y + (row.height - height),
          width,
          height,
        },
      })
      x += width + roomGap
    }
    y += row.height + floorGap
  }

  y -= floorGap

  return {
    house: {
      x: 0,
      y: 0,
      width: sideWall + contentWidth + sideWall,
      height: y + base,
    },
    rooms: placed,
  }
}

export function colourToNumber(colour: string): number {
  return Number.parseInt(colour.slice(1), 16)
}

export function darken(colour: number, amount: number): number {
  const scale = 1 - amount
  const red = Math.round(((colour >> 16) & 0xff) * scale)
  const green = Math.round(((colour >> 8) & 0xff) * scale)
  const blue = Math.round((colour & 0xff) * scale)
  return (red << 16) | (green << 8) | blue
}

/**
 * Back-wall/floor seam on the 1178 px room canvas.
 * The illustrated baseboard meets the floorboards here.
 */
export const ROOM_BACK_BASEBOARD_Y = 848
const ART_ROOM_CANVAS_HEIGHT = 1178

/** The painted floor band and front lip. Seam pillars still stop on this edge. */
export function roomPaintedFloorDepth(roomHeight: number): number {
  return Math.round(Math.max(worldClamp(12), roomHeight * 0.1))
}

export function roomPaintedFloorLine(rect: PixelRect): number {
  return rect.y + rect.height - roomPaintedFloorDepth(rect.height)
}

/**
 * How far the stand line sits above the bottom of the room.
 * Furniture and the doll stand about 1/3 back from the front floor edge
 * toward the back baseboard. Tiny rooms keep the painted band when that
 * span is not positive.
 */
export function roomFloorDepth(roomHeight: number): number {
  const painted = roomPaintedFloorDepth(roomHeight)
  const frontFromTop = roomHeight - painted
  const backFromTop = Math.round(roomHeight * (ROOM_BACK_BASEBOARD_Y / ART_ROOM_CANVAS_HEIGHT))
  const span = frontFromTop - backFromTop
  if (!(span > 0)) {
    return painted
  }
  const standFromTop = frontFromTop - span / 3
  return Math.round(roomHeight - standFromTop)
}

export function roomFloorLine(rect: PixelRect): number {
  return rect.y + rect.height - roomFloorDepth(rect.height)
}

/** The darker band across the top of a room. Taps here are the ceiling. */
export function roomBackDepth(roomHeight: number): number {
  return Math.round(Math.max(worldClamp(14), roomHeight * 0.14))
}

/** The side wall thickness. Shared sides open below this into a doorway. */
export function roomSideWidth(roomWidth: number): number {
  return Math.round(Math.max(worldClamp(12), Math.min(roomWidth * 0.06, worldClamp(36))))
}

/**
 * How far a doorway rises above the floor line.
 * The doll is about a third of the room, so the opening clears her head.
 */
export function doorwayAboveFloor(roomHeight: number): number {
  return Math.round(Math.max(0, roomHeight) * 0.42)
}

export interface Doorway {
  leftId: string
  rightId: string
  /** The sill between the two room rectangles, level with their floor bands. */
  gap: PixelRect
  /** The walkable opening, including the cuts through each shared side wall. */
  opening: PixelRect
  /** Middle of the gap. A path into the next room passes through this x. */
  x: number
  floorY: number
}

/** Doorways between unlocked rooms that share a level and sit next to each other. */
export function doorwaysFor(rooms: readonly PlacedPixelRoom[]): Doorway[] {
  const levels = new Set(rooms.map((placed) => placed.room.level))
  const found: Doorway[] = []

  for (const level of levels) {
    const row = rooms
      .filter((placed) => placed.room.level === level && !placed.room.locked)
      .slice()
      .sort((a, b) => a.rect.x - b.rect.x)

    for (let index = 0; index < row.length - 1; index += 1) {
      const left = row[index]
      const right = row[index + 1]
      if (!left || !right) {
        continue
      }

      const gapStart = left.rect.x + left.rect.width
      const gapWidth = right.rect.x - gapStart
      const maxGap = Math.min(left.rect.width, right.rect.width) * 0.25
      if (gapWidth < -1 || gapWidth > maxGap) {
        continue
      }

      const floorLeft = roomFloorLine(left.rect)
      const floorRight = roomFloorLine(right.rect)
      const floorY = (floorLeft + floorRight) / 2
      const top = Math.min(floorLeft - doorwayAboveFloor(left.rect.height), floorRight - doorwayAboveFloor(right.rect.height))
      const bottom = Math.max(left.rect.y + left.rect.height, right.rect.y + right.rect.height)
      const openLeft = left.rect.x + left.rect.width - roomSideWidth(left.rect.width)
      const openRight = right.rect.x + roomSideWidth(right.rect.width)

      found.push({
        leftId: left.room.id,
        rightId: right.room.id,
        x: gapStart + gapWidth / 2,
        floorY,
        gap: {
          x: gapStart,
          y: floorY,
          width: Math.max(gapWidth, 0),
          height: Math.max(roomFloorDepth(left.rect.height), roomFloorDepth(right.rect.height)),
        },
        opening: {
          x: openLeft,
          y: top,
          width: Math.max(0, openRight - openLeft),
          height: Math.max(0, bottom - top),
        },
      })
    }
  }

  return found
}

export function openDoorSides(doors: readonly Doorway[], roomId: string): { left: boolean; right: boolean } {
  return {
    left: doors.some((door) => door.rightId === roomId),
    right: doors.some((door) => door.leftId === roomId),
  }
}

/**
 * Rooms the child has bought are open.
 * rooms.json stays locked. DH-028 records the purchase. DH-029 opens it again from that save.
 */
export function unlockOwnedRooms(rooms: readonly RoomRecord[], ownedIds: readonly string[]): RoomRecord[] {
  const owned = new Set(ownedIds)
  return rooms.map((room) => (owned.has(room.id) ? { ...room, locked: false } : room))
}

function parseConnectors(data: unknown, rooms: readonly RoomRecord[]): StairConnector[] {
  if (data === undefined) {
    return []
  }
  if (!Array.isArray(data)) {
    throw new Error('rooms.json connectors must be a list')
  }

  const byId = new Map(rooms.map((room) => [room.id, room]))
  const seen = new Set<string>()
  return data.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`Connector ${index + 1} in rooms.json must be an object`)
    }
    if (entry.kind !== 'stairs') {
      throw new Error(`Connector ${index + 1} in rooms.json kind must be "stairs"`)
    }

    const id = connectorString(entry, 'id', index)
    if (seen.has(id)) {
      throw new Error(`Connector ${index + 1} in rooms.json repeats id "${id}"`)
    }
    seen.add(id)

    const lowerId = connectorString(entry, 'lower', index)
    const upperId = connectorString(entry, 'upper', index)
    const lower = byId.get(lowerId)
    const upper = byId.get(upperId)
    if (!lower || !upper) {
      throw new Error(`Connector ${index + 1} in rooms.json must join two rooms`)
    }
    if (lower.locked || upper.locked) {
      throw new Error(`Connector ${index + 1} in rooms.json cannot use a locked room`)
    }
    if (lower.level !== 'lower' || upper.level !== 'upper') {
      throw new Error(`Connector ${index + 1} in rooms.json must climb from a lower room to an upper room`)
    }

    const along = entry.along
    if (typeof along !== 'number' || !Number.isFinite(along) || along <= 0 || along >= 1) {
      throw new Error(`Connector ${index + 1} in rooms.json along must be a number between 0 and 1`)
    }

    return { id, lower: lowerId, upper: upperId, along }
  })
}

function connectorString(entry: Record<string, unknown>, key: string, index: number): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Connector ${index + 1} in rooms.json needs a ${key}`)
  }
  return value
}

function parseRoom(entry: unknown, index: number): RoomRecord {
  if (!isRecord(entry)) {
    throw new Error(`Room ${index + 1} in rooms.json must be an object`)
  }

  return {
    id: requiredString(entry, 'id', index),
    name: requiredString(entry, 'name', index),
    level: requiredLevel(entry, index),
    size: requiredSize(entry, index),
    colour: requiredColour(entry, index),
    locked: requiredBoolean(entry, 'locked', index),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(entry: Record<string, unknown>, key: string, index: number): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Room ${index + 1} in rooms.json needs a ${key}`)
  }
  return value
}

function requiredLevel(entry: Record<string, unknown>, index: number): RoomLevel {
  const value = entry.level
  if (value === 'lower' || value === 'upper') {
    return value
  }
  throw new Error(`Room ${index + 1} in rooms.json level must be "lower" or "upper"`)
}

function requiredSize(entry: Record<string, unknown>, index: number): RoomSize {
  const size = entry.size
  if (!isRecord(size)) {
    throw new Error(`Room ${index + 1} in rooms.json needs a size with width and height`)
  }

  const width = size.width
  const height = size.height
  if (!isPositiveNumber(width) || !isPositiveNumber(height)) {
    throw new Error(`Room ${index + 1} in rooms.json size width and height must be numbers greater than 0`)
  }

  return { width, height }
}

function requiredColour(entry: Record<string, unknown>, index: number): string {
  const colour = entry.colour
  if (typeof colour !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(colour)) {
    throw new Error(`Room ${index + 1} in rooms.json colour must be a #RRGGBB colour`)
  }
  return colour
}

function requiredBoolean(entry: Record<string, unknown>, key: string, index: number): boolean {
  const value = entry[key]
  if (typeof value !== 'boolean') {
    throw new Error(`Room ${index + 1} in rooms.json ${key} must be true or false`)
  }
  return value
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}
