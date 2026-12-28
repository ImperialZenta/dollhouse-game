import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import { CLOTHING_SLOTS } from './layers'
import {
  chooseDye,
  choosePiece,
  chooseSkin,
  choicesFromLook,
  lookFromChoices,
  parseLooks,
  parseSavedLook,
  startingChoices,
} from './looks'

describe('looks.json', () => {
  it('offers three skin tones and two or three pieces in each slot', () => {
    const catalog = parseLooks(looksJson)
    expect(catalog.skin).toHaveLength(3)
    expect(catalog.dyeColours).toEqual(['#c45c78', '#3d6f99', '#5e8a54', '#e0a33a'])
    for (const slot of CLOTHING_SLOTS) {
      expect(catalog.slots[slot].length).toBeGreaterThanOrEqual(2)
      expect(catalog.slots[slot].length).toBeLessThanOrEqual(3)
      for (const piece of catalog.slots[slot]) {
        expect(piece.areas.length).toBeGreaterThanOrEqual(1)
        expect(piece.areas.length).toBeLessThanOrEqual(2)
        expect(piece.colour).toBe(piece.areas[0]?.colour)
      }
    }
    for (const piece of catalog.slots.dress) {
      expect(piece.areas.map((area) => area.id)).toEqual(['bodice', 'hem'])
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
    expect(look.dyes.dress).toEqual(nextDress.areas.map((area) => area.colour))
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

  it('keeps a dye on the piece when another piece is chosen', () => {
    const catalog = parseLooks(looksJson)
    const start = startingChoices(catalog, dollJson.colours)
    const dyed = chooseDye(start, 'dress-flare', 'hem', '#3d6f99', catalog)
    const flare = lookFromChoices(dyed, catalog, dollJson.colours.body)
    expect(flare.dyes.dress).toEqual(['#c45c78', '#3d6f99'])
    expect(flare.colours.dress).toBe('#c45c78')
    expect(flare.colours.hair).toBe(dollJson.colours.hair)

    const straight = choosePiece(dyed, 'dress', 'dress-straight', catalog)
    const other = lookFromChoices(straight, catalog, dollJson.colours.body)
    expect(other.pieces.dress).toBe('dress-straight')
    expect(other.dyes.dress).toEqual(['#3d6f99', '#5e8a54'])

    const back = choosePiece(straight, 'dress', 'dress-flare', catalog)
    expect(lookFromChoices(back, catalog, dollJson.colours.body).dyes.dress).toEqual(['#c45c78', '#3d6f99'])
    expect(chooseDye(start, 'dress-flare', 'hem', '#000000', catalog)).toBe(start)
    expect(chooseDye(start, 'dress-flare', 'cuff', '#3d6f99', catalog)).toBe(start)
    expect(chooseDye(start, 'dress-missing', 'hem', '#3d6f99', catalog)).toBe(start)
  })

  it('rejects a catalog that is not looks.json', () => {
    expect(() => parseLooks([])).toThrow(/object/)
    expect(() => parseLooks({ skin: ['#ffffff'] })).toThrow(/dyes/)
    expect(() => parseLooks({ skin: ['#ffffff'], dyes: ['#112233'] })).toThrow(/slots/)
    expect(() => parseLooks({ skin: [], slots: {} })).toThrow(/skin/)
    expect(() => parseLooks({ skin: ['pink'], slots: {} })).toThrow(/skin/)
    expect(() =>
      parseLooks({
        skin: ['#ffffff'],
        dyes: ['#112233'],
        slots: { hair: [{ id: 'hair-bob', label: 'Bob', shape: 'bob', colour: '#112233' }] },
      }),
    ).toThrow(/hair/)
    expect(() =>
      parseLooks({
        skin: ['#ffffff'],
        dyes: ['#112233'],
        slots: {
          hair: [
            {
              id: 'hair-bob',
              label: 'Bob',
              shape: 'flare',
              areas: [{ id: 'hair', label: 'Hair', colour: '#112233' }],
            },
            {
              id: 'hair-bun',
              label: 'Bun',
              shape: 'bun',
              areas: [{ id: 'hair', label: 'Hair', colour: '#445566' }],
            },
          ],
        },
      }),
    ).toThrow(/shape/)
    expect(() =>
      parseLooks({
        skin: ['#ffffff'],
        dyes: ['#112233'],
        slots: {
          hair: [
            { id: 'hair-bob', label: 'Bob', shape: 'bob', colour: '#112233' },
            { id: 'hair-bun', label: 'Bun', shape: 'bun', colour: '#445566' },
          ],
        },
      }),
    ).toThrow(/dye areas/)
  })

  it('falls back to the first piece when the current colour is not offered', () => {
    const catalog = parseLooks(looksJson)
    const choices = startingChoices(catalog, { ...dollJson.colours, hair: '#000000' })
    expect(choices.pieces.hair).toBe(catalog.slots.hair[0]?.id)
  })

  it('upgrades an older skin, hair and dress colour look into slots', () => {
    const catalog = parseLooks(looksJson)
    const upgraded = parseSavedLook(
      { colours: { skin: '#c68642', body: dollJson.colours.body, hair: '#a33b24', dress: '#3d6f99' } },
      catalog,
      dollJson.colours.body,
    )
    expect(upgraded).not.toBeNull()
    expect(upgraded?.colours.skin).toBe('#c68642')
    expect(upgraded?.colours.hair).toBe('#a33b24')
    expect(upgraded?.colours.dress).toBe('#3d6f99')
    expect(upgraded?.pieces.hair).toBe('hair-bob')
    expect(upgraded?.pieces.dress).toBe('dress-straight')
    expect(upgraded?.dyes.hair).toEqual(['#a33b24'])
    expect(upgraded?.dyes.dress).toEqual(['#3d6f99', '#3d6f99'])
    expect(upgraded?.pieces.top).toBe('top-shirt')
  })

  it('rebuilds maker choices from the look she is wearing', () => {
    const catalog = parseLooks(looksJson)
    const start = startingChoices(catalog, dollJson.colours)
    const dyed = chooseDye(choosePiece(start, 'hair', 'hair-bun', catalog), 'hair-bun', 'hair', '#3d6f99', catalog)
    const look = lookFromChoices(dyed, catalog, dollJson.colours.body)
    const again = lookFromChoices(choicesFromLook(look, catalog), catalog, dollJson.colours.body)
    expect(again).toEqual(look)
  })
})
