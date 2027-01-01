/**
 * DH-057 Option B: the loose back hair piece rides a damped spring from a pivot.
 * Starting feel, to be tuned on the tablet: max 10 degrees, stiffness 80,
 * damping 13, settles in about 0.6 seconds. Hair stays still while she stands.
 */

export const HAIR_MAX_DEGREES = 10
export const HAIR_MAX_RADIANS = (HAIR_MAX_DEGREES * Math.PI) / 180
export const HAIR_STIFFNESS = 80
export const HAIR_DAMPING = 13
export const HAIR_SETTLE_MS = 600
/** One step cycle while she walks. Drive is zero when she is standing. */
export const HAIR_STEP_PERIOD_MS = 420
export const HAIR_STEP_DRIVE = 22
export const HAIR_LAG_GAIN = 0.018

export interface HairSpring {
  angle: number
  velocity: number
}

export interface HairDriveInput {
  walking: boolean
  timeMs: number
  /** World-space horizontal acceleration, px per second squared. */
  accelX: number
  facing: 1 | -1
}

export function restHairSpring(): HairSpring {
  return { angle: 0, velocity: 0 }
}

export function clampHairAngle(angle: number): number {
  if (!Number.isFinite(angle)) {
    return 0
  }
  return Math.max(-HAIR_MAX_RADIANS, Math.min(HAIR_MAX_RADIANS, angle))
}

/**
 * Semi-implicit Euler on `accel = -stiffness * angle - damping * velocity + drive`.
 * Time is in seconds. Angle is in radians.
 */
export function stepHairSpring(spring: HairSpring, dtSeconds: number, drive: number): HairSpring {
  const dt = Number.isFinite(dtSeconds) ? Math.min(0.05, Math.max(0, dtSeconds)) : 0
  const safeDrive = Number.isFinite(drive) ? drive : 0
  if (dt === 0) {
    return { angle: clampHairAngle(spring.angle), velocity: spring.velocity }
  }
  const accel = -HAIR_STIFFNESS * spring.angle - HAIR_DAMPING * spring.velocity + safeDrive
  const velocity = spring.velocity + accel * dt
  const angle = clampHairAngle(spring.angle + velocity * dt)
  return { angle, velocity }
}

/** Drive that lags on a start or stop, then swings with her steps. */
export function hairDrive(input: HairDriveInput): number {
  if (!input.walking) {
    return 0
  }
  const facing = input.facing === -1 ? -1 : 1
  const accel = Number.isFinite(input.accelX) ? input.accelX : 0
  const lag = -accel * HAIR_LAG_GAIN * facing
  const step = Math.sin((input.timeMs / HAIR_STEP_PERIOD_MS) * Math.PI * 2) * HAIR_STEP_DRIVE
  return lag + step
}

export function hairIsResting(spring: HairSpring): boolean {
  return Math.abs(spring.angle) < 0.008 && Math.abs(spring.velocity) < 0.04
}
