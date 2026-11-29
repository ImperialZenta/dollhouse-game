/** Gentle idle while the doll stands. Rotation is around the feet, so they stay on the floor. */

export const IDLE_SWAY_RADIANS = 0.045
export const IDLE_SWAY_PERIOD_MS = 2800
export const IDLE_BOB_FRACTION = 0.018
export const IDLE_BOB_PERIOD_MS = 1900

export interface IdlePose {
  swayRadians: number
  headBob: number
}

export function idlePose(timeMs: number): IdlePose {
  return {
    swayRadians: wave(timeMs, IDLE_SWAY_PERIOD_MS) * IDLE_SWAY_RADIANS,
    headBob: wave(timeMs, IDLE_BOB_PERIOD_MS) * IDLE_BOB_FRACTION,
  }
}

function wave(timeMs: number, periodMs: number): number {
  return Math.sin((timeMs / periodMs) * Math.PI * 2)
}
