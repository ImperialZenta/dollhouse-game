import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DOLL_ART_HEIGHT, DOLL_ART_WIDTH } from './art'
import { legArtFiles, LEG_PIVOTS } from './legArt'

describe('paper-puppet leg art', () => {
  it('ships separate 768 x 1024 leg pieces and hip pivots', () => {
    for (const file of legArtFiles()) {
      const bytes = readFileSync(`public${file.url}`)
      expect(bytes.subarray(1, 4).toString()).toBe('PNG')
      expect(bytes.readUInt32BE(16)).toBe(DOLL_ART_WIDTH)
      expect(bytes.readUInt32BE(20)).toBe(DOLL_ART_HEIGHT)
    }
    const pivots = JSON.parse(readFileSync('public/assets/doll/leg-pivots.json', 'utf8')) as typeof LEG_PIVOTS
    expect(pivots.left.x).toBe(LEG_PIVOTS.left.x)
    expect(pivots.right.foot.y).toBe(LEG_PIVOTS.right.foot.y)
  })

  it('uses a standing body with the legs removed and the arms still baked in', () => {
    const body = readFileSync('public/assets/doll/body.png')
    expect(body.readUInt32BE(16)).toBe(DOLL_ART_WIDTH)
    expect(body.readUInt32BE(20)).toBe(DOLL_ART_HEIGHT)
    expect(body.byteLength).toBeLessThan(136279)
  })
})
