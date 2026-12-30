import { CLOTHING_SLOTS } from './layers'
import {
  chooseDye,
  choosePiece,
  copyLook,
  lookFromChoices,
  parseSavedLook,
  startingChoices,
  type DollLook,
  type LookCatalog,
  type LookChoices,
  type WardrobePiece,
} from './looks'

/** Three kid-scaled outfit tabs labelled 1, 2 and 3. */
export const OUTFIT_TAB_COUNT = 3
export const OUTFIT_TAB_LABELS = ['1', '2', '3'] as const
export type OutfitTabIndex = 0 | 1 | 2

export interface OutfitBook {
  selected: OutfitTabIndex
  tabs: [DollLook, DollLook, DollLook]
}

export function isOutfitTabIndex(value: unknown): value is OutfitTabIndex {
  return value === 0 || value === 1 || value === 2
}

export function copyChoices(choices: LookChoices): LookChoices {
  const dyes: Record<string, Record<string, string>> = {}
  for (const [pieceId, areas] of Object.entries(choices.dyes)) {
    dyes[pieceId] = { ...areas }
  }
  return {
    skin: choices.skin,
    pieces: { ...choices.pieces },
    dyes,
  }
}

export function copyOutfitBook(book: OutfitBook): OutfitBook {
  return {
    selected: book.selected,
    tabs: [copyLook(book.tabs[0]), copyLook(book.tabs[1]), copyLook(book.tabs[2])],
  }
}

/** All three tabs start as copies of the current look. Tab 1 is selected. */
export function outfitBookFromLook(look: DollLook, selected: OutfitTabIndex = 0): OutfitBook {
  return {
    selected,
    tabs: [copyLook(look), copyLook(look), copyLook(look)],
  }
}

export function selectedLook(book: OutfitBook): DollLook {
  return copyLook(book.tabs[book.selected])
}

export function withSelectedTab(book: OutfitBook, selected: OutfitTabIndex): OutfitBook {
  return { selected, tabs: [copyLook(book.tabs[0]), copyLook(book.tabs[1]), copyLook(book.tabs[2])] }
}

export function withTabLook(book: OutfitBook, index: OutfitTabIndex, look: DollLook): OutfitBook {
  const tabs: [DollLook, DollLook, DollLook] = [copyLook(book.tabs[0]), copyLook(book.tabs[1]), copyLook(book.tabs[2])]
  tabs[index] = copyLook(look)
  return { selected: book.selected, tabs }
}

export function withSelectedLook(book: OutfitBook, look: DollLook): OutfitBook {
  return withTabLook(book, book.selected, look)
}

/**
 * Clothes and dyes on one look, picked from the starter catalog.
 * Skin stays as it was.
 */
export function randomizeChoices(
  choices: LookChoices,
  catalog: LookCatalog,
  random: () => number = Math.random,
): LookChoices {
  let next = copyChoices(choices)
  for (const slot of CLOTHING_SLOTS) {
    const pieces: readonly WardrobePiece[] = catalog.slots[slot]
    const piece = pick(pieces, random)
    next = choosePiece(next, slot, piece.id, catalog)
    for (const area of piece.areas) {
      next = chooseDye(next, piece.id, area.id, pick(catalog.dyeColours, random), catalog)
    }
  }
  next.skin = choices.skin
  return next
}

export function randomizeLook(
  look: DollLook,
  catalog: LookCatalog,
  body: string,
  random: () => number = Math.random,
): DollLook {
  const choices = startingChoices(catalog, look.colours)
  choices.skin = look.colours.skin
  for (const slot of CLOTHING_SLOTS) {
    choices.pieces[slot] = look.pieces[slot]
  }
  return lookFromChoices(randomizeChoices(choices, catalog, random), catalog, body)
}

/**
 * Saved outfit tabs, or a copy of the one-look save into all three tabs.
 * Null means the outfits field is present but damaged.
 */
export function parseSavedOutfits(
  value: unknown,
  look: DollLook,
  catalog: LookCatalog,
  body: string,
): OutfitBook | null {
  if (value === undefined) {
    return outfitBookFromLook(look)
  }
  if (!isRecord(value) || !isOutfitTabIndex(value.selected) || !Array.isArray(value.tabs)) {
    return null
  }
  if (value.tabs.length !== OUTFIT_TAB_COUNT) {
    return null
  }
  const first = parseSavedLook(value.tabs[0], catalog, body)
  const second = parseSavedLook(value.tabs[1], catalog, body)
  const third = parseSavedLook(value.tabs[2], catalog, body)
  if (!first || !second || !third) {
    return null
  }
  return {
    selected: value.selected,
    tabs: [first, second, third],
  }
}

function pick<T>(items: readonly T[], random: () => number): T {
  if (items.length === 0) {
    throw new Error('a random pick needs a starter choice')
  }
  const index = Math.min(items.length - 1, Math.max(0, Math.floor(random() * items.length)))
  const item = items[index]
  if (item === undefined) {
    throw new Error('a random pick needs a starter choice')
  }
  return item
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
