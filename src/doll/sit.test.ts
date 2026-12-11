import { describe, expect, it } from 'vitest'
import itemsJson from '../data/items.json'
import { parseItems } from '../furniture/items'
import { approachOn, canSit, seatOn, SITTABLE_ITEM_IDS, standBeside } from './sit'

describe('which pieces offer Sit', () => {
  it('names only the chair, the sofa and the bed', () => {
    expect([...SITTABLE_ITEM_IDS].sort()).toEqual(['bed', 'chair', 'sofa'])
    const offered = parseItems(itemsJson)
      .filter((item) => canSit(item.id))
      .map((item) => item.id)
      .sort()
    expect(offered).toEqual(['bed', 'chair', 'sofa'])
  })

  it('does not offer Sit on any other catalog piece', () => {
    const refused = parseItems(itemsJson)
      .map((item) => item.id)
      .filter((id) => !canSit(id))
      .sort()
    expect(refused).toEqual(['bookshelf', 'desk', 'fridge', 'lamp', 'plant', 'rug', 'stove', 'table', 'wardrobe'])
    expect(canSit('table')).toBe(false)
    expect(canSit('')).toBe(false)
  })
})

describe('seat', () => {
  const chair = { left: 100, width: 40, height: 80, floorY: 500 }

  it('puts her on the piece, above the floor and below the top', () => {
    const seat = seatOn(chair)
    expect(seat.x).toBe(120)
    expect(seat.y).toBeLessThan(chair.floorY)
    expect(seat.y).toBeGreaterThan(chair.floorY - chair.height)
  })

  it('walks her to the middle of the piece on the floor', () => {
    expect(approachOn(chair)).toEqual({ x: 120, y: 500 })
  })
})

describe('stand beside a piece that is gone', () => {
  const chair = { left: 200, width: 50, height: 80, floorY: 400 }
  const room = { left: 0, right: 800 }

  it('stands on the floor, never at the old seat height', () => {
    const spot = standBeside(chair, room, 16)
    expect(spot.y).toBe(chair.floorY)
    expect(spot.y).not.toBe(seatOn(chair).y)
  })

  it('stands to the side with more room, clear of the piece', () => {
    const spot = standBeside(chair, room, 16)
    expect(spot.x).toBeGreaterThanOrEqual(chair.left + chair.width)
    expect(spot.x).toBeLessThanOrEqual(room.right)
  })

  it('uses the left side when the right side would leave the room', () => {
    const spot = standBeside(chair, { left: 0, right: 240 }, 16)
    expect(spot.x).toBeLessThanOrEqual(chair.left)
    expect(spot.y).toBe(chair.floorY)
  })

  it('stays on the floor inside the room when the piece fills it', () => {
    const wide = { left: 0, width: 800, height: 40, floorY: 400 }
    const spot = standBeside(wide, room, 16)
    expect(spot.y).toBe(wide.floorY)
    expect(spot.x).toBeGreaterThanOrEqual(room.left)
    expect(spot.x).toBeLessThanOrEqual(room.right)
  })
})
