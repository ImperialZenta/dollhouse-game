import type Phaser from 'phaser'
import {
  TAP_TO_PLAY_LABEL,
  TAP_TO_PLAY_MIN_CSS_PX,
  TURN_TABLET_MESSAGE,
  isUpright,
  requestLandscapeFullscreen,
} from './sideways'

const STAGE_KEY = 'stage'

let beginPlay: (() => void) | null = null

/**
 * Enter fullscreen from the tap that just happened, and hide Tap to play.
 * The doll maker calls this from Done. The button calls it when a start still shows the button.
 */
export function startSidewaysPlay(): void {
  beginPlay?.()
}

/**
 * The turn message, the Tap to play button, and pausing the house while the tablet is upright.
 * The house scene keeps its landscape drawing underneath. This layer only covers it.
 */
export function installSidewaysPlay(game: Phaser.Game): void {
  const cover = document.querySelector<HTMLElement>('#turn-cover')
  const message = document.querySelector<HTMLElement>('#turn-cover .turn-message')
  const button = document.querySelector<HTMLButtonElement>('#tap-to-play')

  if (message) {
    message.textContent = TURN_TABLET_MESSAGE
  }
  if (button) {
    button.textContent = TAP_TO_PLAY_LABEL
    button.style.minWidth = `${TAP_TO_PLAY_MIN_CSS_PX}px`
    button.style.minHeight = `${TAP_TO_PLAY_MIN_CSS_PX}px`
  }

  let started = false
  beginPlay = () => {
    if (started) {
      return
    }
    started = true
    const pending = requestLandscapeFullscreen(document.documentElement, readOrientationLock())
    if (button) {
      button.hidden = true
    }
    void pending
  }
  button?.addEventListener('click', () => {
    beginPlay?.()
  })

  const apply = () => {
    const upright = viewportIsUpright()
    document.documentElement.classList.toggle('is-upright', upright)
    if (cover) {
      cover.hidden = !upright
    }
    pauseHouse(game, upright)
  }

  apply()
  window.addEventListener('resize', apply)
  window.addEventListener('orientationchange', apply)
  window.matchMedia('(orientation: portrait)').addEventListener('change', apply)

  const stage = game.scene.getScene(STAGE_KEY)
  stage?.events.once('create', apply)
}

/**
 * `screen.orientation.lock` is real on Android Chrome and missing on Safari.
 * The DOM lib used here types the orientation object without that method.
 */
function readOrientationLock(): { lock: (orientation: 'landscape') => Promise<void> } | null {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (orientation: 'landscape') => Promise<void>
  }
  if (!orientation || typeof orientation.lock !== 'function') {
    return null
  }
  const lock = orientation.lock.bind(orientation)
  return { lock }
}

function viewportIsUpright(): boolean {
  if (isUpright(window.innerWidth, window.innerHeight)) {
    return true
  }

  const canvas = document.querySelector('#game canvas')
  return canvas !== null && isUpright(canvas.clientWidth, canvas.clientHeight)
}

function pauseHouse(game: Phaser.Game, upright: boolean): void {
  const scene = game.scene.getScene(STAGE_KEY)
  if (!scene) {
    return
  }

  if (upright) {
    if (scene.sys.isActive()) {
      game.scene.pause(STAGE_KEY)
    }
    return
  }

  if (scene.sys.isPaused()) {
    game.scene.resume(STAGE_KEY)
  }
}
