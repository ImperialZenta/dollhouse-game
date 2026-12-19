/**
 * Tinting a placed piece from the small palette in items.json.
 *
 * Eight swatches live in the selection pop-up. A tap changes that piece's
 * fill at once. The rectangle and its outline stay as they were. DH-028
 * writes the colour into the tablet save. A reload still starts from the catalog colour until DH-029.
 */

import { worldClamp } from '../house/layout'

export const SWATCH_CSS_PX = 48

/** Shared grey-box outline. Tint never changes it. */
export const PIECE_OUTLINE = '#3f3a34'

/** The acceptance row is eight swatches. */
export const TINT_COUNT = 8

const HEX = /^#[0-9a-fA-F]{6}$/

export interface Tint {
  name: string
  colour: string
}

export function parseTints(data: unknown): Tint[] {
  if (!isRecord(data) || !Array.isArray(data.tints)) {
    throw new Error('items.json must list tints')
  }
  if (data.tints.length !== TINT_COUNT) {
    throw new Error('items.json needs eight tints')
  }

  const tints: Tint[] = []
  const names = new Set<string>()
  const colours = new Set<string>()
  for (const entry of data.tints) {
    if (!isRecord(entry)) {
      throw new Error('items.json tints must be objects')
    }
    const name = entry.name
    const colour = entry.colour
    if (typeof name !== 'string' || name.trim() === '') {
      throw new Error('items.json tints need a name')
    }
    if (typeof colour !== 'string' || !HEX.test(colour)) {
      throw new Error(`items.json tint ${name} needs a #rrggbb colour`)
    }
    const label = name.trim()
    const canonical = colour.toLowerCase()
    if (names.has(label.toLowerCase())) {
      throw new Error(`items.json repeats the tint name ${label}`)
    }
    if (colours.has(canonical)) {
      throw new Error(`items.json repeats the tint colour ${colour}`)
    }
    names.add(label.toLowerCase())
    colours.add(canonical)
    tints.push({ name: label, colour: canonical })
  }
  return tints
}

/**
 * The palette colour when `chosen` is one of the eight. Any other value
 * leaves the piece as it is.
 */
export function applyTint(current: string, chosen: string, palette: readonly Tint[]): string {
  const match = palette.find((tint) => tint.colour === chosen.toLowerCase())
  return match ? match.colour : current
}

/** Stroke width for a grey-box piece. It follows the width, not the fill. */
export function pieceOutlineWidth(width: number): number {
  if (!Number.isFinite(width) || !(width > 0)) {
    return worldClamp(3)
  }
  return Math.max(worldClamp(3), width * 0.04)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
