import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import { CLOTHING_SLOTS } from './layers'
import {
  choosePiece,
  chooseSkin,
  lookFromChoices,
  parseLooks,
  startingChoices,
} from './looks'

describe('looks.json', () => {
  it('offers three skin tones and two or three pieces in each slot', () => {
    const catalog = parseLooks(looksJson)
    expect(catalog.skin).toHaveLength(3)
    for (const slot of CLOTHING_SLOTS) {
      expect(catalog.slots[slot].length).toBeGreaterThanOrEqual(2)
      expect(catalog.slots[slot].length).toBeLessThanOrEqual(3)
    }
  })

  it('starts on the doll.json colours when a piece uses that colour', () => {
    const catalog = parseLooks(looksJson)
    const choices = startingChoices(catalog, dollJson.colours)
    const look = lookFromChoices(choices, catalog, dollJson.colours.body)
    expect(choices.skin).toBe(dollJson.colours.skin)
    expect(look.colours).toEqual(dollJson.colours)
    expect(look.pieces).toEqual({
      hair: 'hair-bob',
      top: 'top-shirt',
      dress: 'dress-flare',
      shoes: 'shoes-flats',
      accessory: 'accessory-bow',
    })
  })

  it('changes one piece and leaves the other slots', () => {
    const catalog = parseLooks(looksJson)
    const start = startingChoices(catalog, dollJson.colours)
    const nextDress = catalog.slots.dress[1]
    if (!nextDress) {
      throw new Error('missing dress piece')
    }
    const chosen = choosePiece(start, 'dress', nextDress.id, catalog)
    const look = lookFromChoices(chosen, catalog, dollJson.colours.body)
    expect(chosen.pieces.dress).toBe(nextDress.id)
    expect(chosen.pieces.hair).toBe(start.pieces.hair)
    expect(chosen.pieces.shoes).toBe(start.pieces.shoes)
    expect(chosen.skin).toBe(start.skin)
    expect(look.colours.dress).toBe(nextDress.colour)
    expect(look.colours.hair).toBe(dollJson.colours.hair)
    expect(look.shapes.dress).toBe(nextDress.shape)
    expect(choosePiece(start, 'dress', 'dress-missing', catalog)).toBe(start)
  })

  it('changes skin and leaves the pieces', () => {
    const catalog = parseLooks(looksJson)
    const start = startingChoices(catalog, dollJson.colours)
    const nextSkin = catalog.skin[1]
    if (!nextSkin) {
      throw new Error('missing skin colour')
    }
    const chosen = chooseSkin(start, nextSkin, catalog)
    expect(chosen.skin).toBe(nextSkin)
    expect(chosen.pieces).toEqual(start.pieces)
    expect(chooseSkin(start, '#000000', catalog)).toBe(start)
  })

  it('rejects a catalog that is not looks.json', () => {
    expect(() => parseLooks([])).toThrow(/object/)
    expect(() => parseLooks({ skin: ['#ffffff'] })).toThrow(/slots/)
    expect(() => parseLooks({ skin: [], slots: {} })).toThrow(/skin/)
    expect(() => parseLooks({ skin: ['pink'], slots: {} })).toThrow(/skin/)
    expect(() =>
      parseLooks({
        skin: ['#ffffff'],
        slots: { hair: [{ id: 'hair-bob', label: 'Bob', shape: 'bob', colour: '#112233' }] },
      }),
    ).toThrow(/hair/)
    expect(() =>
      parseLooks({
        skin: ['#ffffff'],
        slots: {
          hair: [
            { id: 'hair-bob', label: 'Bob', shape: 'flare', colour: '#112233' },
            { id: 'hair-bun', label: 'Bun', shape: 'bun', colour: '#445566' },
          ],
        },
      }),
    ).toThrow(/shape/)
  })

  it('falls back to the first piece when the current colour is not offered', () => {
    const catalog = parseLooks(looksJson)
    const choices = startingChoices(catalog, { ...dollJson.colours, hair: '#000000' })
    expect(choices.pieces.hair).toBe(catalog.slots.hair[0]?.id)
  })
})
