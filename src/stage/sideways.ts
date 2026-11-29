/** The words on the first button. A main control, so it is at least 64 CSS px. */
export const TAP_TO_PLAY_LABEL = 'Tap to play'

export const TAP_TO_PLAY_MIN_CSS_PX = 64

/** Shown when the tablet is upright. There is no portrait layout of the house. */
export const TURN_TABLET_MESSAGE = 'Please turn your tablet sideways'

/**
 * Upright means the window is taller than it is wide, the way a child
 * holds a tablet in portrait. A square window stays playable.
 */
export function isUpright(width: number, height: number): boolean {
  return height > width
}

export interface FullscreenTarget {
  requestFullscreen?: (options?: FullscreenOptions) => Promise<void>
  webkitRequestFullscreen?: () => void | Promise<void>
}

export interface LandscapeLock {
  lock?: (orientation: 'landscape') => Promise<void>
}

/**
 * Ask the browser to fill the screen, then to lock landscape.
 * Fullscreen has to be requested inside the tap, before any await, or Chrome ignores it.
 * The lock is asked only after that request settles, because Chrome allows it in fullscreen.
 * iPad Safari has no lock. A refusal still lets play start, and the turn message covers an upright tablet.
 */
export function requestLandscapeFullscreen(target: FullscreenTarget, orientation: LandscapeLock | null): Promise<void> {
  return requestFullscreen(target).then(
    () => askToLockLandscape(orientation),
    () => askToLockLandscape(orientation),
  )
}

function requestFullscreen(target: FullscreenTarget): Promise<void> {
  try {
    if (typeof target.requestFullscreen === 'function') {
      return Promise.resolve(target.requestFullscreen({ navigationUI: 'hide' }))
    }
    if (typeof target.webkitRequestFullscreen === 'function') {
      return Promise.resolve(target.webkitRequestFullscreen())
    }
  } catch {
    return Promise.resolve()
  }
  return Promise.resolve()
}

export function askToLockLandscape(orientation: LandscapeLock | null): Promise<void> {
  if (!orientation || typeof orientation.lock !== 'function') {
    return Promise.resolve()
  }

  try {
    return Promise.resolve(orientation.lock('landscape')).then(
      () => undefined,
      () => undefined,
    )
  } catch {
    return Promise.resolve()
  }
}
