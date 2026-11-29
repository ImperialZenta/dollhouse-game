import { describe, expect, it } from 'vitest'
import type { PlacedPixelRoom } from './layout'
import { frameRoomOnScreen, lockButtonRect, roomNearestMiddle } from './roomLock'

function room(id: string, x: number, y: number, width: number, height: number): PlacedPixelRoom {
  return {
    room: {
      id,
      name: id,
      level: 'lower',
      size: { width: 1, height: 1 },
      colour: '#ffffff',
      locked: false,
    },
    rect: { x, y, width, height },
  }
}

describe('lock button', () => {
  it('sits in the bottom corner and is at least 64 CSS px across', () => {
    const button = lockButtonRect(1280, 800)

    expect(button.width).toBeGreaterThanOrEqual(64)
    expect(button.height).toBeGreaterThanOrEqual(64)
    expect(button.x + button.width).toBeGreaterThan(1280 - 40)
    expect(button.y + button.height).toBeGreaterThan(800 - 40)
    expect(button.x).toBeGreaterThan(1280 / 2)
    expect(button.y).toBeGreaterThan(800 / 2)
  })
})

describe('which room is held', () => {
  const rooms = [room('living-room', 0, 400, 500, 300), room('kitchen', 530, 400, 300, 300), room('bedroom', 0, 40, 500, 300)]

  it('holds the room nearest the middle of the screen', () => {
    expect(roomNearestMiddle(rooms, 200, 500)?.room.id).toBe('living-room')
    expect(roomNearestMiddle(rooms, 700, 500)?.room.id).toBe('kitchen')
    expect(roomNearestMiddle(rooms, 100, 80)?.room.id).toBe('bedroom')
  })
})

describe('room framing', () => {
  it('glides until the room covers the view, with the room middle at the screen middle', () => {
    const rect = { x: 120, y: 80, width: 640, height: 360 }
    const viewWidth = 1280
    const viewHeight = 800
    const frame = frameRoomOnScreen(rect, viewWidth, viewHeight)

    expect(viewWidth / frame.zoom).toBeLessThanOrEqual(rect.width + 1e-6)
    expect(viewHeight / frame.zoom).toBeLessThanOrEqual(rect.height + 1e-6)
    expect(frame.scrollX + viewWidth / 2).toBeCloseTo(rect.x + rect.width / 2)
    expect(frame.scrollY + viewHeight / 2).toBeCloseTo(rect.y + rect.height / 2)
    expect(frame.zoom).toBeGreaterThan(1)
  })
})
