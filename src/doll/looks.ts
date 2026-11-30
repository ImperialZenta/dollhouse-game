import type { DollColours } from './doll'

/** A colour button is a main control, so it is at least this many CSS pixels. */
export const LOOK_BUTTON_CSS_PX = 64

export const LOOK_PARTS = ['skin', 'hair', 'dress'] as const

export type LookPart = (typeof LOOK_PARTS)[number]

export interface LookChoices {
  skin: string
  hair: string
  dress: string
}

export interface LookPalette {
  skin: readonly string[]
  hair: readonly string[]
  dress: readonly string[]
}

const HEX = /^#[0-9a-fA-F]{6}$/

/**
 * Palettes live in looks.json so a later pass can add a colour without code.
 * Saving the choice waits for DH-028. Until then the maker runs on every start.
 */
export function parseLooks(data: unknown): LookPalette {
  if (!isRecord(data)) {
    throw new Error('looks.json must be an object')
  }

  return {
    skin: requiredColours(data, 'skin'),
    hair: requiredColours(data, 'hair'),
    dress: requiredColours(data, 'dress'),
  }
}

export function startingChoices(palette: LookPalette, current: DollColours): LookChoices {
  return {
    skin: pick(palette.skin, current.skin),
    hair: pick(palette.hair, current.hair),
    dress: pick(palette.dress, current.dress),
  }
}

export function chooseLook(
  choices: LookChoices,
  part: LookPart,
  colour: string,
  palette: LookPalette,
): LookChoices {
  if (!palette[part].includes(colour)) {
    return choices
  }
  return { ...choices, [part]: colour }
}

/** Colours the maker does not offer yet. Skin stays a body colour, not a clothing slot. */
export interface FixedColours {
  body: string
  top: string
  shoes: string
  accessory: string
}

export function fixedColours(colours: DollColours): FixedColours {
  return {
    body: colours.body,
    top: colours.top,
    shoes: colours.shoes,
    accessory: colours.accessory,
  }
}

export function coloursFromChoices(choices: LookChoices, fixed: FixedColours): DollColours {
  return {
    skin: choices.skin,
    hair: choices.hair,
    dress: choices.dress,
    body: fixed.body,
    top: fixed.top,
    shoes: fixed.shoes,
    accessory: fixed.accessory,
  }
}

function pick(options: readonly string[], current: string): string {
  if (options.includes(current)) {
    return current
  }
  const first = options[0]
  if (!first) {
    throw new Error('a look row needs a colour')
  }
  return first
}

function requiredColours(entry: Record<string, unknown>, key: LookPart): readonly string[] {
  const value = entry[key]
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`looks.json ${key} needs a list of colours`)
  }

  const colours: string[] = []
  for (const colour of value) {
    if (typeof colour !== 'string' || !HEX.test(colour)) {
      throw new Error(`looks.json ${key} colours must be #RRGGBB`)
    }
    colours.push(colour)
  }
  return colours
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
