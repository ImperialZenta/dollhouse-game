import type { DollColours } from './doll'
import { CLOTHING_SLOTS, type ClothingSlot } from './layers'

/** A colour button or a piece tile is a main control, so it is at least this many CSS pixels. */
export const LOOK_BUTTON_CSS_PX = 64

export const HAIR_SHAPES = ['bob', 'ponytail', 'bun'] as const
export const TOP_SHAPES = ['shirt', 'vest', 'sweater'] as const
export const DRESS_SHAPES = ['flare', 'straight', 'full'] as const
export const SHOE_SHAPES = ['flats', 'boots', 'sneakers'] as const
export const ACCESSORY_SHAPES = ['bow', 'flower', 'band'] as const

export type HairShape = (typeof HAIR_SHAPES)[number]
export type TopShape = (typeof TOP_SHAPES)[number]
export type DressShape = (typeof DRESS_SHAPES)[number]
export type ShoeShape = (typeof SHOE_SHAPES)[number]
export type AccessoryShape = (typeof ACCESSORY_SHAPES)[number]

export interface PieceShapes {
  hair: HairShape
  top: TopShape
  dress: DressShape
  shoes: ShoeShape
  accessory: AccessoryShape
}

export interface WardrobePiece<S extends string = string> {
  id: string
  label: string
  shape: S
  colour: string
}

export interface LookCatalog {
  skin: readonly string[]
  slots: {
    hair: readonly WardrobePiece<HairShape>[]
    top: readonly WardrobePiece<TopShape>[]
    dress: readonly WardrobePiece<DressShape>[]
    shoes: readonly WardrobePiece<ShoeShape>[]
    accessory: readonly WardrobePiece<AccessoryShape>[]
  }
}

export interface LookChoices {
  skin: string
  pieces: Record<ClothingSlot, string>
}

/** What the doll is wearing. Skin is a body colour. Each slot holds one piece from looks.json. */
export interface DollLook {
  colours: DollColours
  shapes: PieceShapes
  pieces: Record<ClothingSlot, string>
}

const HEX = /^#[0-9a-fA-F]{6}$/
const PIECE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const SHAPES = {
  hair: HAIR_SHAPES,
  top: TOP_SHAPES,
  dress: DRESS_SHAPES,
  shoes: SHOE_SHAPES,
  accessory: ACCESSORY_SHAPES,
} as const

/**
 * Skin colours and wardrobe pieces live in looks.json.
 * Saving the choice waits for DH-028. Until then the maker runs on every start.
 */
export function parseLooks(data: unknown): LookCatalog {
  if (!isRecord(data)) {
    throw new Error('looks.json must be an object')
  }

  const skin = requiredColours(data, 'skin')
  const slots = data.slots
  if (!isRecord(slots)) {
    throw new Error('looks.json needs a slots object')
  }

  const seen = new Set<string>()
  const catalog = {
    skin,
    slots: {
      hair: requiredPieces(slots, 'hair', seen),
      top: requiredPieces(slots, 'top', seen),
      dress: requiredPieces(slots, 'dress', seen),
      shoes: requiredPieces(slots, 'shoes', seen),
      accessory: requiredPieces(slots, 'accessory', seen),
    },
  }
  return catalog
}

export function startingChoices(catalog: LookCatalog, current: DollColours): LookChoices {
  const pieces = {} as Record<ClothingSlot, string>
  for (const slot of CLOTHING_SLOTS) {
    pieces[slot] = startingPiece(catalog.slots[slot], current[slot]).id
  }
  return {
    skin: pickColour(catalog.skin, current.skin),
    pieces,
  }
}

export function chooseSkin(choices: LookChoices, colour: string, catalog: LookCatalog): LookChoices {
  if (!catalog.skin.includes(colour)) {
    return choices
  }
  return { ...choices, skin: colour }
}

export function choosePiece(
  choices: LookChoices,
  slot: ClothingSlot,
  pieceId: string,
  catalog: LookCatalog,
): LookChoices {
  if (!catalog.slots[slot].some((piece) => piece.id === pieceId)) {
    return choices
  }
  return { ...choices, pieces: { ...choices.pieces, [slot]: pieceId } }
}

export function lookFromChoices(choices: LookChoices, catalog: LookCatalog, body: string): DollLook {
  const hair = pieceById(catalog, 'hair', choices.pieces.hair)
  const top = pieceById(catalog, 'top', choices.pieces.top)
  const dress = pieceById(catalog, 'dress', choices.pieces.dress)
  const shoes = pieceById(catalog, 'shoes', choices.pieces.shoes)
  const accessory = pieceById(catalog, 'accessory', choices.pieces.accessory)
  return {
    colours: {
      skin: choices.skin,
      body,
      hair: hair.colour,
      top: top.colour,
      dress: dress.colour,
      shoes: shoes.colour,
      accessory: accessory.colour,
    },
    shapes: {
      hair: hair.shape,
      top: top.shape,
      dress: dress.shape,
      shoes: shoes.shape,
      accessory: accessory.shape,
    },
    pieces: {
      hair: hair.id,
      top: top.id,
      dress: dress.id,
      shoes: shoes.id,
      accessory: accessory.id,
    },
  }
}

function startingPiece<S extends string>(pieces: readonly WardrobePiece<S>[], colour: string): WardrobePiece<S> {
  const match = pieces.find((piece) => piece.colour.toLowerCase() === colour.toLowerCase())
  const piece = match ?? pieces[0]
  if (!piece) {
    throw new Error('a slot needs a piece')
  }
  return piece
}

function pieceById<S extends ClothingSlot>(catalog: LookCatalog, slot: S, pieceId: string): LookCatalog['slots'][S][number] {
  const piece = catalog.slots[slot].find((entry) => entry.id === pieceId)
  if (!piece) {
    throw new Error(`looks.json has no ${slot} piece "${pieceId}"`)
  }
  return piece
}

function pickColour(options: readonly string[], current: string): string {
  if (options.includes(current)) {
    return current
  }
  const first = options[0]
  if (!first) {
    throw new Error('a look row needs a colour')
  }
  return first
}

function requiredColours(entry: Record<string, unknown>, key: string): readonly string[] {
  const value = entry[key]
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`looks.json ${key} needs a list of colours`)
  }

  const colours: string[] = []
  for (const colour of value) {
    if (typeof colour !== 'string' || !HEX.test(colour)) {
      throw new Error(`looks.json ${key} colours must be #RRGGBB`)
    }
    colours.push(colour)
  }
  return colours
}

function requiredPieces<S extends ClothingSlot>(
  slots: Record<string, unknown>,
  slot: S,
  seen: Set<string>,
): LookCatalog['slots'][S] {
  const value = slots[slot]
  if (!Array.isArray(value) || value.length < 2 || value.length > 3) {
    throw new Error(`looks.json slots.${slot} needs two or three pieces`)
  }

  const allowed = SHAPES[slot]
  const pieces: WardrobePiece[] = []
  const shapes = new Set<string>()
  const colours = new Set<string>()
  for (const entry of value) {
    if (!isRecord(entry)) {
      throw new Error(`looks.json slots.${slot} pieces must be objects`)
    }
    const id = requiredToken(entry, 'id', slot)
    const label = requiredLabel(entry, slot)
    const shape = requiredToken(entry, 'shape', slot)
    const colour = entry.colour
    if (typeof colour !== 'string' || !HEX.test(colour)) {
      throw new Error(`looks.json slots.${slot} colours must be #RRGGBB`)
    }
    if (!(allowed as readonly string[]).includes(shape)) {
      throw new Error(`looks.json slots.${slot} shape "${shape}" is not a ${slot} shape`)
    }
    if (seen.has(id) || pieces.some((piece) => piece.id === id)) {
      throw new Error(`looks.json piece id "${id}" is repeated`)
    }
    if (shapes.has(shape)) {
      throw new Error(`looks.json slots.${slot} uses shape "${shape}" twice`)
    }
    const colourKey = colour.toLowerCase()
    if (colours.has(colourKey)) {
      throw new Error(`looks.json slots.${slot} uses colour ${colour} twice`)
    }
    seen.add(id)
    shapes.add(shape)
    colours.add(colourKey)
    pieces.push({ id, label, shape, colour })
  }
  return pieces as LookCatalog['slots'][S]
}

function requiredToken(entry: Record<string, unknown>, key: 'id' | 'shape', slot: ClothingSlot): string {
  const value = entry[key]
  if (typeof value !== 'string' || !PIECE_ID.test(value)) {
    throw new Error(`looks.json slots.${slot} ${key} must be a short id`)
  }
  return value
}

function requiredLabel(entry: Record<string, unknown>, slot: ClothingSlot): string {
  const value = entry.label
  if (typeof value !== 'string' || value.trim() === '' || value.trim() !== value) {
    throw new Error(`looks.json slots.${slot} needs a label`)
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
