import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import dollJson from '../data/doll.json'
import visitorsJson from '../data/visitors.json'
import { dollArtUrl } from '../doll/art'
import { parseDoll } from '../doll/doll'
import { DOLL_LAYERS } from '../doll/layers'
import { coloursUnlike, parseVisitors, visitorLook } from './visitors'

describe('visitors.json', () => {
  const rules = parseVisitors(visitorsJson)
  const player = parseDoll(dollJson).colours

  it('lists three visitor types and the arrival timings', () => {
    expect(rules.visitors.map((visitor) => visitor.id)).toEqual(['lila', 'nia', 'bea'])
    expect(rules.visitors.map((visitor) => visitor.name)).toEqual(['Lila', 'Nia', 'Bea'])
    expect(rules.visitors.map((visitor) => visitor.likes)).toEqual([['cozy'], ['kitchen'], ['books']])
    expect(rules.firstArrivalMs).toBe(30_000)
    expect(rules.afterLeaveMs).toBe(60_000)
    expect(rules.doorbellMs).toBe(1_000)
    expect(rules.useMs).toBe(4_000)
    expect(rules.lookAroundMs).toBe(3_000)
    expect(rules.maxStops).toBe(3)
    expect(rules.speech.speechMs).toBe(2_500)
    expect(rules.fadeMs).toBe(1_000)
    expect(rules.speech.items.lamp).toBe('Ooh, a cosy lamp!')
    expect(rules.speech.looking).toBe('What a lovely house!')
    expect(rules.speech.goodbye).toBe('Goodbye, and thank you!')
  })

  it('wears colours that differ from the child doll on every channel', () => {
    for (const visitor of rules.visitors) {
      const look = visitorLook(visitor, player)
      expect(look.colours.skin).not.toBe(player.skin)
      expect(look.colours.body).not.toBe(player.body)
      expect(look.colours.hair).not.toBe(player.hair)
      expect(look.colours.top).not.toBe(player.top)
      expect(look.colours.dress).not.toBe(player.dress)
      expect(look.colours.shoes).not.toBe(player.shoes)
      expect(look.colours.accessory).not.toBe(player.accessory)
      expect(look.dyes.dress).toEqual([look.colours.dress])
    }
  })

  it('dresses visiting dolls in starter art with clothes and shoes in front of the body', () => {
    expect(DOLL_LAYERS.indexOf('body')).toBeLessThan(DOLL_LAYERS.indexOf('dress'))
    expect(DOLL_LAYERS.indexOf('body')).toBeLessThan(DOLL_LAYERS.indexOf('shoes'))
    for (const visitor of rules.visitors) {
      const look = visitorLook(visitor, player)
      expect(look.pieces).toEqual({
        hair: `hair-${visitor.shapes.hair}`,
        top: `top-${visitor.shapes.top}`,
        dress: `dress-${visitor.shapes.dress}`,
        shoes: `shoes-${visitor.shapes.shoes}`,
        accessory: `accessory-${visitor.shapes.accessory}`,
      })
      for (const pose of ['stand', 'sit'] as const) {
        expect(existsSync(`public${dollArtUrl('body', null, pose)}`)).toBe(true)
        expect(existsSync(`public${dollArtUrl('dress', look.pieces.dress, pose)}`)).toBe(true)
        expect(existsSync(`public${dollArtUrl('shoes', look.pieces.shoes, pose)}`)).toBe(true)
      }
    }
  })

  it('replaces a channel when the child is already wearing that colour', () => {
    const guest = rules.visitors[0]
    if (!guest) {
      throw new Error('visitors.json needs a first visitor')
    }
    const matched = coloursUnlike(guest.colours, guest.colours)
    expect(matched.dress).not.toBe(guest.colours.dress)
    expect(matched.hair).not.toBe(guest.colours.hair)
    expect(matched.skin).not.toBe(guest.colours.skin)
    const kept = coloursUnlike(
      { ...player, dress: '#000000' },
      guest.colours,
    )
    expect(kept.dress).toBe(guest.colours.dress)
  })

  it('rejects a file that is missing visitors or timings', () => {
    expect(() => parseVisitors({})).toThrow(/visitors/)
    expect(() => parseVisitors({ visitors: [{ id: 'a' }] })).toThrow(/name/)
    expect(() =>
      parseVisitors({
        visitors: rules.visitors,
        firstArrivalMs: 0,
        afterLeaveMs: 60_000,
        doorbellMs: 1_000,
      }),
    ).toThrow(/firstArrivalMs/)
  })
})
