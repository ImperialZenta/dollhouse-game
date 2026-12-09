import { describe, expect, it } from 'vitest'
import fameJson from '../data/fame.json'
import { addFame, createWallet, fameConfig, parseFameConfig, setFame } from './fame'
import { beginHold, holdGain, LONG_PRESS_GAIN, LONG_PRESS_MS } from './devHold'

describe('fame.json', () => {
  it('lists the FD-03 defaults', () => {
    expect(fameConfig).toEqual(parseFameConfig(fameJson))
    expect(fameConfig).toEqual({
      likedPieceFame: 5,
      quietVisitFame: 1,
      readingNookCost: 30,
    })
  })

  it('rejects a file that drops a field', () => {
    expect(() => parseFameConfig({ likedPieceFame: 5, quietVisitFame: 1 })).toThrow(/readingNookCost/)
  })
})

describe('fame wallet', () => {
  it('starts at 0 and adds a gain', () => {
    const wallet = createWallet()
    expect(wallet.fame).toBe(0)
    expect(addFame(wallet, 10).fame).toBe(10)
    expect(wallet.fame).toBe(0)
  })

  it('sets a new total without changing the previous wallet', () => {
    const wallet = createWallet()
    expect(setFame(wallet, 30).fame).toBe(30)
    expect(setFame(wallet, 0)).toBe(wallet)
    expect(wallet.fame).toBe(0)
  })
})

describe('dev long-press', () => {
  it('adds 10 fame after three seconds on the bar', () => {
    const hold = beginHold(1, 40, 40, 1000)
    expect(holdGain(hold, 1000 + LONG_PRESS_MS - 1, true, 0, 24)).toBe(0)
    expect(holdGain(hold, 1000 + LONG_PRESS_MS, true, 0, 24)).toBe(LONG_PRESS_GAIN)
    expect(holdGain({ ...hold, awarded: true }, 1000 + LONG_PRESS_MS, true, 0, 24)).toBe(0)
  })

  it('adds nothing when the finger leaves the bar', () => {
    const hold = beginHold(1, 40, 40, 0)
    expect(holdGain(hold, LONG_PRESS_MS, false, 0, 24)).toBe(0)
    expect(holdGain(hold, LONG_PRESS_MS, true, 25, 24)).toBe(0)
  })
})
