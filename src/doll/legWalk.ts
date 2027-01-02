/**
 * Paper-puppet walk. Step rate is travel speed divided by stride length.
 * The planted sole stays on its floor or tread point. The swinging sole leads
 * in the direction of travel, with a small lift. Arms stay still.
 */
import { legFootLocal, legLengthHouse, legPivotLocal, type LegSide } from './legArt'

export const LEG_SWING_DEGREES = 9
export const LEG_SWING_RADIANS = (LEG_SWING_DEGREES * Math.PI) / 180
export const LEG_LIFT_PX = 5
export const PLANTED_SLIP_LIMIT_PX = 2
export const ARM_SWING_DEGREES = 0

export interface Vec2 {
  x: number
  y: number
}

export interface FootPose {
  /** World position of the sole. */
  x: number
  y: number
  /** Local swing in radians. Positive leads toward facing. */
  angle: number
  role: 'planted' | 'swinging'
}

export interface GaitSample {
  left: FootPose
  right: FootPose
  stride: number
  stepLength: number
}

export interface GaitInput {
  distance: number
  feetX: number
  feetY: number
  facing: 1 | -1
  /** Unit travel in world space. */
  dirX: number
  dirY: number
}

const LEG_LENGTH = (legLengthHouse('left') + legLengthHouse('right')) / 2

/** One full cycle, both feet. Stance travel is twice the reach of a 9 degree swing. */
export function strideLength(legLength = LEG_LENGTH): number {
  return 4 * legLength * Math.sin(LEG_SWING_RADIANS)
}

export function stepLength(legLength = LEG_LENGTH): number {
  return strideLength(legLength) / 2
}

/** Cycles per millisecond when speed is pixels per millisecond. */
export function stepRate(speedPxPerMs: number, stride = strideLength()): number {
  if (!(speedPxPerMs > 0) || !(stride > 0)) {
    return 0
  }
  return speedPxPerMs / stride
}

export function restGait(feetX: number, feetY: number, facing: 1 | -1): GaitSample {
  return {
    left: restFoot('left', feetX, feetY, facing),
    right: restFoot('right', feetX, feetY, facing),
    stride: strideLength(),
    stepLength: stepLength(),
  }
}

/**
 * Sample the gait after `distance` pixels of travel.
 * Plant points sit on the travel line. The planted sole does not move until it lifts.
 */
export function sampleGait(input: GaitInput): GaitSample {
  const stride = strideLength()
  const step = stepLength()
  const dir = unit(input.dirX, input.dirY)
  if (!dir || !(input.distance > 0) || !(step > 0)) {
    return restGait(input.feetX, input.feetY, input.facing)
  }

  const along = input.distance
  const stepIndex = Math.floor(along / step)
  const phase = (along - stepIndex * step) / step
  const plantedSide: LegSide = stepIndex % 2 === 0 ? 'left' : 'right'
  const swingSide: LegSide = plantedSide === 'left' ? 'right' : 'left'

  // Plant ahead by half a step so the stance stays inside the 9 degree reach.
  const reach = step / 2
  const plantAlong = stepIndex * step + reach
  const swingFrom = (stepIndex - 1) * step + reach
  const swingTo = (stepIndex + 1) * step + reach

  const planted = footOnPath(input, dir, plantAlong, 0, plantedSide, 'planted')
  const swingAlong = swingFrom + (swingTo - swingFrom) * phase
  const lift = Math.sin(phase * Math.PI) * LEG_LIFT_PX
  const swinging = footOnPath(input, dir, swingAlong, lift, swingSide, 'swinging')

  return {
    left: plantedSide === 'left' ? planted : swinging,
    right: plantedSide === 'right' ? planted : swinging,
    stride,
    stepLength: step,
  }
}

/** World slip of a planted sole between two samples that share the same plant. */
export function plantedSlip(before: FootPose, after: FootPose): number {
  if (before.role !== 'planted' || after.role !== 'planted') {
    return 0
  }
  return Math.hypot(after.x - before.x, after.y - before.y)
}

function restFoot(side: LegSide, feetX: number, feetY: number, facing: 1 | -1): FootPose {
  const local = legFootLocal(side)
  return {
    x: feetX + facing * local.x,
    y: feetY + local.y,
    angle: 0,
    role: 'planted',
  }
}

function footOnPath(
  input: GaitInput,
  dir: Vec2,
  along: number,
  lift: number,
  side: LegSide,
  role: FootPose['role'],
): FootPose {
  const local = legFootLocal(side)
  // Body has travelled `input.distance`. A plant at `along` is behind or ahead of the body.
  const delta = along - input.distance
  const x = input.feetX + dir.x * delta + input.facing * local.x
  const y = input.feetY + dir.y * delta + local.y - lift
  const angle = clampSwing(legAngle(side, input.facing, input.feetX, input.feetY, x, y))
  return { x, y, angle, role }
}

function legAngle(
  side: LegSide,
  facing: 1 | -1,
  feetX: number,
  feetY: number,
  footX: number,
  footY: number,
): number {
  const hip = legPivotLocal(side)
  const rest = legFootLocal(side)
  const hipX = feetX + facing * hip.x
  const hipY = feetY + hip.y
  const restAngle = Math.atan2(facing * (rest.x - hip.x), rest.y - hip.y)
  const nowAngle = Math.atan2(footX - hipX, footY - hipY)
  return nowAngle - restAngle
}

function clampSwing(angle: number): number {
  if (!Number.isFinite(angle)) {
    return 0
  }
  const max = (10 * Math.PI) / 180
  return Math.max(-max, Math.min(max, angle))
}

function unit(x: number, y: number): Vec2 | null {
  const length = Math.hypot(x, y)
  if (!(length > 0.001)) {
    return null
  }
  return { x: x / length, y: y / length }
}
