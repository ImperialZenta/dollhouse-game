import { describe, expect, it } from 'vitest'
import {
  IDLE_BOB_FRACTION,
  IDLE_BOB_PERIOD_MS,
  IDLE_SWAY_PERIOD_MS,
  IDLE_SWAY_RADIANS,
  USE_BOB_FRACTION,
  USE_SWAY_PERIOD_MS,
  USE_SWAY_RADIANS,
  idlePose,
  usingPose,
} from './idle'

describe('doll idle', () => {
  it('sways and bobs gently, and rests at the start of each cycle', () => {
    expect(idlePose(0)).toEqual({ swayRadians: 0, headBob: 0 })
    expect(idlePose(IDLE_SWAY_PERIOD_MS / 4).swayRadians).toBeCloseTo(IDLE_SWAY_RADIANS)
    expect(idlePose(IDLE_BOB_PERIOD_MS / 4).headBob).toBeCloseTo(IDLE_BOB_FRACTION)
    expect(idlePose(400).swayRadians).not.toBe(0)
    expect(Math.abs(usingPose(USE_SWAY_PERIOD_MS / 4).swayRadians)).toBeCloseTo(USE_SWAY_RADIANS)
    expect(usingPose(USE_SWAY_PERIOD_MS / 4).headBob).toBeCloseTo(USE_BOB_FRACTION)
    expect(USE_SWAY_RADIANS).toBeGreaterThan(IDLE_SWAY_RADIANS)
    expect(USE_SWAY_PERIOD_MS).toBeLessThan(IDLE_SWAY_PERIOD_MS)

    for (const time of [0, 200, 700, 1400, 2100, 2800]) {
      const pose = idlePose(time)
      expect(Math.abs(pose.swayRadians)).toBeLessThanOrEqual(IDLE_SWAY_RADIANS + 1e-9)
      expect(Math.abs(pose.headBob)).toBeLessThanOrEqual(IDLE_BOB_FRACTION + 1e-9)
    }
  })
})
