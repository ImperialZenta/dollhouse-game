import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  HAIR_DAMPING,
  HAIR_MAX_DEGREES,
  HAIR_SETTLE_MS,
  HAIR_STIFFNESS,
  hairDrive,
  hairIsResting,
  restHairSpring,
  stepHairSpring,
} from './hairMotion'
import { hairLayerFiles, hairPivot, hairPivotLocal } from './hairPivots'

describe('DH-057 hair spring', () => {
  it('uses the starting tablet values and stays still with no drive', () => {
    expect(HAIR_MAX_DEGREES).toBe(10)
    expect(HAIR_STIFFNESS).toBe(80)
    expect(HAIR_DAMPING).toBe(13)
    expect(HAIR_SETTLE_MS).toBe(600)
    let spring = restHairSpring()
    for (let step = 0; step < 60; step += 1) {
      spring = stepHairSpring(spring, 1 / 60, hairDrive({ walking: false, timeMs: step * 16, accelX: 400, facing: 1 }))
    }
    expect(spring.angle).toBe(0)
    expect(spring.velocity).toBe(0)
    expect(hairIsResting(spring)).toBe(true)
  })

  it('lags under drive, stays inside 10 degrees, and settles after she stops', () => {
    let spring = restHairSpring()
    let peak = 0
    for (let step = 0; step < 45; step += 1) {
      const drive = hairDrive({ walking: true, timeMs: step * (1000 / 60), accelX: step === 0 ? 800 : 0, facing: 1 })
      spring = stepHairSpring(spring, 1 / 60, drive)
      peak = Math.max(peak, Math.abs(spring.angle))
    }
    expect(peak).toBeGreaterThan(0.02)
    expect(peak).toBeLessThanOrEqual((HAIR_MAX_DEGREES * Math.PI) / 180 + 1e-9)

    const settleSteps = Math.round((HAIR_SETTLE_MS / 1000) * 60)
    for (let step = 0; step < settleSteps; step += 1) {
      spring = stepHairSpring(spring, 1 / 60, 0)
    }
    expect(Math.abs(spring.angle)).toBeLessThan(0.03)
    expect(hairIsResting(spring) || Math.abs(spring.angle) < 0.03).toBe(true)
  })

  it('ships 12 two-layer hair PNGs and matching pivots', () => {
    const files = hairLayerFiles()
    expect(files).toHaveLength(12)
    const pivots = JSON.parse(readFileSync('public/assets/doll/hair/hair-pivots.json', 'utf8')) as {
      option: string
      poses: Record<string, Record<string, { pieces: { pivot: { x: number; y: number } }[] }>>
    }
    expect(pivots.option).toBe('B')
    for (const file of files) {
      const bytes = readFileSync(`public${file.url}`)
      expect(bytes.subarray(1, 4).toString()).toBe('PNG')
      expect(bytes.readUInt32BE(16)).toBe(768)
      expect(bytes.readUInt32BE(20)).toBe(1024)
    }
    expect(hairPivot('hair-bob', 'stand')).toEqual(pivots.poses.stand?.bob?.pieces[0]?.pivot)
    expect(hairPivot('hair-bun', 'stand')).toEqual(pivots.poses.stand?.bun?.pieces[0]?.pivot)
    expect(hairPivot('hair-ponytail', 'stand')).toEqual(pivots.poses.stand?.ponytail?.pieces[0]?.pivot)
    expect(hairPivot('hair-bob', 'sit')).toEqual(pivots.poses.sit?.bob?.pieces[0]?.pivot)
    expect(hairPivot('hair-bun', 'sit')).toEqual(pivots.poses.sit?.bun?.pieces[0]?.pivot)
    expect(hairPivot('hair-ponytail', 'sit')).toEqual(pivots.poses.sit?.ponytail?.pieces[0]?.pivot)
    const local = hairPivotLocal({ x: 384, y: 1024 }, 'stand')
    expect(local).toEqual({ x: 0, y: 0 })
  })
})
