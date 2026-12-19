import { describe, expect, it } from 'vitest'
import { houseFitZoom, scrollKeepingWorldUnderScreen, worldUnderScreen, zoomAfterPinch, zoomLimits } from './zoom'

const limits = zoomLimits(1280, 800, 2000, 900, 400)

describe('house fit zoom', () => {
  it('fills a landscape tablet and still overflows so there is somewhere to scroll', () => {
    const zoom = houseFitZoom(1280, 800, 5944, 2790)
    expect(5944 * zoom).toBeGreaterThan(1280)
    expect(2790 * zoom).toBeGreaterThan(800 * 0.9)
  })
})

describe('zoom limits', () => {
  it('will not zoom out past the whole house', () => {
    expect(limits.min).toBeCloseTo(Math.min(1280 / 2000, 800 / 900))
    expect(zoomAfterPinch(1, 200, 20, limits)).toBe(limits.min)
  })

  it('stops at the closest zoom, where one room fills most of the screen height', () => {
    expect(limits.max).toBeCloseTo((800 * 0.8) / 400)
    expect(zoomAfterPinch(1, 100, 400, limits)).toBe(limits.max)
  })

  it('eases away from a room frame that is closer than the pinch limit', () => {
    const framed = limits.max + 0.4
    const eased = zoomAfterPinch(framed, 100, 90, limits)
    expect(eased).toBeLessThan(framed)
    expect(eased).toBeGreaterThan(limits.max)
  })
})

describe('focal point', () => {
  it('keeps the world point under the same screen pixel, scrollX = worldX - w/2 - (screenX - w/2)/zoom', () => {
    const worldX = 640
    const screenX = 420
    const viewWidth = 1280
    const zoom = 1.5
    const scrollX = scrollKeepingWorldUnderScreen(worldX, screenX, viewWidth, zoom)

    expect(scrollX).toBe(worldX - viewWidth / 2 - (screenX - viewWidth / 2) / zoom)
    expect(worldUnderScreen(scrollX, screenX, viewWidth, zoom)).toBeCloseTo(worldX)
  })

  it('keeps that point put when a pinch changes the zoom', () => {
    const world = 900
    const screen = 500
    const view = 1280
    const startZoom = 1
    const nextZoom = zoomAfterPinch(startZoom, 120, 180, limits)
    const startScroll = scrollKeepingWorldUnderScreen(world, screen, view, startZoom)
    const nextScroll = scrollKeepingWorldUnderScreen(world, screen, view, nextZoom)

    expect(nextZoom).toBeGreaterThan(startZoom)
    expect(worldUnderScreen(startScroll, screen, view, startZoom)).toBeCloseTo(world)
    expect(worldUnderScreen(nextScroll, screen, view, nextZoom)).toBeCloseTo(world)
  })
})
