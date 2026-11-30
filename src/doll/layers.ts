import type { FigureLayout } from './figure'

/**
 * Draw order, back to front. Hair, face and the bow sit on the head.
 * Everything else sits on the feet. One parent moves a layer, so a walk
 * or a climb cannot leave a piece behind.
 */
export const DOLL_LAYERS = ['body', 'dress', 'shoes', 'top', 'hair', 'face', 'accessory'] as const

export type DollLayerId = (typeof DOLL_LAYERS)[number]

/** Clothing the wardrobe can change later. Skin stays a body colour, not a slot. */
export const CLOTHING_SLOTS = ['hair', 'top', 'dress', 'shoes', 'accessory'] as const

export type ClothingSlot = (typeof CLOTHING_SLOTS)[number]

export type LayerParent = 'root' | 'head'

export function layerParent(id: DollLayerId): LayerParent {
  if (id === 'hair' || id === 'face' || id === 'accessory') {
    return 'head'
  }
  return 'root'
}

/** A point on a layer. Head layers are in head space. Root layers are in feet space. */
export interface LayerMark {
  id: DollLayerId
  parent: LayerParent
  x: number
  y: number
}

export interface LayerPose {
  feetX: number
  feetY: number
  /** 1 faces right, -1 faces left. */
  facing: 1 | -1
  /** Local y of the head inside the doll. Idle bob adds to the rest position. */
  headY: number
}

export interface LayerPoint {
  id: DollLayerId
  x: number
  y: number
}

export function layerMarks(layout: FigureLayout): LayerMark[] {
  const shoe = layout.shoes.right
  const arm = layout.arms.left
  const top = layout.top
  const headY = layout.head.cy
  return [
    {
      id: 'body',
      parent: 'root',
      x: arm.x + arm.width / 2,
      y: arm.y + arm.height / 2,
    },
    { id: 'dress', parent: 'root', x: 0, y: layout.dress.topY / 2 },
    {
      id: 'shoes',
      parent: 'root',
      x: shoe.x + shoe.width / 2,
      y: shoe.y + shoe.height / 2,
    },
    { id: 'top', parent: 'root', x: 0, y: top.y + top.height / 2 },
    {
      id: 'hair',
      parent: 'head',
      x: 0,
      y: layout.hair.cy - headY - layout.hair.radius * 0.93,
    },
    { id: 'face', parent: 'head', x: 0, y: 0 },
    {
      id: 'accessory',
      parent: 'head',
      x: layout.accessory.cx,
      y: layout.accessory.cy - headY,
    },
  ]
}

/** Where a mark sits in house space when the doll is one rigid figure. */
export function layerWorld(mark: LayerMark, pose: LayerPose): LayerPoint {
  const localY = mark.parent === 'head' ? pose.headY + mark.y : mark.y
  return {
    id: mark.id,
    x: pose.feetX + pose.facing * mark.x,
    y: pose.feetY + localY,
  }
}
