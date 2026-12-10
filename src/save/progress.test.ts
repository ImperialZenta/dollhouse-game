import { describe, expect, it, vi } from 'vitest'
import type { DollLook } from '../doll/looks'
import {
  SAVE_BLOCKED_NOTE,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  createProgressWriter,
  toSaveRecord,
  type ProgressSnapshot,
  type SaveSignals,
  type SaveStore,
} from './progress'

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
