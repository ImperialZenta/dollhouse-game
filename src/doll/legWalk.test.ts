import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DOLL_ART_HEIGHT, DOLL_ART_WIDTH } from './art'
import { legArtFiles, legFootLocal, LEG_PIVOTS } from './legArt'
import {
  ARM_SWING_DEGREES,
  LEG_SWING_DEGREES,
  PLANTED_SLIP_LIMIT_PX,
  plantedSlip,
  sampleGait,
  stepRate,
  strideLength,
} from './legWalk'

const BODY = { feetX: 200, feetY: 400, facing: 1 as const }

function gait(distance: number, dirX: number, dirY: number, facing: 1 | -1 = 1) {
  const length = Math.hypot(dirX, dirY) || 1
  const ux = dirX / length
  const uy = dirY / length
  return sampleGait({
    distance,
    feetX: BODY.feetX + ux * distance,
    feetY: BODY.feetY + uy * distance,
    facing,
    dirX: ux,
    dirY: uy,
  })
}

function along(foot: { x: number; y: number }, dirX: number, dirY: number): number {
  return foot.x * dirX + foot.y * dirY
}

/** Travel position of a sole, with the rest foot offset removed. */
function travelPoint(
  foot: { x: number; y: number },
  side: 'left' | 'right',
  facing: 1 | -1,
): { x: number; y: number } {
  const rest = legFootLocal(side)
  return { x: foot.x - facing * rest.x, y: foot.y - rest.y }
}

function swingAndPlant(sample: ReturnType<typeof gait>) {
  const swingSide: 'left' | 'right' = sample.left.role === 'swinging' ? 'left' : 'right'
  const plantSide: 'left' | 'right' = swingSide === 'left' ? 'right' : 'left'
  return {
    swingSide,
    plantSide,
    swing: sample[swingSide],
    plant: sample[plantSide],
  }
}

describe('paper-puppet legs', () => {
  it('ships separate 768 x 1024 leg pieces and a body with the arms still baked in', () => {
    for (const file of legArtFiles()) {
      const bytes = readFileSync(`public${file.url}`)
      expect(bytes.subarray(1, 4).toString()).toBe('PNG')
      expect(bytes.readUInt32BE(16)).toBe(DOLL_ART_WIDTH)
      expect(bytes.readUInt32BE(20)).toBe(DOLL_ART_HEIGHT)
    }
    const pivots = JSON.parse(readFileSync('public/assets/doll/leg-pivots.json', 'utf8')) as typeof LEG_PIVOTS
    expect(pivots.left.x).toBe(LEG_PIVOTS.left.x)
    expect(pivots.right.foot.y).toBe(LEG_PIVOTS.right.foot.y)
    const body = readFileSync('public/assets/doll/body.png')
    expect(body.readUInt32BE(16)).toBe(DOLL_ART_WIDTH)
    expect(ARM_SWING_DEGREES).toBe(0)
    expect(LEG_SWING_DEGREES).toBeGreaterThanOrEqual(8)
    expect(LEG_SWING_DEGREES).toBeLessThanOrEqual(10)
  })

  it('leads with the swinging foot in the direction of travel on the floor', () => {
    for (const facing of [1, -1] as const) {
      const dirX = facing
      const sample = gait(strideLength() * 0.4, dirX, 0, facing)
      const { swing, plant, swingSide, plantSide } = swingAndPlant(sample)
      expect(swing.role).toBe('swinging')
      expect(along(travelPoint(swing, swingSide, facing), dirX, 0)).toBeGreaterThan(
        along(travelPoint(plant, plantSide, facing), dirX, 0),
      )
      expect(Math.abs(swing.angle) * (180 / Math.PI)).toBeLessThanOrEqual(10)
    }
  })

  it('leads forward and up going upstairs, and forward and down going downstairs', () => {
    const up = gait(strideLength() * 0.4, 1, -1)
    const upFeet = swingAndPlant(up)
    const upSwing = travelPoint(upFeet.swing, upFeet.swingSide, 1)
    const upPlant = travelPoint(upFeet.plant, upFeet.plantSide, 1)
    expect(along(upSwing, 1, -1)).toBeGreaterThan(along(upPlant, 1, -1))
    expect(upSwing.y).toBeLessThan(upPlant.y)

    const down = gait(strideLength() * 0.4, 1, 1)
    const downFeet = swingAndPlant(down)
    const downSwing = travelPoint(downFeet.swing, downFeet.swingSide, 1)
    const downPlant = travelPoint(downFeet.plant, downFeet.plantSide, 1)
    expect(along(downSwing, 1, 1)).toBeGreaterThan(along(downPlant, 1, 1))
    expect(downSwing.y).toBeGreaterThan(downPlant.y)
  })

  it('keeps the planted foot locked within 1 to 2 px while the body travels', () => {
    const step = strideLength() / 2
    const first = gait(step * 0.2, 1, 0)
    const later = gait(step * 0.7, 1, 0)
    const plantBefore = first.left.role === 'planted' ? first.left : first.right
    const plantAfter = later.left.role === 'planted' ? later.left : later.right
    expect(plantBefore.role).toBe('planted')
    expect(plantAfter.role).toBe('planted')
    expect(plantedSlip(plantBefore, plantAfter)).toBeLessThanOrEqual(PLANTED_SLIP_LIMIT_PX)

    const upA = gait(step * 0.2, 0.7, -0.7)
    const upB = gait(step * 0.7, 0.7, -0.7)
    const upBefore = upA.left.role === 'planted' ? upA.left : upA.right
    const upAfter = upB.left.role === 'planted' ? upB.left : upB.right
    expect(plantedSlip(upBefore, upAfter)).toBeLessThanOrEqual(PLANTED_SLIP_LIMIT_PX)
  })

  it('sets step rate from travel speed divided by stride length', () => {
    const stride = strideLength()
    const speed = 1.024
    expect(stepRate(speed, stride)).toBeCloseTo(speed / stride)
    expect(stepRate(0, stride)).toBe(0)
  })
})
