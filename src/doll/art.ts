import { loadHtmlImage, type TextureSink } from '../furniture/art'
import { CLOTHING_SLOTS, type ClothingSlot, type DollLayerId } from './layers'
import { hairLayerFiles, hairLayerKey } from './hairPivots'
import { legArtFiles, legArtKey } from './legArt'
import type { DollLook } from './looks'

/** Paper-doll masters are 512 px per world unit. */
export const DOLL_ART_PPU = 512

/** Shared master canvas for every standing and sitting layer. */
export const DOLL_ART_WIDTH = 768
export const DOLL_ART_HEIGHT = 1024

/** In the 256 px/unit house the 512 masters draw at half size. */
export const DOLL_ART_HOUSE_SCALE = 0.5

/** Standing figure, soles to hair, on the 512 master. */
export const DOLL_ART_STANDING_HEIGHT = 784

/**
 * Sitting seat contact on the master canvas, measured from the top.
 * Chair and sofa seats sit 140 px above the floor at 256 PPU, which is 280 px
 * on the 512 master, so the seat row is 1024 - 280.
 */
export const DOLL_ART_SIT_SEAT_ROW = 744

/** Dress hem dye starts this far down the skirt on the master canvas. */
export const DOLL_ART_HEM_ROW = 780

export type DollPoseKind = 'stand' | 'sit'

const PIECE_IDS: Record<ClothingSlot, readonly string[]> = {
  hair: ['hair-bob', 'hair-ponytail', 'hair-bun'],
  top: ['top-shirt', 'top-vest', 'top-sweater'],
  dress: ['dress-flare', 'dress-straight', 'dress-full'],
  shoes: ['shoes-flats', 'shoes-boots', 'shoes-sneakers'],
  accessory: ['accessory-bow', 'accessory-flower', 'accessory-band'],
}

export function dollArtUrl(layer: DollLayerId, pieceId: string | null, pose: DollPoseKind): string {
  const root = pose === 'sit' ? '/assets/doll/sit' : '/assets/doll'
  if (layer === 'body' || layer === 'face') {
    return `${root}/${layer}.png`
  }
  return `${root}/${layer}/${pieceId ?? layer}.png`
}

export function dollArtKey(layer: DollLayerId, pieceId: string | null, pose: DollPoseKind): string {
  return `doll-art-${pose}-${layer}-${pieceId ?? layer}`
}

export function dollLayerPiece(look: DollLook, layer: DollLayerId): string | null {
  if (layer === 'body' || layer === 'face') {
    return null
  }
  return look.pieces[layer]
}

export function dollArtFiles(): { layer: DollLayerId; pieceId: string | null; pose: DollPoseKind; url: string }[] {
  const files: { layer: DollLayerId; pieceId: string | null; pose: DollPoseKind; url: string }[] = []
  for (const pose of ['stand', 'sit'] as const) {
    files.push({ layer: 'body', pieceId: null, pose, url: dollArtUrl('body', null, pose) })
    files.push({ layer: 'face', pieceId: null, pose, url: dollArtUrl('face', null, pose) })
    for (const slot of CLOTHING_SLOTS) {
      for (const pieceId of PIECE_IDS[slot]) {
        files.push({ layer: slot, pieceId, pose, url: dollArtUrl(slot, pieceId, pose) })
      }
    }
  }
  return files
}

const images = new Map<string, HTMLImageElement>()
const pending = new Map<string, Promise<HTMLImageElement | null>>()

export function dollImage(url: string): HTMLImageElement | null {
  return images.get(url) ?? null
}

export function loadDollImage(url: string): Promise<HTMLImageElement | null> {
  const ready = images.get(url)
  if (ready) {
    return Promise.resolve(ready)
  }
  const existing = pending.get(url)
  if (existing) {
    return existing
  }
  const job = loadHtmlImage(url).then((image) => {
    if (image) {
      images.set(url, image)
    }
    pending.delete(url)
    return image
  })
  pending.set(url, job)
  return job
}

/** Load every starter layer. A missing file stays unset so that layer can fall back. */
export async function loadDollImages(): Promise<void> {
  await Promise.all([
    ...dollArtFiles().map((file) => loadDollImage(file.url)),
    ...hairLayerFiles().map((file) => loadDollImage(file.url)),
    ...legArtFiles().map((file) => loadDollImage(file.url)),
  ])
}

export async function loadDollTextures(scene: TextureSink): Promise<void> {
  await loadDollImages()
  for (const file of dollArtFiles()) {
    const key = dollArtKey(file.layer, file.pieceId, file.pose)
    if (scene.textures.exists(key)) {
      continue
    }
    const image = dollImage(file.url)
    if (!image) {
      continue
    }
    scene.textures.addImage(key, image)
  }
  for (const file of hairLayerFiles()) {
    const key = hairLayerKey(file.pieceId, file.part, file.pose)
    if (scene.textures.exists(key)) {
      continue
    }
    const image = dollImage(file.url)
    if (!image) {
      continue
    }
    scene.textures.addImage(key, image)
  }
  for (const file of legArtFiles()) {
    const key = legArtKey(file.side)
    if (scene.textures.exists(key)) {
      continue
    }
    const image = dollImage(file.url)
    if (!image) {
      continue
    }
    scene.textures.addImage(key, image)
  }
}
