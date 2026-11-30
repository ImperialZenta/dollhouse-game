import { describe, expect, it } from 'vitest'
import { figureLayout } from './figure'
import {
  CLOTHING_SLOTS,
  DOLL_LAYERS,
  layerMarks,
  layerParent,
  layerWorld,
  type LayerPose,
} from './layers'
import { previewSamples } from './preview'

describe('layered doll', () => {
  it('draws clothing slots plus a body and a face, back to front', () => {
    expect(CLOTHING_SLOTS).toEqual(['hair', 'top', 'dress', 'shoes', 'accessory'])
    expect(DOLL_LAYERS).toEqual(['body', 'dress', 'shoes', 'top', 'hair', 'face', 'accessory'])
    expect(layerParent('hair')).toBe('head')
    expect(layerParent('face')).toBe('head')
    expect(layerParent('accessory')).toBe('head')
    expect(layerParent('top')).toBe('root')
    expect(layerParent('dress')).toBe('root')
    expect(layerParent('shoes')).toBe('root')
    expect(layerParent('body')).toBe('root')
  })

  it('keeps every layer on the same figure when she walks or climbs', () => {
    const layout = figureLayout(300)
    const marks = layerMarks(layout)
    const standing: LayerPose = { feetX: 40, feetY: 500, facing: 1, headY: layout.head.cy }
    const walked: LayerPose = { feetX: 110, feetY: 500, facing: 1, headY: layout.head.cy }
    const climbed: LayerPose = { feetX: 70, feetY: 280, facing: 1, headY: layout.head.cy }

    expect(marks.map((mark) => mark.id)).toEqual([...DOLL_LAYERS])
    for (const mark of marks) {
      const home = layerWorld(mark, standing)
      const along = layerWorld(mark, walked)
      const up = layerWorld(mark, climbed)
      expect(along.x - home.x).toBeCloseTo(walked.feetX - standing.feetX)
      expect(along.y - home.y).toBeCloseTo(0)
      expect(up.x - home.x).toBeCloseTo(climbed.feetX - standing.feetX)
      expect(up.y - home.y).toBeCloseTo(climbed.feetY - standing.feetY)
    }
  })

  it('bobs only the head layers, and a turn flips every layer together', () => {
    const layout = figureLayout(300)
    const marks = layerMarks(layout)
    const standing: LayerPose = { feetX: 40, feetY: 500, facing: 1, headY: layout.head.cy }
    const bobbed: LayerPose = { ...standing, headY: layout.head.cy + 6 }
    const turned: LayerPose = { ...standing, facing: -1 }

    for (const mark of marks) {
      const home = layerWorld(mark, standing)
      const bob = layerWorld(mark, bobbed)
      const flip = layerWorld(mark, turned)
      const bobDelta = bob.y - home.y
      if (mark.parent === 'head') {
        expect(bobDelta).toBeCloseTo(6)
      } else {
        expect(bobDelta).toBeCloseTo(0)
      }
      expect(flip.x - turned.feetX).toBeCloseTo(-(home.x - standing.feetX))
      expect(flip.y).toBeCloseTo(home.y)
    }
  })

  it('lines the placeholder shapes up into one doll', () => {
    const height = 300
    const layout = figureLayout(height)
    const marks = layerMarks(layout)
    const byId = new Map(marks.map((mark) => [mark.id, mark]))
    const feetY = (id: string) => {
      const mark = byId.get(id as (typeof DOLL_LAYERS)[number])
      if (!mark) {
        throw new Error(`missing ${id}`)
      }
      return mark.parent === 'head' ? layout.head.cy + mark.y : mark.y
    }

    expect(feetY('hair')).toBeGreaterThan(-height)
    expect(feetY('hair')).toBeLessThan(feetY('face'))
    expect(feetY('top')).toBeLessThan(feetY('dress'))
    expect(feetY('dress')).toBeLessThan(feetY('shoes'))
    expect(feetY('shoes')).toBeGreaterThan(-height * 0.08)
    expect(feetY('shoes')).toBeLessThan(0)
    expect(Math.hypot(layout.accessory.cx - layout.head.cx, layout.accessory.cy - layout.head.cy)).toBeGreaterThan(
      layout.head.radius,
    )
    expect(Math.hypot(layout.accessory.cx, layout.accessory.cy - layout.head.cy)).toBeLessThan(layout.head.radius * 1.6)
  })

  it('uses the same layer points for the maker preview', () => {
    const width = 360
    const height = 520
    const samples = previewSamples(width, height)
    const layout = figureLayout(height * 0.86)
    const originX = width / 2
    const feetY = height * 0.94
    for (const mark of layerMarks(layout)) {
      const localY = mark.parent === 'head' ? layout.head.cy + mark.y : mark.y
      expect(samples[mark.id]).toEqual({
        x: Math.round(originX + mark.x),
        y: Math.round(feetY + localY),
      })
    }
    const places = DOLL_LAYERS.map((id) => `${samples[id].x},${samples[id].y}`)
    expect(new Set(places).size).toBe(DOLL_LAYERS.length)
  })
})
