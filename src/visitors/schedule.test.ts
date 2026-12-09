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

  it('starts the next countdown at the moment she left, even after a time jump', () => {
    const first = stepVisits(startVisits(), rules.firstArrivalMs, rules).clock
    const leftAt = rules.firstArrivalMs + 9_000
    const beforeDue = stepVisits(first, leftAt + rules.afterLeaveMs - 1, rules).clock
    const waiting = visitorLeft(beforeDue, leftAt)
    expect(waiting.present).toBeNull()
    expect(waiting.phase).toBe('after-leave')
    expect(waiting.waitStartedMs).toBe(leftAt)
    expect(waiting.elapsedMs).toBe(leftAt + rules.afterLeaveMs - 1)
    expect(stepVisits(waiting, waiting.elapsedMs, rules).arrived).toBeNull()

    const jumped = stepVisits(first, leftAt + rules.afterLeaveMs + 30_000, rules).clock
    const left = visitorLeft(jumped, leftAt)
    expect(left.waitStartedMs).toBe(leftAt)
    expect(left.elapsedMs).toBe(leftAt + rules.afterLeaveMs + 30_000)
    const next = stepVisits(left, left.elapsedMs, rules)
    expect(next.arrived).toBe('nia')
    expect(next.clock.present?.arrivedAtMs).toBe(leftAt + rules.afterLeaveMs)
  })

  it('admits the next visitor when a fractional leave time rounds onto the due moment', () => {
    const first = stepVisits(startVisits(), rules.firstArrivalMs, rules).clock
    const leftAt = rules.firstArrivalMs + 9_000 + 0.99297666667
    const left = visitorLeft(first, leftAt)
    const due = leftAt + rules.afterLeaveMs
    const early = stepVisits(left, due - 1, rules)
    expect(early.arrived).toBeNull()
    const arrived = stepVisits(left, due, rules)
    expect(arrived.arrived).toBe('nia')
    expect(arrived.clock.present?.arrivedAtMs).toBeCloseTo(due, 5)
  })

  it('admits nobody when the list is empty', () => {
    const step = stepVisits(startVisits(), 60_000, { ...rules, visitors: [] })
    expect(step.arrived).toBeNull()
    expect(step.clock.present).toBeNull()
  })
})
