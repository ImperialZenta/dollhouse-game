/**
 * A grey-box star that floats from a visitor to the fame bar.
 * It is not a button. Touches pass through it.
 */
import { COUNT_UP_MS, starSpot, type ScreenPoint } from './reward'

export interface FameFloat {
  start(label: string, from: ScreenPoint, to: ScreenPoint, now: number): void
  step(now: number): void
  clear(): void
}

export function createFameFloat(doc: Document = document): FameFloat {
  let node: HTMLElement | null = null
  let from: ScreenPoint = { x: 0, y: 0 }
  let to: ScreenPoint = { x: 0, y: 0 }
  let startedAt = 0

  const place = (elapsed: number): void => {
    if (!node) {
      return
    }
    const spot = starSpot(from, to, elapsed, COUNT_UP_MS)
    node.style.left = `${spot.x}px`
    node.style.top = `${spot.y}px`
  }

  return {
    start(label, nextFrom, nextTo, now): void {
      node?.remove()
      const el = doc.createElement('div')
      el.id = 'fame-float'
      el.setAttribute('aria-hidden', 'true')
      el.textContent = label
      doc.body.append(el)
      node = el
      from = nextFrom
      to = nextTo
      startedAt = now
      place(0)
    },
    step(now): void {
      if (!node) {
        return
      }
      const elapsed = now - startedAt
      if (elapsed >= COUNT_UP_MS) {
        node.remove()
        node = null
        return
      }
      place(elapsed)
    },
    clear(): void {
      node?.remove()
      node = null
    },
  }
}
