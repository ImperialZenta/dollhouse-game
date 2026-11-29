import type Phaser from 'phaser'

export interface StageReadout {
  scrollX: number
  scrollY: number
  zoom: number
  locked: boolean
  gliding: boolean
  paused: boolean
}

interface CameraReader {
  readCamera: () => StageReadout
}

declare global {
  interface Window {
    __stage?: {
      read: () => StageReadout | null
    }
  }
}

function isCameraReader(scene: Phaser.Scene): scene is Phaser.Scene & CameraReader {
  return typeof (scene as Partial<CameraReader>).readCamera === 'function'
}

/**
 * Publishes a read-only camera snapshot on `window.__stage`.
 * Loaded only when the page is opened with `?stageHook`. The game never reads it.
 */
export function installStageProbe(game: Phaser.Game): void {
  window.__stage = {
    read: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isCameraReader(scene)) {
        return null
      }
      return scene.readCamera()
    },
  }
}
