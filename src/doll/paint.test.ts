import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import { figureLayout } from './figure'
import { CLOTHING_SLOTS, layerMarks, type ClothingSlot } from './layers'
import {
  ACCESSORY_SHAPES,
  DRESS_SHAPES,
  HAIR_SHAPES,
  SHOE_SHAPES,
  TOP_SHAPES,
  type PieceShapes,
  type SlotDyes,
} from './looks'
import type { DollColours } from './doll'
import { dressHemLocalY, paintLayer, type Pen } from './paint'

interface Circle {
  x: number
  y: number
  r: number
}

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

interface Recorded {
  circles: Circle[]
  rects: Rect[]
  polygons: { x: number; y: number }[][]
}

const SHAPES: Record<ClothingSlot, readonly string[]> = {
  hair: HAIR_SHAPES,
  top: TOP_SHAPES,
  dress: DRESS_SHAPES,
  shoes: SHOE_SHAPES,
  accessory: ACCESSORY_SHAPES,
}

describe('wardrobe piece shapes', () => {
  it('paints a different placeholder for each piece, still covering that layer', () => {
    const layout = figureLayout(300)
    const marks = new Map(layerMarks(layout).map((mark) => [mark.id, mark]))

    for (const slot of CLOTHING_SLOTS) {
      const mark = marks.get(slot)
      if (!mark) {
        throw new Error(`missing ${slot}`)
      }
      const drawn = SHAPES[slot].map((shape) => paintSlot(slot, shape))
      for (const recorded of drawn) {
        expect(covers(mark.x, mark.y, recorded)).toBe(true)
      }
      expect(new Set(drawn.map((recorded) => JSON.stringify(recorded))).size).toBe(SHAPES[slot].length)
    }
  })

  it('paints a dress bodice and hem as separate dye areas', () => {
    const layout = figureLayout(300)
    const markY = layout.dress.topY / 2
    const shoeTop = Math.min(layout.shoes.left.y, layout.shoes.right.y)

    for (const shape of DRESS_SHAPES) {
      const recorded = blankColours()
      const shapes: PieceShapes = {
        hair: 'bob',
        top: 'shirt',
        dress: shape,
        shoes: 'flats',
        accessory: 'bow',
      }
      paintLayer(
        'dress',
        colourPen(recorded),
        layout,
        dollJson.colours,
        shapes,
        flatDyes({ ...dollJson.colours, dress: '#c45c78' }, ['#c45c78', '#3d6f99']),
      )
      expect(recorded.polygons).toHaveLength(2)
      const bodice = recorded.polygons[0]
      const hem = recorded.polygons[1]
      if (!bodice || !hem) {
        throw new Error('the dress dye areas are missing')
      }
      expect(bodice.colour).toBe('#c45c78')
      expect(hem.colour).toBe('#3d6f99')
      expect(pointInPolygon(0, markY, bodice.points)).toBe(true)
      expect(pointInPolygon(0, markY, hem.points)).toBe(false)
      const hemY = dressHemLocalY(layout.dress, shape)
      expect(hemY).toBeLessThan(shoeTop)
      expect(pointInPolygon(0, hemY, hem.points)).toBe(true)
      expect(pointInPolygon(0, hemY, bodice.points)).toBe(false)
    }
  })
})

function paintSlot(slot: ClothingSlot, shape: string): Recorded {
  const recorded = blank()
  const shapes: PieceShapes = {
    hair: 'bob',
    top: 'shirt',
    dress: 'flare',
    shoes: 'flats',
    accessory: 'bow',
  }
  if (slot === 'hair' && isShape(shape, HAIR_SHAPES)) {
    shapes.hair = shape
  } else if (slot === 'top' && isShape(shape, TOP_SHAPES)) {
    shapes.top = shape
  } else if (slot === 'dress' && isShape(shape, DRESS_SHAPES)) {
    shapes.dress = shape
  } else if (slot === 'shoes' && isShape(shape, SHOE_SHAPES)) {
    shapes.shoes = shape
  } else if (slot === 'accessory' && isShape(shape, ACCESSORY_SHAPES)) {
    shapes.accessory = shape
  }
  paintLayer(slot, recordingPen(recorded), figureLayout(300), dollJson.colours, shapes, flatDyes(dollJson.colours))
  return recorded
}

function flatDyes(colours: DollColours, dress: readonly string[] = [colours.dress]): SlotDyes {
  return {
    hair: [colours.hair],
    top: [colours.top],
    dress,
    shoes: [colours.shoes],
    accessory: [colours.accessory],
  }
}

function isShape<S extends string>(shape: string, allowed: readonly S[]): shape is S {
  return (allowed as readonly string[]).includes(shape)
}

function covers(x: number, y: number, recorded: Recorded): boolean {
  for (const circle of recorded.circles) {
    const dx = x - circle.x
    const dy = y - circle.y
    if (dx * dx + dy * dy <= circle.r * circle.r) {
      return true
    }
  }
  for (const rect of recorded.rects) {
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
      return true
    }
  }
  return recorded.polygons.some((polygon) => pointInPolygon(x, y, polygon))
}

function pointInPolygon(x: number, y: number, points: { x: number; y: number }[]): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const pi = points[i]
    const pj = points[j]
    if (!pi || !pj || pi.y === pj.y) {
      continue
    }
    const intersect = pi.y > y !== pj.y > y && x < ((pj.x - pi.x) * (y - pi.y)) / (pj.y - pi.y) + pi.x
    if (intersect) {
      inside = !inside
    }
  }
  return inside
}

interface ColouredPolygon {
  colour: string | null
  points: { x: number; y: number }[]
}

function blank(): Recorded {
  return { circles: [], rects: [], polygons: [] }
}

function blankColours(): { polygons: ColouredPolygon[] } {
  return { polygons: [] }
}

function colourPen(recorded: { polygons: ColouredPolygon[] }): Pen {
  let path: { x: number; y: number }[] = []
  let colour: string | null = null
  return {
    fillStyle(value: number): void {
      colour = `#${value.toString(16).padStart(6, '0')}`
    },
    lineStyle(): void {},
    fillRoundedRect(): void {},
    strokeRoundedRect(): void {},
    fillCircle(): void {},
    strokeCircle(): void {},
    beginPath(): void {
      path = []
    },
    moveTo(x: number, y: number): void {
      path = [{ x, y }]
    },
    lineTo(x: number, y: number): void {
      path.push({ x, y })
    },
    arc(): void {},
    closePath(): void {},
    fillPath(): void {
      recorded.polygons.push({ colour, points: path.map((point) => ({ ...point })) })
    },
    strokePath(): void {},
  }
}

function recordingPen(recorded: Recorded): Pen {
  let path: { x: number; y: number }[] = []
  return {
    fillStyle(): void {},
    lineStyle(): void {},
    fillRoundedRect(x: number, y: number, width: number, height: number): void {
      recorded.rects.push({ x, y, width, height })
    },
    strokeRoundedRect(): void {},
    fillCircle(x: number, y: number, radius: number): void {
      recorded.circles.push({ x, y, r: radius })
    },
    strokeCircle(): void {},
    beginPath(): void {
      path = []
    },
    moveTo(x: number, y: number): void {
      path = [{ x, y }]
    },
    lineTo(x: number, y: number): void {
      path.push({ x, y })
    },
    arc(): void {},
    closePath(): void {},
    fillPath(): void {
      recorded.polygons.push(path.map((point) => ({ ...point })))
    },
    strokePath(): void {},
  }
}
