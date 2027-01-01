import { roomFloorLine, type HousePlacement, type PixelRect } from '../house/layout'
import type { ClothingSlot } from './layers'
import type { SlotDyes } from './looks'

export interface DollColours {
  skin: string
  body: string
  hair: string
  top: string
  dress: string
  shoes: string
  accessory: string
}

export interface DollRecord {
  id: string
  roomId: string
  heightOfRoom: number
  standAt: number
  colours: DollColours
}

export interface DollStand {
  roomId: string
  feetX: number
  feetY: number
  floorY: number
  height: number
  roomHeight: number
}

export interface PlacedDoll {
  stand: DollStand
  colours: DollColours
}

export interface DollSnapshot {
  roomId: string
  feetX: number
  feetY: number
  floorY: number
  height: number
  roomHeight: number
  sway: number
  /** 1 faces right, -1 faces left. While sitting, 1 is the open front. */
  facing: 1 | -1
  walking: boolean
  /** True while she sits on a chair, sofa or bed. */
  sitting: boolean
  /** Loose back-hair swing in radians. Zero while the hair is at rest. */
  hairAngle: number
  colours: DollColours
  pieces: Record<ClothingSlot, string>
  /** Dye colours in area order for the piece worn in each slot. */
  dyes: SlotDyes
}

const COLOUR_KEYS = ['skin', 'body', 'hair', 'top', 'dress', 'shoes', 'accessory'] as const

/**
 * The doll is placed in house pixels, on a room's floor line.
 * Camera zoom scales those pixels with the house, so her feet stay on that line.
 */
export function placeDoll(placement: HousePlacement, data: unknown): PlacedDoll {
  const doll = parseDoll(data)
  const room = placement.rooms.find((placed) => placed.room.id === doll.roomId)
  if (!room) {
    throw new Error(`doll.json room "${doll.roomId}" is not in the house`)
  }

  return { stand: standInRoom(room.rect, doll), colours: doll.colours }
}

export function parseDoll(data: unknown): DollRecord {
  if (!isRecord(data)) {
    throw new Error('doll.json must be an object')
  }

  return {
    id: requiredString(data, 'id'),
    roomId: requiredString(data, 'roomId'),
    heightOfRoom: requiredHeight(data),
    standAt: requiredStandAt(data),
    colours: requiredColours(data),
  }
}

export function standInRoom(room: PixelRect, doll: DollRecord): DollStand {
  const floorY = roomFloorLine(room)
  return {
    roomId: doll.roomId,
    feetX: room.x + room.width * doll.standAt,
    feetY: floorY,
    floorY,
    height: Math.round(room.height * doll.heightOfRoom),
    roomHeight: room.height,
  }
}

function requiredString(entry: Record<string, unknown>, key: string): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`doll.json needs a ${key}`)
  }
  return value
}

function requiredHeight(entry: Record<string, unknown>): number {
  const value = entry.heightOfRoom
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0.25 || value > 0.4) {
    throw new Error('doll.json heightOfRoom must be a number around one third of the room')
  }
  return value
}

function requiredStandAt(entry: Record<string, unknown>): number {
  const value = entry.standAt
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value >= 1) {
    throw new Error('doll.json standAt must be a number between 0 and 1')
  }
  return value
}

function requiredColours(entry: Record<string, unknown>): DollColours {
  const colours = entry.colours
  if (!isRecord(colours)) {
    throw new Error('doll.json needs colours for skin, body, hair, top, dress, shoes and accessory')
  }

  const parsed = {} as DollColours
  for (const key of COLOUR_KEYS) {
    const colour = colours[key]
    if (typeof colour !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(colour)) {
      throw new Error(`doll.json colours.${key} must be a #RRGGBB colour`)
    }
    parsed[key] = colour
  }
  return parsed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
