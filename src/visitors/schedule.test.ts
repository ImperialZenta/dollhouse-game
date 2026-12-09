import { describe, expect, it } from 'vitest'
import visitorsJson from '../data/visitors.json'
import { doorbellVisible, startVisits, stepVisits, visitorLeft } from './schedule'
import { parseVisitors } from './visitors'

describe('visitor arrivals', () => {
  const rules = parseVisitors(visitorsJson)

  it('brings the first visitor when the first-arrival time is up', () => {
    const early = stepVisits(startVisits(), rules.firstArrivalMs - 1, rules)
    expect(early.arrived).toBeNull()
    expect(early.clock.present).toBeNull()

    const due = stepVisits(early.clock, rules.firstArrivalMs, rules)
    expect(due.arrived).toBe('lila')
    expect(due.clock.present?.id).toBe('lila')
    expect(due.clock.present?.arrivedAtMs).toBe(rules.firstArrivalMs)
    expect(doorbellVisible(due.clock, rules.firstArrivalMs, rules.doorbellMs)).toBe(true)
    expect(doorbellVisible(due.clock, rules.firstArrivalMs + rules.doorbellMs - 1, rules.doorbellMs)).toBe(true)
    expect(doorbellVisible(due.clock, rules.firstArrivalMs + rules.doorbellMs, rules.doorbellMs)).toBe(false)
  })

  it('does not admit a second visitor while one is here', () => {
    const first = stepVisits(startVisits(), rules.firstArrivalMs, rules).clock
    const later = stepVisits(first, rules.firstArrivalMs + rules.afterLeaveMs * 3, rules)
    expect(later.arrived).toBeNull()
    expect(later.clock.present?.id).toBe('lila')
    expect(later.clock.nextIndex).toBe(1)
  })

  it('sends the three types in turn, then starts again', () => {
    let clock = startVisits()
    const seen: string[] = []
    for (let round = 0; round < 4; round += 1) {
      const wait = clock.phase === 'first' ? rules.firstArrivalMs : rules.afterLeaveMs
      const step = stepVisits(clock, clock.waitStartedMs + wait, rules)
      if (!step.arrived || !step.clock.present) {
        throw new Error('a visitor should arrive when her wait is up')
      }
      seen.push(step.arrived)
      clock = visitorLeft(step.clock, step.clock.present.arrivedAtMs)
      const tooSoon = stepVisits(clock, clock.waitStartedMs + rules.afterLeaveMs - 1, rules)
      expect(tooSoon.arrived).toBeNull()
      clock = tooSoon.clock
    }
    expect(seen).toEqual(['lila', 'nia', 'bea', 'lila'])
  })

  it('admits nobody when the list is empty', () => {
    const step = stepVisits(startVisits(), 60_000, { ...rules, visitors: [] })
    expect(step.arrived).toBeNull()
    expect(step.clock.present).toBeNull()
  })
})
