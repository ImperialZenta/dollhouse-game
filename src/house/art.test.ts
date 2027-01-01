import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  HOUSE_ART_IDS,
  ROOM_ART_IDS,
  UPPER_HALL_NOOK_OPEN_ID,
  drawnRoomArtId,
  houseArtKey,
  houseArtUrl,
  roomArtKey,
  roomArtUrl,
} from './art'

const ROOM_CANVAS: Record<(typeof ROOM_ART_IDS)[number], { width: number; height: number }> = {
  'living-room': { width: 2560, height: 1178 },
  kitchen: { width: 1664, height: 1178 },
  bedroom: { width: 2560, height: 1178 },
  'reading-nook': { width: 1664, height: 1178 },
  foyer: { width: 1434, height: 1178 },
  'upper-hall': { width: 1434, height: 1178 },
}

function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(path)
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

describe('room and house-trim art files', () => {
  it('names a 256 PPU path for every room and house-trim piece', () => {
    expect(ROOM_ART_IDS).toHaveLength(6)
    for (const roomId of ROOM_ART_IDS) {
      expect(roomArtUrl(roomId)).toBe(`/assets/rooms/${roomId}.png`)
      expect(roomArtKey(roomId)).toBe(`room-art-${roomId}`)
    }
    for (const piece of HOUSE_ART_IDS) {
      expect(houseArtUrl(piece)).toBe(`/assets/house/${piece}.png`)
      expect(houseArtKey(piece)).toBe(`house-art-${piece}`)
    }
  })

  it('ships illustrated room canvases at the art-standard size', () => {
    for (const roomId of ROOM_ART_IDS) {
      const path = resolve('public/assets/rooms', `${roomId}.png`)
      expect(existsSync(path)).toBe(true)
      expect(pngSize(path)).toEqual(ROOM_CANVAS[roomId])
    }
  })

  it('loads the unlocked upper-hall hint without treating it as a seventh room', () => {
    expect(UPPER_HALL_NOOK_OPEN_ID).toBe('upper-hall-nook-open')
    expect(ROOM_ART_IDS).not.toContain(UPPER_HALL_NOOK_OPEN_ID)
    expect(roomArtUrl(UPPER_HALL_NOOK_OPEN_ID)).toBe('/assets/rooms/upper-hall-nook-open.png')
    expect(roomArtKey(UPPER_HALL_NOOK_OPEN_ID)).toBe('room-art-upper-hall-nook-open')
    const path = resolve('public/assets/rooms', `${UPPER_HALL_NOOK_OPEN_ID}.png`)
    expect(existsSync(path)).toBe(true)
    expect(pngSize(path)).toEqual({ width: 1434, height: 1178 })
    const artSource = readFileSync(resolve('src/house/art.ts'), 'utf8')
    expect(artSource).toContain('roomArtKey(UPPER_HALL_NOOK_OPEN_ID)')
    expect(artSource).toContain('roomArtUrl(UPPER_HALL_NOOK_OPEN_ID)')
  })

  it('draws the unlocked upper-hall hint only after the reading nook is open', () => {
    expect(drawnRoomArtId('upper-hall', false, true)).toBe('upper-hall')
    expect(drawnRoomArtId('upper-hall', true, false)).toBe('upper-hall')
    expect(drawnRoomArtId('upper-hall', true, true)).toBe(UPPER_HALL_NOOK_OPEN_ID)
    expect(drawnRoomArtId('bedroom', true, true)).toBe('bedroom')
    expect(drawnRoomArtId('reading-nook', true, true)).toBe('reading-nook')
    const sceneSource = readFileSync(resolve('src/scenes/StageScene.ts'), 'utf8')
    expect(sceneSource).toContain('drawnRoomArtId(room.id, nookOpen, roomArtReady(this, UPPER_HALL_NOOK_OPEN_ID))')
  })

  it('ships stairs, the front door and house trim', () => {
    for (const piece of HOUSE_ART_IDS) {
      const path = resolve('public/assets/house', `${piece}.png`)
      expect(existsSync(path)).toBe(true)
    }
    expect(pngSize(resolve('public/assets/house/front-door.png'))).toEqual({ width: 256, height: 495 })
    expect(pngSize(resolve('public/assets/house/stairs.png'))).toEqual({ width: 1434, height: 1408 })
    expect(pngSize(resolve('public/assets/house/stairs-runner.png'))).toEqual({ width: 1434, height: 1408 })
    expect(pngSize(resolve('public/assets/house/side-wall.png'))).toEqual({ width: 256, height: 2446 })
    expect(pngSize(resolve('public/assets/house/roof.png')).width).toBe(6170)
    expect(pngSize(resolve('public/assets/house/floor-slab.png'))).toEqual({ width: 6170, height: 90 })
    expect(pngSize(resolve('public/assets/house/foyer-gap.png'))).toEqual({ width: 1434, height: 90 })
    expect(pngSize(resolve('public/assets/house/base.png'))).toEqual({ width: 6170, height: 128 })
    expect(pngSize(resolve('public/assets/house/seam-pillar.png'))).toEqual({ width: 100, height: 1070 })
    expect(pngSize(resolve('public/assets/house/seam-threshold.png'))).toEqual({ width: 260, height: 26 })
  })
})
