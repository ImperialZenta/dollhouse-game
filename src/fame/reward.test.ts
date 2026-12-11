import { describe, expect, it } from 'vitest'
import fameJson from '../data/fame.json'
import { fameConfig } from './fame'
import { COUNT_UP_MS, displayedFame, fameStarLabel, leavingVisitFame, likedVisitFame, starSpot } from './reward'

describe('happy visit fame', () => {
  it('pays liked pieces times the config amount', () => {
    expect(fameConfig.likedPieceFame).toBe(5)
    expect(fameJson.likedPieceFame).toBe(5)
    expect(likedVisitFame(2, fameConfig.likedPieceFame)).toBe(10)
    expect(fameStarLabel(10)).toBe('+10 \u2605')
  })

  it('pays the amount in the file, so a reload can change it without a code edit', () => {
    expect(likedVisitFame(2, 7)).toBe(14)
    expect(likedVisitFame(1, 5)).toBe(5)
    expect(likedVisitFame(3, 5)).toBe(15)
    expect(fameStarLabel(14)).toBe('+14 \u2605')
  })

  it('pays nothing when she used no liked piece', () => {
    expect(likedVisitFame(0, fameConfig.likedPieceFame)).toBe(0)
    expect(likedVisitFame(2, 0)).toBe(0)
    expect(likedVisitFame(-1, 5)).toBe(0)
  })

  it('pays the quiet-visit amount from the config when she liked nothing', () => {
    expect(fameConfig.quietVisitFame).toBe(1)
    expect(fameJson.quietVisitFame).toBe(1)
    expect(leavingVisitFame(0, fameConfig.likedPieceFame, fameConfig.quietVisitFame)).toBe(1)
    expect(fameStarLabel(1)).toBe('+1 \u2605')
    expect(leavingVisitFame(0, 5, 3)).toBe(3)
    expect(leavingVisitFame(0, 5, 0)).toBe(0)
    expect(leavingVisitFame(-1, 5, 1)).toBe(0)
  })

  it('keeps the happy-visit payout when she used liked pieces', () => {
    expect(leavingVisitFame(2, 5, 1)).toBe(10)
    expect(leavingVisitFame(1, 5, 1)).toBe(5)
    expect(leavingVisitFame(2, 7, 1)).toBe(14)
    expect(leavingVisitFame(2, 0, 1)).toBe(0)
  })

  it('counts the number up over about one second', () => {
    expect(COUNT_UP_MS).toBe(1000)
    expect(displayedFame(0, 10, 0)).toBe(0)
    expect(displayedFame(0, 10, 100)).toBe(1)
    expect(displayedFame(0, 10, 500)).toBe(5)
    expect(displayedFame(0, 10, 999)).toBe(9)
    expect(displayedFame(0, 10, COUNT_UP_MS)).toBe(10)
    expect(displayedFame(10, 24, 500, COUNT_UP_MS)).toBe(17)
  })

  it('lifts the star from her toward the fame bar', () => {
    const from = { x: 400, y: 500 }
    const to = { x: 80, y: 40 }
    expect(starSpot(from, to, 0)).toEqual(from)
    const mid = starSpot(from, to, 500)
    expect(mid.y).toBeLessThan(from.y)
    expect(mid.y).toBeGreaterThan(to.y)
    expect(mid.x).toBeLessThan(from.x)
    expect(mid.x).toBeGreaterThan(to.x)
    expect(starSpot(from, to, COUNT_UP_MS)).toEqual(to)
  })
})