/**
 * Sitting on a chair, a sofa or a bed.
 *
 * The story names those three pieces. Sit is not offered on any other piece.
 * She walks along the floor to the piece, then sits on it facing the open
 * front of the room. If that piece is put away, she stands on the floor
 * beside where it was.
 */

/** The only pieces that offer Sit. */
export const SITTABLE_ITEM_IDS = ['chair', 'sofa', 'bed'] as const

export const SIT_LABEL = 'Sit'

/** The acceptance floor for the Sit control. */
export const SIT_MIN_CSS_PX = 48

/** Drawn size. A child taps this, so it meets the main-button size too. */
export const SIT_BUTTON_CSS_PX = 64

/**
 * How far up the piece her seat is, measured from the floor toward the top.
 * Her feet stay inside the piece, above the floor.
 */
export const SEAT_HEIGHT_FRACTION = 0.42

/**
 * Grey-box sit. Her body is shorter than when she stands, and her shoes
 * drop to the room floor, so she reads as seated rather than standing on top.
 */
export const SIT_HEIGHT_SCALE = 0.62

/**
 * The grey-box doll already looks out of the cutaway. While she sits she
 * is not mirrored left or right, so she faces the open front of the room.
 */
export const SIT_FACING = 1 as const

export function canSit(itemId: string): boolean {
  return (SITTABLE_ITEM_IDS as readonly string[]).includes(itemId)
}

export interface SeatPiece {
  left: number
  width: number
  height: number
  /** Bottom of the block she is sitting on. Y grows downward. */
  floorY: number
}

export interface SeatPoint {
  x: number
  /** Seat surface. Above the floor and below the top of the piece. */
  y: number
}

export function seatOn(piece: SeatPiece): SeatPoint {
  const height = Math.max(0, piece.height)
  const width = Math.max(0, piece.width)
  return {
    x: piece.left + width / 2,
    y: piece.floorY - height * SEAT_HEIGHT_FRACTION,
  }
}

/** The floor spot she walks to before she sits. */
export function approachOn(piece: SeatPiece): SeatPoint {
  const width = Math.max(0, piece.width)
  return {
    x: piece.left + width / 2,
    y: piece.floorY,
  }
}

export interface RoomSpan {
  left: number
  right: number
}

/**
 * A spot on the room floor beside the piece, inside the room.
 * The result's y is that floor, so she is never left up in the air.
 */
export function standBeside(piece: SeatPiece, room: RoomSpan, gap: number): SeatPoint {
  const floorY = Number.isFinite(piece.floorY) ? piece.floorY : 0
  const space = Number.isFinite(gap) ? Math.max(0, gap) : 0
  const width = Math.max(0, piece.width)
  const roomLeft = Math.min(room.left, room.right)
  const roomRight = Math.max(room.left, room.right)
  const rightX = piece.left + width + space
  const leftX = piece.left - space
  const rightFits = rightX >= roomLeft && rightX <= roomRight
  const leftFits = leftX >= roomLeft && leftX <= roomRight
  let x = rightX
  if (rightFits && leftFits) {
    const rightRoom = roomRight - rightX
    const leftRoom = leftX - roomLeft
    x = rightRoom >= leftRoom ? rightX : leftX
  } else if (leftFits) {
    x = leftX
  } else if (!rightFits) {
    x = piece.left + width / 2
  }
  if (!(roomRight > roomLeft)) {
    return { x: piece.left, y: floorY }
  }
  return {
    x: Math.min(roomRight, Math.max(roomLeft, x)),
    y: floorY,
  }
}
