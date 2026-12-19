/**
 * A grown-up playtester wipes this tablet's one save and starts again.
 *
 * The gear opens a small menu. Start a new house confirms only after a
 * three-second hold. Lifting the finger early leaves the save alone.
 */

/** The gear that opens the menu. Past the 48 CSS px minimum, and as tall as the other menu buttons. */
export const GEAR_BUTTON_CSS_PX = 72

/** Hold button and Close. Past the 48 CSS px minimum. */
export const NEW_HOUSE_BUTTON_CSS_PX = 64

export const NEW_HOUSE_HOLD_MS = 3000

export const GEAR_LABEL = 'Settings'

export const NEW_HOUSE_LABEL = 'Start a new house'

export const NEW_HOUSE_HINT = 'Hold for three seconds'

export const NEW_HOUSE_CLOSE_LABEL = 'Close'

export interface HouseHold {
  startedAt: number
  confirmed: boolean
}

export function beginHouseHold(now: number): HouseHold {
  return { startedAt: now, confirmed: false }
}

/**
 * 0 before the press, then up to 1 at three seconds.
 * A lifted finger, or one that has left the button, snaps back to 0.
 */
export function houseHoldProgress(hold: HouseHold, now: number, stillDown: boolean): number {
  if (!stillDown || hold.confirmed) {
    return hold.confirmed ? 1 : 0
  }
  const elapsed = now - hold.startedAt
  if (elapsed <= 0) {
    return 0
  }
  return Math.min(1, elapsed / NEW_HOUSE_HOLD_MS)
}

/** True when the finger is still down and three seconds have passed. Once only. */
export function houseHoldReady(hold: HouseHold, now: number, stillDown: boolean): boolean {
  if (hold.confirmed || !stillDown) {
    return false
  }
  return now - hold.startedAt >= NEW_HOUSE_HOLD_MS
}
