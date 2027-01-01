/** Same master size as the paper-doll layers. Kept here so art loading can import pivots. */
const HAIR_ART_WIDTH = 768
const HAIR_ART_HEIGHT = 1024
const HAIR_HOUSE_SCALE = 0.5
const HAIR_SIT_SEAT_ROW = 744

export type HairPoseKind = 'stand' | 'sit'
export type HairPieceId = 'hair-bob' | 'hair-ponytail' | 'hair-bun'
export type HairPart = 'top' | 'back'

export interface HairPivot {
  x: number
  y: number
}

/** Pivot pixels on the 768 x 1024 master, matching public/assets/doll/hair/hair-pivots.json. */
const PIVOTS: Record<HairPoseKind, Record<HairPieceId, HairPivot>> = {
  stand: {
    'hair-bob': { x: 372, y: 350 },
    'hair-bun': { x: 340, y: 372 },
    'hair-ponytail': { x: 318, y: 318 },
  },
  sit: {
    'hair-bob': { x: 385, y: 312 },
    'hair-bun': { x: 330, y: 372 },
    'hair-ponytail': { x: 440, y: 318 },
  },
}

export function isHairPieceId(pieceId: string): pieceId is HairPieceId {
  return pieceId === 'hair-bob' || pieceId === 'hair-ponytail' || pieceId === 'hair-bun'
}

export function hairPivot(pieceId: string, pose: HairPoseKind): HairPivot | null {
  if (!isHairPieceId(pieceId)) {
    return null
  }
  return PIVOTS[pose][pieceId]
}

export function hairLayerUrl(pieceId: string, part: HairPart, pose: HairPoseKind): string {
  const root = pose === 'sit' ? '/assets/doll/sit/hair' : '/assets/doll/hair'
  return `${root}/${pieceId}-${part}.png`
}

export function hairLayerKey(pieceId: string, part: HairPart, pose: HairPoseKind): string {
  return `doll-art-${pose}-hair-${pieceId}-${part}`
}

/** House-space offset of a master-canvas pivot, with the same origin the body sprite uses. */
export function hairPivotLocal(pivot: HairPivot, pose: HairPoseKind): { x: number; y: number } {
  const originY = pose === 'sit' ? HAIR_SIT_SEAT_ROW : HAIR_ART_HEIGHT
  return {
    x: (pivot.x - HAIR_ART_WIDTH / 2) * HAIR_HOUSE_SCALE,
    y: (pivot.y - originY) * HAIR_HOUSE_SCALE,
  }
}

export function hairLayerFiles(): { pieceId: HairPieceId; part: HairPart; pose: HairPoseKind; url: string }[] {
  const files: { pieceId: HairPieceId; part: HairPart; pose: HairPoseKind; url: string }[] = []
  for (const pose of ['stand', 'sit'] as const) {
    for (const pieceId of ['hair-bob', 'hair-ponytail', 'hair-bun'] as const) {
      files.push({ pieceId, part: 'top', pose, url: hairLayerUrl(pieceId, 'top', pose) })
      files.push({ pieceId, part: 'back', pose, url: hairLayerUrl(pieceId, 'back', pose) })
    }
  }
  return files
}
