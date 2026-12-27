/**
 * A visitor walks to furniture whose tags match her likes.
 * She uses up to maxStops pieces, nearest first, then settles.
 * With nothing she likes, she walks to the middle of the Living room
 * and looks around. Nothing here scolds her or the child.
 * When the visit is finished she says goodbye, walks to the front door,
 * and fades while she passes through it. Speech text is chosen outside this walk.
 */
import { roomFloorLine, roomSideWidth, type PlacedPixelRoom } from '../house/layout'
import type { Stairway } from '../house/stairs'
import { sampleWalk, walkPath, type Facing, type WalkPoint } from '../doll/walk'

/** How often she turns while looking around the Living room. */
export const LOOK_TURN_MS = 900

const AIM_MOVE_PX = 4

/** The painted front door she leaves through. */
export interface DoorSlab {
  x: number
  width: number
}

/**
 * Feet x where her body first meets the door, and where she has passed through it.
 * The inside x is where she waits, on the room side of the slab.
 */
export function doorPassage(insideX: number, slab: DoorSlab, bodyWidth: number): { meetX: number; throughX: number } {
  const half = Math.max(bodyWidth, 1) / 2
  const mid = slab.x + Math.max(slab.width, 0) / 2
  const outward = insideX >= mid ? -1 : 1
  const near = outward < 0 ? slab.x + slab.width : slab.x
  const far = outward < 0 ? slab.x : slab.x + slab.width
  return {
    meetX: near - outward * half,
    throughX: far + outward * half,
  }
}

export type VisitPhase = 'door' | 'walking' | 'using' | 'looking' | 'settled' | 'leaving' | 'fading' | 'gone'

export interface VisitPiece {
  id: string
  roomId: string
  /** Left edge in world pixels. */
  left: number
  width: number
  tags: readonly string[]
  /** Catalog id, such as lamp. Speech uses it. Taste matching uses tags. */
  itemId?: string
}

export interface VisitWorld {
  rooms: readonly PlacedPixelRoom[]
  stairs: readonly Stairway[]
  pieces: readonly VisitPiece[]
  likes: readonly string[]
  /** Feet just inside the front door, where she waits. */
  door: WalkPoint
  /** The front-door slab. She fades while she walks through it. */
  doorSlab: DoorSlab
  /** Width of her body, so the fade starts when she meets the door. */
  bodyWidth: number
  livingRoomId: string
  speed: number
  useMs: number
  lookMs: number
  maxStops: number
  /** How long the goodbye bubble stays up before she walks to the door. */
  goodbyeMs: number
  /** How long she fades once she is back at the front door. */
  fadeMs: number
  /** Visit-clock time when the doorbell is done and she comes in. */
  enterAtMs: number
  besideGap: number
}

export interface VisitActivity {
  phase: VisitPhase
  usedIds: readonly string[]
  targetId: string | null
  aimX: number | null
  aimY: number | null
  path: readonly WalkPoint[] | null
  walkStartedMs: number
  walkEndsAtMs: number | null
  phaseStartedMs: number
  elapsedMs: number
  feet: WalkPoint
  facing: Facing
  using: boolean
  looking: boolean
  /** True once any path this visit has climbed a stair flight. */
  crossedStairs: boolean
  /** 0 while she is solid, then rising to 1 as she fades at the door. */
  fade: number
  /** Visit-clock time when the fade finished. Null until she is gone. */
  leftAtMs: number | null
}

export function likesTags(likes: readonly string[], tags: readonly string[]): boolean {
  return tags.some((tag) => likes.includes(tag))
}

export function beginVisit(door: WalkPoint, elapsedMs: number): VisitActivity {
  return {
    phase: 'door',
    usedIds: [],
    targetId: null,
    aimX: door.x,
    aimY: door.y,
    path: null,
    walkStartedMs: elapsedMs,
    walkEndsAtMs: null,
    phaseStartedMs: elapsedMs,
    elapsedMs,
    feet: { ...door },
    facing: 1,
    using: false,
    looking: false,
    crossedStairs: false,
    fade: 0,
    leftAtMs: null,
  }
}

/**
 * Move the visit forward to `elapsedMs`.
 * A large jump still walks, uses, looks, says goodbye and leaves in order.
 * It does not skip a stop. Call again when a piece moves: she heads for its new spot, or a nearer one.
 */
export function stepActivity(prev: VisitActivity, elapsedMs: number, world: VisitWorld): VisitActivity {
  if (!Number.isFinite(elapsedMs) || elapsedMs < prev.elapsedMs) {
    return prev
  }

  let state = prev
  for (let guard = 0; guard < 24; guard += 1) {
    const next = advanceOnce(state, elapsedMs, world)
    const held =
      next.phase === state.phase &&
      next.phaseStartedMs === state.phaseStartedMs &&
      next.walkStartedMs === state.walkStartedMs &&
      next.targetId === state.targetId &&
      next.aimX === state.aimX &&
      next.aimY === state.aimY
    state = next
    if (held) {
      return state
    }
  }
  return state
}

/** Her feet are on a stair flight, not on a floor landing. */
export function feetOnStairs(feet: WalkPoint, stairs: readonly Stairway[]): boolean {
  return stairs.some((stair) => {
    const top = stair.column.y
    const bottom = stair.column.y + stair.column.height
    const withinX = feet.x >= stair.column.x - 6 && feet.x <= stair.column.x + stair.column.width + 6
    return withinX && feet.y > top + 10 && feet.y < bottom - 10
  })
}

export function standBeside(piece: VisitPiece, room: PlacedPixelRoom, fromX: number, gap: number): WalkPoint {
  const floorY = roomFloorLine(room.rect)
  const side = roomSideWidth(room.rect.width)
  const minX = room.rect.x + side
  const maxX = room.rect.x + room.rect.width - side
  const left = piece.left - gap
  const right = piece.left + piece.width + gap
  const choices: number[] = []
  if (left >= minX - 0.5 && left <= maxX + 0.5) {
    choices.push(clamp(left, minX, maxX))
  }
  if (right >= minX - 0.5 && right <= maxX + 0.5) {
    choices.push(clamp(right, minX, maxX))
  }

  const x =
    choices.length === 0
      ? Math.abs(fromX - minX) <= Math.abs(fromX - maxX)
        ? minX
        : maxX
      : [...choices].sort((a, b) => Math.abs(a - fromX) - Math.abs(b - fromX) || a - b)[0] ?? minX

  return { x, y: floorY, roomId: room.room.id }
}

function advanceOnce(state: VisitActivity, elapsed: number, world: VisitWorld): VisitActivity {
  if (state.phase === 'door') {
    if (elapsed < world.enterAtMs) {
      return { ...state, elapsedMs: elapsed, feet: { ...world.door }, using: false, looking: false }
    }
    return retarget({ ...state, elapsedMs: world.enterAtMs, feet: { ...world.door } }, world.door, world)
  }

  if (state.phase === 'walking') {
    const feet = feetAlong(state, world.speed)
    const walking = retarget({ ...state, feet }, feet, world)
    if (walking.phase !== 'walking' || !walking.path) {
      return { ...walking, elapsedMs: elapsed }
    }
    const duration = walkDuration(walking.path, world.speed)
    const arrival = walking.walkStartedMs + duration
    if (duration < 1 || elapsed >= arrival - 0.05) {
      return arrive(walking, Number.isFinite(arrival) ? arrival : elapsed)
    }
    const sample = sampleWalk(walking.path, elapsed - walking.walkStartedMs, world.speed, walking.facing)
    return {
      ...walking,
      elapsedMs: elapsed,
      feet: { x: sample.x, y: sample.y, roomId: sample.roomId },
      facing: sample.facing,
      using: false,
      looking: false,
      phase: 'walking',
    }
  }

  if (state.phase === 'using') {
    const piece = pieceById(world, state.targetId)
    if (!piece || !likesTags(world.likes, piece.tags)) {
      return retarget({ ...state, targetId: null, elapsedMs: elapsed }, state.feet, world)
    }
    if (elapsed < state.phaseStartedMs + world.useMs) {
      return {
        ...state,
        elapsedMs: elapsed,
        using: true,
        looking: false,
        facing: faceToward(state.feet.x, piece.left + piece.width / 2, state.facing),
      }
    }
    const used = state.targetId && !state.usedIds.includes(state.targetId) ? [...state.usedIds, state.targetId] : state.usedIds
    const doneAt = state.phaseStartedMs + world.useMs
    return retarget({ ...state, usedIds: used, targetId: null, elapsedMs: doneAt }, state.feet, world)
  }

  if (state.phase === 'looking') {
    if (state.usedIds.length < world.maxStops && nearestPiece(state.feet, state.usedIds, world)) {
      return retarget({ ...state, elapsedMs: elapsed }, state.feet, world)
    }
    if (elapsed < state.phaseStartedMs + world.lookMs) {
      const turns = Math.floor(Math.max(0, elapsed - state.phaseStartedMs) / LOOK_TURN_MS)
      return {
        ...state,
        elapsedMs: elapsed,
        using: false,
        looking: true,
        facing: turns % 2 === 0 ? 1 : -1,
      }
    }
    const doneAt = state.phaseStartedMs + world.lookMs
    return {
      ...state,
      phase: 'settled',
      elapsedMs: doneAt,
      phaseStartedMs: doneAt,
      using: false,
      looking: false,
      path: null,
      targetId: null,
      walkEndsAtMs: null,
      fade: 0,
    }
  }

  if (state.phase === 'settled') {
    const byeMs = world.goodbyeMs > 0 ? world.goodbyeMs : 0
    const byeUntil = state.phaseStartedMs + byeMs
    if (elapsed < byeUntil) {
      return { ...state, elapsedMs: elapsed, using: false, looking: false, fade: 0 }
    }
    return startLeave({ ...state, elapsedMs: byeUntil, fade: 0 }, world)
  }

  if (state.phase === 'leaving') {
    return stepLeaving(state, elapsed, world)
  }

  if (state.phase === 'fading') {
    return stepDoorPass(state, elapsed, world)
  }

  return { ...state, elapsedMs: elapsed, using: false, looking: false }
}

function startLeave(state: VisitActivity, world: VisitWorld): VisitActivity {
  const pass = doorPassage(world.door.x, world.doorSlab, world.bodyWidth)
  const through = { x: pass.throughX, y: world.door.y, roomId: world.door.roomId }
  if (reachedMeet(state.feet.x, pass)) {
    return beginDoorPass(state, state.elapsedMs, through, world)
  }
  const meet = { x: pass.meetX, y: world.door.y, roomId: world.door.roomId }
  const route = routeTo(state.feet, meet, world)
  const path = route && route.length >= 1.5 ? route.path : [state.feet, meet]
  const duration = walkDuration(path, world.speed)
  return {
    ...state,
    phase: 'leaving',
    targetId: null,
    aimX: meet.x,
    aimY: meet.y,
    path,
    walkStartedMs: state.elapsedMs,
    walkEndsAtMs: Number.isFinite(duration) ? state.elapsedMs + duration : null,
    phaseStartedMs: state.elapsedMs,
    using: false,
    looking: false,
    fade: 0,
    crossedStairs: state.crossedStairs || pathUsesStairs(path, world.stairs),
  }
}

function stepLeaving(state: VisitActivity, elapsed: number, world: VisitWorld): VisitActivity {
  const pass = doorPassage(world.door.x, world.doorSlab, world.bodyWidth)
  const through = { x: pass.throughX, y: world.door.y, roomId: world.door.roomId }
  if (!state.path) {
    return beginDoorPass(state, state.elapsedMs, through, world)
  }
  const duration = walkDuration(state.path, world.speed)
  const arrival = state.walkStartedMs + duration
  if (duration < 1 || elapsed >= arrival - 0.05) {
    const end = state.path[state.path.length - 1] ?? state.feet
    return beginDoorPass(
      { ...state, feet: { x: end.x, y: end.y, roomId: end.roomId } },
      Number.isFinite(arrival) ? arrival : state.elapsedMs,
      through,
      world,
    )
  }
  const sample = sampleWalk(state.path, elapsed - state.walkStartedMs, world.speed, state.facing)
  return {
    ...state,
    phase: 'leaving',
    elapsedMs: elapsed,
    feet: { x: sample.x, y: sample.y, roomId: sample.roomId },
    facing: sample.facing,
    using: false,
    looking: false,
    fade: 0,
  }
}

/** Walk the last step through the slab, fading as her body crosses it. */
function beginDoorPass(state: VisitActivity, at: number, through: WalkPoint, world: VisitWorld): VisitActivity {
  const duration = world.fadeMs > 0 ? world.fadeMs : 1
  const feet = { ...state.feet }
  if (Math.abs(feet.x - through.x) < 1 && Math.abs(feet.y - through.y) < 1) {
    return {
      ...state,
      phase: 'gone',
      elapsedMs: at,
      feet,
      fade: 1,
      leftAtMs: at,
      path: null,
      targetId: null,
      walkEndsAtMs: null,
      using: false,
      looking: false,
    }
  }
  return {
    ...state,
    phase: 'fading',
    feet,
    path: [feet, through],
    targetId: null,
    aimX: through.x,
    aimY: through.y,
    walkStartedMs: at,
    walkEndsAtMs: at + duration,
    phaseStartedMs: at,
    using: false,
    looking: false,
    fade: passFade(feet.x, feet.x, through.x),
    facing: through.x < feet.x ? -1 : 1,
  }
}

function stepDoorPass(state: VisitActivity, elapsed: number, world: VisitWorld): VisitActivity {
  const duration = world.fadeMs > 0 ? world.fadeMs : 1
  const endAt = state.walkStartedMs + duration
  const through = state.path?.[state.path.length - 1] ?? state.feet
  const meetX = state.path?.[0]?.x ?? state.feet.x
  if (elapsed >= endAt - 0.05) {
    return {
      ...state,
      phase: 'gone',
      elapsedMs: endAt,
      feet: { x: through.x, y: through.y, roomId: through.roomId },
      fade: 1,
      leftAtMs: endAt,
      path: null,
      targetId: null,
      walkEndsAtMs: null,
      using: false,
      looking: false,
    }
  }
  const length = pathLength(state.path ?? [])
  const speed = length > 0 ? length / duration : 0
  const sample = sampleWalk(state.path ?? [state.feet], elapsed - state.walkStartedMs, speed > 0 ? speed : 0.0001, state.facing)
  return {
    ...state,
    phase: 'fading',
    elapsedMs: elapsed,
    feet: { x: sample.x, y: sample.y, roomId: sample.roomId },
    facing: sample.facing,
    fade: passFade(sample.x, meetX, through.x),
    using: false,
    looking: false,
    walkEndsAtMs: endAt,
  }
}

function reachedMeet(feetX: number, pass: { meetX: number; throughX: number }): boolean {
  // The foyer door sits between the Living room and the Kitchen, so a visitor
  // can stand on either side of the meet. She has arrived only when she is
  // close to the meet, including a small step toward the slab.
  const outward = pass.throughX < pass.meetX ? -1 : 1
  const along = (feetX - pass.meetX) * outward
  const span = Math.abs(pass.throughX - pass.meetX)
  return along >= -1.5 && along <= span + 1.5
}

function passFade(feetX: number, meetX: number, throughX: number): number {
  const span = throughX - meetX
  if (Math.abs(span) < 0.5) {
    return 1
  }
  const along = (feetX - meetX) / span
  if (along <= 0) {
    return 0
  }
  if (along >= 1) {
    return 1
  }
  return along
}

function arrive(state: VisitActivity, arrival: number): VisitActivity {
  const end = state.path?.[state.path.length - 1] ?? state.feet
  const feet = { x: end.x, y: end.y, roomId: end.roomId }
  if (state.targetId) {
    return {
      ...state,
      phase: 'using',
      feet,
      phaseStartedMs: arrival,
      elapsedMs: arrival,
      path: null,
      walkEndsAtMs: null,
      using: true,
      looking: false,
      aimX: feet.x,
      aimY: feet.y,
    }
  }
  return {
    ...state,
    phase: 'looking',
    feet,
    phaseStartedMs: arrival,
    elapsedMs: arrival,
    path: null,
    walkEndsAtMs: null,
    targetId: null,
    using: false,
    looking: true,
    aimX: feet.x,
    aimY: feet.y,
  }
}

function retarget(state: VisitActivity, feet: WalkPoint, world: VisitWorld): VisitActivity {
  const choice = chooseDestination(feet, state.usedIds, world)
  if (choice.kind === 'settle') {
    return {
      ...state,
      phase: 'settled',
      feet,
      phaseStartedMs: state.elapsedMs,
      targetId: null,
      path: null,
      aimX: feet.x,
      aimY: feet.y,
      using: false,
      looking: false,
      walkEndsAtMs: null,
      fade: 0,
    }
  }

  if (choice.kind === 'look') {
    return {
      ...state,
      phase: 'looking',
      feet: choice.spot,
      targetId: null,
      path: null,
      phaseStartedMs: state.elapsedMs,
      aimX: choice.spot.x,
      aimY: choice.spot.y,
      using: false,
      looking: true,
      walkEndsAtMs: null,
    }
  }

  const sameAim =
    state.phase === 'walking' &&
    state.targetId === choice.targetId &&
    state.path !== null &&
    state.aimX !== null &&
    state.aimY !== null &&
    Math.hypot(choice.spot.x - state.aimX, choice.spot.y - state.aimY) <= AIM_MOVE_PX

  if (sameAim) {
    return { ...state, feet }
  }

  const duration = walkDuration(choice.path, world.speed)
  return {
    ...state,
    phase: 'walking',
    feet,
    targetId: choice.targetId,
    aimX: choice.spot.x,
    aimY: choice.spot.y,
    path: choice.path,
    walkStartedMs: state.elapsedMs,
    walkEndsAtMs: Number.isFinite(duration) ? state.elapsedMs + duration : null,
    phaseStartedMs: state.elapsedMs,
    using: false,
    looking: false,
    crossedStairs: state.crossedStairs || pathUsesStairs(choice.path, world.stairs),
  }
}

interface WalkChoice {
  kind: 'walk'
  targetId: string | null
  spot: WalkPoint
  path: WalkPoint[]
}

interface LookChoice {
  kind: 'look'
  spot: WalkPoint
}

interface SettleChoice {
  kind: 'settle'
}

function chooseDestination(feet: WalkPoint, usedIds: readonly string[], world: VisitWorld): WalkChoice | LookChoice | SettleChoice {
  if (usedIds.length >= world.maxStops) {
    return { kind: 'settle' }
  }

  const nearest = nearestPiece(feet, usedIds, world)
  if (nearest) {
    return { kind: 'walk', targetId: nearest.id, spot: nearest.stand, path: nearest.path }
  }

  if (usedIds.length > 0) {
    return { kind: 'settle' }
  }

  const center = livingSpot(world)
  if (!center) {
    return { kind: 'settle' }
  }
  const route = routeTo(feet, center, world)
  if (!route || route.length < 1) {
    return { kind: 'look', spot: center }
  }
  return { kind: 'walk', targetId: null, spot: center, path: route.path }
}

interface RankedPiece {
  id: string
  stand: WalkPoint
  path: WalkPoint[]
  distance: number
}

function nearestPiece(feet: WalkPoint, usedIds: readonly string[], world: VisitWorld): RankedPiece | null {
  let best: RankedPiece | null = null
  for (const piece of world.pieces) {
    if (usedIds.includes(piece.id) || !likesTags(world.likes, piece.tags)) {
      continue
    }
    const room = world.rooms.find((placed) => placed.room.id === piece.roomId && !placed.room.locked)
    if (!room) {
      continue
    }
    const stand = standBeside(piece, room, feet.x, world.besideGap)
    const route = routeTo(feet, stand, world)
    if (!route) {
      continue
    }
    const ranked = { id: piece.id, stand, path: route.path, distance: route.length }
    if (!best || ranked.distance < best.distance - 0.5 || (Math.abs(ranked.distance - best.distance) <= 0.5 && ranked.id < best.id)) {
      best = ranked
    }
  }
  return best
}

function routeTo(from: WalkPoint, spot: WalkPoint, world: VisitWorld): { path: WalkPoint[]; length: number } | null {
  const path = walkPath(from, spot, world.rooms, world.stairs)
  const end = path[path.length - 1]
  if (!end || Math.hypot(end.x - spot.x, end.y - spot.y) > 1.5) {
    return null
  }
  return { path, length: pathLength(path) }
}

function pieceById(world: VisitWorld, id: string | null): VisitPiece | undefined {
  if (!id) {
    return undefined
  }
  return world.pieces.find((piece) => piece.id === id)
}

function livingSpot(world: VisitWorld): WalkPoint | null {
  const room = world.rooms.find((placed) => placed.room.id === world.livingRoomId && !placed.room.locked)
  if (!room) {
    return null
  }
  return {
    x: room.rect.x + room.rect.width / 2,
    y: roomFloorLine(room.rect),
    roomId: room.room.id,
  }
}

function feetAlong(state: VisitActivity, speed: number): WalkPoint {
  if (state.phase !== 'walking' || !state.path || !(speed > 0)) {
    return state.feet
  }
  const sample = sampleWalk(state.path, state.elapsedMs - state.walkStartedMs, speed, state.facing)
  return { x: sample.x, y: sample.y, roomId: sample.roomId }
}

function walkDuration(path: readonly WalkPoint[], speed: number): number {
  const length = pathLength(path)
  if (length < 1) {
    return 0
  }
  if (!(speed > 0)) {
    return Number.POSITIVE_INFINITY
  }
  return length / speed
}

function pathUsesStairs(path: readonly WalkPoint[], stairs: readonly Stairway[]): boolean {
  return stairs.some((stair) => {
    const foot = stair.climb[0]
    const head = stair.climb[stair.climb.length - 1]
    if (!foot || !head) {
      return false
    }
    const minY = Math.min(foot.y, head.y)
    const maxY = Math.max(foot.y, head.y)
    return path.some((point) => Math.abs(point.x - foot.x) <= stair.width && point.y > minY + 8 && point.y < maxY - 8)
  })
}

function pathLength(path: readonly WalkPoint[]): number {
  let total = 0
  for (let index = 1; index < path.length; index += 1) {
    const prev = path[index - 1]
    const next = path[index]
    if (prev && next) {
      total += Math.hypot(next.x - prev.x, next.y - prev.y)
    }
  }
  return total
}

function faceToward(feetX: number, pieceX: number, fallback: Facing): Facing {
  const dx = pieceX - feetX
  if (Math.abs(dx) <= 0.5) {
    return fallback
  }
  return dx > 0 ? 1 : -1
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
