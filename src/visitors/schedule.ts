import type { VisitRules } from './visitors'

export interface PresentVisitor {
  id: string
  arrivedAtMs: number
}

export interface VisitClock {
  elapsedMs: number
  nextIndex: number
  present: PresentVisitor | null
  /** When the current wait began. The first wait begins as the house appears. */
  waitStartedMs: number
  phase: 'first' | 'after-leave'
}

export interface VisitStep {
  clock: VisitClock
  arrived: string | null
}

export function startVisits(): VisitClock {
  return {
    elapsedMs: 0,
    nextIndex: 0,
    present: null,
    waitStartedMs: 0,
    phase: 'first',
  }
}

/**
 * Move the arrival clock forward.
 * One visitor at a time: nothing new arrives while someone is already here.
 * A large jump still admits only the visitor whose wait just finished.
 */
export function stepVisits(clock: VisitClock, elapsedMs: number, rules: VisitRules): VisitStep {
  const elapsed = forward(clock.elapsedMs, elapsedMs)
  if (clock.present || rules.visitors.length === 0) {
    return { clock: { ...clock, elapsedMs: elapsed }, arrived: null }
  }

  const wait = clock.phase === 'first' ? rules.firstArrivalMs : rules.afterLeaveMs
  const dueAt = clock.waitStartedMs + wait
  // A fractional leave time can make elapsed sit a hair under dueAt.
  if (elapsed < dueAt - 0.05) {
    return { clock: { ...clock, elapsedMs: elapsed }, arrived: null }
  }

  const index = clock.nextIndex % rules.visitors.length
  const visitor = rules.visitors[index]
  if (!visitor) {
    return { clock: { ...clock, elapsedMs: elapsed }, arrived: null }
  }

  return {
    clock: {
      elapsedMs: elapsed,
      nextIndex: (index + 1) % rules.visitors.length,
      present: { id: visitor.id, arrivedAtMs: dueAt },
      waitStartedMs: clock.waitStartedMs,
      phase: clock.phase,
    },
    arrived: visitor.id,
  }
}

/**
 * The next wait starts when she has faded out.
 * `leftAtMs` is that moment. The clock may already be ahead of it after a time jump,
 * and the countdown still starts at `leftAtMs`, not at the jump.
 */
export function visitorLeft(clock: VisitClock, leftAtMs: number): VisitClock {
  const elapsed = forward(clock.elapsedMs, leftAtMs)
  if (!clock.present) {
    return { ...clock, elapsedMs: elapsed }
  }
  const leftAt = Number.isFinite(leftAtMs) ? leftAtMs : elapsed
  return {
    elapsedMs: elapsed,
    nextIndex: clock.nextIndex,
    present: null,
    waitStartedMs: leftAt,
    phase: 'after-leave',
  }
}

/** The doorbell icon is up from the moment she arrives until doorbellMs has passed. */
export function doorbellVisible(clock: VisitClock, elapsedMs: number, doorbellMs: number): boolean {
  const present = clock.present
  if (!present || doorbellMs <= 0) {
    return false
  }
  const elapsed = forward(clock.elapsedMs, elapsedMs)
  return elapsed >= present.arrivedAtMs && elapsed - present.arrivedAtMs < doorbellMs
}

function forward(current: number, next: number): number {
  if (!Number.isFinite(next)) {
    return current
  }
  return Math.max(current, next)
}
