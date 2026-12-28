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

/** One named region of a piece. A piece has one or two of these. */
export interface DyeArea {
  id: string
  label: string
  colour: string
}

export interface WardrobePiece<S extends string = string> {
  id: string
  label: string
  shape: S
  /** Colour of the first dye area. The layer sample sits in that region. */
  colour: string
  areas: readonly DyeArea[]
}

/** Worn dye colours, in the same order as the piece's areas. */
export type SlotDyes = Record<ClothingSlot, readonly string[]>

export interface LookCatalog {
  skin: readonly string[]
  /** The old dress-colour row. Every dye button uses this list. */
  dyeColours: readonly string[]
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
  /** Dye colours kept per piece, so switching away and back restores them. */
  dyes: Record<string, Record<string, string>>
}

/** What the doll is wearing. Skin is a body colour. Each slot holds one piece from looks.json. */
export interface DollLook {
  colours: DollColours
  dyes: SlotDyes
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
 * Skin colours, the dye row and wardrobe pieces live in looks.json.
 * DH-028 writes the choice into the tablet save. DH-029 reads it back.
 */
export function parseLooks(data: unknown): LookCatalog {
  if (!isRecord(data)) {
    throw new Error('looks.json must be an object')
  }

  const skin = requiredColours(data, 'skin')
  const dyeColours = requiredColours(data, 'dyes')
  const slots = data.slots
  if (!isRecord(slots)) {
    throw new Error('looks.json needs a slots object')
  }

  const seen = new Set<string>()
  return {
    skin,
    dyeColours,
    slots: {
      hair: requiredPieces(slots, 'hair', seen),
      top: requiredPieces(slots, 'top', seen),
      dress: requiredPieces(slots, 'dress', seen),
      shoes: requiredPieces(slots, 'shoes', seen),
      accessory: requiredPieces(slots, 'accessory', seen),
    },
  }
}

export function startingChoices(catalog: LookCatalog, current: DollColours): LookChoices {
  const pieces = {} as Record<ClothingSlot, string>
  const dyes: Record<string, Record<string, string>> = {}
  for (const slot of CLOTHING_SLOTS) {
    for (const piece of catalog.slots[slot]) {
      const areas: Record<string, string> = {}
      for (const area of piece.areas) {
        areas[area.id] = area.colour
      }
      dyes[piece.id] = areas
    }
    pieces[slot] = startingPiece(catalog.slots[slot], current[slot]).id
  }
  return {
    skin: pickColour(catalog.skin, current.skin),
    pieces,
    dyes,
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

export function chooseDye(
  choices: LookChoices,
  pieceId: string,
  areaId: string,
  colour: string,
  catalog: LookCatalog,
): LookChoices {
  const dye = catalog.dyeColours.find((entry) => entry.toLowerCase() === colour.toLowerCase())
  const piece = findPiece(catalog, pieceId)
  if (!dye || !piece || !piece.areas.some((area) => area.id === areaId)) {
    return choices
  }
  const current = choices.dyes[pieceId] ?? {}
  if (current[areaId]?.toLowerCase() === dye.toLowerCase()) {
    return choices
  }
  return {
    ...choices,
    dyes: {
      ...choices.dyes,
      [pieceId]: { ...current, [areaId]: dye },
    },
  }
}

export function lookFromChoices(choices: LookChoices, catalog: LookCatalog, body: string): DollLook {
  const hair = pieceById(catalog, 'hair', choices.pieces.hair)
  const top = pieceById(catalog, 'top', choices.pieces.top)
  const dress = pieceById(catalog, 'dress', choices.pieces.dress)
  const shoes = pieceById(catalog, 'shoes', choices.pieces.shoes)
  const accessory = pieceById(catalog, 'accessory', choices.pieces.accessory)
  const hairDyes = wornAreas(choices, hair)
  const topDyes = wornAreas(choices, top)
  const dressDyes = wornAreas(choices, dress)
  const shoeDyes = wornAreas(choices, shoes)
  const accessoryDyes = wornAreas(choices, accessory)
  return {
    colours: {
      skin: choices.skin,
      body,
      hair: hairDyes[0] ?? hair.colour,
      top: topDyes[0] ?? top.colour,
      dress: dressDyes[0] ?? dress.colour,
      shoes: shoeDyes[0] ?? shoes.colour,
      accessory: accessoryDyes[0] ?? accessory.colour,
    },
    dyes: {
      hair: hairDyes,
      top: topDyes,
      dress: dressDyes,
      shoes: shoeDyes,
      accessory: accessoryDyes,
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

/**
 * Rebuild maker choices from a look the doll is already wearing.
 * Unworn pieces keep their catalog dyes.
 */
export function choicesFromLook(look: DollLook, catalog: LookCatalog): LookChoices {
  const choices = startingChoices(catalog, look.colours)
  choices.skin = catalog.skin.includes(look.colours.skin) ? look.colours.skin : choices.skin
  for (const slot of CLOTHING_SLOTS) {
    const pieceId = look.pieces[slot]
    const piece = catalog.slots[slot].find((entry) => entry.id === pieceId)
    if (!piece) {
      continue
    }
    choices.pieces[slot] = piece.id
    const worn = look.dyes[slot]
    const areas: Record<string, string> = { ...(choices.dyes[piece.id] ?? {}) }
    piece.areas.forEach((area, index) => {
      const colour = worn[index]
      if (typeof colour === 'string' && HEX.test(colour)) {
        areas[area.id] = colour
      }
    })
    choices.dyes[piece.id] = areas
  }
  return choices
}

/**
 * A saved look, or null when it does not match the wardrobe.
 * A null means the record is damaged and the game starts fresh.
 * An older colour-only look (skin, hair and dress) upgrades into slots.
 */
export function parseSavedLook(value: unknown, catalog: LookCatalog, body: string): DollLook | null {
  if (!isRecord(value)) {
    return null
  }
  if (isRecord(value.pieces) || isRecord(value.dyes) || isRecord(value.shapes)) {
    return parseSlottedLook(value, catalog, body)
  }
  return upgradeColourLook(value, catalog, body)
}

function parseSlottedLook(value: Record<string, unknown>, catalog: LookCatalog, body: string): DollLook | null {
  const colours = value.colours
  const dyes = value.dyes
  const shapes = value.shapes
  const pieces = value.pieces
  if (!isRecord(colours) || !isRecord(dyes) || !isRecord(shapes) || !isRecord(pieces)) {
    return null
  }
  if (colours.body !== body || typeof colours.skin !== 'string' || !catalog.skin.includes(colours.skin)) {
    return null
  }

  const lookPieces = {} as Record<ClothingSlot, string>
  const lookShapes = {} as PieceShapes
  const lookDyes = {} as SlotDyes
  const lookColours: DollColours = {
    skin: colours.skin,
    body,
    hair: '',
    top: '',
    dress: '',
    shoes: '',
    accessory: '',
  }

  for (const slot of CLOTHING_SLOTS) {
    const pieceId = pieces[slot]
    if (typeof pieceId !== 'string') {
      return null
    }
    const piece = catalog.slots[slot].find((entry) => entry.id === pieceId)
    const shape = shapes[slot]
    const worn = dyes[slot]
    if (!piece || shape !== piece.shape || !Array.isArray(worn) || worn.length !== piece.areas.length) {
      return null
    }
    const canonical: string[] = []
    for (let index = 0; index < piece.areas.length; index += 1) {
      const area = piece.areas[index]
      const colour = worn[index]
      if (!area || typeof colour !== 'string') {
        return null
      }
      const match = acceptedColour(colour, area.colour, catalog.dyeColours)
      if (!match) {
        return null
      }
      canonical.push(match)
    }
    const first = canonical[0]
    if (!first || colours[slot] !== first) {
      return null
    }
    lookPieces[slot] = piece.id
    ;(lookShapes as Record<ClothingSlot, string>)[slot] = piece.shape
    lookDyes[slot] = canonical
    lookColours[slot] = first
  }

  return { colours: lookColours, dyes: lookDyes, shapes: lookShapes, pieces: lookPieces }
}

function acceptedColour(colour: string, fallback: string, dyes: readonly string[]): string | null {
  if (colour.toLowerCase() === fallback.toLowerCase()) {
    return fallback
  }
  const dyed = dyes.find((entry) => entry.toLowerCase() === colour.toLowerCase())
  if (dyed) {
    return dyed
  }
  return HEX.test(colour) ? colour : null
}

/**
 * DH-010 stored skin, hair and dress colours. Wear default pieces and tint
 * them from those colours so an older save still opens a wearable doll.
 */
function upgradeColourLook(value: Record<string, unknown>, catalog: LookCatalog, body: string): DollLook | null {
  const colours = isRecord(value.colours) ? value.colours : value
  const skin = hexColour(colours.skin)
  const hair = hexColour(colours.hair)
  const dress = hexColour(colours.dress)
  if (!skin || !hair || !dress) {
    return null
  }
  const skinMatch = catalog.skin.find((entry) => entry.toLowerCase() === skin.toLowerCase()) ?? catalog.skin[0]
  if (!skinMatch) {
    return null
  }
  const top = hexColour(colours.top)
  const shoes = hexColour(colours.shoes)
  const accessory = hexColour(colours.accessory)
  const choices = startingChoices(catalog, {
    skin: skinMatch,
    body,
    hair,
    top: top ?? catalog.slots.top[0]?.colour ?? hair,
    dress,
    shoes: shoes ?? catalog.slots.shoes[0]?.colour ?? dress,
    accessory: accessory ?? catalog.slots.accessory[0]?.colour ?? dress,
  })
  choices.skin = skinMatch
  tintWornPiece(choices, catalog, 'hair', hair)
  tintWornPiece(choices, catalog, 'dress', dress)
  if (top) {
    tintWornPiece(choices, catalog, 'top', top)
  }
  if (shoes) {
    tintWornPiece(choices, catalog, 'shoes', shoes)
  }
  if (accessory) {
    tintWornPiece(choices, catalog, 'accessory', accessory)
  }
  return lookFromChoices(choices, catalog, body)
}

function tintWornPiece(choices: LookChoices, catalog: LookCatalog, slot: ClothingSlot, colour: string): void {
  const piece = catalog.slots[slot].find((entry) => entry.id === choices.pieces[slot])
  if (!piece) {
    return
  }
  const areas: Record<string, string> = { ...(choices.dyes[piece.id] ?? {}) }
  for (const area of piece.areas) {
    areas[area.id] = colour
  }
  choices.dyes[piece.id] = areas
}

function hexColour(value: unknown): string | null {
  return typeof value === 'string' && HEX.test(value) ? value : null
}

export function copyLook(look: DollLook): DollLook {
  return {
    colours: { ...look.colours },
    dyes: {
      hair: [...look.dyes.hair],
      top: [...look.dyes.top],
      dress: [...look.dyes.dress],
      shoes: [...look.dyes.shoes],
      accessory: [...look.dyes.accessory],
    },
    shapes: { ...look.shapes },
    pieces: { ...look.pieces },
  }
}

function wornAreas(choices: LookChoices, piece: WardrobePiece): readonly string[] {
  const stored = choices.dyes[piece.id] ?? {}
  return piece.areas.map((area) => stored[area.id] ?? area.colour)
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

function findPiece(catalog: LookCatalog, pieceId: string): WardrobePiece | undefined {
  for (const slot of CLOTHING_SLOTS) {
    const piece = catalog.slots[slot].find((entry) => entry.id === pieceId)
    if (piece) {
      return piece
    }
  }
  return undefined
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
    const label = requiredLabel(entry, 'label', slot)
    const shape = requiredToken(entry, 'shape', slot)
    const areas = requiredAreas(entry, slot)
    const colour = areas[0]?.colour
    if (!colour) {
      throw new Error(`looks.json slots.${slot} needs a dye area`)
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
    pieces.push({ id, label, shape, colour, areas })
  }
  return pieces as LookCatalog['slots'][S]
}

function requiredAreas(entry: Record<string, unknown>, slot: ClothingSlot): DyeArea[] {
  const value = entry.areas
  if (!Array.isArray(value) || value.length < 1 || value.length > 2) {
    throw new Error(`looks.json slots.${slot} needs one or two dye areas`)
  }

  const areas: DyeArea[] = []
  const ids = new Set<string>()
  const labels = new Set<string>()
  for (const area of value) {
    if (!isRecord(area)) {
      throw new Error(`looks.json slots.${slot} dye areas must be objects`)
    }
    const id = requiredToken(area, 'id', slot)
    const label = requiredLabel(area, 'label', slot)
    const colour = area.colour
    if (typeof colour !== 'string' || !HEX.test(colour)) {
      throw new Error(`looks.json slots.${slot} dye colours must be #RRGGBB`)
    }
    if (ids.has(id)) {
      throw new Error(`looks.json slots.${slot} dye area "${id}" is repeated`)
    }
    if (labels.has(label)) {
      throw new Error(`looks.json slots.${slot} dye label "${label}" is repeated`)
    }
    ids.add(id)
    labels.add(label)
    areas.push({ id, label, colour })
  }
  return areas
}

function requiredToken(entry: Record<string, unknown>, key: 'id' | 'shape', slot: ClothingSlot): string {
  const value = entry[key]
  if (typeof value !== 'string' || !PIECE_ID.test(value)) {
    throw new Error(`looks.json slots.${slot} ${key} must be a short id`)
  }
  return value
}

function requiredLabel(entry: Record<string, unknown>, key: 'label', slot: ClothingSlot): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '' || value.trim() !== value) {
    throw new Error(`looks.json slots.${slot} needs a label`)
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
