import Phaser from 'phaser'
import roomsJson from '../data/rooms.json'
import dollJson from '../data/doll.json'
import itemsJson from '../data/items.json'
import visitorsJson from '../data/visitors.json'
import { placeDoll, type DollSnapshot } from '../doll/doll'
import { copyLook, type DollLook } from '../doll/looks'
import {
  copyOutfitBook,
  outfitBookFromLook,
  selectedLook,
  withSelectedLook,
  type OutfitBook,
} from '../doll/outfits'
import type { ProgressSnapshot, SaveRecord, SavedPiece } from '../save/progress'
import type { LayerPoint } from '../doll/layers'
import { createPlayerDoll, type DollPose, type PlayerDollView } from '../doll/PlayerDoll'
import { figureLayout } from '../doll/figure'
import { approachOn, canSit, seatOn, SIT_FACING, standBeside, type SeatPiece } from '../doll/sit'
import { floorSpotAt, sampleWalk, walkPath, walkSpeed, type Facing, type WalkPoint, type WalkSample } from '../doll/walk'
import {
  colourToNumber,
  darken,
  doorwaysFor,
  doorwayAboveFloor,
  furniturePixelSize,
  layoutHouse,
  openDoorSides,
  parseHouse,
  PIXELS_PER_UNIT,
  placeHouse,
  unlockOwnedRooms,
  roomBackDepth,
  roomFloorDepth,
  roomFloorLine,
  roomSideWidth,
  worldClamp,
  type HousePlacement,
  type PixelRect,
  type RoomRecord,
} from '../house/layout'
import stairsJson from '../data/stairs.json'
import {
  STAIR_FLIGHTS,
  STAIR_RAIL_OVERHANG,
  STAIR_RISE_PX,
  STAIR_RISERS_PER_FLIGHT,
  STAIR_WIDTH_OF_DOLL,
  parseStairLook,
  stairwaysFor,
  type Stairway,
} from '../house/stairs'
import {
  EDGE_OVERSCROLL_OF_NARROWEST_ROOM,
  cameraScrollBounds,
  clampScroll,
  easeOutCubic,
  glideAfterFlick,
  scrollAfterDrag,
  scrollAfterRedraw,
  type ScrollBounds,
} from '../house/scroll'
import {
  FRAME_GLIDE_MS,
  REVEAL_GLIDE_MS,
  frameRoomOnScreen,
  lockButtonRect,
  pointInRect,
  roomNearestMiddle,
  screenCenterWorld,
  TAP_HIGHLIGHT_MS,
  TAP_SLOP_CSS_PX,
} from '../house/roomLock'
import {
  clampZoom,
  houseFitZoom,
  scrollKeepingWorldUnderScreen,
  worldUnderScreen,
  zoomAfterPinch,
  zoomLimits,
  type ZoomLimits,
} from '../house/zoom'
import { purchaseUpgrade } from '../house/shop'
import { sparkleAlpha, sparkleMarks } from '../house/sparkle'
import { isUpright } from '../stage/sideways'
import { createFameFloat, type FameFloat } from '../fame/floatStar'
import { addFame, createWallet, fameConfig, setFame, type FameWallet } from '../fame/fame'
import { COUNT_UP_MS, displayedFame, fameStarLabel, leavingVisitFame } from '../fame/reward'
import {
  furnitureArtReady,
  furnitureBaseKey,
  furnitureTintKey,
  loadFurnitureTextures,
} from '../furniture/art'
import {
  drawnRoomArtId,
  houseArtKey,
  houseArtReady,
  loadHouseTextures,
  roomArtKey,
  UPPER_HALL_NOOK_OPEN_ID,
  roomArtReady,
} from '../house/art'
import {
  SEAM_PILLAR_CANVAS_WIDTH,
  SEAM_PILLAR_DEPTH,
  SEAM_PILLAR_WIDTH,
  SEAM_THRESHOLD_DEPTH,
  SEAM_THRESHOLD_HEIGHT,
  SEAM_THRESHOLD_WIDTH,
  interiorSeams,
} from '../house/seams'
import { loadDollTextures } from '../doll/art'
import { parseItems, type FurnitureItem } from '../furniture/items'
import {
  CARRY_SLIDE_MS,
  carryFollowFrame,
  carrySlideFrame,
  pieceUnderPoint,
  type CarryFrame,
  type PieceFootprint,
} from '../furniture/move'
import { placementSpot, type FloorRoom, type OccupiedSpan, type PlacementSpot } from '../furniture/place'
import { weakSnapBeside, type SnapPose } from '../furniture/snap'
import { withoutStanding, type AxisBox } from '../furniture/putAway'
import type { PutAwayView } from '../furniture/putAwayView'
import { applyTint, parseTints, pieceOutlineWidth, PIECE_OUTLINE, type Tint } from '../furniture/tint'
import type { DollColours } from '../doll/doll'
import { frontDoorFor, standClearOfStairs, type FrontDoor } from '../visitors/door'
import { doorbellVisible, startVisits, stepVisits, visitorLeft, type VisitClock } from '../visitors/schedule'
import {
  beginVisit,
  feetOnStairs,
  stepActivity,
  type VisitActivity,
  type VisitPhase,
  type VisitPiece,
} from '../visitors/taste'
import {
  bubbleFaceWorldPx,
  bubblePlateCenter,
  bubbleShows,
  bubbleTextWorldPx,
  goodbyeShows,
  pieceLine,
  type BubbleMood,
} from '../visitors/speech'
import { parseVisitors, visitorLook, type VisitRules, type VisitorType } from '../visitors/visitors'

const FRAME_COLOUR = 0x6e5340
const ROOF_COLOUR = 0x7d5a40
const FLOOR_COLOUR = 0x5c4636
const STAIR_SHAFT = 0xf6e7c8
const STAIR_TREAD = 0x8d6844
const LABEL_COLOUR = '#3f3a34'
const LABEL_FONT = 'Georgia, "Palatino Linotype", serif'
const DOOR_COLOUR = 0xc4a484
const DOOR_FRAME = 0x3f3a34
const DOOR_KNOB = 0xe8c56b
const BELL_PLATE = 0xf7f1e6
const BELL_BUTTON = 0xe0a33a
const VISIT_RULES: VisitRules = parseVisitors(visitorsJson)

export interface VisitorReadout {
  id: string
  name: string
  feetX: number
  feetY: number
  colours: DollColours
  doorbell: boolean
  door: PixelRect
  bell: { x: number; y: number; radius: number }
  phase: VisitPhase
  using: boolean
  looking: boolean
  /** Placed-piece id she is walking to or using. Null when nothing matches. */
  targetId: string | null
  usedIds: string[]
  roomId: string
  crossedStairs: boolean
  onStairs: boolean
  /** Visit-clock time when the current walk arrives. Null when she is not walking. */
  walkEndsAtMs: number | null
  sway: number
  /** How long a speech bubble stays up, from visitors.json. */
  speechMs: number
  /** How long she fades at the door, from visitors.json. */
  fadeMs: number
  /** How long she looks around when nothing matches, from visitors.json. */
  lookAroundMs: number
  /** How long she stays at a liked piece, from visitors.json. */
  useMs: number
  /** 1 is solid. This falls while she fades at the front door. */
  alpha: number
  bubble: {
    text: string
    mood: BubbleMood
    /** Text size on screen at the current zoom, in CSS pixels. */
    fontPx: number
    /** Happy-face size on screen at the current zoom, in CSS pixels. */
    facePx: number
    x: number
    y: number
  } | null
}

const FLICK_SAMPLE_MS = 90

interface FlickSample {
  x: number
  y: number
  time: number
}

interface PinchGesture {
  ids: [number, number]
  startZoom: number
  startDistance: number
  worldX: number
  worldY: number
}

interface GlideState {
  fromX: number
  fromY: number
  toX: number
  toY: number
  startedAt: number
  durationX: number
  durationY: number
  fromZoom?: number
  toZoom?: number
}

interface ScreenPress {
  id: number
  x: number
  y: number
  dragged?: boolean
  /** Set when the press started on a placed piece and nothing is waiting to be placed. */
  pieceId?: string
}

interface DollPlace {
  roomId: string
  along: number
  facing: Facing
}

interface WalkPlan {
  points: WalkPoint[]
  speed: number
  elapsedMs: number
  facing: Facing
}

interface StandingPiece {
  id: string
  itemId: string
  roomId: string
  /** Left edge, in the same units as the room size, from the room's left. */
  leftUnits: number
  /** Palette fill for this placed piece. Absent means the catalog colour. */
  tint?: string
}

export interface StandingReadout {
  id: string
  itemId: string
  roomId: string
  x: number
  y: number
  width: number
  height: number
  floorY: number
  colour: string
}

export interface CarryReadout {
  pieceId: string
  phase: 'follow' | 'settle' | 'return'
  x: number
  y: number
  width: number
  height: number
  lift: number
  shadow: boolean
}

interface PieceCarry {
  pieceId: string
  pointerId: number
  phase: 'follow' | 'settle' | 'return'
  width: number
  height: number
  colour: string
  /** Unlifted top-left minus the finger, so the grab point stays put. */
  offsetX: number
  offsetY: number
  frame: CarryFrame
  slide: {
    fromLeft: number
    fromTop: number
    fromLift: number
    toLeft: number
    toTop: number
    startedAt: number
  } | null
}

export class StageScene extends Phaser.Scene {
  private placement: HousePlacement | null = null
  private boundsX: ScrollBounds | null = null
  private boundsY: ScrollBounds | null = null
  private zoomLimit: ZoomLimits = { min: 1, max: 1 }
  private focusFractionX = 0.5
  private focusFractionY = 0.5
  private focusScrollX: number | null = null
  private focusScrollY: number | null = null
  private focusViewWidth = 0
  private focusViewHeight = 0
  private focusZoom = 1
  private draggingId: number | null = null
  private lastPointerX = 0
  private lastPointerY = 0
  private flickSamples: FlickSample[] = []
  private glide: GlideState | null = null
  private pinch: PinchGesture | null = null
  private uiCamera: Phaser.Cameras.Scene2D.Camera | null = null
  private lockButton: Phaser.GameObjects.Graphics | null = null
  private heldRoomId: string | null = null
  private buttonPress: ScreenPress | null = null
  private roomPress: ScreenPress | null = null
  private tapHighlight: Phaser.GameObjects.Rectangle | null = null
  private highlightStartedAt = -1
  private playerDoll: PlayerDollView | null = null
  private dollPlace: DollPlace | null = null
  private dollHeightOfRoom = 0
  private walkPlan: WalkPlan | null = null
  /** The placed piece she is sitting on, once she has arrived. */
  private seatedOn: string | null = null
  /** The placed piece she is walking to so she can sit. */
  private seatTarget: string | null = null
  /** Floor box of the piece she sat on, so she can stand beside it if it goes. */
  private seatHome: (SeatPiece & { roomId: string }) | null = null
  private stairs: Stairway[] = []
  private stairLook = parseStairLook(stairsJson)
  private runnerColour = parseStairLook(stairsJson).runnerColour
  private runnerSprite: Phaser.GameObjects.Image | null = null
  private dragPress: ScreenPress | null = null
  private dollLook: DollLook | null = null
  private dollOutfits: OutfitBook | null = null
  private onProgress: ((snapshot: ProgressSnapshot) => void) | null = null
  private wallet: FameWallet = createWallet()
  private fameView: ((fame: number) => void) | null = null
  private walletView: ((fame: number) => void) | null = null
  private ownedView: ((ids: readonly string[]) => void) | null = null
  /** Room ids bought. DH-028 records them. DH-029 puts them back. */
  private ownedRoomIds: string[] = []
  private sparkle: { graphics: Phaser.GameObjects.Graphics; startedAt: number } | null = null
  /** True after a buy has drawn the sparkle, until the page reloads. */
  private sparkleShown = false
  /** While set, the bar counts from `from` to `to` over about one second. */
  private fameCount: { from: number; to: number; startedAt: number } | null = null
  private fameFloat: FameFloat = createFameFloat()
  private armedItemId: string | null = null
  private armWatcher: ((itemId: string | null) => void) | null = null
  /** True after a new press that started while a piece was already waiting. */
  private placeOnRelease = false
  private catalog: ReadonlyMap<string, FurnitureItem> | null = null
  private palette: readonly Tint[] | null = null
  private standing: StandingPiece[] = []
  private nextStanding = 1
  private carry: PieceCarry | null = null
  private carryBlock: Phaser.GameObjects.GameObject | null = null
  private furnitureLoad: Promise<void> | null = null
  private furnitureArtReady = false
  private carryShadow: Phaser.GameObjects.Ellipse | null = null
  private selectedId: string | null = null
  private putAwayView: PutAwayView | null = null
  private visitClock: VisitClock = startVisits()
  private visitOffsetMs = 0
  /** Real play follows the clock. The dev hook holds it so a check is not a race. */
  private visitFollowsRealTime = true
  private houseShownAt: number | null = null
  private frontDoor: FrontDoor | null = null
  private visitorDoll: PlayerDollView | null = null
  private visitorName: Phaser.GameObjects.Text | null = null
  private doorbell: Phaser.GameObjects.Container | null = null
  private visitorActivity: VisitActivity | null = null
  /** Feet just inside the door, clear of the stairs. She waits here before she comes in. */
  private visitorDoor: { x: number; y: number; roomId: string } | null = null
  private visitorBubble: {
    root: Phaser.GameObjects.Container
    text: string
    mood: BubbleMood
    fontPx: number
    facePx: number
    plateWidth: number
    plateHeight: number
    tail: number
    key: string
  } | null = null

  private heldView: { scrollX: number; scrollY: number; zoom: number } | null = null

  constructor() {
    super('stage')
  }

  preload(): void {
    const ids = parseItems(itemsJson).map((item) => item.id)
    this.furnitureLoad = Promise.all([
      loadFurnitureTextures(this, ids),
      loadHouseTextures(this),
      loadDollTextures(this),
    ]).then(() => undefined)
  }

  /** The doll maker and a restored house wait until furniture files have settled. */
  whenFurnitureReady(run: () => void): void {
    if (this.furnitureArtReady) {
      run()
      return
    }
    this.events.once('furniture-art-ready', run)
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#d9d3c7')
    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height)
    this.uiCamera.setZoom(1)
    this.uiCamera.setScroll(0, 0)
    this.scale.on('resize', this.onResize)
    this.input.on('pointerdown', this.onPointerDown)
    this.input.on('pointermove', this.onPointerMove)
    this.input.on('pointerup', this.onPointerUp)
    this.input.on('pointerupoutside', this.onPointerUp)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown)
    const ready =
      this.furnitureLoad ??
      Promise.all([
        loadFurnitureTextures(this, parseItems(itemsJson).map((item) => item.id)),
        loadHouseTextures(this),
        loadDollTextures(this),
      ]).then(() => undefined)
    this.furnitureLoad = ready
    void ready.then(() => {
      this.furnitureArtReady = true
      this.events.emit('furniture-art-ready')
    })
  }

  update(time: number, delta: number): void {
    this.updateGlide(time)
    this.updateSparkle(time)
    this.updateCarrySlide(time)
    this.updateHighlight(time)
    this.updateWalk(delta)
    this.syncSeat()
    this.syncVisits(time)
    this.stepFameReward(time)
    this.playerDoll?.applyIdle(time)
    this.visitorDoll?.applyIdle(time)
    this.syncPutAway()
  }

  private updateGlide(time: number): void {
    if (!this.glide) {
      return
    }

    if (this.glide.startedAt < 0) {
      this.glide.startedAt = time
    }

    const elapsed = time - this.glide.startedAt
    const tx = this.glide.durationX <= 0 ? 1 : Math.min(1, elapsed / this.glide.durationX)
    const ty = this.glide.durationY <= 0 ? 1 : Math.min(1, elapsed / this.glide.durationY)
    if (this.glide.fromZoom !== undefined && this.glide.toZoom !== undefined) {
      const duration = Math.max(this.glide.durationX, this.glide.durationY)
      const tz = duration <= 0 ? 1 : Math.min(1, elapsed / duration)
      this.cameras.main.setZoom(this.glide.fromZoom + (this.glide.toZoom - this.glide.fromZoom) * easeOutCubic(tz))
    }
    this.cameras.main.scrollX = this.glide.fromX + (this.glide.toX - this.glide.fromX) * easeOutCubic(tx)
    this.cameras.main.scrollY = this.glide.fromY + (this.glide.toY - this.glide.fromY) * easeOutCubic(ty)
    if (tx >= 1 && ty >= 1) {
      if (this.glide.toZoom !== undefined) {
        this.cameras.main.setZoom(this.glide.toZoom)
      }
      this.cameras.main.scrollX = this.glide.toX
      this.cameras.main.scrollY = this.glide.toY
      this.glide = null
      this.refreshBounds()
    }
  }

  private updateHighlight(time: number): void {
    if (!this.tapHighlight) {
      return
    }

    if (this.highlightStartedAt < 0) {
      this.highlightStartedAt = time
    }

    const t = Math.min(1, (time - this.highlightStartedAt) / TAP_HIGHLIGHT_MS)
    this.tapHighlight.setAlpha(0.45 * (1 - t))
    if (t >= 1) {
      this.tapHighlight.destroy()
      this.tapHighlight = null
    }
  }

  private onResize = (): void => {
    // A portrait-sized scale is the upright tablet, or the resize event that
    // arrives before the canvas has caught up. Keep the landscape camera.
    if (isUpright(window.innerWidth, window.innerHeight) || isUpright(this.scale.width, this.scale.height)) {
      this.holdLandscapeView()
      return
    }

    const held = this.heldView
    this.heldView = null
    this.rememberFocus()
    this.stopGestures()
    this.glide = null
    this.uiCamera?.setZoom(1)
    this.uiCamera?.setScroll(0, 0)
    this.drawHouse()
    this.restoreLandscapeView(held)
  }

  private holdLandscapeView(): void {
    if (this.heldView || !this.placement) {
      return
    }

    this.heldView = {
      scrollX: this.cameras.main.scrollX,
      scrollY: this.cameras.main.scrollY,
      zoom: this.cameras.main.zoom || 1,
    }
  }

  private restoreLandscapeView(held: { scrollX: number; scrollY: number; zoom: number } | null): void {
    if (!held) {
      return
    }

    this.cameras.main.setZoom(clampZoom(held.zoom, this.zoomLimit))
    this.refreshBounds()
    if (!this.boundsX || !this.boundsY) {
      return
    }

    this.cameras.main.scrollX = clampScroll(held.scrollX, this.boundsX)
    this.cameras.main.scrollY = clampScroll(held.scrollY, this.boundsY)
  }

  private onShutdown = (): void => {
    this.fameFloat.clear()
    this.scale.off('resize', this.onResize)
    this.input.off('pointerdown', this.onPointerDown)
    this.input.off('pointermove', this.onPointerMove)
    this.input.off('pointerup', this.onPointerUp)
    this.input.off('pointerupoutside', this.onPointerUp)
  }

  private onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (!this.boundsX || !this.boundsY || pointer.button !== 0) {
      return
    }

    if (this.armedItemId) {
      this.placeOnRelease = true
    }

    if (this.carry && this.carry.phase !== 'follow') {
      this.finishCarryNow()
    }

    if (this.pointOnLockButton(pointer) && this.pointersDown() === 1) {
      this.draggingId = null
      this.flickSamples = []
      this.pinch = null
      this.roomPress = null
      this.buttonPress = { id: pointer.id, x: pointer.position.x, y: pointer.position.y }
      return
    }

    if (this.heldRoomId) {
      this.draggingId = null
      this.dragPress = null
      this.flickSamples = []
      this.pinch = null
      this.buttonPress = null
      this.roomPress = { id: pointer.id, x: pointer.position.x, y: pointer.position.y }
      return
    }

    if (this.pointersDown() > 1) {
      this.stopDragging()
      this.beginPinch()
      return
    }

    if (this.pinch) {
      return
    }

    this.glide = null
    this.draggingId = null
    const pieceId = this.pieceToGrab(pointer)
    // The pop-up sits beside the piece. Hide it for this press so a drag
    // is not swallowed by the Put away button. A tap shows it again on release.
    if (pieceId && this.selectedId) {
      this.selectedId = null
      this.syncPutAway()
    }
    this.dragPress = {
      id: pointer.id,
      x: pointer.position.x,
      y: pointer.position.y,
      dragged: false,
      pieceId,
    }
    this.lastPointerX = pointer.position.x
    this.lastPointerY = pointer.position.y
    this.flickSamples = [{ x: pointer.position.x, y: pointer.position.y, time: pointer.event.timeStamp }]
  }

  private onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (this.heldRoomId) {
      return
    }

    if (this.buttonPress && !this.pinch) {
      return
    }

    if (this.pinch) {
      this.updatePinch()
      return
    }

    if (this.pointersDown() > 1) {
      this.dragPress = null
      this.stopDragging()
      this.beginPinch()
      this.updatePinch()
      return
    }

    if (this.carry && this.carry.phase === 'follow' && pointer.id === this.carry.pointerId && pointer.isDown) {
      this.followCarry(pointer)
      return
    }

    if (this.dragPress && pointer.id === this.dragPress.id && pointer.isDown) {
      this.flickSamples.push({ x: pointer.position.x, y: pointer.position.y, time: pointer.event.timeStamp })
      if (this.flickSamples.length > 12) {
        this.flickSamples.shift()
      }
      if (!this.dragPress.dragged) {
        if (pointerTravel(this.dragPress, pointer) <= TAP_SLOP_CSS_PX) {
          return
        }
        this.dragPress.dragged = true
        const pieceId = this.dragPress.pieceId
        if (pieceId && this.beginCarry(pointer, pieceId)) {
          this.selectedId = null
          this.syncPutAway()
          this.draggingId = null
          this.flickSamples = []
          return
        }
        this.draggingId = pointer.id
        this.lastPointerX = this.dragPress.x
        this.lastPointerY = this.dragPress.y
      }
    }

    if (this.draggingId === null || pointer.id !== this.draggingId || !pointer.isDown || !this.boundsX || !this.boundsY) {
      return
    }

    const fingerDx = pointer.position.x - this.lastPointerX
    const fingerDy = pointer.position.y - this.lastPointerY
    this.lastPointerX = pointer.position.x
    this.lastPointerY = pointer.position.y
    const zoom = this.cameras.main.zoom
    this.cameras.main.scrollX = scrollAfterDrag(this.cameras.main.scrollX, fingerDx, zoom, this.boundsX)
    this.cameras.main.scrollY = scrollAfterDrag(this.cameras.main.scrollY, fingerDy, zoom, this.boundsY)
  }

  private onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (this.buttonPress && pointer.id === this.buttonPress.id) {
      const press = this.buttonPress
      this.buttonPress = null
      if (pointerTravel(press, pointer) <= TAP_SLOP_CSS_PX) {
        this.toggleRoomLock()
      }
      return
    }

    if (this.heldRoomId) {
      if (this.roomPress && pointer.id === this.roomPress.id && pointerTravel(this.roomPress, pointer) <= TAP_SLOP_CSS_PX) {
        this.onHouseTap(pointer, true)
      }
      this.roomPress = null
      return
    }

    if (this.pinch) {
      if (!this.pinchPointers()) {
        this.pinch = null
      }
      return
    }

    if (this.carry && this.carry.phase === 'follow' && this.carry.pointerId === pointer.id) {
      this.dragPress = null
      this.draggingId = null
      this.flickSamples = []
      this.releaseCarry(pointer)
      return
    }

    if (this.dragPress && pointer.id === this.dragPress.id) {
      const press = this.dragPress
      this.dragPress = null
      if (!press.dragged && pointerTravel(press, pointer) <= TAP_SLOP_CSS_PX) {
        this.draggingId = null
        this.flickSamples = []
        this.onHouseTap(pointer, false)
        return
      }
    }

    if (this.draggingId === null || pointer.id !== this.draggingId || !this.boundsX || !this.boundsY) {
      return
    }

    this.flickSamples.push({ x: pointer.position.x, y: pointer.position.y, time: pointer.event.timeStamp })
    const zoom = this.cameras.main.zoom
    const glideX = glideAfterFlick(
      this.cameras.main.scrollX,
      fingerVelocity(this.flickSamples, pointer.event.timeStamp, 'x'),
      zoom,
      this.boundsX,
    )
    const glideY = glideAfterFlick(
      this.cameras.main.scrollY,
      fingerVelocity(this.flickSamples, pointer.event.timeStamp, 'y'),
      zoom,
      this.boundsY,
    )
    this.draggingId = null
    this.flickSamples = []
    if (!glideX && !glideY) {
      this.glide = null
      return
    }

    this.glide = {
      fromX: this.cameras.main.scrollX,
      fromY: this.cameras.main.scrollY,
      toX: glideX ? glideX.to : this.cameras.main.scrollX,
      toY: glideY ? glideY.to : this.cameras.main.scrollY,
      startedAt: -1,
      durationX: glideX ? glideX.durationMs : 0,
      durationY: glideY ? glideY.durationMs : 0,
    }
  }

  private beginPinch(): void {
    this.finishCarryNow()
    this.buttonPress = null
    this.roomPress = null
    this.dragPress = null
    const down = this.downPointers()
    const first = down[0]
    const second = down[1]
    if (!first || !second) {
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const midX = (first.position.x + second.position.x) / 2
    const midY = (first.position.y + second.position.y) / 2
    const distance = Math.hypot(first.position.x - second.position.x, first.position.y - second.position.y)
    this.pinch = {
      ids: [first.id, second.id],
      startZoom: zoom,
      startDistance: Math.max(distance, 1),
      worldX: worldUnderScreen(this.cameras.main.scrollX, midX, this.scale.width, zoom),
      worldY: worldUnderScreen(this.cameras.main.scrollY, midY, this.scale.height, zoom),
    }
    this.glide = null
  }

  private updatePinch(): void {
    const pair = this.pinchPointers()
    if (!pair || !this.pinch) {
      this.pinch = null
      return
    }

    const [first, second] = pair
    const midX = (first.position.x + second.position.x) / 2
    const midY = (first.position.y + second.position.y) / 2
    const distance = Math.hypot(first.position.x - second.position.x, first.position.y - second.position.y)
    const zoom = zoomAfterPinch(this.pinch.startZoom, this.pinch.startDistance, distance, this.zoomLimit)
    this.cameras.main.setZoom(zoom)
    this.refreshBounds()
    if (!this.boundsX || !this.boundsY) {
      return
    }

    this.cameras.main.scrollX = clampScroll(
      scrollKeepingWorldUnderScreen(this.pinch.worldX, midX, this.scale.width, zoom),
      this.boundsX,
    )
    this.cameras.main.scrollY = clampScroll(
      scrollKeepingWorldUnderScreen(this.pinch.worldY, midY, this.scale.height, zoom),
      this.boundsY,
    )
  }

  private pinchPointers(): [Phaser.Input.Pointer, Phaser.Input.Pointer] | null {
    if (!this.pinch) {
      return null
    }

    const first = this.pointerById(this.pinch.ids[0])
    const second = this.pointerById(this.pinch.ids[1])
    if (!first || !second || !first.isDown || !second.isDown) {
      return null
    }
    return [first, second]
  }

  private stopDragging(): void {
    this.draggingId = null
    this.flickSamples = []
    this.glide = null
  }

  private stopGestures(): void {
    this.stopDragging()
    this.finishCarryNow()
    this.pinch = null
    this.buttonPress = null
    this.roomPress = null
    this.dragPress = null
  }

  private pointersDown(): number {
    return this.downPointers().length
  }

  private downPointers(): Phaser.Input.Pointer[] {
    const down: Phaser.Input.Pointer[] = []
    for (const pointer of this.input.manager.pointers) {
      if (pointer.isDown) {
        down.push(pointer)
      }
    }
    return down
  }

  private pointerById(id: number): Phaser.Input.Pointer | undefined {
    for (const pointer of this.input.manager.pointers) {
      if (pointer.id === id) {
        return pointer
      }
    }
    return undefined
  }

  /**
   * The maker calls this when the child taps Done.
   * The house stays hidden until then. DH-028 writes the doll into the tablet save.
   * DH-029 opens a saved house with restoreProgress instead.
   */
  showHouse(look: DollLook): void {
    this.dollLook = copyLook(look)
    if (!this.dollOutfits) {
      this.dollOutfits = outfitBookFromLook(look)
    }
    if (isUpright(window.innerWidth, window.innerHeight)) {
      return
    }
    this.drawHouse()
  }

  /** The look she is wearing, or null before the house is shown. */
  currentLook(): DollLook | null {
    return this.dollLook ? copyLook(this.dollLook) : null
  }

  /** The three outfit tabs, or null before the house is shown. */
  currentOutfits(): OutfitBook | null {
    if (this.dollOutfits) {
      return copyOutfitBook(this.dollOutfits)
    }
    return this.dollLook ? outfitBookFromLook(this.dollLook) : null
  }

  /**
   * Put a new look on the doll already in the house.
   * Furniture, camera, fame and her spot stay as they were.
   */
  wearLook(look: DollLook): void {
    this.wearOutfits(this.dollOutfits ? withSelectedLook(this.dollOutfits, look) : outfitBookFromLook(look))
  }

  /** Wear the selected tab and keep the other two tabs. */
  wearOutfits(book: OutfitBook): void {
    this.dollOutfits = copyOutfitBook(book)
    const look = selectedLook(book)
    if (!this.dollLook) {
      this.showHouse(look)
      return
    }
    this.rememberFocus()
    this.dollLook = copyLook(look)
    if (isUpright(window.innerWidth, window.innerHeight)) {
      return
    }
    this.drawHouse()
    if (this.seatedOn) {
      this.syncSeat()
    }
  }

  /**
   * Put a saved house back. Furniture, colours, fame, the bought room and the
   * doll's looks and spot return. A visitor is not in the record, so the
   * arrival countdown starts again.
   */
  restoreProgress(record: SaveRecord): void {
    this.ownedRoomIds = [...record.upgrade]
    this.wallet = { fame: record.fame }
    this.fameCount = null
    this.dollPlace = {
      roomId: record.doll.spot.room,
      along: record.doll.spot.along,
      facing: record.doll.spot.facing,
    }
    this.standing = record.pieces.map((piece, index) => ({
      id: `standing-${index + 1}`,
      itemId: piece.type,
      roomId: piece.room,
      leftUnits: piece.spot,
      tint: piece.colour,
    }))
    this.nextStanding = this.standing.length + 1
    this.selectedId = null
    this.carry = null
    this.seatedOn = null
    this.seatTarget = null
    this.seatHome = null
    this.visitClock = startVisits()
    this.visitFollowsRealTime = true
    this.visitOffsetMs = 0
    this.houseShownAt = null
    this.sparkleShown = false
    this.dollOutfits = copyOutfitBook(record.doll.outfits)
    this.showHouse(record.doll.looks)
  }

  /**
   * Wipe the house on this tablet's screen.
   * Furniture, fame, the bought room and the visitor go. The doll maker
   * covers the page until Done, and this does not write a save.
   */
  startFreshHouse(): void {
    this.stopGestures()
    this.ownedRoomIds = []
    this.wallet = createWallet()
    this.fameCount = null
    this.standing = []
    this.nextStanding = 1
    this.selectedId = null
    this.carry = null
    this.seatedOn = null
    this.seatTarget = null
    this.seatHome = null
    this.dollPlace = null
    this.dollLook = null
    this.dollOutfits = null
    this.heldRoomId = null
    this.heldView = null
    this.walkPlan = null
    this.glide = null
    this.sparkle = null
    this.sparkleShown = false
    this.visitClock = startVisits()
    this.visitFollowsRealTime = true
    this.visitOffsetMs = 0
    this.houseShownAt = null
    this.visitorActivity = null
    this.visitorDoor = null
    this.visitorBubble = null
    this.placement = null
    this.boundsX = null
    this.boundsY = null
    this.stairs = []
    this.runnerSprite = null
    this.frontDoor = null
    this.armedItemId = null
    this.placeOnRelease = false
    this.armWatcher?.(null)
    this.children.removeAll(true)
    this.playerDoll = null
    this.visitorDoll = null
    this.visitorName = null
    this.doorbell = null
    this.lockButton = null
    this.tapHighlight = null
    this.carryBlock = null
    this.carryShadow = null
    this.fameFloat.clear()
    this.publishFame()
    this.publishWallet()
    this.publishOwned()
    this.syncPutAway()
  }

  /** The page calls this before the house is shown, so the first draw is saved. */
  watchProgress(listener: (snapshot: ProgressSnapshot) => void): void {
    this.onProgress = listener
  }

  private drawHouse = (): void => {
    const worn = this.dollLook
    if (!worn) {
      return
    }

    this.tapHighlight = null
    this.lockButton = null
    this.sparkle = null
    this.playerDoll = null
    this.visitorDoll = null
    this.visitorName = null
    this.doorbell = null
    this.visitorActivity = null
    this.visitorDoor = null
    this.visitorBubble = null
    this.frontDoor = null
    this.carry = null
    this.carryBlock = null
    this.carryShadow = null
    this.children.removeAll(true)

    try {
      const viewWidth = this.scale.width
      const viewHeight = this.scale.height
      const parsed = parseHouse(roomsJson)
      const house = { rooms: unlockOwnedRooms(parsed.rooms, this.ownedRoomIds), connectors: parsed.connectors }
      const firstFit = this.placement === null
      const placement = placeHouse(layoutHouse(house.rooms))
      const doll = placeDoll(placement, dollJson)
      this.placement = placement
      this.zoomLimit = zoomLimits(
        viewWidth,
        viewHeight,
        placement.house.width,
        placement.house.height,
        tallestRoomHeight(placement),
      )
      const held = placement.rooms.find((placed) => placed.room.id === this.heldRoomId)
      if (this.heldRoomId && !held) {
        this.heldRoomId = null
      }
      const frame = held ? frameRoomOnScreen(held.rect, viewWidth, viewHeight) : null
      const startZoom = firstFit
        ? houseFitZoom(viewWidth, viewHeight, placement.house.width, placement.house.height)
        : this.cameras.main.zoom || 1
      this.cameras.main.setZoom(frame ? frame.zoom : clampZoom(startZoom, this.zoomLimit))
      this.refreshBounds()
      this.drawFrame(placement)
      const doors = doorwaysFor(placement.rooms)
      for (const placed of placement.rooms) {
        this.drawRoom(placed.room, placed.rect, openDoorSides(doors, placed.room.id))
      }
      for (const door of doors) {
        if (door.gap.width <= 0 || door.gap.height <= 0) {
          continue
        }
        this.add.rectangle(door.gap.x, door.gap.y, door.gap.width, door.gap.height, FLOOR_COLOUR).setOrigin(0, 0)
      }
      this.frontDoor = frontDoorFor(placement.rooms)
      if (this.frontDoor) {
        this.paintFrontDoor(this.frontDoor)
      }
      this.stairs = stairwaysFor(placement.rooms, house.connectors, figureLayout(doll.stand.height).dress.hemWidth * STAIR_WIDTH_OF_DOLL)
      for (const stair of this.stairs) {
        this.drawStair(stair)
      }
      this.walkPlan = null
      this.seatTarget = null
      this.paintAllStanding()
      const stand = this.standDoll(placement, doll.stand)
      this.playerDoll = createPlayerDoll(this, stand, worn, this.dollPlace?.facing ?? 1)
      if (this.houseShownAt === null) {
        this.houseShownAt = this.time.now
      }
      this.restoreVisitor()
      this.paintSeamPosts(placement)
      this.syncDoorbell(this.visitElapsed(this.time.now))
      if (frame) {
        this.cameras.main.scrollX = frame.scrollX
        this.cameras.main.scrollY = frame.scrollY
      } else {
        this.applyFocus()
      }
      this.drawLockButton()
      this.publishFame()
      this.publishWallet()
      this.publishOwned()
      this.routeCameras()
      this.remember()
    } catch (error) {
      this.placement = null
      this.boundsX = null
      this.boundsY = null
      this.stairs = []
      this.runnerSprite = null
      const message = error instanceof Error ? error.message : 'Could not read rooms.json'
      this.add
        .text(this.scale.width / 2, this.scale.height / 2, message, {
          fontFamily: LABEL_FONT,
          fontSize: '28px',
          color: LABEL_COLOUR,
          align: 'center',
          wordWrap: { width: Math.max(this.scale.width - 64, 64) },
        })
        .setOrigin(0.5)
    }
  }

  private rememberFocus(): void {
    if (!this.placement || this.placement.house.width <= 0 || this.placement.house.height <= 0) {
      return
    }

    const centerX = this.cameras.main.scrollX + this.scale.width / 2
    const centerY = this.cameras.main.scrollY + this.scale.height / 2
    this.focusFractionX = (centerX - this.placement.house.x) / this.placement.house.width
    this.focusFractionY = (centerY - this.placement.house.y) / this.placement.house.height
    this.focusScrollX = this.cameras.main.scrollX
    this.focusScrollY = this.cameras.main.scrollY
    this.focusViewWidth = this.scale.width
    this.focusViewHeight = this.scale.height
    this.focusZoom = this.cameras.main.zoom || 1
  }

  private applyFocus(): void {
    if (!this.placement || !this.boundsX || !this.boundsY) {
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const centerX = this.placement.house.x + this.focusFractionX * this.placement.house.width
    const centerY = this.placement.house.y + this.focusFractionY * this.placement.house.height
    const redrawnX = clampScroll(centerX - this.scale.width / 2, this.boundsX)
    const redrawnY = clampScroll(centerY - this.scale.height / 2, this.boundsY)
    this.cameras.main.scrollX = clampScroll(
      scrollAfterRedraw(
        this.focusScrollX,
        this.focusViewWidth,
        this.focusZoom,
        this.scale.width,
        zoom,
        redrawnX,
      ),
      this.boundsX,
    )
    this.cameras.main.scrollY = clampScroll(
      scrollAfterRedraw(
        this.focusScrollY,
        this.focusViewHeight,
        this.focusZoom,
        this.scale.height,
        zoom,
        redrawnY,
      ),
      this.boundsY,
    )
  }

  private refreshBounds(): void {
    if (!this.placement) {
      this.boundsX = null
      this.boundsY = null
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const { house, rooms } = this.placement
    let narrowest = Number.POSITIVE_INFINITY
    let shortest = Number.POSITIVE_INFINITY
    for (const placed of rooms) {
      narrowest = Math.min(narrowest, placed.rect.width)
      shortest = Math.min(shortest, placed.rect.height)
    }
    this.boundsX = cameraScrollBounds(
      house.x,
      house.width,
      this.scale.width,
      zoom,
      narrowest * EDGE_OVERSCROLL_OF_NARROWEST_ROOM,
    )
    this.boundsY = cameraScrollBounds(
      house.y,
      house.height,
      this.scale.height,
      zoom,
      shortest * EDGE_OVERSCROLL_OF_NARROWEST_ROOM,
    )
  }

  private drawFrame(placement: HousePlacement): void {
    const { house, rooms } = placement
    this.add.rectangle(house.x, house.y, house.width, house.height, FRAME_COLOUR).setOrigin(0, 0)

    const topOfRooms = Math.min(...rooms.map((placed) => placed.rect.y))
    const bottomOfRooms = Math.max(...rooms.map((placed) => placed.rect.y + placed.rect.height))
    const leftWall = Math.min(...rooms.map((placed) => placed.rect.x))
    const rightWall = Math.max(...rooms.map((placed) => placed.rect.x + placed.rect.width))

    if (houseArtReady(this, 'side-wall')) {
      this.add.image(house.x, topOfRooms, houseArtKey('side-wall')).setOrigin(0, 0).setDisplaySize(leftWall, bottomOfRooms - topOfRooms)
      this.add
        .image(rightWall, topOfRooms, houseArtKey('side-wall'))
        .setOrigin(0, 0)
        .setDisplaySize(house.x + house.width - rightWall, bottomOfRooms - topOfRooms)
    }

    if (houseArtReady(this, 'roof')) {
      this.add.image(house.x, house.y, houseArtKey('roof')).setOrigin(0, 0).setDisplaySize(house.width, topOfRooms - house.y)
    } else {
      const roof = this.add.graphics()
      roof.fillStyle(ROOF_COLOUR, 1)
      roof.fillTriangle(house.x, topOfRooms, house.x + house.width / 2, house.y, house.x + house.width, topOfRooms)
    }

    const floorGap = gapBetweenLevels(rooms)
    if (floorGap) {
      const foyer = rooms.find((placed) => placed.room.id === 'foyer')
      const hall = rooms.find((placed) => placed.room.id === 'upper-hall')
      const skipLeft = foyer && hall ? Math.min(foyer.rect.x, hall.rect.x) : null
      const skipRight = foyer && hall ? Math.max(foyer.rect.x + foyer.rect.width, hall.rect.x + hall.rect.width) : null
      this.paintFloorSlab(house.x, floorGap.top, house.width, floorGap.height, skipLeft, skipRight)
      if (foyer && hall && houseArtReady(this, 'foyer-gap')) {
        this.add
          .image(foyer.rect.x, floorGap.top, houseArtKey('foyer-gap'))
          .setOrigin(0, 0)
          .setDisplaySize(foyer.rect.width, floorGap.height)
          .setDepth(1)
      }
    }

    const baseHeight = house.y + house.height - bottomOfRooms
    if (houseArtReady(this, 'base')) {
      this.add.image(house.x, bottomOfRooms, houseArtKey('base')).setOrigin(0, 0).setDisplaySize(house.width, baseHeight)
    } else {
      this.add.rectangle(house.x, bottomOfRooms, house.width, baseHeight, FLOOR_COLOUR).setOrigin(0, 0)
    }
  }

  /** Floor slab under the side columns. The central stairwell stays open. */
  private paintFloorSlab(
    houseX: number,
    top: number,
    houseWidth: number,
    height: number,
    skipLeft: number | null,
    skipRight: number | null,
  ): void {
    const spans: { x: number; width: number }[] = []
    if (skipLeft === null || skipRight === null || skipRight <= skipLeft) {
      spans.push({ x: houseX, width: houseWidth })
    } else {
      spans.push({ x: houseX, width: Math.max(0, skipLeft - houseX) })
      spans.push({ x: skipRight, width: Math.max(0, houseX + houseWidth - skipRight) })
    }
    for (const span of spans) {
      if (span.width <= 0) {
        continue
      }
      if (houseArtReady(this, 'floor-slab')) {
        this.add
          .image(span.x, top, houseArtKey('floor-slab'))
          .setOrigin(0, 0)
          .setDisplaySize(span.width, height)
          .setDepth(2)
      } else {
        this.add.rectangle(span.x, top, span.width, height, FLOOR_COLOUR).setOrigin(0, 0)
      }
    }
  }

  private drawRoom(room: RoomRecord, rect: PixelRect, doors: { left: boolean; right: boolean }): void {
    const colour = colourToNumber(room.colour)
    const wall = darken(colour, 0.34)
    const alpha = room.locked ? 0.45 : 1
    const backDepth = roomBackDepth(rect.height)
    const sideWidth = roomSideWidth(rect.width)
    const floorDepth = roomFloorDepth(rect.height)
    const doorTop = roomFloorLine(rect) - doorwayAboveFloor(rect.height)

    const nookOpen = this.placement?.rooms.some((placed) => placed.room.id === 'reading-nook' && !placed.room.locked) ?? false
    const artId = drawnRoomArtId(room.id, nookOpen, roomArtReady(this, UPPER_HALL_NOOK_OPEN_ID))
    if (roomArtReady(this, artId)) {
      const picture = this.add.image(rect.x, rect.y, roomArtKey(artId)).setOrigin(0, 0).setDisplaySize(rect.width, rect.height)
      picture.setDepth(1)
      picture.setAlpha(alpha)
    } else {
      this.add.rectangle(rect.x, rect.y, rect.width, rect.height, colour, alpha).setOrigin(0, 0)
      this.add.rectangle(rect.x, rect.y, rect.width, backDepth, wall, alpha).setOrigin(0, 0)
      this.drawSideWall(rect.x, rect.y, sideWidth, rect.height, doorTop, doors.left, wall, alpha)
      this.drawSideWall(rect.x + rect.width - sideWidth, rect.y, sideWidth, rect.height, doorTop, doors.right, wall, alpha)
      this.add.rectangle(rect.x, rect.y + rect.height - floorDepth, rect.width, floorDepth, wall, alpha).setOrigin(0, 0)
    }

    if (room.locked) {
      this.add.rectangle(rect.x, rect.y, rect.width, rect.height, 0x5c5853, 0.4).setOrigin(0, 0)
      this.drawPadlock(rect.x + rect.width / 2, rect.y + rect.height * 0.56, Math.min(rect.width, rect.height) * 0.2)
    }

    const fontSize = Math.round(Math.min(Math.max(rect.height * 0.13, worldClamp(16)), worldClamp(32)))
    this.add
      .text(rect.x + rect.width / 2, rect.y + rect.height * (room.locked ? 0.32 : 0.48), room.locked ? `${room.name}\nLocked` : room.name, {
        fontFamily: LABEL_FONT,
        fontSize: `${fontSize}px`,
        color: LABEL_COLOUR,
        align: 'center',
        wordWrap: { width: Math.max(rect.width - sideWidth * 2 - worldClamp(12), worldClamp(48)) },
      })
      .setOrigin(0.5)
      .setResolution(Math.max(2, Math.min(window.devicePixelRatio || 1, 3)))
  }

  private drawPadlock(x: number, y: number, size: number): void {
    const lock = this.add.graphics()
    const bodyWidth = size * 0.9
    const bodyHeight = size * 0.64
    lock.fillStyle(0x3f3a34, 1)
    lock.fillRoundedRect(x - bodyWidth / 2, y, bodyWidth, bodyHeight, Math.max(worldClamp(4), size * 0.14))
    lock.lineStyle(Math.max(worldClamp(5), size * 0.14), 0x3f3a34, 1)
    lock.beginPath()
    lock.arc(x, y, size * 0.34, Math.PI, 0, false)
    lock.strokePath()
    lock.fillStyle(0xe4d3b8, 1)
    lock.fillCircle(x, y + bodyHeight * 0.42, Math.max(worldClamp(3), size * 0.08))
  }

  private toggleRoomLock(): void {
    this.pinch = null
    this.draggingId = null
    this.flickSamples = []
    this.roomPress = null
    if (this.heldRoomId) {
      this.heldRoomId = null
      this.glide = null
      this.refreshBounds()
      this.drawLockButton()
      this.routeCameras()
      return
    }

    if (!this.placement) {
      return
    }

    const center = screenCenterWorld(this.cameras.main.scrollX, this.cameras.main.scrollY, this.scale.width, this.scale.height)
    const nearest = roomNearestMiddle(this.placement.rooms, center.x, center.y)
    if (!nearest) {
      return
    }

    this.heldRoomId = nearest.room.id
    const frame = frameRoomOnScreen(nearest.rect, this.scale.width, this.scale.height)
    this.glide = {
      fromX: this.cameras.main.scrollX,
      fromY: this.cameras.main.scrollY,
      toX: frame.scrollX,
      toY: frame.scrollY,
      fromZoom: this.cameras.main.zoom || 1,
      toZoom: frame.zoom,
      startedAt: -1,
      durationX: FRAME_GLIDE_MS,
      durationY: FRAME_GLIDE_MS,
    }
    this.drawLockButton()
    this.routeCameras()
  }

  private highlightHeldRoom(pointer: Phaser.Input.Pointer): void {
    const held = this.placement?.rooms.find((placed) => placed.room.id === this.heldRoomId)
    if (!held) {
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const worldX = worldUnderScreen(this.cameras.main.scrollX, pointer.position.x, this.scale.width, zoom)
    const worldY = worldUnderScreen(this.cameras.main.scrollY, pointer.position.y, this.scale.height, zoom)
    if (!pointInRect(worldX, worldY, held.rect)) {
      return
    }

    this.tapHighlight?.destroy()
    this.tapHighlight = this.add
      .rectangle(held.rect.x, held.rect.y, held.rect.width, held.rect.height, 0xfff4d2, 1)
      .setOrigin(0, 0)
      .setAlpha(0.45)
    this.highlightStartedAt = -1
    this.uiCamera?.ignore(this.tapHighlight)
  }

  private pointOnLockButton(pointer: Phaser.Input.Pointer): boolean {
    return pointInRect(pointer.position.x, pointer.position.y, lockButtonRect(this.scale.width, this.scale.height))
  }

  private drawLockButton(): void {
    this.lockButton?.destroy()
    const rect = lockButtonRect(this.scale.width, this.scale.height)
    const button = this.add.graphics()
    button.fillStyle(0xf7f1e6, 1)
    button.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 18)
    button.lineStyle(4, 0x3f3a34, 1)
    button.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 18)
    paintPadlock(button, rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width * 0.5, this.heldRoomId !== null)
    this.lockButton = button
  }

  private drawSideWall(
    x: number,
    y: number,
    width: number,
    roomHeight: number,
    doorTop: number,
    open: boolean,
    colour: number,
    alpha: number,
  ): void {
    const height = open ? Math.max(0, doorTop - y) : roomHeight
    if (width <= 0 || height <= 0) {
      return
    }
    this.add.rectangle(x, y, width, height, colour, alpha).setOrigin(0, 0)
  }

  private standDoll(placement: HousePlacement, fresh: { roomId: string; feetX: number; feetY: number; floorY: number; height: number; roomHeight: number }) {
    const homeFor = (roomId: string) => placement.rooms.find((placed) => placed.room.id === roomId)
    if (this.dollHeightOfRoom <= 0) {
      this.dollHeightOfRoom = fresh.roomHeight > 0 ? fresh.height / fresh.roomHeight : fresh.height
    }
    if (!this.dollPlace) {
      const home = homeFor(fresh.roomId)
      this.dollPlace = {
        roomId: fresh.roomId,
        along: home && home.rect.width > 0 ? (fresh.feetX - home.rect.x) / home.rect.width : 0.5,
        facing: 1,
      }
    }

    const home = homeFor(this.dollPlace.roomId) ?? homeFor(fresh.roomId)
    if (!home) {
      return fresh
    }

    const feetX = home.rect.x + this.dollPlace.along * home.rect.width
    const feetY = roomFloorLine(home.rect)
    return {
      roomId: home.room.id,
      feetX,
      feetY,
      floorY: feetY,
      height: Math.round(home.rect.height * this.dollHeightOfRoom),
      roomHeight: home.rect.height,
    }
  }

  private updateWalk(delta: number): void {
    if (!this.walkPlan) {
      return
    }

    this.walkPlan.elapsedMs += Math.max(0, delta)
    const sample = sampleWalk(this.walkPlan.points, this.walkPlan.elapsedMs, this.walkPlan.speed, this.walkPlan.facing)
    if (!sample.walking) {
      this.walkPlan = null
      if (this.seatTarget) {
        this.finishSit(sample)
        return
      }
    }
    this.applySample(sample)
  }

  private tryWalk(pointer: Phaser.Input.Pointer): void {
    if (!this.placement || !this.dollPlace || !this.playerDoll) {
      return
    }

    const zoom = this.cameras.main.zoom || 1
    const worldX = worldUnderScreen(this.cameras.main.scrollX, pointer.position.x, this.scale.width, zoom)
    const worldY = worldUnderScreen(this.cameras.main.scrollY, pointer.position.y, this.scale.height, zoom)
    const feet = this.sampleFeet()
    const home = this.placement.rooms.find((placed) => placed.room.id === feet.roomId)
    if (!home) {
      return
    }

    const spot = floorSpotAt(this.placement.rooms, worldX, worldY)
    if (!spot) {
      return
    }
    this.beginWalk(spot, null)
  }

  private beginWalk(spot: WalkPoint, sitOn: string | null): void {
    if (!this.placement || !this.dollPlace) {
      return
    }

    if (this.seatedOn) {
      this.dropToFloor()
      this.seatedOn = null
      this.seatHome = null
    }
    this.seatTarget = sitOn

    const from = this.sampleFeet()
    const under = this.placement.rooms.find(
      (placed) => from.x >= placed.rect.x && from.x <= placed.rect.x + placed.rect.width && !placed.room.locked,
    )
    const named = this.placement.rooms.find((placed) => placed.room.id === from.roomId)
    const width = (under ?? named)?.rect.width ?? 0
    const points = walkPath(from, spot, this.placement.rooms, this.stairs)
    const speed = walkSpeed(width)
    const turned = sampleWalk(points, 0, speed, this.dollPlace.facing)
    if (!turned.walking) {
      this.walkPlan = null
      if (this.seatTarget) {
        this.finishSit(turned)
        return
      }
      this.applySample({ ...turned, walking: false })
      return
    }

    this.walkPlan = { points, speed, elapsedMs: 0, facing: this.dollPlace.facing }
    this.applySample(turned)
  }

  private sampleFeet(): WalkPoint {
    const place = this.dollPlace
    const placement = this.placement
    if (!place || !placement) {
      return { x: 0, y: 0, roomId: '' }
    }
    if (this.walkPlan) {
      const sample = sampleWalk(this.walkPlan.points, this.walkPlan.elapsedMs, this.walkPlan.speed, this.walkPlan.facing)
      return { x: sample.x, y: sample.y, roomId: sample.roomId }
    }

    const room = placement.rooms.find((placed) => placed.room.id === place.roomId)
    if (!room) {
      return { x: 0, y: 0, roomId: place.roomId }
    }
    return {
      x: room.rect.x + place.along * room.rect.width,
      y: roomFloorLine(room.rect),
      roomId: room.room.id,
    }
  }

  private applySample(sample: WalkSample): void {
    const place = this.dollPlace
    const placement = this.placement
    const doll = this.playerDoll
    if (!placement || !place || !doll) {
      return
    }

    const room =
      placement.rooms.find((placed) => placed.room.id === sample.roomId) ??
      placement.rooms.find((placed) => placed.room.id === place.roomId)
    if (!room || !(room.rect.width > 0)) {
      return
    }

    this.dollPlace = {
      roomId: room.room.id,
      along: (sample.x - room.rect.x) / room.rect.width,
      facing: sample.facing,
    }
    const pose: DollPose = {
      feetX: sample.x,
      feetY: sample.y,
      floorY: roomFloorLine(room.rect),
      roomId: room.room.id,
      height: Math.round(room.rect.height * this.dollHeightOfRoom),
      roomHeight: room.rect.height,
      facing: sample.facing,
      walking: sample.walking,
      sitting: false,
    }
    doll.setPose(pose)
    if (!sample.walking) {
      this.remember()
    }
  }

  /** Feet back on the floor under the seat, standing, before a new walk. */
  private dropToFloor(): void {
    const feet = this.sampleFeet()
    this.applySample({
      x: feet.x,
      y: feet.y,
      roomId: feet.roomId,
      facing: this.dollPlace?.facing ?? SIT_FACING,
      walking: false,
    })
  }

  /** She has reached the piece. Sit on it if it is still there. */
  private finishSit(sample: WalkSample): void {
    const id = this.seatTarget
    this.seatTarget = null
    const piece = id ? this.standing.find((item) => item.id === id) : undefined
    const home = piece ? this.floorSeat(piece) : null
    const approach = home ? approachOn(home) : null
    const arrived = approach !== null && Math.hypot(sample.x - approach.x, sample.y - approach.y) < 2
    if (!piece || !home || !canSit(piece.itemId) || !arrived) {
      this.applySample({ ...sample, walking: false })
      return
    }
    this.seatedOn = piece.id
    this.seatHome = home
    this.applySit(home, true)
  }

  /** Keep her on the piece, including while it is carried. A missing piece stands her beside it. */
  private syncSeat(): void {
    if (this.walkPlan || !this.seatedOn || !this.playerDoll) {
      return
    }
    const piece = this.standing.find((item) => item.id === this.seatedOn)
    const home = piece ? this.floorSeat(piece) : null
    if (!piece || !home) {
      const gone = this.seatHome
      this.seatedOn = null
      this.seatHome = null
      if (gone) {
        this.standUpBeside(gone)
      }
      return
    }
    this.seatHome = home
    this.applySit(this.drawnSeat(piece, home), false)
  }

  private floorSeat(piece: StandingPiece): (SeatPiece & { roomId: string }) | null {
    const placement = this.placement
    if (!placement) {
      return null
    }
    const rect = this.pieceRect(piece, placement)
    if (!rect) {
      return null
    }
    return {
      left: rect.left,
      width: rect.width,
      height: rect.height,
      floorY: rect.floorY,
      roomId: piece.roomId,
    }
  }

  /** The block as drawn. A carried piece is lifted, and she stays on that block. */
  private drawnSeat(piece: StandingPiece, home: SeatPiece & { roomId: string }): SeatPiece & { roomId: string } {
    const carry = this.carry
    if (!carry || carry.pieceId !== piece.id) {
      return home
    }
    return {
      left: carry.frame.left,
      width: carry.width,
      height: carry.height,
      floorY: carry.frame.top + carry.height,
      roomId: home.roomId,
    }
  }

  private applySit(box: SeatPiece & { roomId: string }, save: boolean): void {
    const placement = this.placement
    const doll = this.playerDoll
    if (!placement || !doll) {
      return
    }
    const room = placement.rooms.find((placed) => placed.room.id === box.roomId)
    if (!room || !(room.rect.width > 0)) {
      return
    }
    const seat = seatOn(box)
    this.dollPlace = {
      roomId: room.room.id,
      along: (seat.x - room.rect.x) / room.rect.width,
      facing: SIT_FACING,
    }
    doll.setPose({
      feetX: seat.x,
      feetY: seat.y,
      floorY: roomFloorLine(room.rect),
      roomId: room.room.id,
      height: Math.round(room.rect.height * this.dollHeightOfRoom),
      roomHeight: room.rect.height,
      facing: SIT_FACING,
      walking: false,
      sitting: true,
    })
    if (save) {
      this.remember()
    }
  }

  /** On the room floor beside the piece. Y is the floor, so she does not float. */
  private standUpBeside(box: SeatPiece & { roomId: string }): void {
    const placement = this.placement
    if (!placement || !this.playerDoll) {
      return
    }
    const room = placement.rooms.find((placed) => placed.room.id === box.roomId)
    if (!room || !(room.rect.width > 0)) {
      this.dropToFloor()
      return
    }
    const floorY = roomFloorLine(room.rect)
    const side = roomSideWidth(room.rect.width)
    const hem = figureLayout(Math.max(0, Math.round(room.rect.height * this.dollHeightOfRoom))).dress.hemWidth
    const beside = standBeside(
      { left: box.left, width: box.width, height: box.height, floorY },
      { left: room.rect.x + side, right: room.rect.x + room.rect.width - side },
      hem / 2,
    )
    this.applySample({
      x: beside.x,
      y: beside.y,
      roomId: room.room.id,
      facing: SIT_FACING,
      walking: false,
    })
  }

  private drawStair(stair: Stairway): void {
    const { column } = stair
    if (houseArtReady(this, 'stairs')) {
      this.add
        .image(column.x, column.y - STAIR_RAIL_OVERHANG, houseArtKey('stairs'))
        .setOrigin(0, 0)
        .setDisplaySize(column.width, column.height + STAIR_RAIL_OVERHANG)
        .setDepth(6)
      if (houseArtReady(this, 'stairs-runner')) {
        this.runnerSprite = this.add
          .image(column.x, column.y - STAIR_RAIL_OVERHANG, houseArtKey('stairs-runner'))
          .setOrigin(0, 0)
          .setDisplaySize(column.width, column.height + STAIR_RAIL_OVERHANG)
          .setTint(colourToNumber(this.runnerColour))
          .setDepth(6.1)
      }
      return
    }

    const rail = Math.max(worldClamp(3), column.width * 0.08)
    const shaft = this.add.graphics()
    shaft.setDepth(1)
    shaft.fillStyle(STAIR_SHAFT, 1)
    shaft.fillRect(column.x, column.y, column.width, column.height)
    shaft.lineStyle(rail, FRAME_COLOUR, 1)
    shaft.beginPath()
    shaft.moveTo(column.x + rail / 2, column.y)
    shaft.lineTo(column.x + rail / 2, column.y + column.height)
    shaft.moveTo(column.x + column.width - rail / 2, column.y)
    shaft.lineTo(column.x + column.width - rail / 2, column.y + column.height)
    shaft.strokePath()

    const steps = this.add.graphics()
    steps.setDepth(2)
    steps.fillStyle(STAIR_TREAD, 1)
    const slab = Math.max(worldClamp(4), (STAIR_RISE_PX * 0.42))
    const lowerY = column.y + column.height
    for (let flight = 0; flight < STAIR_FLIGHTS; flight += 1) {
      for (let step = 1; step <= STAIR_RISERS_PER_FLIGHT; step += 1) {
        const y = lowerY - (flight * STAIR_RISERS_PER_FLIGHT + step) * STAIR_RISE_PX
        steps.fillRect(column.x + rail, y, Math.max(0, column.width - rail * 2), slab)
      }
    }
  }

  /** Read-only room rectangles for the dev stage hook. Gameplay does not call this. */
  readRooms(): { id: string; level: string; locked: boolean; x: number; y: number; width: number; height: number }[] {
    return (this.placement?.rooms ?? []).map((placed) => ({
      id: placed.room.id,
      level: placed.room.level,
      locked: placed.room.locked,
      x: placed.rect.x,
      y: placed.rect.y,
      width: placed.rect.width,
      height: placed.rect.height,
    }))
  }

  /** Read-only stair shafts for the dev stage hook. Gameplay does not call this. */
  readStairs(): {
    id: string
    lowerId: string
    upperId: string
    x: number
    y: number
    width: number
    height: number
    climb: { x: number; y: number }[]
  }[] {
    return this.stairs.map((stair) => ({
      id: stair.id,
      lowerId: stair.lowerId,
      upperId: stair.upperId,
      x: stair.column.x,
      y: stair.column.y,
      width: stair.column.width,
      height: stair.column.height,
      climb: stair.climb.map((point) => ({ x: point.x, y: point.y })),
    }))
  }

  /** Read-only runner layer for the dev stage hook. Gameplay does not call this. */
  readRunner(): { colour: string; art: string; defaultColour: string } {
    return {
      colour: this.runnerColour,
      art: this.stairLook.runnerArt,
      defaultColour: this.stairLook.runnerColour,
    }
  }

  /** Swap the runner tint. Used by the stage hook so a test can change the colour. */
  setRunnerColour(colour: string): void {
    if (!/^#[0-9a-fA-F]{6}$/.test(colour)) {
      return
    }
    this.runnerColour = colour.toLowerCase()
    this.runnerSprite?.setTint(colourToNumber(this.runnerColour))
  }

  /** Read-only doll snapshot for the dev stage hook. Gameplay does not call this. */
  readDoll(): DollSnapshot | null {
    return this.playerDoll?.read() ?? null
  }

  /** Read-only visit clock for the dev stage hook. Gameplay does not call this. */
  readVisitClock(): {
    elapsedMs: number
    phase: 'first' | 'after-leave'
    waitStartedMs: number
    presentId: string | null
    nextArrivesAtMs: number | null
  } {
    const clock = this.visitClock
    const wait = clock.phase === 'first' ? VISIT_RULES.firstArrivalMs : VISIT_RULES.afterLeaveMs
    return {
      elapsedMs: clock.elapsedMs,
      phase: clock.phase,
      waitStartedMs: clock.waitStartedMs,
      presentId: clock.present?.id ?? null,
      nextArrivesAtMs: clock.present ? null : clock.waitStartedMs + wait,
    }
  }

  /** Read-only visitor snapshot for the dev stage hook. Gameplay does not call this. */
  readVisitor(): VisitorReadout | null {
    const present = this.visitClock.present
    const door = this.frontDoor
    const doll = this.visitorDoll?.read()
    if (!present || !door || !doll || !this.visitorName) {
      return null
    }
    const activity = this.visitorActivity
    return {
      id: present.id,
      name: this.visitorName.text,
      feetX: doll.feetX,
      feetY: doll.feetY,
      colours: doll.colours,
      doorbell: this.doorbell !== null,
      door: { ...door.slab },
      bell: { ...door.bell },
      phase: activity?.phase ?? 'door',
      using: activity?.using ?? false,
      looking: activity?.looking ?? false,
      targetId: activity?.targetId ?? null,
      usedIds: activity ? [...activity.usedIds] : [],
      roomId: doll.roomId,
      crossedStairs: activity?.crossedStairs ?? false,
      onStairs: feetOnStairs({ x: doll.feetX, y: doll.feetY, roomId: doll.roomId }, this.stairs),
      walkEndsAtMs: activity?.phase === 'walking' || activity?.phase === 'leaving' ? activity.walkEndsAtMs : null,
      sway: doll.sway,
      speechMs: VISIT_RULES.speech.speechMs,
      fadeMs: VISIT_RULES.fadeMs,
      lookAroundMs: VISIT_RULES.lookAroundMs,
      useMs: VISIT_RULES.useMs,
      alpha: activity ? 1 - activity.fade : 1,
      bubble: this.visitorBubble
        ? {
            text: this.visitorBubble.text,
            mood: this.visitorBubble.mood,
            fontPx: this.visitorBubble.fontPx,
            facePx: this.visitorBubble.facePx,
            x: this.visitorBubble.root.x,
            y: this.visitorBubble.root.y,
          }
        : null,
    }
  }

  /**
   * Put one visitor at the door as if she just arrived, and hold the visit clock.
   * The dev stage hook uses this so a check can meet a later guest without waiting
   * for anyone to leave. Gameplay does not call this.
   */
  presentVisitor(id: string): void {
    const index = VISIT_RULES.visitors.findIndex((visitor) => visitor.id === id)
    const visitor = index >= 0 ? VISIT_RULES.visitors[index] : undefined
    if (!visitor || !this.placement || !this.dollLook) {
      return
    }
    const elapsed = this.visitElapsed(this.time.now)
    this.visitFollowsRealTime = false
    this.visitOffsetMs = elapsed
    this.visitClock = {
      elapsedMs: elapsed,
      nextIndex: (index + 1) % VISIT_RULES.visitors.length,
      present: { id: visitor.id, arrivedAtMs: elapsed },
      waitStartedMs: elapsed,
      phase: this.visitClock.phase,
    }
    this.clearVisitorViews()
    this.paintVisitor(visitor)
    this.syncVisitorBody(elapsed)
    this.syncDoorbell(elapsed)
  }

  /**
   * Put the visitor clock at an exact elapsed time and hold it there.
   * The dev stage hook uses this so a check does not race the wall clock.
   * Gameplay does not call this.
   */
  setVisitElapsed(ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
      return
    }
    this.visitFollowsRealTime = false
    if (ms < this.visitClock.elapsedMs) {
      this.visitClock = startVisits()
      this.clearVisitorViews()
    }
    this.visitOffsetMs = ms
    this.syncVisits(this.time.now)
  }

  /** Read-only layer points for the dev stage hook. Gameplay does not call this. */
  readLayers(): LayerPoint[] {
    return this.playerDoll?.readLayers() ?? []
  }

  /** Illustrated visitor layers, back to front. The dev stage hook uses this. Gameplay does not call this. */
  readVisitorArtOrder(): string[] {
    return this.visitorDoll?.readArtOrder() ?? []
  }

  /** Room labels currently drawn. The dev stage hook uses this to confirm no meters. */
  readLabels(): string[] {
    const labels: string[] = []
    this.children.each((child) => {
      if (child instanceof Phaser.GameObjects.Text) {
        labels.push(child.text)
      }
    })
    return labels
  }

  /**
   * Spend fame on the Reading Nook.
   * The bar shows the new total, the locked slot opens with a small sparkle,
   * and the view glides over to it. A second buy does nothing.
   */
  buyRoom(upgradeId: string): boolean {
    if (!this.placement?.rooms.some((placed) => placed.room.id === upgradeId)) {
      return false
    }
    const result = purchaseUpgrade(this.wallet.fame, this.ownedRoomIds, upgradeId, fameConfig.readingNookCost)
    if (!result.bought) {
      return false
    }
    this.wallet = { fame: result.fame }
    this.ownedRoomIds = result.ownedIds
    this.fameCount = null
    this.publishWallet()
    this.publishFame()
    this.publishOwned()
    this.remember()
    this.heldRoomId = null
    this.glide = null
    this.rememberFocus()
    this.drawHouse()
    this.revealRoom(upgradeId)
    return true
  }

  /** The fame pill calls this when a dev hold adds fame. The number shows at once. */
  grantFame(amount: number): void {
    this.wallet = addFame(this.wallet, amount)
    this.fameCount = null
    this.publishWallet()
    this.publishFame()
    this.remember()
  }

  /** The dev fame editor calls this to replace the wallet total. The bar shows it at once. */
  setWalletFame(amount: number): void {
    this.wallet = setFame(this.wallet, amount)
    this.fameCount = null
    this.publishWallet()
    this.publishFame()
    this.remember()
  }

  /** Shows the wallet total in the fame pill. During a count-up this is the rising number. */
  setFameView(view: (fame: number) => void): void {
    this.fameView = view
    this.publishFame()
  }

  /** Shows the number held in the wallet, including while the bar is still counting. */
  setWalletView(view: (fame: number) => void): void {
    this.walletView = view
    this.publishWallet()
  }

  /** Tells the shop which rooms are already bought. */
  setOwnedView(view: (ids: readonly string[]) => void): void {
    this.ownedView = view
    this.publishOwned()
  }

  private publishFame(): void {
    this.fameView?.(this.shownFame(this.time.now))
  }

  private publishWallet(): void {
    this.walletView?.(this.wallet.fame)
  }

  private publishOwned(): void {
    this.ownedView?.(this.ownedRoomIds)
  }

  private revealRoom(roomId: string): void {
    const placed = this.placement?.rooms.find((room) => room.room.id === roomId)
    if (!placed || !this.boundsX || !this.boundsY) {
      return
    }
    const frame = frameRoomOnScreen(placed.rect, this.scale.width, this.scale.height)
    this.glide = {
      fromX: this.cameras.main.scrollX,
      fromY: this.cameras.main.scrollY,
      toX: frame.scrollX,
      toY: frame.scrollY,
      fromZoom: this.cameras.main.zoom || 1,
      toZoom: frame.zoom,
      startedAt: -1,
      durationX: REVEAL_GLIDE_MS,
      durationY: REVEAL_GLIDE_MS,
    }
    this.paintSparkle(placed.rect)
  }

  private paintSparkle(rect: PixelRect): void {
    this.sparkle?.graphics.destroy()
    const graphics = this.add.graphics()
    graphics.setDepth(6)
    graphics.fillStyle(0xfff6d8, 1)
    for (const mark of sparkleMarks(rect)) {
      paintSparkleStar(graphics, mark.x, mark.y, mark.size)
    }
    this.sparkle = { graphics, startedAt: -1 }
    this.sparkleShown = true
    this.routeCameras()
  }

  private updateSparkle(time: number): void {
    const sparkle = this.sparkle
    if (!sparkle?.graphics.active) {
      this.sparkle = null
      return
    }
    if (sparkle.startedAt < 0) {
      sparkle.startedAt = time
    }
    const alpha = sparkleAlpha(time - sparkle.startedAt)
    sparkle.graphics.setAlpha(alpha)
    if (alpha <= 0) {
      sparkle.graphics.destroy()
      this.sparkle = null
    }
  }

  /** Read-only sparkle flag for the dev stage hook. Gameplay does not call this. */
  readSparkle(): { showing: boolean; shown: boolean } {
    return { showing: this.sparkle?.graphics.active === true, shown: this.sparkleShown }
  }

  /** The number the child can read, mid count-up when a visit just paid. */
  private shownFame(now: number): number {
    if (!this.fameCount) {
      return this.wallet.fame
    }
    return displayedFame(this.fameCount.from, this.fameCount.to, now - this.fameCount.startedAt, COUNT_UP_MS)
  }

  private stepFameReward(now: number): void {
    this.fameFloat.step(now)
    if (!this.fameCount) {
      return
    }
    this.publishFame()
    if (now - this.fameCount.startedAt >= COUNT_UP_MS) {
      this.fameCount = null
      this.publishFame()
    }
  }

  /**
   * Fame pays when she has left.
   * Liked pieces pay the happy amount. A visit that used none pays the quiet amount.
   * The gold star rises from her, and the bar counts the new total over about one second.
   */
  private payLeavingVisit(): void {
    const activity = this.visitorActivity
    const doll = this.visitorDoll?.read()
    if (!activity || !doll) {
      return
    }
    const gain = leavingVisitFame(activity.usedIds.length, fameConfig.likedPieceFame, fameConfig.quietVisitFame)
    if (gain <= 0) {
      return
    }
    const now = this.time.now
    const shown = this.shownFame(now)
    this.wallet = addFame(this.wallet, gain)
    this.fameCount = { from: shown, to: this.wallet.fame, startedAt: now }
    this.publishWallet()
    this.publishFame()
    this.remember()
    const origin = this.project(doll.feetX, doll.feetY - doll.height * 0.55)
    const bar = document.getElementById('fame-readout')?.getBoundingClientRect()
    if (!origin || !bar || !(bar.width > 0) || !(bar.height > 0)) {
      return
    }
    this.fameFloat.start(
      fameStarLabel(gain),
      origin,
      { x: bar.left + bar.width / 2, y: bar.top + bar.height / 2 },
      now,
    )
  }

  /** Read-only wallet total for the dev stage hook. Gameplay does not call this. */
  readWallet(): number {
    return this.wallet.fame
  }

  /** Read-only fame display for the dev stage hook. Gameplay does not call this. */
  readFame(): { fame: number; x: number; y: number; width: number; height: number } | null {
    const node = document.getElementById('fame-readout')
    if (!node || !this.placement) {
      return null
    }
    const box = node.getBoundingClientRect()
    return { fame: this.shownFame(this.time.now), x: box.x, y: box.y, width: box.width, height: box.height }
  }

  /** The tray calls this after a piece is tapped. The next floor tap may place it. */
  armPiece(itemId: string): void {
    this.armedItemId = itemId
    this.placeOnRelease = false
    this.selectedId = null
    this.syncPutAway()
    this.armWatcher?.(itemId)
  }

  /** Close, or tapping that same piece again, drops the waiting piece. */
  clearPiece(): void {
    if (this.armedItemId === null) {
      return
    }
    this.armedItemId = null
    this.placeOnRelease = false
    this.armWatcher?.(null)
  }

  /** Lets the tray clear its mark when a piece lands. */
  watchPiece(listener: (itemId: string | null) => void): void {
    this.armWatcher = listener
  }

  /** The colour row calls this. The piece's fill changes at once and is written into the save. */
  tintSelected(colour: string): void {
    const piece = this.standing.find((standing) => standing.id === this.selectedId)
    const item = piece ? this.items().get(piece.itemId) : undefined
    if (!piece || !item) {
      return
    }
    const next = applyTint(piece.tint ?? item.colour, colour, this.tints())
    if (next === (piece.tint ?? item.colour)) {
      return
    }
    piece.tint = next
    if (this.carry?.pieceId === piece.id) {
      this.carry.colour = next
      this.syncCarryGraphics()
    }
    this.paintAllStanding()
    this.syncPutAway()
    this.remember()
  }

  /** The put-away pop-up calls this. The piece leaves the room and can be placed again. */
  putSelectedAway(): void {
    const id = this.selectedId
    if (!id) {
      return
    }
    const piece = this.standing.find((item) => item.id === id)
    const home = piece ? this.floorSeat(piece) : null
    const wasSeated = this.seatedOn === id
    if (this.seatTarget === id) {
      this.seatTarget = null
    }
    this.standing = withoutStanding(this.standing, id)
    this.selectedId = null
    if (wasSeated) {
      this.seatedOn = null
      this.seatHome = null
      if (home) {
        this.standUpBeside(home)
      } else {
        this.dropToFloor()
      }
    }
    this.paintAllStanding()
    this.syncPutAway()
    this.routeCameras()
    this.remember()
  }

  /** The pop-up calls this for a chair, sofa or bed. She walks there and sits. */
  sitSelected(): void {
    const piece = this.standing.find((item) => item.id === this.selectedId)
    if (!piece || !canSit(piece.itemId)) {
      return
    }
    const home = this.floorSeat(piece)
    if (!home) {
      return
    }
    const spot = approachOn(home)
    this.selectedId = null
    this.syncPutAway()
    this.beginWalk({ x: spot.x, y: spot.y, roomId: piece.roomId }, piece.id)
  }

  /** The page installs the ring and the Put away pop-up. */
  attachPutAway(view: PutAwayView): void {
    this.putAwayView = view
    this.syncPutAway()
  }

  /**
   * A tap on the house, after a press that did not drag.
   * Placing wins while a tray piece is waiting. Otherwise a tap on a standing
   * piece selects it, and a tap on empty space clears that selection.
   */
  private onHouseTap(pointer: Phaser.Input.Pointer, roomIsHeld: boolean): void {
    if (this.tryPlaceTap(pointer)) {
      return
    }
    if (this.trySelectPiece(pointer)) {
      return
    }
    if (roomIsHeld) {
      this.highlightHeldRoom(pointer)
    }
    this.tryWalk(pointer)
  }

  /**
   * A tap while a piece is waiting places it on a free floor spot.
   * A bad spot places nothing and leaves the piece waiting. The doll does not walk.
   * Returns false when no piece is waiting.
   */
  private tryPlaceTap(pointer: Phaser.Input.Pointer): boolean {
    const itemId = this.armedItemId
    if (!itemId || this.pointerHitsHud(pointer)) {
      return false
    }
    // The press that chose the piece can still release over the floor once the
    // tray has closed. That release must not place it.
    if (!this.placeOnRelease) {
      return true
    }
    const box = this.game.canvas.getBoundingClientRect()
    const clientX = box.left + (pointer.position.x / Math.max(this.scale.width, 1)) * box.width
    const clientY = box.top + (pointer.position.y / Math.max(this.scale.height, 1)) * box.height
    if (this.dropPlacement(itemId, clientX, clientY, false)) {
      this.armedItemId = null
      this.placeOnRelease = false
      this.armWatcher?.(null)
    }
    return true
  }

  private pointerHitsHud(pointer: Phaser.Input.Pointer): boolean {
    const target = pointer.event?.target
    if (!(target instanceof Element)) {
      return false
    }
    return (
      target.closest(
        '#radial-menu, #radial-scrim, #fame-readout, #furniture-tray, #furniture-popup, #shop-panel, #house-menu, #turn-cover, #doll-maker, #tap-to-play',
      ) !== null
    )
  }

  /**
   * Select a standing piece, or clear the selection on empty floor.
   * Returns true when the tap was used, so the doll does not also walk.
   */
  private trySelectPiece(pointer: Phaser.Input.Pointer): boolean {
    if (this.pointerHitsPutAway(pointer)) {
      return true
    }
    if (this.pointerHitsHud(pointer)) {
      return false
    }
    const hit = this.pieceAt(pointer)
    if (hit) {
      this.selectedId = hit
      this.syncPutAway()
      return true
    }
    if (this.selectedId) {
      this.selectedId = null
      this.syncPutAway()
      return true
    }
    return false
  }

  private pointerHitsPutAway(pointer: Phaser.Input.Pointer): boolean {
    const target = pointer.event?.target
    return target instanceof Element && target.closest('#furniture-popup') !== null
  }

  private pieceAt(pointer: Phaser.Input.Pointer): string | null {
    const placement = this.placement
    if (!placement) {
      return null
    }
    const zoom = this.cameras.main.zoom || 1
    const world = {
      x: worldUnderScreen(this.cameras.main.scrollX, pointer.position.x, this.scale.width, zoom),
      y: worldUnderScreen(this.cameras.main.scrollY, pointer.position.y, this.scale.height, zoom),
    }
    const boxes: (AxisBox & { id: string })[] = []
    for (const piece of this.standing) {
      const rect = this.pieceRect(piece, placement)
      if (!rect) {
        continue
      }
      boxes.push({ id: piece.id, left: rect.left, top: rect.top, width: rect.width, height: rect.height })
    }
    return pieceUnderPoint(boxes, world.x, world.y, this.cameras.main.zoom || 1)
  }

  private syncPutAway(): void {
    const view = this.putAwayView
    if (!view) {
      return
    }
    const placement = this.placement
    const selected = this.standing.find((piece) => piece.id === this.selectedId)
    if (!placement || !selected) {
      if (this.selectedId) {
        this.selectedId = null
      }
      view.sync(null, null, null, false)
      return
    }
    const rect = this.pieceRect(selected, placement)
    view.sync(
      rect ? this.worldBoxToScreen(rect) : null,
      selected.id,
      rect?.colour ?? null,
      canSit(selected.itemId),
    )
  }

  private worldBoxToScreen(rect: { left: number; top: number; width: number; height: number }): AxisBox | null {
    const topLeft = this.project(rect.left, rect.top)
    const bottomRight = this.project(rect.left + rect.width, rect.top + rect.height)
    if (!topLeft || !bottomRight) {
      return null
    }
    return {
      left: Math.min(topLeft.x, bottomRight.x),
      top: Math.min(topLeft.y, bottomRight.y),
      width: Math.abs(bottomRight.x - topLeft.x),
      height: Math.abs(bottomRight.y - topLeft.y),
    }
  }

  /** Stand the piece on the floor when the spot fits. Another copy can follow. The save records it. */
  dropPlacement(itemId: string, clientX: number, clientY: number, blocked: boolean): boolean {
    const measured = this.measurePiece(itemId, clientX, clientY, blocked)
    if (!measured || !measured.spot.fits || !measured.spot.roomId || !measured.room) {
      return false
    }

    this.standing.push({
      id: `standing-${this.nextStanding}`,
      itemId,
      roomId: measured.spot.roomId,
      leftUnits: (measured.spot.left - measured.room.rect.x) / PIXELS_PER_UNIT,
    })
    this.nextStanding += 1
    this.paintAllStanding()
    this.routeCameras()
    this.remember()
    return true
  }

  /** World position under a client pixel. The dev stage hook uses this. */
  project(worldX: number, worldY: number): { x: number; y: number } | null {
    const canvas = this.game.canvas
    const box = canvas.getBoundingClientRect()
    if (!(box.width > 0) || !(box.height > 0) || !this.placement) {
      return null
    }
    const zoom = this.cameras.main.zoom || 1
    const screenX = (worldX - this.cameras.main.scrollX - this.scale.width / 2) * zoom + this.scale.width / 2
    const screenY = (worldY - this.cameras.main.scrollY - this.scale.height / 2) * zoom + this.scale.height / 2
    return {
      x: box.left + (screenX / this.scale.width) * box.width,
      y: box.top + (screenY / this.scale.height) * box.height,
    }
  }

  /** Read-only placed pieces for the dev stage hook. Gameplay does not call this. */
  readPieces(): StandingReadout[] {
    const placement = this.placement
    if (!placement) {
      return []
    }
    const readouts: StandingReadout[] = []
    for (const piece of this.standing) {
      const painted = this.pieceRect(piece, placement)
      if (!painted) {
        continue
      }
      readouts.push({
        id: piece.id,
        itemId: piece.itemId,
        roomId: piece.roomId,
        x: painted.left,
        y: painted.top,
        width: painted.width,
        height: painted.height,
        floorY: painted.floorY,
        colour: painted.colour,
      })
    }
    return readouts
  }

  /** Read-only carry pose for the dev stage hook. Gameplay does not call this. */
  readCarry(): CarryReadout | null {
    const carry = this.carry
    if (!carry) {
      return null
    }
    return {
      pieceId: carry.pieceId,
      phase: carry.phase,
      x: carry.frame.left,
      y: carry.frame.top,
      width: carry.width,
      height: carry.height,
      lift: carry.frame.lift,
      shadow: carry.frame.shadowAlpha > 0.02 && this.carryShadow !== null,
    }
  }

  private measurePiece(
    itemId: string,
    clientX: number,
    clientY: number,
    blocked: boolean,
    ignoreId?: string,
  ): { spot: PlacementSpot; screenWidth: number; screenHeight: number; room: HousePlacement['rooms'][number] | null } | null {
    const world = this.clientToWorld(clientX, clientY)
    return this.measureWorld(itemId, world?.x ?? Number.NaN, world?.y ?? Number.NaN, blocked || !world, ignoreId)
  }

  private measureWorld(
    itemId: string,
    worldX: number,
    worldY: number,
    blocked: boolean,
    ignoreId?: string,
  ): { spot: PlacementSpot; screenWidth: number; screenHeight: number; room: HousePlacement['rooms'][number] | null } | null {
    const placement = this.placement
    const item = this.items().get(itemId)
    if (!placement || !item) {
      return null
    }

    const zoom = this.cameras.main.zoom || 1
    const canvas = furniturePixelSize(item.size.width, item.size.height)
    const worldWidth = canvas.width
    const worldHeight = canvas.height
    const screenWidth = Math.max(1, worldWidth * zoom)
    const screenHeight = Math.max(1, worldHeight * zoom)
    const known = Number.isFinite(worldX) && Number.isFinite(worldY)
    if (!known || blocked) {
      return {
        spot: { fits: false, roomId: null, left: known ? worldX - worldWidth / 2 : 0, floorY: known ? worldY : 0 },
        screenWidth,
        screenHeight,
        room: null,
      }
    }

    const spot = placementSpot(
      floorRooms(placement),
      this.occupiedSpans(placement, ignoreId),
      worldWidth,
      worldX,
      worldY,
    )
    const room = placement.rooms.find((placed) => placed.room.id === spot.roomId) ?? null
    return { spot, screenWidth, screenHeight, room }
  }

  /**
   * Where a snapped piece would stand. The width is the block the child is
   * holding, and the neighbours are the blocks on screen, so the little gap
   * survives the drop onto the floor.
   */
  private measureSnapDrop(
    left: number,
    top: number,
    width: number,
    height: number,
  ): { spot: PlacementSpot; screenWidth: number; screenHeight: number; room: HousePlacement['rooms'][number] | null } | null {
    const placement = this.placement
    if (!placement || !(width > 0) || !(height > 0)) {
      return null
    }
    const spot = placementSpot(
      floorRooms(placement),
      this.paintedSpans(),
      width,
      left + width / 2,
      top + height,
    )
    const room = placement.rooms.find((placed) => placed.room.id === spot.roomId) ?? null
    const zoom = this.cameras.main.zoom || 1
    return {
      spot,
      screenWidth: Math.max(1, width * zoom),
      screenHeight: Math.max(1, height * zoom),
      room,
    }
  }

  private paintedSpans(): OccupiedSpan[] {
    const placement = this.placement
    if (!placement) {
      return []
    }
    const spans: OccupiedSpan[] = []
    for (const piece of this.standing) {
      if (piece.id === this.carry?.pieceId) {
        continue
      }
      const painted = this.pieceRect(piece, placement)
      if (!painted) {
        continue
      }
      spans.push({ roomId: piece.roomId, left: painted.left, width: painted.width })
    }
    return spans
  }

  /**
   * Nudge the carried piece flush when it is really close to another piece
   * in the same room. The finger position is unchanged, so a small pull lets go.
   */
  private snapCarry(carry: PieceCarry, rawLeft: number, rawTop: number): SnapPose {
    const placement = this.placement
    const home: SnapPose = { left: rawLeft, top: rawTop, snapped: false }
    if (!placement) {
      return home
    }
    const centerX = rawLeft + carry.width / 2
    const centerY = rawTop + carry.height / 2
    const room = placement.rooms.find((placed) => {
      const rect = placed.rect
      return (
        !placed.room.locked &&
        centerX >= rect.x &&
        centerX <= rect.x + rect.width &&
        centerY >= rect.y &&
        centerY <= rect.y + rect.height
      )
    })
    if (!room) {
      return home
    }
    const others: PieceFootprint[] = []
    for (const piece of this.standing) {
      if (piece.id === carry.pieceId || piece.roomId !== room.room.id) {
        continue
      }
      const painted = this.pieceRect(piece, placement)
      if (!painted) {
        continue
      }
      others.push({
        id: piece.id,
        left: painted.left,
        top: painted.top,
        width: painted.width,
        height: painted.height,
      })
    }
    return weakSnapBeside(
      { id: carry.pieceId, left: rawLeft, top: rawTop, width: carry.width, height: carry.height },
      others,
      this.cameras.main.zoom || 1,
    )
  }

  private occupiedSpans(placement: HousePlacement, ignoreId?: string): OccupiedSpan[] {
    const spans: OccupiedSpan[] = []
    for (const piece of this.standing) {
      if (piece.id === ignoreId) {
        continue
      }
      const item = this.items().get(piece.itemId)
      const room = placement.rooms.find((placed) => placed.room.id === piece.roomId)
      if (!item || !room) {
        continue
      }
      spans.push({
        roomId: piece.roomId,
        left: room.rect.x + piece.leftUnits * PIXELS_PER_UNIT,
        width: furniturePixelSize(item.size.width, item.size.height).width,
      })
    }
    return spans
  }

  private clientToWorld(clientX: number, clientY: number): { x: number; y: number } | null {
    const box = this.game.canvas.getBoundingClientRect()
    if (!(box.width > 0) || !(box.height > 0)) {
      return null
    }
    const screenX = ((clientX - box.left) / box.width) * this.scale.width
    const screenY = ((clientY - box.top) / box.height) * this.scale.height
    const zoom = this.cameras.main.zoom || 1
    return {
      x: worldUnderScreen(this.cameras.main.scrollX, screenX, this.scale.width, zoom),
      y: worldUnderScreen(this.cameras.main.scrollY, screenY, this.scale.height, zoom),
    }
  }

  private items(): ReadonlyMap<string, FurnitureItem> {
    if (!this.catalog) {
      this.catalog = new Map(parseItems(itemsJson).map((item) => [item.id, item]))
    }
    return this.catalog
  }

  private paintAllStanding(): void {
    const placement = this.placement
    if (!placement) {
      return
    }
    this.clearStandingGraphics()
    for (const piece of this.standing) {
      if (piece.id === this.carry?.pieceId) {
        continue
      }
      const painted = this.pieceRect(piece, placement)
      if (!painted) {
        continue
      }
      const drawn = this.paintFurniturePiece(
        piece.itemId,
        painted,
        piece.tint,
        `furniture-${piece.id}`,
        4,
      )
      if (!drawn) {
        const block = this.add
          .rectangle(painted.left, painted.top, painted.width, painted.height, colourToNumber(painted.colour))
          .setOrigin(0, 0)
          .setStrokeStyle(pieceOutlineWidth(painted.width), colourToNumber(PIECE_OUTLINE))
        block.setDepth(4)
        block.setName(`furniture-${piece.id}`)
      }
    }
    this.routeCameras()
  }

  private clearStandingGraphics(): void {
    const named: Phaser.GameObjects.GameObject[] = []
    this.children.each((child) => {
      if (child.name.startsWith('furniture-') && !child.name.startsWith('furniture-carry')) {
        named.push(child)
      }
    })
    for (const child of named) {
      child.destroy()
    }
  }

  /** A placed piece can be dragged. A piece waiting to be placed stays a tap. */
  private pieceToGrab(pointer: Phaser.Input.Pointer): string | undefined {
    if (this.armedItemId || this.pointerHitsHud(pointer) || !this.placement) {
      return undefined
    }
    const world = this.pointerWorld(pointer)
    if (!world) {
      return undefined
    }
    const footprints: PieceFootprint[] = []
    for (const piece of this.standing) {
      const painted = this.pieceRect(piece, this.placement)
      if (!painted) {
        continue
      }
      footprints.push({
        id: piece.id,
        left: painted.left,
        top: painted.top,
        width: painted.width,
        height: painted.height,
      })
    }
    return pieceUnderPoint(footprints, world.x, world.y, this.cameras.main.zoom || 1) ?? undefined
  }

  private beginCarry(pointer: Phaser.Input.Pointer, pieceId: string): boolean {
    const placement = this.placement
    const piece = this.standing.find((standing) => standing.id === pieceId)
    const painted = piece && placement ? this.pieceRect(piece, placement) : null
    const world = this.pointerWorld(pointer)
    if (!piece || !painted || !world) {
      return false
    }

    const offsetX = painted.left - world.x
    const offsetY = painted.top - world.y
    this.carry = {
      pieceId,
      pointerId: pointer.id,
      phase: 'follow',
      width: painted.width,
      height: painted.height,
      colour: painted.colour,
      offsetX,
      offsetY,
      frame: carryFollowFrame(
        painted.width,
        painted.height,
        world.x + offsetX,
        world.y + offsetY,
        this.cameras.main.zoom || 1,
      ),
      slide: null,
    }
    this.paintAllStanding()
    this.syncCarryGraphics()
    return true
  }

  private followCarry(pointer: Phaser.Input.Pointer): void {
    const carry = this.carry
    const world = this.pointerWorld(pointer)
    if (!carry || !world) {
      return
    }
    const pose = this.snapCarry(carry, world.x + carry.offsetX, world.y + carry.offsetY)
    carry.frame = carryFollowFrame(carry.width, carry.height, pose.left, pose.top, this.cameras.main.zoom || 1)
    this.syncCarryGraphics()
  }

  private releaseCarry(pointer: Phaser.Input.Pointer): void {
    const carry = this.carry
    const placement = this.placement
    const piece = carry ? this.standing.find((standing) => standing.id === carry.pieceId) : undefined
    if (!carry || !placement || !piece) {
      this.finishCarryNow()
      return
    }

    const client = this.pointerClient(pointer)
    const world = this.pointerWorld(pointer)
    const pose = world
      ? this.snapCarry(carry, world.x + carry.offsetX, world.y + carry.offsetY)
      : { left: carry.frame.left, top: carry.frame.top + carry.frame.lift, snapped: false }
    const measured = pose.snapped
      ? this.measureSnapDrop(pose.left, pose.top, carry.width, carry.height)
      : this.measurePiece(piece.itemId, client.x, client.y, false, piece.id)
    const from = { left: carry.frame.left, top: carry.frame.top, lift: carry.frame.lift }
    if (measured?.spot.fits && measured.spot.roomId && measured.room) {
      piece.roomId = measured.spot.roomId
      piece.leftUnits = (measured.spot.left - measured.room.rect.x) / PIXELS_PER_UNIT
      carry.phase = 'settle'
    } else {
      carry.phase = 'return'
    }

    const landed = this.pieceRect(piece, placement)
    if (!landed) {
      this.remember()
      this.finishCarryNow()
      return
    }
    this.paintAllStanding()
    this.remember()
    this.startCarrySlide(from, { left: landed.left, top: landed.top })
  }

  private startCarrySlide(from: { left: number; top: number; lift: number }, to: { left: number; top: number }): void {
    const carry = this.carry
    if (!carry) {
      return
    }
    carry.slide = {
      fromLeft: from.left,
      fromTop: from.top,
      fromLift: from.lift,
      toLeft: to.left,
      toTop: to.top,
      startedAt: -1,
    }
    carry.frame = carrySlideFrame(
      { left: from.left, top: from.top, lift: from.lift },
      to,
      carry.width,
      carry.height,
      0,
    )
    this.syncCarryGraphics()
  }

  private updateCarrySlide(time: number): void {
    const carry = this.carry
    const slide = carry?.slide
    if (!carry || !slide || carry.phase === 'follow') {
      return
    }
    if (slide.startedAt < 0) {
      slide.startedAt = time
    }
    const t = (time - slide.startedAt) / CARRY_SLIDE_MS
    if (t >= 1) {
      this.finishCarryNow()
      return
    }
    carry.frame = carrySlideFrame(
      { left: slide.fromLeft, top: slide.fromTop, lift: slide.fromLift },
      { left: slide.toLeft, top: slide.toTop },
      carry.width,
      carry.height,
      t,
    )
    this.syncCarryGraphics()
  }

  private finishCarryNow(): void {
    if (!this.carry && !this.carryBlock && !this.carryShadow) {
      return
    }
    this.carry = null
    this.destroyCarryGraphics()
    this.paintAllStanding()
  }

  private syncCarryGraphics(): void {
    this.destroyCarryGraphics()
    const carry = this.carry
    if (!carry) {
      return
    }
    const frame = carry.frame
    if (frame.shadowAlpha > 0.02) {
      const shadow = this.add.ellipse(
        frame.shadowX,
        frame.shadowY,
        frame.shadowWidth,
        frame.shadowHeight,
        0x3f3a34,
        frame.shadowAlpha,
      )
      shadow.setDepth(11)
      shadow.setName('furniture-carry-shadow')
      this.carryShadow = shadow
    }
    const standing = this.standing.find((piece) => piece.id === carry.pieceId)
    const painted = {
      left: frame.left,
      top: frame.top,
      width: carry.width,
      height: carry.height,
      floorY: frame.top + carry.height,
      colour: carry.colour,
    }
    const drawn = standing
      ? this.paintFurniturePiece(standing.itemId, painted, standing.tint, 'furniture-carry', 12)
      : null
    if (drawn) {
      this.carryBlock = drawn
    } else {
      const block = this.add
        .rectangle(frame.left, frame.top, carry.width, carry.height, colourToNumber(carry.colour))
        .setOrigin(0, 0)
        .setStrokeStyle(pieceOutlineWidth(carry.width), colourToNumber(PIECE_OUTLINE))
      block.setDepth(12)
      block.setName('furniture-carry')
      this.carryBlock = block
    }
    this.routeCameras()
  }

  private destroyCarryGraphics(): void {
    if (this.carryBlock?.scene) {
      this.carryBlock.destroy()
    }
    if (this.carryShadow?.scene) {
      this.carryShadow.destroy()
    }
    this.carryBlock = null
    this.carryShadow = null
  }

  private pointerClient(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const box = this.game.canvas.getBoundingClientRect()
    return {
      x: box.left + (pointer.position.x / Math.max(this.scale.width, 1)) * box.width,
      y: box.top + (pointer.position.y / Math.max(this.scale.height, 1)) * box.height,
    }
  }

  private pointerWorld(pointer: Phaser.Input.Pointer): { x: number; y: number } | null {
    const client = this.pointerClient(pointer)
    return this.clientToWorld(client.x, client.y)
  }

  /**
   * Write the current doll, furniture, fame, and bought rooms.
   * The page shows the check. An unchanged house does not write again.
   */
  private remember(): void {
    const listener = this.onProgress
    const look = this.dollLook
    const place = this.dollPlace
    if (!listener || !look || !place) {
      return
    }

    const pieces: SavedPiece[] = []
    for (const standing of this.standing) {
      const item = this.items().get(standing.itemId)
      const painted = this.placement ? this.pieceRect(standing, this.placement) : null
      const colour = painted?.colour ?? standing.tint ?? item?.colour
      if (!colour) {
        continue
      }
      pieces.push({
        type: standing.itemId,
        room: standing.roomId,
        spot: standing.leftUnits,
        colour,
      })
    }

    listener({
      looks: copyLook(look),
      outfits: this.dollOutfits ? copyOutfitBook(this.dollOutfits) : outfitBookFromLook(look),
      spot: { room: place.roomId, along: place.along, facing: place.facing },
      pieces,
      fame: this.wallet.fame,
      upgrade: [...this.ownedRoomIds],
    })
  }

  private pieceRect(
    piece: StandingPiece,
    placement: HousePlacement,
  ): { left: number; top: number; width: number; height: number; floorY: number; colour: string } | null {
    const item = this.items().get(piece.itemId)
    const room = placement.rooms.find((placed) => placed.room.id === piece.roomId)
    if (!item || !room) {
      return null
    }
    const canvas = furniturePixelSize(item.size.width, item.size.height)
    const width = canvas.width
    const height = canvas.height
    const floorY = roomFloorLine(room.rect)
    return {
      left: room.rect.x + piece.leftUnits * PIXELS_PER_UNIT,
      top: floorY - height,
      width,
      height,
      floorY,
      colour: piece.tint ?? item.colour,
    }
  }

  /**
   * Draw illustrated furniture at native 256 PPU size, feet on the floor line.
   * Returns null when the base PNG is missing so the grey-box rectangle can stand in.
   */
  private paintFurniturePiece(
    itemId: string,
    painted: { left: number; top: number; width: number; height: number; floorY: number; colour: string },
    tint: string | undefined,
    name: string,
    depth: number,
  ): Phaser.GameObjects.Container | null {
    if (!furnitureArtReady(this, itemId)) {
      return null
    }
    const item = this.items().get(itemId)
    const base = this.add.image(0, 0, furnitureBaseKey(itemId)).setOrigin(0.5, 1)
    const parts: Phaser.GameObjects.GameObject[] = [base]
    const overlay = this.tintOverlayColour(item, tint ?? painted.colour)
    if (overlay && this.textures.exists(furnitureTintKey(itemId))) {
      const mask = this.add.image(0, 0, furnitureTintKey(itemId)).setOrigin(0.5, 1)
      mask.setTint(colourToNumber(overlay))
      parts.push(mask)
    }
    const root = this.add.container(painted.left + painted.width / 2, painted.floorY, parts)
    root.setDepth(depth)
    root.setName(name)
    return root
  }

  /** A palette swatch tints the mask. Catalog colour, including a reload of an untinted piece, stays natural. */
  private tintOverlayColour(item: FurnitureItem | undefined, colour: string): string | null {
    if (!item) {
      return null
    }
    const chosen = colour.toLowerCase()
    if (chosen === item.colour.toLowerCase()) {
      return null
    }
    return this.tints().some((tint) => tint.colour === chosen) ? chosen : null
  }

  private tints(): readonly Tint[] {
    if (!this.palette) {
      this.palette = parseTints(itemsJson)
    }
    return this.palette
  }

  /** Read-only camera snapshot for the dev stage hook. Gameplay does not call this. */
  readCamera(): { scrollX: number; scrollY: number; zoom: number; locked: boolean; gliding: boolean; paused: boolean } {
    return {
      scrollX: this.cameras.main.scrollX,
      scrollY: this.cameras.main.scrollY,
      zoom: this.cameras.main.zoom,
      locked: this.heldRoomId !== null,
      gliding: this.glide !== null,
      paused: this.scene.isPaused() === true,
    }
  }

  private clearVisitorViews(): void {
    this.visitorDoll?.destroy()
    this.visitorDoll = null
    this.visitorName?.destroy()
    this.visitorName = null
    this.doorbell?.destroy()
    this.doorbell = null
    this.clearSpeech()
    this.visitorActivity = null
    this.visitorDoor = null
  }

  private visitElapsed(now: number): number {
    if (!this.visitFollowsRealTime) {
      return this.visitOffsetMs
    }
    if (this.houseShownAt === null) {
      return 0
    }
    return Math.max(0, now - this.houseShownAt)
  }

  private syncVisits(now: number): void {
    if (this.houseShownAt === null || !this.dollLook || !this.placement) {
      return
    }

    const elapsed = this.visitElapsed(now)
    // A time jump can finish one visit and start the next. Each pass admits
    // at most one visitor, then plays her visit up to `elapsed`.
    for (let guard = 0; guard < 32; guard += 1) {
      const stepped = stepVisits(this.visitClock, elapsed, VISIT_RULES)
      this.visitClock = stepped.clock
      if (stepped.arrived) {
        const visitor = VISIT_RULES.visitors.find((entry) => entry.id === stepped.arrived)
        if (visitor) {
          this.paintVisitor(visitor)
        }
      }
      const leftAt = this.syncVisitorBody(elapsed)
      this.syncDoorbell(elapsed)
      if (leftAt === null) {
        return
      }
      this.payLeavingVisit()
      this.visitClock = visitorLeft(this.visitClock, leftAt)
      this.clearVisitorViews()
    }
  }

  private restoreVisitor(): void {
    const present = this.visitClock.present
    if (!present) {
      return
    }
    const visitor = VISIT_RULES.visitors.find((entry) => entry.id === present.id)
    if (visitor) {
      this.paintVisitor(visitor)
    }
  }

  /**
   * Cutaway posts on the four interior seams.
   * Each pillar runs from that room's ceiling, past the walk line, and stops at the
   * front floor edge with the plinth on the floor. The threshold stays behind the doll.
   * The 68 px pillar draws in front, so she steps behind it through the open doorway.
   */
  private paintSeamPosts(placement: HousePlacement): void {
    for (const seam of interiorSeams(placement.rooms)) {
      if (houseArtReady(this, 'seam-threshold')) {
        this.add
          .image(seam.x, seam.floorY, houseArtKey('seam-threshold'))
          .setOrigin(0.5, 0.5)
          .setDisplaySize(SEAM_THRESHOLD_WIDTH, SEAM_THRESHOLD_HEIGHT)
          .setDepth(SEAM_THRESHOLD_DEPTH)
      } else {
        this.add
          .rectangle(seam.x, seam.floorY, SEAM_THRESHOLD_WIDTH, SEAM_THRESHOLD_HEIGHT, 0x9c683a)
          .setDepth(SEAM_THRESHOLD_DEPTH)
      }

      const height = seam.bottom - seam.top
      if (houseArtReady(this, 'seam-pillar')) {
        this.add
          .image(seam.x, seam.top, houseArtKey('seam-pillar'))
          .setOrigin(0.5, 0)
          .setDisplaySize(SEAM_PILLAR_CANVAS_WIDTH, height)
          .setDepth(SEAM_PILLAR_DEPTH)
      } else {
        this.add
          .rectangle(seam.x, seam.top, SEAM_PILLAR_WIDTH, height, 0x9c683a)
          .setOrigin(0.5, 0)
          .setDepth(SEAM_PILLAR_DEPTH)
      }
    }
  }

  private paintFrontDoor(door: FrontDoor): void {
    if (houseArtReady(this, 'front-door')) {
      this.add
        .image(door.slab.x, door.slab.y, houseArtKey('front-door'))
        .setOrigin(0, 0)
        .setDisplaySize(door.slab.width, door.slab.height)
        .setDepth(3)
      return
    }

    const pad = worldClamp(5)
    const frame = this.add.rectangle(
      door.slab.x - pad,
      door.slab.y - pad,
      door.slab.width + pad * 2,
      door.slab.height + pad,
      DOOR_FRAME,
    )
    frame.setOrigin(0, 0)
    frame.setDepth(3)
    const slab = this.add.rectangle(door.slab.x, door.slab.y, door.slab.width, door.slab.height, DOOR_COLOUR)
    slab.setOrigin(0, 0)
    slab.setDepth(3)
    const knob = this.add.circle(
      door.slab.x + door.slab.width * 0.78,
      door.slab.y + door.slab.height * 0.55,
      Math.max(worldClamp(4), door.slab.width * 0.08),
      DOOR_KNOB,
    )
    knob.setDepth(3)
  }

  private paintVisitor(visitor: VisitorType): void {
    const door = this.frontDoor
    const room = this.placement?.rooms.find((placed) => placed.room.id === door?.roomId)
    const worn = this.dollLook
    if (!door || !room || !worn || this.dollHeightOfRoom <= 0) {
      return
    }

    this.visitorDoll?.destroy()
    this.visitorName?.destroy()
    this.clearSpeech()
    const height = Math.round(room.rect.height * this.dollHeightOfRoom)
    const stand = {
      roomId: door.roomId,
      feetX: door.stand.x,
      feetY: door.stand.y,
      floorY: door.stand.y,
      height,
      roomHeight: room.rect.height,
    }
    const fontSize = Math.max(worldClamp(12), Math.round(height * 0.3))
    const hem = figureLayout(height).dress.hemWidth
    const stair = this.stairs.find(
      (flight) => flight.column.x < room.rect.x + room.rect.width && flight.column.x + flight.column.width > room.rect.x,
    )
    const stairsFillRoom = Boolean(
      stair && stair.column.x >= room.rect.x - 2 && stair.column.x + stair.column.width <= room.rect.x + room.rect.width + 2,
    )
    const feetX = standClearOfStairs(
      stand.feetX,
      room.rect.x + room.rect.width,
      stair && !stairsFillRoom ? stair.column.x + stair.column.width : null,
      hem,
      hem,
    )
    const placed = { ...stand, feetX }
    this.visitorDoll = createPlayerDoll(this, placed, visitorLook(visitor, worn.colours), 1, 'visitor-doll')
    this.visitorDoor = { x: feetX, y: placed.feetY, roomId: door.roomId }
    this.visitorActivity = null
    const titleSize = Math.round(Math.min(Math.max(room.rect.height * 0.13, worldClamp(16)), worldClamp(32)))
    const titleTop = room.rect.y + room.rect.height * 0.48 - titleSize * 0.65
    const aboveHead = placed.feetY - height - worldClamp(8)
    const nameY = aboveHead > titleTop - worldClamp(4) ? titleTop - worldClamp(6) : aboveHead
    const label = this.add.text(feetX, nameY, visitor.name, {
      fontFamily: LABEL_FONT,
      fontSize: `${fontSize}px`,
      color: LABEL_COLOUR,
    })
    label.setOrigin(0.5, 1)
    label.setDepth(13)
    label.setName('visitor-name')
    label.setResolution(Math.max(2, Math.min(window.devicePixelRatio || 1, 3)))
    this.visitorName = label
    this.routeCameras()
  }

  /**
   * Walk her from the door to liked pieces, nearest first.
   * The visit clock drives the walk, so a time jump still plays the stops in order.
   * When the visit is finished she says goodbye, walks into the front door, and fades while she passes through it.
   * Returns the clock time she finished fading, or null while she is still here.
   */
  private syncVisitorBody(elapsed: number): number | null {
    const present = this.visitClock.present
    const placement = this.placement
    const doll = this.visitorDoll
    const doorFeet = this.visitorDoor
    const door = this.frontDoor
    if (!present || !placement || !doll || !doorFeet || !door) {
      return null
    }
    const visitor = VISIT_RULES.visitors.find((entry) => entry.id === present.id)
    if (!visitor) {
      return null
    }

    if (!this.visitorActivity) {
      this.visitorActivity = beginVisit(doorFeet, present.arrivedAtMs)
    }

    const home = placement.rooms.find((placed) => placed.room.id === door.roomId)
    const height = home ? Math.round(home.rect.height * this.dollHeightOfRoom) : 0
    const gap = height > 0 ? figureLayout(height).dress.hemWidth / 2 + worldClamp(10) : worldClamp(16)
    const pieces = this.visitPieces(placement)
    this.visitorActivity = stepActivity(this.visitorActivity, elapsed, {
      rooms: placement.rooms,
      stairs: this.stairs,
      pieces,
      likes: visitor.likes,
      door: doorFeet,
      livingRoomId: 'living-room',
      speed: walkSpeed(home?.rect.width ?? 0),
      useMs: VISIT_RULES.useMs,
      lookMs: VISIT_RULES.lookAroundMs,
      maxStops: VISIT_RULES.maxStops,
      goodbyeMs: VISIT_RULES.speech.speechMs,
      fadeMs: VISIT_RULES.fadeMs,
      doorSlab: { x: door.slab.x, width: door.slab.width },
      bodyWidth: height > 0 ? figureLayout(height).dress.hemWidth : worldClamp(24),
      enterAtMs: present.arrivedAtMs + VISIT_RULES.doorbellMs,
      besideGap: gap,
    })

    const activity = this.visitorActivity
    if (activity.phase === 'gone') {
      return activity.leftAtMs ?? elapsed
    }
    const room =
      placement.rooms.find((placed) => placed.room.id === activity.feet.roomId) ??
      placement.rooms.find((placed) => placed.room.id === door.roomId)
    if (!room) {
      this.clearSpeech()
      return null
    }

    const pose: DollPose = {
      feetX: activity.feet.x,
      feetY: activity.feet.y,
      floorY: roomFloorLine(room.rect),
      roomId: room.room.id,
      height: Math.round(room.rect.height * this.dollHeightOfRoom),
      roomHeight: room.rect.height,
      facing: activity.facing,
      walking: activity.phase === 'walking' || activity.phase === 'leaving' || activity.phase === 'fading',
      using: activity.using,
      looking: activity.looking,
    }
    doll.setPose(pose)
    doll.setAlpha(1 - activity.fade)
    this.visitorName?.setAlpha(1 - activity.fade)
    this.placeVisitorName(activity.feet.x, activity.feet.y, room.rect, pose.height)
    const target = pieces.find((piece) => piece.id === activity.targetId)
    this.syncSpeech(activity, target?.itemId ?? '', target?.tags ?? [])
    return null
  }

  private placeVisitorName(feetX: number, feetY: number, room: PixelRect, height: number): void {
    const label = this.visitorName
    if (!label) {
      return
    }
    const titleSize = Math.round(Math.min(Math.max(room.height * 0.13, worldClamp(16)), worldClamp(32)))
    const titleCenterX = room.x + room.width / 2
    const titleCenterY = room.y + room.height * 0.48
    const aboveHead = feetY - height - worldClamp(8)
    const nameHalf = Math.max(worldClamp(13), label.width / 2)
    const crossesTitle = Math.abs(feetX - titleCenterX) < nameHalf + titleSize * 1.4
    const aboveTitle = titleCenterY - titleSize * 1.45
    const nameY = crossesTitle ? Math.min(aboveHead, aboveTitle) : aboveHead
    label.setPosition(feetX, nameY)
  }

  /**
   * A cream bubble with a simple face, for as long as visitors.json speechMs says.
   * Happy while she uses a liked piece. Kind while she looks around.
   * Happy again when the visit is finished and she says goodbye.
   */
  private syncSpeech(activity: VisitActivity, itemId: string, tags: readonly string[]): void {
    const speech = VISIT_RULES.speech
    const goodbye = goodbyeShows(activity.phase, activity.phaseStartedMs, activity.elapsedMs, speech.speechMs)
    if (!goodbye && !bubbleShows(activity.phase, activity.phaseStartedMs, activity.elapsedMs, speech.speechMs)) {
      this.clearSpeech()
      return
    }

    const mood: BubbleMood = goodbye || activity.phase === 'using' ? 'happy' : 'kind'
    const text = goodbye ? speech.goodbye : mood === 'happy' ? pieceLine(speech, itemId, tags) : speech.looking
    const zoom = this.cameras.main.zoom || 1
    const fontWorld = bubbleTextWorldPx(zoom)
    const faceWorld = bubbleFaceWorldPx(zoom)
    const key = `${mood}|${text}|${fontWorld}|${faceWorld}`
    if (!this.visitorBubble || this.visitorBubble.key !== key) {
      this.paintSpeech(text, mood, fontWorld, faceWorld, zoom, key)
    }
    this.placeSpeech(zoom)
  }

  private clearSpeech(): void {
    if (this.visitorBubble?.root.scene) {
      this.visitorBubble.root.destroy(true)
    }
    this.visitorBubble = null
  }

  private paintSpeech(
    text: string,
    mood: BubbleMood,
    fontWorld: number,
    faceWorld: number,
    zoom: number,
    key: string,
  ): void {
    this.clearSpeech()
    const safe = zoom > 0 ? zoom : 1
    const pad = Math.ceil(14 / safe)
    const gap = Math.ceil(10 / safe)
    const label = this.add.text(0, 0, text, {
      fontFamily: LABEL_FONT,
      fontSize: `${fontWorld}px`,
      color: LABEL_COLOUR,
      wordWrap: { width: Math.ceil(280 / safe) },
    })
    label.setOrigin(0, 0.5)
    label.setResolution(Math.max(2, Math.min(window.devicePixelRatio || 1, 3)))

    const plateWidth = pad + faceWorld + gap + Math.ceil(label.width) + pad
    const plateHeight = pad * 2 + Math.max(faceWorld, Math.ceil(label.height))
    const radius = Math.max(10, Math.round(plateHeight * 0.28))
    const tailW = Math.ceil(16 / safe)
    const tailH = Math.ceil(12 / safe)
    const plate = this.add.graphics()
    plate.fillStyle(0xfff8ee, 1)
    plate.fillRoundedRect(-plateWidth / 2, -plateHeight / 2, plateWidth, plateHeight, radius)
    plate.lineStyle(Math.max(2, Math.round(3 / safe)), 0x6e5340, 1)
    plate.strokeRoundedRect(-plateWidth / 2, -plateHeight / 2, plateWidth, plateHeight, radius)
    plate.fillStyle(0xfff8ee, 1)
    plate.fillTriangle(-tailW / 2, plateHeight / 2 - 2, tailW / 2, plateHeight / 2 - 2, 0, plateHeight / 2 + tailH)
    plate.lineStyle(Math.max(2, Math.round(3 / safe)), 0x6e5340, 1)
    plate.beginPath()
    plate.moveTo(-tailW / 2, plateHeight / 2 - 1)
    plate.lineTo(0, plateHeight / 2 + tailH)
    plate.lineTo(tailW / 2, plateHeight / 2 - 1)
    plate.strokePath()

    const face = this.add.graphics()
    paintBubbleFace(face, -plateWidth / 2 + pad + faceWorld / 2, 0, faceWorld, mood)
    label.setPosition(-plateWidth / 2 + pad + faceWorld + gap, 0)

    const root = this.add.container(0, 0, [plate, face, label])
    root.setDepth(16)
    root.setName('visitor-bubble')
    this.visitorBubble = {
      root,
      text,
      mood,
      fontPx: fontWorld * safe,
      facePx: faceWorld * safe,
      plateWidth,
      plateHeight,
      tail: tailH,
      key,
    }
    this.routeCameras()
  }

  private placeSpeech(zoom: number): void {
    const bubble = this.visitorBubble
    const label = this.visitorName
    if (!bubble || !label) {
      return
    }
    const safe = zoom > 0 ? zoom : 1
    const view = this.cameraWorldRect()
    const spot = bubblePlateCenter({
      feetX: label.x,
      nameTop: label.y - label.height,
      plateWidth: bubble.plateWidth,
      plateHeight: bubble.plateHeight,
      tail: bubble.tail,
      gap: Math.ceil(8 / safe),
      viewLeft: view.left,
      viewTop: view.top,
      viewRight: view.right,
      viewBottom: view.bottom,
    })
    bubble.root.setPosition(spot.x, spot.y)
  }

  private cameraWorldRect(): { left: number; top: number; right: number; bottom: number } {
    const zoom = this.cameras.main.zoom || 1
    const width = this.scale.width
    const height = this.scale.height
    return {
      left: worldUnderScreen(this.cameras.main.scrollX, 0, width, zoom),
      right: worldUnderScreen(this.cameras.main.scrollX, width, width, zoom),
      top: worldUnderScreen(this.cameras.main.scrollY, 0, height, zoom),
      bottom: worldUnderScreen(this.cameras.main.scrollY, height, height, zoom),
    }
  }

  private visitPieces(placement: HousePlacement): VisitPiece[] {
    const pieces: VisitPiece[] = []
    for (const standing of this.standing) {
      const item = this.items().get(standing.itemId)
      const rect = this.pieceRect(standing, placement)
      if (!item || !rect) {
        continue
      }
      pieces.push({
        id: standing.id,
        roomId: standing.roomId,
        left: rect.left,
        width: rect.width,
        tags: item.tags,
        itemId: standing.itemId,
      })
    }
    return pieces
  }

  private syncDoorbell(elapsed: number): void {
    const show = doorbellVisible(this.visitClock, elapsed, VISIT_RULES.doorbellMs)
    if (!show) {
      this.doorbell?.destroy()
      this.doorbell = null
      return
    }

    const door = this.frontDoor
    if (!this.doorbell && door) {
      this.paintDoorbell(door)
      this.routeCameras()
    }
    const arrivedAt = this.visitClock.present?.arrivedAtMs
    if (!this.doorbell || arrivedAt === undefined) {
      return
    }
    const pop = Math.min(1, Math.max(0, (elapsed - arrivedAt) / 200))
    this.doorbell.setScale(0.55 + 0.45 * easeOutCubic(pop))
  }

  private paintDoorbell(door: FrontDoor): void {
    const bell = this.add.container(door.bell.x, door.bell.y)
    bell.setName('doorbell')
    bell.setDepth(14)
    const radius = door.bell.radius
    const plate = this.add.graphics()
    plate.fillStyle(BELL_PLATE, 1)
    plate.fillCircle(0, 0, radius)
    plate.lineStyle(Math.max(worldClamp(3), radius * 0.12), 0x3f3a34, 1)
    plate.strokeCircle(0, 0, radius)
    plate.fillStyle(BELL_BUTTON, 1)
    plate.fillCircle(0, -radius * 0.05, radius * 0.55)
    plate.fillStyle(0x3f3a34, 1)
    plate.fillCircle(0, radius * 0.42, Math.max(worldClamp(3), radius * 0.16))
    bell.add(plate)
    bell.setScale(0.55)
    this.doorbell = bell
  }

  private routeCameras(): void {
    if (!this.uiCamera || !this.lockButton) {
      return
    }

    const world: Phaser.GameObjects.GameObject[] = []
    for (const child of this.children.list) {
      if (child === this.lockButton) {
        this.cameras.main.ignore(child)
      } else {
        world.push(child)
      }
    }
    this.uiCamera.ignore(world)
  }
}

function paintSparkleStar(graphics: Phaser.GameObjects.Graphics, x: number, y: number, size: number): void {
  graphics.fillTriangle(x, y - size, x + size * 0.32, y, x, y + size)
  graphics.fillTriangle(x, y - size, x - size * 0.32, y, x, y + size)
  graphics.fillTriangle(x - size, y, x, y + size * 0.32, x + size, y)
  graphics.fillTriangle(x - size, y, x, y - size * 0.32, x + size, y)
  graphics.fillStyle(0xf4c56a, 1)
  graphics.fillCircle(x, y, Math.max(worldClamp(2), size * 0.22))
  graphics.fillStyle(0xfff6d8, 1)
}

function paintBubbleFace(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  size: number,
  mood: BubbleMood,
): void {
  const radius = size / 2
  g.fillStyle(mood === 'happy' ? 0xf4c56a : 0xf6d7a2, 1)
  g.fillCircle(cx, cy, radius)
  g.lineStyle(Math.max(worldClamp(2), radius * 0.08), 0x3f3a34, 1)
  g.strokeCircle(cx, cy, radius)
  const eyeX = radius * 0.34
  const eyeY = radius * 0.08
  const eyeR = Math.max(worldClamp(2), radius * 0.1)
  g.fillStyle(0x3f3a34, 1)
  g.fillCircle(cx - eyeX, cy + eyeY, eyeR)
  g.fillCircle(cx + eyeX, cy + eyeY, eyeR)
  g.lineStyle(Math.max(worldClamp(2), radius * 0.08), 0x3f3a34, 1)
  g.beginPath()
  const smile = mood === 'happy' ? 0.36 : 0.24
  g.arc(cx, cy + radius * 0.18, radius * smile, 0.35, Math.PI - 0.35, false)
  g.strokePath()
}

function pointerTravel(press: ScreenPress, pointer: Phaser.Input.Pointer): number {
  return Math.hypot(pointer.position.x - press.x, pointer.position.y - press.y)
}

function paintPadlock(lock: Phaser.GameObjects.Graphics, x: number, y: number, size: number, closed: boolean): void {
  const bodyWidth = size * 0.72
  const bodyHeight = size * 0.46
  const shackle = size * 0.26
  const bodyTop = y + (closed ? size * 0.02 : size * 0.08)
  lock.fillStyle(0x3f3a34, 1)
  lock.fillRoundedRect(x - bodyWidth / 2, bodyTop, bodyWidth, bodyHeight, Math.max(4, size * 0.1))
  lock.lineStyle(Math.max(5, size * 0.12), 0x3f3a34, 1)
  lock.beginPath()
  if (closed) {
    lock.moveTo(x - shackle, bodyTop)
    lock.lineTo(x - shackle, bodyTop - shackle)
    lock.arc(x, bodyTop - shackle, shackle, Math.PI, 0, false)
    lock.lineTo(x + shackle, bodyTop)
  } else {
    const archY = bodyTop - shackle - size * 0.18
    lock.moveTo(x - shackle, bodyTop - size * 0.08)
    lock.lineTo(x - shackle, archY)
    lock.arc(x, archY, shackle, Math.PI, -0.55, false)
  }
  lock.strokePath()
  lock.fillStyle(0xf7f1e6, 1)
  lock.fillCircle(x, bodyTop + bodyHeight * 0.52, Math.max(3, size * 0.07))
}

function fingerVelocity(samples: readonly FlickSample[], now: number, axis: 'x' | 'y'): number {
  const recent = samples.filter((sample) => now - sample.time >= 0 && now - sample.time <= FLICK_SAMPLE_MS)
  let end = recent.length - 1
  while (end > 0) {
    const current = recent[end]
    const previous = recent[end - 1]
    if (!current || !previous || current[axis] !== previous[axis]) {
      break
    }
    end -= 1
  }

  const last = recent[end]
  const first = recent[0]
  if (!first || !last || last.time <= first.time || now - last.time > FLICK_SAMPLE_MS) {
    return 0
  }

  return ((last[axis] - first[axis]) / (last.time - first.time)) * 1000
}

function floorRooms(placement: HousePlacement): FloorRoom[] {
  return placement.rooms.map((placed) => ({
    id: placed.room.id,
    locked: placed.room.locked,
    x: placed.rect.x,
    y: placed.rect.y,
    width: placed.rect.width,
    height: placed.rect.height,
  }))
}

function tallestRoomHeight(placement: HousePlacement): number {
  return placement.rooms.reduce((tallest, placed) => Math.max(tallest, placed.rect.height), 0)
}

function gapBetweenLevels(rooms: HousePlacement['rooms']): { top: number; height: number } | null {
  const upperBottoms = rooms.filter((placed) => placed.room.level === 'upper').map((placed) => placed.rect.y + placed.rect.height)
  const lowerTops = rooms.filter((placed) => placed.room.level === 'lower').map((placed) => placed.rect.y)
  if (upperBottoms.length === 0 || lowerTops.length === 0) {
    return null
  }

  const top = Math.max(...upperBottoms)
  const bottom = Math.min(...lowerTops)
  return { top, height: Math.max(bottom - top, 0) }
}
