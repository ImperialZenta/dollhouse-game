import { describe, expect, it } from 'vitest'
import {
  TAP_TO_PLAY_LABEL,
  TAP_TO_PLAY_MIN_CSS_PX,
  TURN_TABLET_MESSAGE,
  askToLockLandscape,
  isUpright,
  requestLandscapeFullscreen,
  type FullscreenTarget,
  type LandscapeLock,
} from './sideways'

describe('upright tablet', () => {
  it('treats a taller window as upright and a wider one as sideways', () => {
    expect(isUpright(800, 1280)).toBe(true)
    expect(isUpright(1280, 800)).toBe(false)
  })

  it('keeps a square window playable', () => {
    expect(isUpright(1000, 1000)).toBe(false)
  })
})

describe('tap to play', () => {
  it('names the button and keeps it at least 64 CSS px', () => {
    expect(TAP_TO_PLAY_LABEL).toBe('Tap to play')
    expect(TAP_TO_PLAY_MIN_CSS_PX).toBeGreaterThanOrEqual(64)
  })

  it('asks for fullscreen, then asks the browser to lock landscape', async () => {
    const calls: string[] = []
    let releaseFullscreen: () => void = () => {}
    const fullscreen = new Promise<void>((resolve) => {
      releaseFullscreen = resolve
    })
    const target: FullscreenTarget = {
      requestFullscreen: () => {
        calls.push('fullscreen')
        return fullscreen
      },
    }
    const orientation: LandscapeLock = {
      lock: (mode) => {
        calls.push(`lock:${mode}`)
        return Promise.resolve()
      },
    }

    const pending = requestLandscapeFullscreen(target, orientation)
    expect(calls).toEqual(['fullscreen'])

    releaseFullscreen()
    await pending
    expect(calls).toEqual(['fullscreen', 'lock:landscape'])
  })

  it('still asks for the lock when fullscreen is refused', async () => {
    const calls: string[] = []
    const target: FullscreenTarget = {
      requestFullscreen: () => {
        calls.push('fullscreen')
        return Promise.reject(new Error('fullscreen refused'))
      },
    }
    const orientation: LandscapeLock = {
      lock: (mode) => {
        calls.push(`lock:${mode}`)
        return Promise.resolve()
      },
    }

    await requestLandscapeFullscreen(target, orientation)
    expect(calls).toEqual(['fullscreen', 'lock:landscape'])
  })

  it('uses the webkit fullscreen call when that is all the browser offers', async () => {
    const calls: string[] = []
    const target: FullscreenTarget = {
      webkitRequestFullscreen: () => {
        calls.push('webkit')
      },
    }

    await requestLandscapeFullscreen(target, { lock: () => Promise.resolve() })
    expect(calls).toEqual(['webkit'])
  })
})

describe('iPad Safari cannot lock orientation', () => {
  it('shows the same turn message, and there is no portrait layout to switch to', () => {
    expect(TURN_TABLET_MESSAGE).toBe('Please turn your tablet sideways')
    expect(isUpright(834, 1112)).toBe(true)
  })

  it('finishes the tap when the browser has no orientation lock', async () => {
    const calls: string[] = []
    const target: FullscreenTarget = {
      requestFullscreen: () => {
        calls.push('fullscreen')
        return Promise.resolve()
      },
    }

    await expect(requestLandscapeFullscreen(target, {})).resolves.toBeUndefined()
    await expect(requestLandscapeFullscreen(target, null)).resolves.toBeUndefined()
    expect(calls).toEqual(['fullscreen', 'fullscreen'])
  })

  it('ignores a lock that rejects', async () => {
    await expect(
      askToLockLandscape({
        lock: () => Promise.reject(new Error('not supported')),
      }),
    ).resolves.toBeUndefined()
  })
})
