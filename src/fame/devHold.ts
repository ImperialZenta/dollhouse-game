/**
 * Dev-build long-press on the fame display.
 * Production builds leave this module out. A three-second hold adds 10 fame once.
 */

export const LONG_PRESS_MS = 3000
export const LONG_PRESS_GAIN = 10

export interface FameHold {
  id: number
  x: number
  y: number
  startedAt: number
  awarded: boolean
}

export function beginHold(id: number, x: number, y: number, now: number): FameHold {
  return { id, x, y, startedAt: now, awarded: false }
}

/** Fame to add when the hold has lasted long enough and the finger is still on the display. */
export function holdGain(hold: FameHold, now: number, stillOnBar: boolean, travel: number, slop: number): number {
  if (hold.awarded || !stillOnBar || travel > slop || now - hold.startedAt < LONG_PRESS_MS) {
    return 0
  }
  return LONG_PRESS_GAIN
}

/** Listens on the fame display. One hold adds 10 fame, then the finger must lift. */
export function attachFameHold(element: HTMLElement, onGain: (amount: number) => void, slop = 24): void {
  let timer = 0
  let origin: { x: number; y: number } | null = null
  let awarded = false

  const stop = (): void => {
    if (timer !== 0) {
      window.clearTimeout(timer)
      timer = 0
    }
    origin = null
    awarded = false
  }

  element.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) {
      return
    }
    stop()
    origin = { x: event.clientX, y: event.clientY }
    element.setPointerCapture(event.pointerId)
    timer = window.setTimeout(() => {
      timer = 0
      awarded = true
      onGain(LONG_PRESS_GAIN)
    }, LONG_PRESS_MS)
  })

  element.addEventListener('pointermove', (event) => {
    if (!origin || awarded) {
      return
    }
    const travel = Math.hypot(event.clientX - origin.x, event.clientY - origin.y)
    if (travel > slop) {
      stop()
    }
  })

  element.addEventListener('pointerup', stop)
  element.addEventListener('pointercancel', stop)
}
