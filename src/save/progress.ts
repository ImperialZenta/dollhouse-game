/**
 * One save record on this tablet.
 *
 * DH-028 writes it when the house changes. Nothing is sent off the device.
 * DH-029 is what reads it back. Until then a reload still starts fresh.
 */
import { copyLook, type DollLook } from '../doll/looks'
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
    spot: SavedSpot
  }
  pieces: SavedPiece[]
  fame: number
  /** Bought upgrade ids. The Reading Nook is "reading-nook". */
  upgrade: string[]
}

export interface ProgressSnapshot {
  looks: DollLook
  spot: SavedSpot
  pieces: readonly SavedPiece[]
  fame: number
  upgrade: readonly string[]
}

export function browserSaveStore(): SaveStore | null {
  try {
    const storage = window.localStorage
    if (typeof storage?.setItem !== 'function') {
      return null
    }
    return storage
  } catch {
    return null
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

  return {
    version: SAVE_VERSION,
    doll: {
      looks: copyLook(snapshot.looks),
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
 */
export function createProgressWriter(
  store: SaveStore | null,
  signals: SaveSignals,
): (snapshot: ProgressSnapshot) => void {
  let last = ''
  let noted = false
  const block = (): void => {
    if (noted) {
      return
    }
    noted = true
    signals.showBlockedNote()
  }

  return (snapshot) => {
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
}

function roundSpot(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }
  return Math.round(value * SPOT_PLACES) / SPOT_PLACES
}
