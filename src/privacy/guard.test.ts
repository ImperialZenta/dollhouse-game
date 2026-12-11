import { describe, expect, it } from 'vitest'
import {
  externalAddresses,
  foreignStorageKeys,
  privacyFindings,
  requestLeavesTheGame,
  trackingHits,
  unexpectedStorage,
} from './guard'

describe('private by design', () => {
  it('finds a planted phrase, an outside address, and extra storage in a sample', () => {
    const phrase = ['sign', '-in'].join('')
    const tracking = ['window.', 'g', 'tag', '("page")'].join('')
    const outside = ['https://', 'cdn.example/', 'lib.js'].join('')
    const stored = ['session', 'Storage'].join('')
    const write = ['set', 'Item'].join('')
    const sample = `<script src="${outside}"></script> ${phrase} ${tracking} ${stored}.${write}('other', '1')`

    expect(trackingHits(sample)).toEqual(expect.arrayContaining([phrase]))
    expect(trackingHits(sample).some((hit) => hit.includes('('))).toBe(true)
    expect(externalAddresses(sample)).toContain(outside)
    expect(unexpectedStorage('src/main.ts', sample)).toContain(stored)
    expect(foreignStorageKeys(sample)).toEqual(['other'])
    expect(privacyFindings('src/main.ts', sample).length).toBeGreaterThan(0)
  })

  it('allows the save module to use local storage and an SVG namespace', () => {
    const local = ['local', 'Storage'].join('')
    const svg = 'http://www.w3.org/2000/svg'
    expect(unexpectedStorage('src/save/progress.ts', `window.${local}`)).toEqual([])
    expect(unexpectedStorage('src/main.ts', `window.${local}`)).toEqual([local])
    expect(externalAddresses(`document.createElementNS('${svg}', 'svg')`)).toEqual([])
    expect(trackingHits('the doll wears a dress in the living room')).toEqual([])
  })

  it('treats same-host files as the game and another site as leaving', () => {
    const home = ['http://', '127.0.0.1:4173'].join('')
    const outside = ['https://', 'cdn.example/', 'lib.js'].join('')
    expect(requestLeavesTheGame(`${home}/assets/index.js`, home)).toBe(false)
    expect(requestLeavesTheGame(`${home}/favicon.ico`, home)).toBe(false)
    expect(requestLeavesTheGame(`blob:${home}/picture`, home)).toBe(false)
    expect(requestLeavesTheGame('data:image/png;base64,abc', home)).toBe(false)
    expect(requestLeavesTheGame(outside, home)).toBe(true)
  })
})
