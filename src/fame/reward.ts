/**
 * Fame a visit pays when she leaves, and how the bar counts it up.
 *
 * Liked pieces pay likedPieceFame each, from src/data/fame.json.
 * A visit that used none pays quietVisitFame from that same file.
 * The count takes about one second, which is the feel DH-024 asks for.
 * A quiet visit uses that same count and the same gold star (DH-025).
 */

/** How long the fame number counts up, and how long the star flies. */
export const COUNT_UP_MS = 1000

export interface ScreenPoint {
  x: number
  y: number
}

/**
 * Fame earned when she leaves after using liked pieces.
 * Zero pieces, or a zero rate, pays nothing.
 * A quiet visit is not paid here. leavingVisitFame adds that amount.
 */
export function likedVisitFame(usedPieces: number, likedPieceFame: number): number {
  if (!Number.isInteger(usedPieces) || usedPieces <= 0) {
    return 0
  }
  if (!Number.isInteger(likedPieceFame) || likedPieceFame <= 0) {
    return 0
  }
  return usedPieces * likedPieceFame
}

/**
 * Fame she leaves with.
 * Liked pieces pay the happy-visit amount. A visit that used none pays quietVisitFame.
 * A zero quiet rate pays nothing. A happy visit is unchanged.
 */
export function leavingVisitFame(usedPieces: number, likedPieceFame: number, quietVisitFame: number): number {
  if (usedPieces === 0) {
    if (!Number.isInteger(quietVisitFame) || quietVisitFame <= 0) {
      return 0
    }
    return quietVisitFame
  }
  return likedVisitFame(usedPieces, likedPieceFame)
}

/**
 * The number on the bar while it counts from `from` to `to`.
 * It shows `from` at the start and `to` once `durationMs` has passed.
 */
export function displayedFame(from: number, to: number, elapsedMs: number, durationMs = COUNT_UP_MS): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return to
  }
  if (!(durationMs > 0) || !Number.isFinite(elapsedMs) || elapsedMs >= durationMs) {
    return to
  }
  if (elapsedMs <= 0) {
    return from
  }
  const gained = to - from
  return from + Math.trunc((gained * elapsedMs) / durationMs)
}

/** Where the floating star is on its way from her to the fame bar. */
export function starSpot(from: ScreenPoint, to: ScreenPoint, elapsedMs: number, durationMs = COUNT_UP_MS): ScreenPoint {
  const t = !(durationMs > 0) || !Number.isFinite(elapsedMs) ? 1 : Math.min(1, Math.max(0, elapsedMs / durationMs))
  const eased = 1 - (1 - t) * (1 - t)
  return {
    x: from.x + (to.x - from.x) * eased,
    y: from.y + (to.y - from.y) * eased,
  }
}

/** The gold label that flies with the star, such as "+10 ★". */
export function fameStarLabel(gain: number): string {
  return `+${gain} \u2605`
}
