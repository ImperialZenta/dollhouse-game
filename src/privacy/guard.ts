/**
 * DH-032. Play may load only this game's own files, and the browser may
 * keep only the one save record. The phrases this check looks for are
 * stored in pieces so the check itself does not add them to the source.
 */
import { SAVE_STORAGE_KEY } from '../save/progress'

const SAVE_SOURCE = 'src/save/progress.ts'

const LOCAL_STORAGE = ['local', 'Storage'].join('')

/** Phrases the source must not contain. Stored in pieces so this file stays clear of them. */
const TRACKING_PARTS: readonly (readonly string[])[] = [
  ['\\b', 'sign', '[- ]?', 'ins?', '\\b'],
  ['\\b', 'log', '[- ]?', 'ins?', '\\b'],
  ['\\b', 'acc', 'ounts?', '\\b'],
  ['\\b', 'pass', 'words?', '\\b'],
  ['\\b', 'o', 'auth\\b'],
  ['\\b', 'ana', 'lytics\\b'],
  ['\\b', 'adver', 'tis', 'ing\\b'],
  ['\\b', 'ad', 'sense\\b'],
  ['\\b', 'double', 'click\\b'],
  ['g', 'tag', '\\s*\\('],
  ['google', 'tag', 'manager'],
  ['google', '-', 'ana', 'lytics'],
]

const STORAGE_PARTS: readonly (readonly string[])[] = [
  ['local', 'Storage'],
  ['session', 'Storage'],
  ['indexed', 'DB'],
  ['document', '.cookie'],
  ['open', 'Database'],
  ['caches', '.open'],
  ['service', 'Worker'],
]

const ABSOLUTE_URL = /(?:https?|wss?):\/\/[^\s'"`<>)\\]+/g

const PROTOCOL_RELATIVE = /(?:\bsrc|\bhref)\s*=\s*(['"])(\/\/[^'"]+)\1/gi

function trackingPatterns(): RegExp[] {
  return TRACKING_PARTS.map((parts) => new RegExp(parts.join(''), 'i'))
}

export function trackingHits(text: string): string[] {
  const found: string[] = []
  for (const pattern of trackingPatterns()) {
    const match = text.match(pattern)
    if (match?.[0]) found.push(match[0])
  }
  return found
}

function isXmlNamespace(url: string): boolean {
  return url.startsWith('http://www.w3.org/') || url.startsWith('https://www.w3.org/')
}

/** Absolute addresses in source, other than an XML namespace such as SVG. */
export function outsideUrls(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(ABSOLUTE_URL)) {
    const url = match[0]
    if (!isXmlNamespace(url)) found.push(url)
  }
  return found
}

/** A script or stylesheet address that points at another site. */
export function externalAddresses(text: string): string[] {
  const found = new Set<string>(outsideUrls(text))
  for (const match of text.matchAll(PROTOCOL_RELATIVE)) {
    if (match[2]) found.add(match[2])
  }
  return [...found]
}

export function storageApis(text: string): string[] {
  const found: string[] = []
  for (const parts of STORAGE_PARTS) {
    const name = parts.join('')
    if (text.includes(name)) found.push(name)
  }
  return found
}

/**
 * Browser storage outside the one save module.
 * The save module may use local storage and nothing else.
 */
export function unexpectedStorage(relativePath: string, text: string): string[] {
  const apis = storageApis(text)
  const path = relativePath.replaceAll('\\', '/')
  if (path === SAVE_SOURCE) return apis.filter((api) => api !== LOCAL_STORAGE)
  return apis
}

/** String keys written into browser storage that are not the save record. */
export function foreignStorageKeys(text: string): string[] {
  const keys: string[] = []
  for (const match of text.matchAll(/setItem\(\s*(['"])([^'"]*)\1/g)) {
    const key = match[2] ?? ''
    if (key !== SAVE_STORAGE_KEY) keys.push(key)
  }
  return keys
}

export function privacyFindings(relativePath: string, text: string): string[] {
  const findings: string[] = []
  for (const hit of trackingHits(text)) findings.push(`tracking:${hit}`)
  for (const url of externalAddresses(text)) findings.push(`address:${url}`)
  for (const api of unexpectedStorage(relativePath, text)) findings.push(`storage:${api}`)
  for (const key of foreignStorageKeys(text)) findings.push(`key:${key}`)
  return findings
}

/**
 * A request leaves the game when it is not one of the game's own files.
 * Same host as the page is the game. data and blob URLs are generated here.
 */
export function requestLeavesTheGame(url: string, pageOrigin: string): boolean {
  let target: URL
  let page: URL
  try {
    target = new URL(url)
    page = new URL(pageOrigin)
  } catch {
    return true
  }
  if (target.protocol === 'data:' || target.protocol === 'blob:' || target.protocol === 'about:') {
    return false
  }
  return target.host !== page.host
}
