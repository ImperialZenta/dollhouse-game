/**
 * Warm lines a visitor shows while she uses a liked piece or looks around.
 * The words and the two-to-three-second timing live in visitors.json.
 * No line here may scold her or the child.
 */
import type { VisitPhase } from './taste'

/** Smallest speech text at the current zoom, in CSS pixels. */
export const MIN_BUBBLE_TEXT_CSS_PX = 22

/** Happy-face size at the current zoom, in CSS pixels. */
export const MIN_FACE_CSS_PX = 48

const MIN_SPEECH_MS = 2_000
const MAX_SPEECH_MS = 3_000

/**
 * Words a bubble must never use. Checked on the whole visitors.json speech
 * list, so a new line cannot scold by accident.
 */
export const NEGATIVE_SPEECH =
  /\b(no|not|bad|sad|hate|hates|ugly|wrong|fail|failed|failure|empty|boring|never|dont|don't|cant|can't|cannot|worse|worst|mad|angry|yuck|yucky|mess|messy|dirty|broken|stupid|dumb|scared|scary|sorry|disappointed|scold|none|nothing|dull|lonely|cold|awful|terrible|horrid|mean|gross|stinky|boo|poor)\b|oh no/i

export interface SpeechCatalog {
  /** How long a bubble stays up, between two and three seconds. */
  speechMs: number
  /** Said while she looks around with nothing she likes. */
  looking: string
  /** Said when the visit is finished, before she walks to the door. */
  goodbye: string
  /** Said when a liked piece has no line of its own. */
  warm: string
  /** One warm line per item id, such as lamp. */
  items: Readonly<Record<string, string>>
  /** One warm line per taste tag, used when that item has no line. */
  tags: Readonly<Record<string, string>>
}

export type BubbleMood = 'happy' | 'kind'

export function parseSpeech(data: Record<string, unknown>): SpeechCatalog {
  const speechMs = requiredSpeechMs(data)
  if (!isRecord(data.speech)) {
    throw new Error('visitors.json needs speech')
  }
  const speech = data.speech
  const looking = requiredLine(speech.looking, 'looking')
  const goodbye = requiredLine(speech.goodbye, 'goodbye')
  const warm = requiredLine(speech.warm, 'warm')
  const items = requiredLines(speech.items, 'items')
  const tags = requiredLines(speech.tags, 'tags')
  return { speechMs, looking, goodbye, warm, items, tags }
}

/** Every line the bubbles can show, for the "no negative word" check. */
export function speechLines(speech: SpeechCatalog): string[] {
  return [speech.looking, speech.goodbye, speech.warm, ...Object.values(speech.items), ...Object.values(speech.tags)]
}

/**
 * The line for the piece she is using.
 * An item line wins, then a line for one of her matching tags, then the warm line.
 */
export function pieceLine(speech: SpeechCatalog, itemId: string, tags: readonly string[]): string {
  const named = itemId ? speech.items[itemId] : undefined
  if (named) {
    return named
  }
  for (const tag of tags) {
    const line = speech.tags[tag]
    if (line) {
      return line
    }
  }
  return speech.warm
}

/** True from the moment she starts using or looking, until speechMs has passed. */
export function bubbleShows(phase: VisitPhase, phaseStartedMs: number, elapsedMs: number, speechMs: number): boolean {
  if (phase !== 'using' && phase !== 'looking') {
    return false
  }
  return withinSpeech(phaseStartedMs, elapsedMs, speechMs)
}

/**
 * True while she stands at the end of the visit and says goodbye.
 * The same speechMs from visitors.json times this bubble.
 */
export function goodbyeShows(phase: VisitPhase, phaseStartedMs: number, elapsedMs: number, speechMs: number): boolean {
  if (phase !== 'settled') {
    return false
  }
  return withinSpeech(phaseStartedMs, elapsedMs, speechMs)
}

/** World-pixel font size whose CSS size is at least {@link MIN_BUBBLE_TEXT_CSS_PX}. */
export function bubbleTextWorldPx(zoom: number): number {
  return worldPxForCss(MIN_BUBBLE_TEXT_CSS_PX, zoom)
}

/** World-pixel face size whose CSS size is at least {@link MIN_FACE_CSS_PX}. */
export function bubbleFaceWorldPx(zoom: number): number {
  return worldPxForCss(MIN_FACE_CSS_PX, zoom)
}

export interface BubbleSpot {
  /** Plate centre, in world pixels. */
  x: number
  y: number
}

/**
 * Place the plate so the tail sits just above her name, and keep the plate
 * inside the camera view when the room edge would clip it.
 */
export function bubblePlateCenter(input: {
  feetX: number
  nameTop: number
  plateWidth: number
  plateHeight: number
  tail: number
  gap: number
  viewLeft: number
  viewTop: number
  viewRight: number
  viewBottom: number
}): BubbleSpot {
  const gap = input.gap
  const halfW = input.plateWidth / 2
  let x = input.feetX
  const minX = input.viewLeft + gap + halfW
  const maxX = input.viewRight - gap - halfW
  if (minX <= maxX) {
    x = Math.min(maxX, Math.max(minX, x))
  }

  let top = input.nameTop - gap - input.tail - input.plateHeight
  const minTop = input.viewTop + gap
  const maxTop = input.viewBottom - gap - input.tail - input.plateHeight
  if (minTop <= maxTop) {
    top = Math.min(maxTop, Math.max(minTop, top))
  }
  return { x, y: top + input.plateHeight / 2 }
}

function withinSpeech(phaseStartedMs: number, elapsedMs: number, speechMs: number): boolean {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(phaseStartedMs) || !(speechMs > 0)) {
    return false
  }
  const shown = elapsedMs - phaseStartedMs
  return shown >= 0 && shown < speechMs
}

function worldPxForCss(cssPx: number, zoom: number): number {
  const safe = zoom > 0 && Number.isFinite(zoom) ? zoom : 1
  return Math.ceil(cssPx / safe)
}

function requiredSpeechMs(data: Record<string, unknown>): number {
  const value = data.speechMs
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error('visitors.json speechMs must be a positive number of milliseconds')
  }
  if (value < MIN_SPEECH_MS || value > MAX_SPEECH_MS) {
    throw new Error('visitors.json speechMs must be between 2000 and 3000 milliseconds')
  }
  return value
}

function requiredLine(value: unknown, label: string): string {
  if (typeof value !== 'string') {
    throw new Error(`visitors.json speech ${label} must be text`)
  }
  const line = value.trim()
  if (line === '') {
    throw new Error(`visitors.json speech ${label} must be text`)
  }
  if (NEGATIVE_SPEECH.test(line)) {
    throw new Error(`visitors.json speech ${label} uses a negative word`)
  }
  return line
}

function requiredLines(value: unknown, label: string): Record<string, string> {
  if (!isRecord(value)) {
    throw new Error(`visitors.json speech ${label} must be an object`)
  }
  const lines: Record<string, string> = {}
  for (const [key, line] of Object.entries(value)) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) {
      throw new Error(`visitors.json speech ${label} key "${key}" must be a lowercase id`)
    }
    lines[key] = requiredLine(line, `${label}.${key}`)
  }
  return lines
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
