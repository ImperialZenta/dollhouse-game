import { describe, expect, it } from 'vitest'
import itemsJson from '../data/items.json'
import visitorsJson from '../data/visitors.json'
import { parseItems } from '../furniture/items'
import {
  NEGATIVE_SPEECH,
  bubbleFaceWorldPx,
  bubblePlateCenter,
  bubbleShows,
  bubbleTextWorldPx,
  goodbyeShows,
  parseSpeech,
  pieceLine,
  speechLines,
} from './speech'
import { parseVisitors } from './visitors'

const LIKED = ['cozy', 'kitchen', 'books']

describe('visitor speech', () => {
  const speech = parseVisitors(visitorsJson).speech

  it('keeps the bubble up for two to three seconds', () => {
    expect(speech.speechMs).toBeGreaterThanOrEqual(2_000)
    expect(speech.speechMs).toBeLessThanOrEqual(3_000)
    expect(bubbleShows('using', 1_000, 1_000, speech.speechMs)).toBe(true)
    expect(bubbleShows('using', 1_000, 1_000 + speech.speechMs - 1, speech.speechMs)).toBe(true)
    expect(bubbleShows('using', 1_000, 1_000 + speech.speechMs, speech.speechMs)).toBe(false)
    expect(bubbleShows('looking', 500, 500, speech.speechMs)).toBe(true)
    expect(bubbleShows('walking', 0, 100, speech.speechMs)).toBe(false)
    expect(bubbleShows('door', 0, 0, speech.speechMs)).toBe(false)
    expect(bubbleShows('settled', 0, 10, speech.speechMs)).toBe(false)
    expect(bubbleShows('using', 1_000, 900, speech.speechMs)).toBe(false)
    expect(goodbyeShows('settled', 1_000, 1_000, speech.speechMs)).toBe(true)
    expect(goodbyeShows('settled', 1_000, 1_000 + speech.speechMs - 1, speech.speechMs)).toBe(true)
    expect(goodbyeShows('settled', 1_000, 1_000 + speech.speechMs, speech.speechMs)).toBe(false)
    expect(goodbyeShows('using', 1_000, 1_000, speech.speechMs)).toBe(false)
    expect(goodbyeShows('leaving', 1_000, 1_000, speech.speechMs)).toBe(false)
  })

  it('names the lamp, and stays kind when nothing matches', () => {
    expect(pieceLine(speech, 'lamp', ['cozy'])).toBe('Ooh, a cosy lamp!')
    expect(pieceLine(speech, 'new-stool', ['cozy'])).toBe('This feels so cosy!')
    expect(pieceLine(speech, 'mystery', ['sittable'])).toBe('This is lovely!')
    expect(speech.looking).toBe('What a lovely house!')
    expect(speech.goodbye).toMatch(/goodbye/i)
    expect(speech.goodbye).toMatch(/thank you/i)
  })

  it('gives every liked piece its own warm line', () => {
    for (const item of parseItems(itemsJson)) {
      const liked = item.tags.some((tag) => LIKED.includes(tag))
      if (!liked) {
        continue
      }
      const line = speech.items[item.id]
      expect(line, item.id).toBeTruthy()
      expect(line).not.toMatch(NEGATIVE_SPEECH)
    }
  })

  it('never uses a negative word', () => {
    for (const line of speechLines(speech)) {
      expect(line).not.toMatch(NEGATIVE_SPEECH)
    }
  })

  it('rejects a scolding line and a bubble that stays too long', () => {
    expect(() =>
      parseSpeech({
        speechMs: 2_500,
        speech: { looking: 'This is bad', warm: 'Hello', items: {}, tags: {} },
      }),
    ).toThrow(/negative/)
    expect(() =>
      parseSpeech({
        speechMs: 4_000,
        speech: { looking: 'Hello', goodbye: 'Hello', warm: 'Hello', items: {}, tags: {} },
      }),
    ).toThrow(/speechMs/)
    expect(() =>
      parseSpeech({
        speechMs: 2_500,
        speech: { looking: 'Hello', warm: 'Hello', items: {}, tags: {} },
      }),
    ).toThrow(/goodbye/)
  })

  it('keeps the words and the happy face readable at the starting zoom', () => {
    expect(bubbleTextWorldPx(1) * 1).toBeGreaterThanOrEqual(20)
    expect(bubbleTextWorldPx(0.5) * 0.5).toBeGreaterThanOrEqual(20)
    expect(bubbleFaceWorldPx(1)).toBeGreaterThanOrEqual(48)
    const spot = bubblePlateCenter({
      feetX: 400,
      nameTop: 400,
      plateWidth: 200,
      plateHeight: 80,
      tail: 12,
      gap: 8,
      viewLeft: 0,
      viewTop: 0,
      viewRight: 800,
      viewBottom: 600,
    })
    expect(spot.x).toBe(400)
    expect(spot.y + 40 + 12).toBeLessThan(400)
    const clipped = bubblePlateCenter({
      feetX: 10,
      nameTop: 30,
      plateWidth: 200,
      plateHeight: 80,
      tail: 12,
      gap: 8,
      viewLeft: 0,
      viewTop: 0,
      viewRight: 800,
      viewBottom: 600,
    })
    expect(clipped.x - 100).toBeGreaterThanOrEqual(8)
    expect(clipped.y - 40).toBeGreaterThanOrEqual(8)
  })
})
