/** Local layout of the grey-box doll. Feet are at y = 0. Up is negative. */

export interface CirclePart {
  cx: number
  cy: number
  radius: number
}

export interface RectPart {
  x: number
  y: number
  width: number
  height: number
}

export interface DressPart {
  topY: number
  hemY: number
  topWidth: number
  hemWidth: number
}

export interface FigureLayout {
  height: number
  hair: CirclePart
  head: CirclePart
  /** A lock of hair on the side she is facing, so a turn reads as a flip. */
  sideHair: RectPart
  /** A small bow beside the head. Feet-space, same as the other parts. */
  accessory: CirclePart
  body: RectPart
  arms: { left: RectPart; right: RectPart }
  /** Shirt over the torso. The skirt starts under it so the two read as one outfit. */
  top: RectPart
  dress: DressPart
  shoes: { left: RectPart; right: RectPart }
}

export function figureLayout(height: number): FigureLayout {
  const hairRadius = height * 0.155
  const headRadius = height * 0.145
  const hairCy = -height + hairRadius
  const headCy = hairCy + height * 0.02
  const bodyWidth = height * 0.2
  const bodyHeight = height * 0.26
  const bodyTop = headCy + headRadius - height * 0.02
  const armWidth = height * 0.06
  const armHeight = height * 0.22
  const armY = bodyTop + height * 0.02
  const armGap = bodyWidth / 2 - height * 0.005
  const topWidth = bodyWidth * 1.15
  const shoeWidth = height * 0.12
  const shoeHeight = height * 0.055
  const shoeGap = height * 0.015

  return {
    height,
    hair: { cx: 0, cy: hairCy, radius: hairRadius },
    head: { cx: 0, cy: headCy, radius: headRadius },
    sideHair: {
      x: headRadius * 0.2,
      y: headCy - headRadius * 0.15,
      width: headRadius * 0.75,
      height: headRadius * 1.35,
    },
    accessory: {
      cx: -headRadius * 1.05,
      cy: headCy - headRadius * 0.2,
      radius: headRadius * 0.34,
    },
    body: { x: -bodyWidth / 2, y: bodyTop, width: bodyWidth, height: bodyHeight },
    arms: {
      left: { x: -armGap - armWidth, y: armY, width: armWidth, height: armHeight },
      right: { x: armGap, y: armY, width: armWidth, height: armHeight },
    },
    top: { x: -topWidth / 2, y: bodyTop, width: topWidth, height: bodyHeight * 0.7 },
    dress: {
      topY: bodyTop + bodyHeight * 0.55,
      hemY: 0,
      topWidth: height * 0.26,
      hemWidth: height * 0.48,
    },
    shoes: {
      left: { x: -shoeGap - shoeWidth, y: -shoeHeight, width: shoeWidth, height: shoeHeight },
      right: { x: shoeGap, y: -shoeHeight, width: shoeWidth, height: shoeHeight },
    },
  }
}
