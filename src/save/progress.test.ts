import { describe, expect, it, vi } from 'vitest'
import type { DollLook } from '../doll/looks'
import {
  SAVE_BLOCKED_NOTE,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  canonicalSaveText,
  clearSavedProgress,
  createProgressWriter,
  readSaveRecord,
  readStoredProgress,
  toSaveRecord,
  type ProgressSnapshot,
  type SaveSignals,
  type SaveStore,
} from './progress'
import { gameSaveWorld } from './world'

const look: DollLook = {
  colours: {
    skin: '#e8b896',
    body: '#f4efe6',
    hair: '#6b4226',
    top: '#6f8fbf',
    dress: '#c45c78',
    shoes: '#3d342f',
    accessory: '#e0a33a',
  },
  dyes: {
    hair: ['#6b4226'],
    top: ['#6f8fbf'],
    dress: ['#c45c78', '#8d4a62'],
    shoes: ['#3d342f'],
    accessory: ['#e0a33a'],
  },
  shapes: {
    hair: 'bob',
    top: 'shirt',
    dress: 'flare',
    shoes: 'flats',
    accessory: 'bow',
  },
  pieces: {
    hair: 'hair-bob',
    top: 'top-shirt',
    dress: 'dress-flare',
    shoes: 'shoes-flats',
    accessory: 'accessory-bow',
  },
}

function savedLook(): DollLook {
  return {
    ...look,
    dyes: { ...look.dyes, dress: ['#c45c78', '#e0a33a'] },
  }
}

function snapshot(patch: Partial<ProgressSnapshot> = {}): ProgressSnapshot {
  return {
    looks: look,
    spot: { room: 'living-room', along: 0.36, facing: 1 },
    pieces: [
      { type: 'chair', room: 'bedroom', spot: 1.25, colour: '#3D6F99' },
      { type: 'lamp', room: 'living-room', spot: 4.5, colour: '#e6c15a' },
    ],
    fame: 15,
    upgrade: ['reading-nook'],
    ...patch,
  }
}

function signals(): SaveSignals & { flashes: number; notes: number } {
  const seen = { flashes: 0, notes: 0 }
  return {
    flashes: 0,
    notes: 0,
    flash() {
      seen.flashes += 1
      this.flashes = seen.flashes
    },
    showBlockedNote() {
      seen.notes += 1
      this.notes = seen.notes
    },
  }
}

function memoryStore(): SaveStore & { records: Map<string, string> } {
  const records = new Map<string, string>()
  return {
    records,
    setItem(key: string, value: string) {
      records.set(key, value)
    },
  }
}

describe('progress save', () => {
  it('keeps doll looks and spot, each piece, fame, and the upgrade in one record', () => {
    const record = toSaveRecord(snapshot({ spot: { room: 'kitchen', along: 0.123456789, facing: -1 } }))
    expect(record.version).toBe(SAVE_VERSION)
    expect(Object.keys(record).sort()).toEqual(['doll', 'fame', 'pieces', 'upgrade', 'version'])
    expect(record.doll.looks.colours.skin).toBe('#e8b896')
    expect(record.doll.looks.pieces.dress).toBe('dress-flare')
    expect(record.doll.looks.dyes.dress).toEqual(['#c45c78', '#8d4a62'])
    expect(record.doll.outfits.tabs).toHaveLength(3)
    expect(record.doll.outfits.tabs[0]).toEqual(record.doll.looks)
    expect(record.doll.outfits.tabs[1]).toEqual(record.doll.looks)
    expect(record.doll.outfits.tabs[2]).toEqual(record.doll.looks)
    expect(record.doll.spot).toEqual({ room: 'kitchen', along: 0.1235, facing: -1 })
    expect(record.pieces).toEqual([
      { type: 'chair', room: 'bedroom', spot: 1.25, colour: '#3d6f99' },
      { type: 'lamp', room: 'living-room', spot: 4.5, colour: '#e6c15a' },
    ])
    expect(record.pieces[0] && Object.keys(record.pieces[0]).sort()).toEqual(['colour', 'room', 'spot', 'type'])
    expect(record.fame).toBe(15)
    expect(record.upgrade).toEqual(['reading-nook'])
  })

  it('writes that one record and flashes a check when the house changes', () => {
    const store = memoryStore()
    const seen = signals()
    const write = createProgressWriter(store, seen)
    write(snapshot())
    write(snapshot())
    expect(store.records.size).toBe(1)
    expect(store.records.has(SAVE_STORAGE_KEY)).toBe(true)
    expect(seen.flashes).toBe(1)
    expect(seen.notes).toBe(0)

    write(snapshot({ fame: 20 }))
    expect(seen.flashes).toBe(2)
    const saved = store.records.get(SAVE_STORAGE_KEY)
    expect(saved).toBeDefined()
    expect(JSON.parse(saved ?? '{}')).toMatchObject({ fame: 20, upgrade: ['reading-nook'] })
  })

  it('does not call fetch while it writes', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    try {
      const write = createProgressWriter(memoryStore(), signals())
      write(snapshot())
      expect(fetchSpy).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('keeps playing when storage is missing and shows the note once', () => {
    const seen = signals()
    const write = createProgressWriter(null, seen)
    write(snapshot())
    write(snapshot({ fame: 4 }))
    expect(seen.notes).toBe(1)
    expect(seen.flashes).toBe(0)
    expect(SAVE_BLOCKED_NOTE).toBe('Progress cannot be saved here')
  })

  it('reads a saved house back, and ignores a visitor who is not in the record', () => {
    const world = gameSaveWorld()
    const text = JSON.stringify(toSaveRecord(snapshot({ looks: savedLook() })))
    const withVisitor = text.replace('"version":1', '"version":1,"visitor":{"id":"lila"}')
    const record = readSaveRecord(withVisitor, world)
    expect(record).not.toBeNull()
    expect(record && 'visitor' in record).toBe(false)
    expect(canonicalSaveText(record!)).toBe(text)
    expect(record?.doll.spot).toEqual({ room: 'living-room', along: 0.36, facing: 1 })
    expect(record?.pieces.map((piece) => piece.type)).toEqual(['chair', 'lamp'])
    expect(record?.fame).toBe(15)
    expect(record?.upgrade).toEqual(['reading-nook'])
  })

  it('opens the Reading Nook when the save bought it, including a doll standing there', () => {
    const world = gameSaveWorld()
    const text = JSON.stringify(
      toSaveRecord(
        snapshot({
          looks: savedLook(),
          spot: { room: 'reading-nook', along: 0.4, facing: -1 },
          pieces: [{ type: 'bookshelf', room: 'reading-nook', spot: 1.4, colour: '#7d5a40' }],
        }),
      ),
    )
    const record = readSaveRecord(text, world)
    expect(record?.doll.spot.room).toBe('reading-nook')
    expect(record?.pieces).toEqual([{ type: 'bookshelf', room: 'reading-nook', spot: 1.4, colour: '#7d5a40' }])
    expect(readSaveRecord(text.replace('"reading-nook"', '"reading-nook-missing"'), world)).toBeNull()
  })

  it('upgrades an older colour save into the slotted look and keeps one store', () => {
    const world = gameSaveWorld()
    const current = toSaveRecord(snapshot({ looks: savedLook() }))
    const older = {
      ...current,
      doll: {
        looks: {
          colours: {
            skin: '#c68642',
            body: '#f4efe6',
            hair: '#a33b24',
            dress: '#3d6f99',
          },
        },
        spot: current.doll.spot,
      },
    }
    const record = readSaveRecord(JSON.stringify(older), world)
    expect(record).not.toBeNull()
    expect(record?.doll.looks.colours.skin).toBe('#c68642')
    expect(record?.doll.looks.pieces.dress).toBe('dress-straight')
    expect(record?.doll.looks.dyes.hair).toEqual(['#a33b24'])
    expect(record?.doll.looks.dyes.dress).toEqual(['#3d6f99', '#3d6f99'])
    expect(record?.doll.outfits.tabs[0]).toEqual(record?.doll.looks)
    expect(record?.doll.outfits.tabs[1]).toEqual(record?.doll.looks)
    expect(record?.doll.outfits.tabs[2]).toEqual(record?.doll.looks)
    expect(record?.fame).toBe(15)
    expect(record?.pieces.map((piece) => piece.type)).toEqual(['chair', 'lamp'])
  })

  it('copies an older one-look save into all three outfit tabs in the same record', () => {
    const world = gameSaveWorld()
    const current = toSaveRecord(snapshot({ looks: savedLook() }))
    const oneLook = {
      ...current,
      doll: {
        looks: current.doll.looks,
        spot: current.doll.spot,
      },
    }
    const record = readSaveRecord(JSON.stringify(oneLook), world)
    expect(record).not.toBeNull()
    expect(record?.doll.outfits.selected).toBe(0)
    expect(record?.doll.outfits.tabs[0]).toEqual(savedLook())
    expect(record?.doll.outfits.tabs[1]).toEqual(savedLook())
    expect(record?.doll.outfits.tabs[2]).toEqual(savedLook())
    expect(Object.keys(record ?? {})).toEqual(['version', 'doll', 'pieces', 'fame', 'upgrade'])
  })

  it('starts fresh when the record is damaged or storage will not give it back', () => {
    const world = gameSaveWorld()
    expect(readSaveRecord(null, world)).toBeNull()
    expect(readSaveRecord('{', world)).toBeNull()
    expect(readSaveRecord('{"version":2}', world)).toBeNull()
    expect(readSaveRecord('{"version":1,"fame":-1}', world)).toBeNull()
    const brokenPiece = JSON.stringify(toSaveRecord(snapshot({ looks: savedLook() }))).replace('"chair"', '"not-a-piece"')
    expect(readSaveRecord(brokenPiece, world)).toBeNull()
    const reader = {
      getItem() {
        throw new DOMException('denied', 'SecurityError')
      },
    }
    expect(readStoredProgress(reader, world)).toBeNull()
    expect(readStoredProgress(null, world)).toBeNull()
  })

  it('clears the one record, and the next house can be saved again', () => {
    const records = new Map<string, string>()
    const store = {
      records,
      setItem(key: string, value: string) {
        records.set(key, value)
      },
      removeItem(key: string) {
        records.delete(key)
      },
    }
    const seen = signals()
    const write = createProgressWriter(store, seen)
    write(snapshot())
    expect(clearSavedProgress(store)).toBe(true)
    expect(records.has(SAVE_STORAGE_KEY)).toBe(false)
    expect(seen.flashes).toBe(1)
    write.forget()
    write(snapshot())
    expect(records.has(SAVE_STORAGE_KEY)).toBe(true)
    expect(seen.flashes).toBe(2)
    expect(seen.notes).toBe(0)

    const blocked = {
      removeItem() {
        throw new DOMException('denied', 'SecurityError')
      },
    }
    expect(clearSavedProgress(blocked)).toBe(false)
    expect(clearSavedProgress(null)).toBe(false)
  })

  it('keeps playing when storage throws and shows the note once', () => {
    const seen = signals()
    const store: SaveStore = {
      setItem() {
        throw new DOMException('denied', 'SecurityError')
      },
    }
    const write = createProgressWriter(store, seen)
    expect(() => write(snapshot())).not.toThrow()
    write(snapshot({ pieces: [] }))
    expect(seen.notes).toBe(1)
    expect(seen.flashes).toBe(0)
  })
})
