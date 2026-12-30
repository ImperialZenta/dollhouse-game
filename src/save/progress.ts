/**
 * One save record on this tablet.
 *
 * DH-028 writes it when the house changes. Nothing is sent off the device.
 * DH-029 reads it back. A damaged record starts fresh and does not crash.
 */
import { copyLook, parseSavedLook, type DollLook, type LookCatalog } from '../doll/looks'
import {
  copyOutfitBook,
  outfitBookFromLook,
  parseSavedOutfits,
  selectedLook,
  type OutfitBook,
} from '../doll/outfits'
import type { Facing } from '../doll/walk'

/** The only browser-storage key the game writes. */
export const SAVE_STORAGE_KEY = 'dollhouse-progress'

export const SAVE_VERSION = 1

export const SAVE_BLOCKED_NOTE = 'Progress cannot be saved here'

/** How long the check mark stays up. Long enough to see, then it goes. */
export const CHECK_VISIBLE_MS = 1400

const SPOT_PLACES = 10000
const HEX = /^#[0-9a-fA-F]{6}$/

export interface SaveStore {
  setItem(key: string, value: string): void
}

export interface SaveClear {
  removeItem(key: string): void
}

export interface SaveReader {
  getItem(key: string): string | null
}

/** Rooms, pieces and wardrobe a saved record is checked against. */
export interface SaveWorld {
  body: string
  catalog: LookCatalog
  rooms: readonly { id: string; width: number; locked: boolean }[]
  items: readonly { id: string; width: number }[]
  upgrades: readonly string[]
}

export interface SaveSignals {
  flash(): void
  showBlockedNote(): void
}

export interface SavedSpot {
  room: string
  /** 0 at the room's left edge, 1 at the right. */
  along: number
  facing: Facing
}

export interface SavedPiece {
  type: string
  room: string
  /** Left edge in the same units as the room size. */
  spot: number
  colour: string
}

/** The one record. Doll, furniture, fame, and the bought upgrade. */
export interface SaveRecord {
  version: typeof SAVE_VERSION
  doll: {
    looks: DollLook
    outfits: OutfitBook
    spot: SavedSpot
  }
  pieces: SavedPiece[]
  fame: number
  /** Bought upgrade ids. The Reading Nook is "reading-nook". */
  upgrade: string[]
}

export interface ProgressSnapshot {
  looks: DollLook
  outfits?: OutfitBook
  spot: SavedSpot
  pieces: readonly SavedPiece[]
  fame: number
  upgrade: readonly string[]
}

export function browserSaveStore(): (SaveStore & SaveReader & SaveClear) | null {
  try {
    const storage = window.localStorage
    if (
      typeof storage?.setItem !== 'function' ||
      typeof storage?.getItem !== 'function' ||
      typeof storage?.removeItem !== 'function'
    ) {
      return null
    }
    return storage
  } catch {
    return null
  }
}

/** Remove the one tablet record. A missing store, or a throw, leaves it uncleared. */
export function clearSavedProgress(store: SaveClear | null): boolean {
  if (!store) {
    return false
  }
  try {
    store.removeItem(SAVE_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export function toSaveRecord(snapshot: ProgressSnapshot): SaveRecord {
  const pieces: SavedPiece[] = []
  for (const piece of snapshot.pieces) {
    if (!piece.type || !piece.room || !Number.isFinite(piece.spot) || !HEX.test(piece.colour)) {
      continue
    }
    pieces.push({
      type: piece.type,
      room: piece.room,
      spot: roundSpot(piece.spot),
      colour: piece.colour.toLowerCase(),
    })
  }

  const fame = Number.isInteger(snapshot.fame) && snapshot.fame > 0 ? snapshot.fame : 0
  const upgrade = snapshot.upgrade.filter((id) => id.length > 0)

  const outfits = snapshot.outfits ? copyOutfitBook(snapshot.outfits) : outfitBookFromLook(snapshot.looks)
  const looks = copyLook(selectedLook(outfits))

  return {
    version: SAVE_VERSION,
    doll: {
      looks,
      outfits,
      spot: {
        room: snapshot.spot.room,
        along: roundSpot(snapshot.spot.along),
        facing: snapshot.spot.facing < 0 ? -1 : 1,
      },
    },
    pieces,
    fame,
    upgrade,
  }
}

/**
 * Writes the record when it changed. A blocked store shows the note once
 * and lets play continue. An unchanged house does not write again.
 * `already` is the text already stored, so opening that house does not
 * count as a new change and does not flash the check.
 * `forget` drops that memory after DH-030 clears the tablet.
 */
export interface ProgressWriter {
  (snapshot: ProgressSnapshot): void
  /** Forget the last write so the next house is stored again after a wipe. */
  forget(): void
}

export function createProgressWriter(
  store: SaveStore | null,
  signals: SaveSignals,
  already?: string,
): ProgressWriter {
  let last = already ?? ''
  let noted = false
  const block = (): void => {
    if (noted) {
      return
    }
    noted = true
    signals.showBlockedNote()
  }

  const write: ProgressWriter = (snapshot) => {
    const text = JSON.stringify(toSaveRecord(snapshot))
    if (text === last) {
      return
    }
    if (!store) {
      block()
      return
    }
    try {
      store.setItem(SAVE_STORAGE_KEY, text)
    } catch {
      block()
      return
    }
    last = text
    signals.flash()
  }
  write.forget = () => {
    last = ''
  }
  return write
}

/** The text DH-028 would write for this record. Used so a reload is not a new save. */
export function canonicalSaveText(record: SaveRecord): string {
  return JSON.stringify(
    toSaveRecord({
      looks: record.doll.looks,
      outfits: record.doll.outfits,
      spot: record.doll.spot,
      pieces: record.pieces,
      fame: record.fame,
      upgrade: record.upgrade,
    }),
  )
}

/**
 * Read one record. Null means there is no save, or it is damaged.
 * A visitor is not part of the record, so she is never returned.
 */
export function readSaveRecord(raw: string | null, world: SaveWorld): SaveRecord | null {
  if (!raw) {
    return null
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(parsed) || parsed.version !== SAVE_VERSION) {
    return null
  }

  const upgrade = readUpgrade(parsed.upgrade, world)
  const fame = parsed.fame
  if (!upgrade || typeof fame !== 'number' || !Number.isInteger(fame) || fame < 0) {
    return null
  }
  const doll = isRecord(parsed.doll) ? readDoll(parsed.doll, world, upgrade) : null
  const pieces = readPieces(parsed.pieces, world, upgrade)
  if (!doll || !pieces) {
    return null
  }

  return {
    version: SAVE_VERSION,
    doll,
    pieces,
    fame,
    upgrade,
  }
}

/** Read the tablet record. A blocked store, or a damaged record, returns null. */
export function readStoredProgress(store: SaveReader | null, world: SaveWorld): SaveRecord | null {
  if (!store) {
    return null
  }
  try {
    return readSaveRecord(store.getItem(SAVE_STORAGE_KEY), world)
  } catch {
    return null
  }
}

function readUpgrade(value: unknown, world: SaveWorld): string[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  const upgrade: string[] = []
  for (const id of value) {
    if (typeof id !== 'string' || !world.upgrades.includes(id) || upgrade.includes(id)) {
      return null
    }
    upgrade.push(id)
  }
  return upgrade
}

function readDoll(
  value: Record<string, unknown>,
  world: SaveWorld,
  upgrade: readonly string[],
): SaveRecord['doll'] | null {
  const looks = parseSavedLook(value.looks, world.catalog, world.body)
  const outfits = looks ? parseSavedOutfits(value.outfits, looks, world.catalog, world.body) : null
  const spot = value.spot
  if (!looks || !outfits || !isRecord(spot) || typeof spot.room !== 'string') {
    return null
  }
  if (!openRoom(world, spot.room, upgrade)) {
    return null
  }
  if (typeof spot.along !== 'number' || !Number.isFinite(spot.along)) {
    return null
  }
  const along = roundSpot(spot.along)
  const facing: Facing | null = spot.facing === -1 ? -1 : spot.facing === 1 ? 1 : null
  if (along < 0 || along > 1 || facing === null) {
    return null
  }
  return {
    looks: copyLook(selectedLook(outfits)),
    outfits,
    spot: { room: spot.room, along, facing },
  }
}

function readPieces(value: unknown, world: SaveWorld, upgrade: readonly string[]): SavedPiece[] | null {
  if (!Array.isArray(value)) {
    return null
  }
  const pieces: SavedPiece[] = []
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.type !== 'string' || typeof entry.room !== 'string') {
      return null
    }
    if (typeof entry.colour !== 'string' || !HEX.test(entry.colour)) {
      return null
    }
    if (typeof entry.spot !== 'number' || !Number.isFinite(entry.spot)) {
      return null
    }
    const item = world.items.find((candidate) => candidate.id === entry.type)
    const room = openRoom(world, entry.room, upgrade)
    if (!item || !room) {
      return null
    }
    const spot = roundSpot(entry.spot)
    if (spot < -0.0001 || spot + item.width > room.width + 0.0001) {
      return null
    }
    pieces.push({ type: entry.type, room: entry.room, spot, colour: entry.colour.toLowerCase() })
  }
  return pieces
}

function openRoom(
  world: SaveWorld,
  id: string,
  upgrade: readonly string[],
): { id: string; width: number } | null {
  const room = world.rooms.find((candidate) => candidate.id === id)
  if (!room || (room.locked && !upgrade.includes(room.id))) {
    return null
  }
  return room
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function roundSpot(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }
  return Math.round(value * SPOT_PLACES) / SPOT_PLACES
}
