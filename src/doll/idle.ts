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

/** A quicker rock than idle, so standing at a liked piece reads as using it. */
export const USE_SWAY_RADIANS = 0.2
export const USE_SWAY_PERIOD_MS = 480
export const USE_BOB_FRACTION = 0.045

export function usingPose(timeMs: number): IdlePose {
  const sway = wave(timeMs, USE_SWAY_PERIOD_MS) * USE_SWAY_RADIANS
  return {
    swayRadians: sway,
    headBob: Math.abs(sway / USE_SWAY_RADIANS) * USE_BOB_FRACTION,
  }
}

function wave(timeMs: number, periodMs: number): number {
  return Math.sin((timeMs / periodMs) * Math.PI * 2)
}
