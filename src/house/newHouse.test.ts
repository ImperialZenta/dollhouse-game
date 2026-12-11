import { describe, expect, it } from 'vitest'
import {
  GEAR_BUTTON_CSS_PX,
  NEW_HOUSE_BUTTON_CSS_PX,
  NEW_HOUSE_HOLD_MS,
  NEW_HOUSE_LABEL,
  beginHouseHold,
  houseHoldProgress,
  houseHoldReady,
} from './newHouse'

describe('start a new house', () => {
  it('keeps the gear and the hold button large enough to tap', () => {
    expect(GEAR_BUTTON_CSS_PX).toBeGreaterThanOrEqual(48)
    expect(NEW_HOUSE_BUTTON_CSS_PX).toBeGreaterThanOrEqual(48)
    expect(NEW_HOUSE_LABEL).toBe('Start a new house')
    expect(NEW_HOUSE_HOLD_MS).toBe(3000)
  })

  it('confirms only after a three-second hold, and not if the finger lifts early', () => {
    const hold = beginHouseHold(1000)
    expect(houseHoldReady(hold, 1000 + NEW_HOUSE_HOLD_MS - 1, true)).toBe(false)
    expect(houseHoldProgress(hold, 1000 + 1500, true)).toBeCloseTo(0.5)
    expect(houseHoldReady(hold, 1000 + 1500, false)).toBe(false)
    expect(houseHoldProgress(hold, 1000 + 1500, false)).toBe(0)
    expect(houseHoldReady(hold, 1000 + NEW_HOUSE_HOLD_MS, true)).toBe(true)
    expect(houseHoldProgress(hold, 1000 + NEW_HOUSE_HOLD_MS, true)).toBe(1)
    expect(houseHoldReady({ ...hold, confirmed: true }, 1000 + NEW_HOUSE_HOLD_MS + 500, true)).toBe(false)
  })
})
