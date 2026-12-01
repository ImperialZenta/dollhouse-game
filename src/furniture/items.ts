/**
 * Furniture the child can browse.
 *
 * Pieces live in src/data/items.json. Width runs along the floor and height
 * is how tall the grey box stands, in the same units as a room in rooms.json.
 * Tags are taste words such as cozy, kitchen, books and sittable. A new tag
 * in the JSON needs no code change.
 */

export interface ItemSize {
  width: number
  height: number
}

export interface FurnitureItem {
  id: string
  name: string
  size: ItemSize
  colour: string
  tags: readonly string[]
}

const HEX = /^#[0-9a-fA-F]{6}$/
const ITEM_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const TAG = /^[a-z][a-z-]*$/

export function parseItems(data: unknown): FurnitureItem[] {
  if (!isRecord(data) || !Array.isArray(data.items)) {
    throw new Error('items.json must be a list of items')
  }

  const items = data.items.map((entry, index) => parseItem(entry, index))
  const seen = new Set<string>()
  for (const item of items) {
    if (seen.has(item.id)) {
      throw new Error(`items.json repeats the id ${item.id}`)
    }
    seen.add(item.id)
  }
  return items
}

function parseItem(entry: unknown, index: number): FurnitureItem {
  if (!isRecord(entry)) {
    throw new Error(`items.json item ${index + 1} must be an object`)
  }

  const id = requiredString(entry, 'id', index)
  if (!ITEM_ID.test(id)) {
    throw new Error(`items.json item ${index + 1} has a bad id`)
  }

  const name = requiredString(entry, 'name', index)
  const colour = requiredString(entry, 'colour', index)
  if (!HEX.test(colour)) {
    throw new Error(`items.json item ${name} needs a #rrggbb colour`)
  }

  return {
    id,
    name,
    size: parseSize(entry.size, name),
    colour,
    tags: parseTags(entry.tags, name),
  }
}

function parseSize(value: unknown, name: string): ItemSize {
  if (!isRecord(value) || !isPositive(value.width) || !isPositive(value.height)) {
    throw new Error(`items.json item ${name} needs a width and height above 0`)
  }
  return { width: value.width, height: value.height }
}

function parseTags(value: unknown, name: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`items.json item ${name} needs at least one tag`)
  }

  const tags: string[] = []
  for (const tag of value) {
    if (typeof tag !== 'string' || !TAG.test(tag)) {
      throw new Error(`items.json item ${name} has a bad tag`)
    }
    if (!tags.includes(tag)) {
      tags.push(tag)
    }
  }
  return tags
}

function requiredString(entry: Record<string, unknown>, key: string, index: number): string {
  const value = entry[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`items.json item ${index + 1} needs a ${key}`)
  }
  return value.trim()
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
