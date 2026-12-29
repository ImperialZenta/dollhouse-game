import type { DollColours } from '../doll/doll'
import {
  ACCESSORY_SHAPES,
  DRESS_SHAPES,
  HAIR_SHAPES,
  SHOE_SHAPES,
  TOP_SHAPES,
  type PieceShapes,
} from '../doll/looks'
import type { DollLook } from '../doll/looks'
import { parseSpeech, type SpeechCatalog } from './speech'

const HEX = /^#[0-9a-fA-F]{6}$/
const COLOUR_KEYS = ['skin', 'body', 'hair', 'top', 'dress', 'shoes', 'accessory'] as const

/** Spare colours used when a visitor's colour matches the child's doll. */
const SPARES = ['#2c2a28', '#f4efe6', '#d24b4b', '#3d6f99', '#5e8a54', '#e6c15a', '#7b61a8', '#1f4d3a', '#f2f2f2', '#4a2c6a']

export interface VisitorType {
  id: string
  name: string
  likes: readonly string[]
  colours: DollColours
  shapes: PieceShapes
}

export interface VisitRules {
  /** Milliseconds after the house appears before the first visitor. */
  firstArrivalMs: number
  /** Milliseconds after a visitor leaves before the next one. */
  afterLeaveMs: number
  /** How long the doorbell icon stays over the door. */
  doorbellMs: number
  /** How long she stays beside one liked piece, doing a simple using movement. */
  useMs: number
  /** How long she looks around when nothing matches her tastes. */
  lookAroundMs: number
  /** Most liked pieces she visits before the visit settles. */
  maxStops: number
  /** How long she fades at the front door after she says goodbye. */
  fadeMs: number
  /** Warm lines and how long a speech bubble stays up. */
  speech: SpeechCatalog
  visitors: readonly VisitorType[]
}

/**
 * Visitor types, tastes and timings live in visitors.json.
 * A like matches an item tag, such as cozy, kitchen or books.
 */
export function parseVisitors(data: unknown): VisitRules {
  if (!isRecord(data)) {
    throw new Error('visitors.json must be an object')
  }

  const list = data.visitors
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('visitors.json needs a visitors list')
  }

  const seen = new Set<string>()
  const visitors = list.map((entry, index) => parseVisitor(entry, index, seen))
  return {
    firstArrivalMs: requiredMs(data, 'firstArrivalMs'),
    afterLeaveMs: requiredMs(data, 'afterLeaveMs'),
    doorbellMs: requiredMs(data, 'doorbellMs'),
    useMs: requiredMs(data, 'useMs'),
    lookAroundMs: requiredMs(data, 'lookAroundMs'),
    maxStops: requiredCount(data, 'maxStops'),
    fadeMs: requiredMs(data, 'fadeMs'),
    speech: parseSpeech(data),
    visitors,
  }
}

/** A worn look whose colours are not the same as the child's doll, channel by channel. */
export function visitorLook(visitor: VisitorType, player: DollColours): DollLook {
  const colours = coloursUnlike(player, visitor.colours)
  return {
    colours,
    dyes: {
      hair: [colours.hair],
      top: [colours.top],
      dress: [colours.dress],
      shoes: [colours.shoes],
      accessory: [colours.accessory],
    },
    shapes: { ...visitor.shapes },
    pieces: {
      hair: `hair-${visitor.shapes.hair}`,
      top: `top-${visitor.shapes.top}`,
      dress: `dress-${visitor.shapes.dress}`,
      shoes: `shoes-${visitor.shapes.shoes}`,
      accessory: `accessory-${visitor.shapes.accessory}`,
    },
  }
}

/** Replace any channel that matches the player so the guest does not wear the same colours. */
export function coloursUnlike(player: DollColours, visitor: DollColours): DollColours {
  const next: DollColours = { ...visitor }
  for (const key of COLOUR_KEYS) {
    if (!sameColour(next[key], player[key])) {
      continue
    }
    next[key] = replacement(player[key])
  }
  return next
}

function replacement(playerColour: string): string {
  const spare = SPARES.find((colour) => !sameColour(colour, playerColour))
  if (spare) {
    return spare
  }
  const flipped = (Number.parseInt(playerColour.slice(1), 16) ^ 0x5a5a5a) & 0xffffff
  return `#${flipped.toString(16).padStart(6, '0')}`
}

function sameColour(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

function parseVisitor(entry: unknown, index: number, seen: Set<string>): VisitorType {
  if (!isRecord(entry)) {
    throw new Error(`Visitor ${index + 1} in visitors.json must be an object`)
  }

  const id = requiredWord(entry, 'id', index)
  if (seen.has(id)) {
    throw new Error(`Visitor ${index + 1} in visitors.json repeats id "${id}"`)
  }
  seen.add(id)

  const name = requiredText(entry, 'name', index)
  const likes = requiredLikes(entry, index)
  const colours = requiredColours(entry, index)
  const shapes = requiredShapes(entry, index)
  return { id, name, likes, colours, shapes }
}

function requiredMs(data: Record<string, unknown>, key: string): number {
  const value = data[key]
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`visitors.json ${key} must be a positive number of milliseconds`)
  }
  return value
}

function requiredCount(data: Record<string, unknown>, key: string): number {
  const value = data[key]
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new Error(`visitors.json ${key} must be a whole number of at least 1`)
  }
  return value
}

function requiredWord(entry: Record<string, unknown>, key: string, index: number): string {
  const value = requiredText(entry, key, index)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    throw new Error(`Visitor ${index + 1} in visitors.json ${key} must be a lowercase id`)
  }
  return value
}

function requiredText(entry: Record<string, unknown>, key: string, index: number): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Visitor ${index + 1} in visitors.json needs a ${key}`)
  }
  return value.trim()
}

function requiredLikes(entry: Record<string, unknown>, index: number): string[] {
  if (!Array.isArray(entry.likes) || entry.likes.length === 0) {
    throw new Error(`Visitor ${index + 1} in visitors.json needs likes`)
  }
  return entry.likes.map((like, likeIndex) => {
    if (typeof like !== 'string' || like.trim() === '') {
      throw new Error(`Visitor ${index + 1} in visitors.json like ${likeIndex + 1} must be text`)
    }
    return like.trim()
  })
}

function requiredColours(entry: Record<string, unknown>, index: number): DollColours {
  if (!isRecord(entry.colours)) {
    throw new Error(`Visitor ${index + 1} in visitors.json needs colours`)
  }
  const colours = {} as DollColours
  for (const key of COLOUR_KEYS) {
    const value = entry.colours[key]
    if (typeof value !== 'string' || !HEX.test(value)) {
      throw new Error(`Visitor ${index + 1} in visitors.json colour ${key} must be a #hex`)
    }
    colours[key] = value.toLowerCase()
  }
  return colours
}

function requiredShapes(entry: Record<string, unknown>, index: number): PieceShapes {
  if (!isRecord(entry.shapes)) {
    throw new Error(`Visitor ${index + 1} in visitors.json needs shapes`)
  }
  return {
    hair: requiredShape(entry.shapes, 'hair', HAIR_SHAPES, index),
    top: requiredShape(entry.shapes, 'top', TOP_SHAPES, index),
    dress: requiredShape(entry.shapes, 'dress', DRESS_SHAPES, index),
    shoes: requiredShape(entry.shapes, 'shoes', SHOE_SHAPES, index),
    accessory: requiredShape(entry.shapes, 'accessory', ACCESSORY_SHAPES, index),
  }
}

function requiredShape<T extends string>(
  shapes: Record<string, unknown>,
  key: string,
  allowed: readonly T[],
  index: number,
): T {
  const value = shapes[key]
  const found = allowed.find((shape) => shape === value)
  if (!found) {
    throw new Error(`Visitor ${index + 1} in visitors.json shape ${key} is not a known shape`)
  }
  return found
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
