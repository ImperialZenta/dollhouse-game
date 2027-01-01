/**
 * Illustrated room and house-trim files under public/assets/rooms/ and public/assets/house/.
 *
 * Load with HTMLImageElement so Phaser does not mint blob URLs while the
 * doll maker is opening. A missing file leaves that texture unset, and the
 * grey-box rectangle stays as the fallback.
 */

import { loadHtmlImage, type TextureSink } from '../furniture/art'

export const ROOM_ART_IDS = ['living-room', 'foyer', 'kitchen', 'bedroom', 'upper-hall', 'reading-nook'] as const

/** Upper hall with the reading-nook doorway hint drawn from the unlocked nook wallpaper. */
export const UPPER_HALL_NOOK_OPEN_ID = 'upper-hall-nook-open'

export const HOUSE_ART_IDS = [
  'stairs',
  'stairs-runner',
  'front-door',
  'roof',
  'side-wall',
  'floor-slab',
  'foyer-gap',
  'base',
  'seam-pillar',
  'seam-threshold',
] as const

export type HouseArtId = (typeof HOUSE_ART_IDS)[number]

export function roomArtKey(roomId: string): string {
  return `room-art-${roomId}`
}

export function houseArtKey(piece: HouseArtId): string {
  return `house-art-${piece}`
}

export function roomArtUrl(roomId: string): string {
  return `/assets/rooms/${roomId}.png`
}

export function houseArtUrl(piece: HouseArtId): string {
  return `/assets/house/${piece}.png`
}

async function addLoadedImage(scene: TextureSink, key: string, url: string): Promise<void> {
  if (scene.textures.exists(key)) {
    return
  }
  const image = await loadHtmlImage(url)
  if (!image || scene.textures.exists(key)) {
    return
  }
  scene.textures.addImage(key, image)
}

/** Load every room and house-trim file. Missing files are skipped so play can fall back. */
export async function loadHouseTextures(scene: TextureSink): Promise<void> {
  const jobs: Promise<void>[] = []
  for (const roomId of ROOM_ART_IDS) {
    jobs.push(addLoadedImage(scene, roomArtKey(roomId), roomArtUrl(roomId)))
  }
  jobs.push(addLoadedImage(scene, roomArtKey(UPPER_HALL_NOOK_OPEN_ID), roomArtUrl(UPPER_HALL_NOOK_OPEN_ID)))
  for (const piece of HOUSE_ART_IDS) {
    jobs.push(addLoadedImage(scene, houseArtKey(piece), houseArtUrl(piece)))
  }
  await Promise.all(jobs)
}

export function roomArtReady(scene: TextureSink, roomId: string): boolean {
  return scene.textures.exists(roomArtKey(roomId))
}

/** Texture id for a room picture. Upper hall uses the unlocked-nook hint when that file is ready. */
export function drawnRoomArtId(roomId: string, readingNookOpen: boolean, nookOpenArtReady: boolean): string {
  if (roomId === 'upper-hall' && readingNookOpen && nookOpenArtReady) {
    return UPPER_HALL_NOOK_OPEN_ID
  }
  return roomId
}

export function houseArtReady(scene: TextureSink, piece: HouseArtId): boolean {
  return scene.textures.exists(houseArtKey(piece))
}
