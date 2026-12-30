import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import { CLOTHING_SLOTS } from './layers'
import { lookFromChoices, parseLooks, startingChoices } from './looks'
import {
  outfitBookFromLook,
  parseSavedOutfits,
  randomizeChoices,
  selectedLook,
  withTabLook,
} from './outfits'

describe('outfit tabs and randomize', () => {
  it('starts all three tabs as copies of the current look', () => {
    const catalog = parseLooks(looksJson)
    const look = lookFromChoices(startingChoices(catalog, dollJson.colours), catalog, dollJson.colours.body)
    const book = outfitBookFromLook(look)
    expect(book.selected).toBe(0)
    expect(book.tabs).toHaveLength(3)
    expect(book.tabs[0]).toEqual(look)
    expect(book.tabs[1]).toEqual(look)
    expect(book.tabs[2]).toEqual(look)
    expect(book.tabs[0]).not.toBe(look)
  })

  it('keeps each tab look when another tab changes', () => {
    const catalog = parseLooks(looksJson)
    const look = lookFromChoices(startingChoices(catalog, dollJson.colours), catalog, dollJson.colours.body)
    const changed = { ...look, pieces: { ...look.pieces, dress: 'dress-straight' } }
    const book = withTabLook(outfitBookFromLook(look), 1, changed)
    expect(book.tabs[0]?.pieces.dress).toBe('dress-flare')
    expect(book.tabs[1]?.pieces.dress).toBe('dress-straight')
    expect(selectedLook({ ...book, selected: 1 }).pieces.dress).toBe('dress-straight')
  })

  it('randomizes starter clothes and dyes and leaves skin', () => {
    const catalog = parseLooks(looksJson)
    const start = startingChoices(catalog, dollJson.colours)
    start.skin = catalog.skin[2] ?? start.skin
    const next = randomizeChoices(start, catalog, () => 0.99)
    expect(next.skin).toBe(start.skin)
    for (const slot of CLOTHING_SLOTS) {
      const piece = catalog.slots[slot].at(-1)
      expect(piece).toBeDefined()
      expect(next.pieces[slot]).toBe(piece?.id)
      for (const area of piece?.areas ?? []) {
        expect(catalog.dyeColours).toContain(next.dyes[piece?.id ?? '']?.[area.id])
      }
    }
  })

  it('copies a one-look save into all three tabs', () => {
    const catalog = parseLooks(looksJson)
    const look = lookFromChoices(startingChoices(catalog, dollJson.colours), catalog, dollJson.colours.body)
    const book = parseSavedOutfits(undefined, look, catalog, dollJson.colours.body)
    expect(book?.tabs[0]).toEqual(look)
    expect(book?.tabs[1]).toEqual(look)
    expect(book?.tabs[2]).toEqual(look)
    expect(parseSavedOutfits({ selected: 1, tabs: [look] }, look, catalog, dollJson.colours.body)).toBeNull()
  })
})
