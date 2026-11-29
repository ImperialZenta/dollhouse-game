import { describe, expect, it } from 'vitest'
import { IDLE_BOB_FRACTION, IDLE_BOB_PERIOD_MS, IDLE_SWAY_PERIOD_MS, IDLE_SWAY_RADIANS, idlePose } from './idle'

describe('doll idle', () => {
  it('sways and bobs gently, and rests at the start of each cycle', () => {
    expect(idlePose(0)).toEqual({ swayRadians: 0, headBob: 0 })
    expect(idlePose(IDLE_SWAY_PERIOD_MS / 4).swayRadians).toBeCloseTo(IDLE_SWAY_RADIANS)
    expect(idlePose(IDLE_BOB_PERIOD_MS / 4).headBob).toBeCloseTo(IDLE_BOB_FRACTION)
    expect(idlePose(400).swayRadians).not.toBe(0)

    for (const time of [0, 200, 700, 1400, 2100, 2800]) {
      const pose = idlePose(time)
      expect(Math.abs(pose.swayRadians)).toBeLessThanOrEqual(IDLE_SWAY_RADIANS + 1e-9)
      expect(Math.abs(pose.headBob)).toBeLessThanOrEqual(IDLE_BOB_FRACTION + 1e-9)
    }
  })
})
