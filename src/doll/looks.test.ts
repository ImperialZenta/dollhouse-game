import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import { chooseLook, coloursFromChoices, fixedColours, parseLooks, startingChoices } from './looks'

describe('looks.json', () => {
  it('offers three skin tones, four hair colours and four dress colours', () => {
    const palette = parseLooks(looksJson)
    expect(palette.skin).toHaveLength(3)
    expect(palette.hair).toHaveLength(4)
    expect(palette.dress).toHaveLength(4)
  })

  it('starts on the doll.json colours when they are in the palette', () => {
    const palette = parseLooks(looksJson)
    const choices = startingChoices(palette, dollJson.colours)
    expect(choices.skin).toBe(dollJson.colours.skin)
    expect(choices.hair).toBe(dollJson.colours.hair)
    expect(choices.dress).toBe(dollJson.colours.dress)
    expect(coloursFromChoices(choices, fixedColours(dollJson.colours))).toEqual(dollJson.colours)
  })

  it('changes one row and leaves the others', () => {
    const palette = parseLooks(looksJson)
    const start = startingChoices(palette, dollJson.colours)
    const nextDress = palette.dress[1]
    if (!nextDress) {
      throw new Error('missing dress colour')
    }
    const chosen = chooseLook(start, 'dress', nextDress, palette)
    expect(chosen.dress).toBe(nextDress)
    expect(chosen.skin).toBe(start.skin)
    expect(chosen.hair).toBe(start.hair)
    expect(chooseLook(start, 'dress', '#000000', palette)).toBe(start)
  })

  it('rejects a palette that is not looks.json', () => {
    expect(() => parseLooks([])).toThrow(/object/)
    expect(() => parseLooks({ skin: ['#ffffff'] })).toThrow(/hair/)
    expect(() => parseLooks({ skin: [], hair: ['#ffffff'], dress: ['#ffffff'] })).toThrow(/skin/)
    expect(() => parseLooks({ skin: ['pink'], hair: ['#ffffff'], dress: ['#ffffff'] })).toThrow(/skin/)
  })

  it('falls back to the first colour when the current one is not offered', () => {
    const palette = parseLooks(looksJson)
    const choices = startingChoices(palette, { ...dollJson.colours, hair: '#000000' })
    expect(choices.hair).toBe(palette.hair[0])
  })
})
