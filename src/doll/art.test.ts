import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DOLL_ART_HEIGHT,
  DOLL_ART_HOUSE_SCALE,
  DOLL_ART_SIT_SEAT_ROW,
  DOLL_ART_WIDTH,
  dollArtFiles,
  dollArtUrl,
} from './art'

describe('doll art files', () => {
  it('lists 34 standing and sitting layers on the shared canvas paths', () => {
    const files = dollArtFiles()
    expect(files).toHaveLength(34)
    expect(dollArtUrl('body', null, 'stand')).toBe('/assets/doll/body.png')
    expect(dollArtUrl('dress', 'dress-flare', 'sit')).toBe('/assets/doll/sit/dress/dress-flare.png')
  })

  it('ships every starter PNG at 768 x 1024', () => {
    for (const file of dollArtFiles()) {
      const path = `public${file.url}`
      const bytes = readFileSync(path)
      expect(bytes.subarray(1, 4).toString()).toBe('PNG')
      const width = bytes.readUInt32BE(16)
      const height = bytes.readUInt32BE(20)
      expect({ path, width, height }).toEqual({ path, width: DOLL_ART_WIDTH, height: DOLL_ART_HEIGHT })
    }
  })

  it('draws the 512 masters at half size and seats the sit pose on the chair line', () => {
    expect(DOLL_ART_WIDTH * DOLL_ART_HOUSE_SCALE).toBe(384)
    expect(DOLL_ART_HEIGHT * DOLL_ART_HOUSE_SCALE).toBe(512)
    expect((DOLL_ART_HEIGHT - DOLL_ART_SIT_SEAT_ROW) * DOLL_ART_HOUSE_SCALE).toBe(140)
  })
})
