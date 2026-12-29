import type Phaser from 'phaser'
import type { DollSnapshot } from '../doll/doll'
import type { LayerPoint } from '../doll/layers'
import type { CarryReadout, StandingReadout } from '../scenes/StageScene'

export interface StageReadout {
  scrollX: number
  scrollY: number
  zoom: number
  locked: boolean
  gliding: boolean
  paused: boolean
}

export interface DollReadout {
  doll: DollSnapshot | null
  labels: string[]
}

interface CameraReader {
  readCamera: () => StageReadout
}

interface DollReader {
  readDoll: () => DollSnapshot | null
  readLabels: () => string[]
  readLayers: () => LayerPoint[]
}

interface RoomReader {
  readRooms: () => { id: string; level: string; locked: boolean; x: number; y: number; width: number; height: number }[]
}

interface StairReader {
  readStairs: () => {
    id: string
    lowerId: string
    upperId: string
    x: number
    y: number
    width: number
    height: number
    climb: { x: number; y: number }[]
  }[]
  readRunner: () => { colour: string; art: string; defaultColour: string } | null
  setRunnerColour: (colour: string) => void
}

interface FameReader {
  readFame: () => { fame: number; x: number; y: number; width: number; height: number } | null
  readWallet: () => number
}

interface SparkleReader {
  readSparkle: () => { showing: boolean; shown: boolean }
}

interface PieceReader {
  readPieces: () => StandingReadout[]
  readCarry: () => CarryReadout | null
  project: (worldX: number, worldY: number) => { x: number; y: number } | null
}

interface VisitorReadout {
  id: string
  name: string
  feetX: number
  feetY: number
  colours: {
    skin: string
    body: string
    hair: string
    top: string
    dress: string
    shoes: string
    accessory: string
  }
  doorbell: boolean
  door: { x: number; y: number; width: number; height: number }
  bell: { x: number; y: number; radius: number }
  phase: string
  using: boolean
  looking: boolean
  targetId: string | null
  usedIds: string[]
  roomId: string
  crossedStairs: boolean
  onStairs: boolean
  walkEndsAtMs: number | null
  sway: number
}

interface VisitorReader {
  readVisitor: () => VisitorReadout | null
  readVisitorArtOrder: () => string[]
  setVisitElapsed: (ms: number) => void
  presentVisitor: (id: string) => void
}

declare global {
  interface Window {
    __stage?: {
      read: () => StageReadout | null
      pause: () => void
      readDoll: () => DollReadout | null
      readLayers: () => LayerPoint[]
      readRooms: () => { id: string; level: string; locked: boolean; x: number; y: number; width: number; height: number }[]
      readStairs: () => {
        id: string
        lowerId: string
        upperId: string
        x: number
        y: number
        width: number
        height: number
        climb: { x: number; y: number }[]
      }[]
      readRunner: () => { colour: string; art: string; defaultColour: string } | null
      setRunnerColour: (colour: string) => void
      readFame: () => { fame: number; x: number; y: number; width: number; height: number } | null
      readWallet: () => number
      readSparkle: () => { showing: boolean; shown: boolean }
      readPieces: () => StandingReadout[]
      readCarry: () => CarryReadout | null
      project: (worldX: number, worldY: number) => { x: number; y: number } | null
      readVisitor: () => VisitorReadout | null
      readVisitorArtOrder: () => string[]
      setVisitElapsed: (ms: number) => void
      presentVisitor: (id: string) => void
      readVisitClock: () => {
        elapsedMs: number
        phase: 'first' | 'after-leave'
        waitStartedMs: number
        presentId: string | null
        nextArrivesAtMs: number | null
      } | null
    }
  }
}

function isCameraReader(scene: Phaser.Scene): scene is Phaser.Scene & CameraReader {
  return typeof (scene as Partial<CameraReader>).readCamera === 'function'
}

function isRoomReader(scene: Phaser.Scene): scene is Phaser.Scene & RoomReader {
  return typeof (scene as Partial<RoomReader>).readRooms === 'function'
}

function isStairReader(scene: Phaser.Scene): scene is Phaser.Scene & StairReader {
  const reader = scene as Partial<StairReader>
  return typeof reader.readStairs === 'function' && typeof reader.readRunner === 'function' && typeof reader.setRunnerColour === 'function'
}

function isSparkleReader(scene: Phaser.Scene): scene is Phaser.Scene & SparkleReader {
  return typeof (scene as Partial<SparkleReader>).readSparkle === 'function'
}

function isFameReader(scene: Phaser.Scene): scene is Phaser.Scene & FameReader {
  const reader = scene as Partial<FameReader>
  return typeof reader.readFame === 'function' && typeof reader.readWallet === 'function'
}

function isPieceReader(scene: Phaser.Scene): scene is Phaser.Scene & PieceReader {
  const reader = scene as Partial<PieceReader>
  return typeof reader.readPieces === 'function' && typeof reader.readCarry === 'function' && typeof reader.project === 'function'
}

function isDollReader(scene: Phaser.Scene): scene is Phaser.Scene & DollReader {
  const reader = scene as Partial<DollReader>
  return typeof reader.readDoll === 'function' && typeof reader.readLabels === 'function' && typeof reader.readLayers === 'function'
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
    pause: () => {
      game.scene.pause('stage')
    },
    readDoll: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isDollReader(scene)) {
        return null
      }
      return { doll: scene.readDoll(), labels: scene.readLabels() }
    },
    readLayers: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isDollReader(scene)) {
        return []
      }
      return scene.readLayers()
    },
    readRooms: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isRoomReader(scene)) {
        return []
      }
      return scene.readRooms()
    },
    readStairs: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isStairReader(scene)) {
        return []
      }
      return scene.readStairs()
    },
    readRunner: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isStairReader(scene)) {
        return null
      }
      return scene.readRunner()
    },
    setRunnerColour: (colour: string) => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isStairReader(scene)) {
        return
      }
      scene.setRunnerColour(colour)
    },
    readFame: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isFameReader(scene)) {
        return null
      }
      return scene.readFame()
    },
    readWallet: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isFameReader(scene)) {
        return 0
      }
      return scene.readWallet()
    },
    readSparkle: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isSparkleReader(scene)) {
        return { showing: false, shown: false }
      }
      return scene.readSparkle()
    },
    readPieces: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isPieceReader(scene)) {
        return []
      }
      return scene.readPieces()
    },
    readCarry: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isPieceReader(scene)) {
        return null
      }
      return scene.readCarry()
    },
    project: (worldX: number, worldY: number) => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isPieceReader(scene)) {
        return null
      }
      return scene.project(worldX, worldY)
    },
    readVisitor: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isVisitorReader(scene)) {
        return null
      }
      return scene.readVisitor()
    },
    readVisitorArtOrder: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isVisitorReader(scene)) {
        return []
      }
      return scene.readVisitorArtOrder()
    },
    setVisitElapsed: (ms: number) => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isVisitorReader(scene)) {
        return
      }
      scene.setVisitElapsed(ms)
    },
    presentVisitor: (id: string) => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isVisitorReader(scene)) {
        return
      }
      scene.presentVisitor(id)
    },
    readVisitClock: () => {
      const scene = game.scene.getScene('stage')
      if (!scene || !isVisitClockReader(scene)) {
        return null
      }
      return scene.readVisitClock()
    },
  }
}

function isVisitClockReader(
  scene: Phaser.Scene,
): scene is Phaser.Scene & {
  readVisitClock: () => {
    elapsedMs: number
    phase: 'first' | 'after-leave'
    waitStartedMs: number
    presentId: string | null
    nextArrivesAtMs: number | null
  }
} {
  return typeof (scene as { readVisitClock?: unknown }).readVisitClock === 'function'
}

function isVisitorReader(scene: Phaser.Scene): scene is Phaser.Scene & VisitorReader {
  const reader = scene as Partial<VisitorReader>
  return (
    typeof reader.readVisitor === 'function' &&
    typeof reader.readVisitorArtOrder === 'function' &&
    typeof reader.setVisitElapsed === 'function' &&
    typeof reader.presentVisitor === 'function'
  )
}
