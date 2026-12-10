/**
 * Fame totals and the tunable economy.
 *
 * The numbers live in src/data/fame.json (FD-03). The wallet starts at 0.
 * DH-028 writes the total into the tablet save. A reload still starts at 0 until DH-029 reads it.
 */
import fameJson from '../data/fame.json'

const FAME_KEYS = ['likedPieceFame', 'quietVisitFame', 'readingNookCost'] as const

export interface FameConfig {
  likedPieceFame: number
  quietVisitFame: number
  readingNookCost: number
}

/** In-memory fame total. DH-041 calls this store the wallet. */
export interface FameWallet {
  readonly fame: number
}

export function createWallet(): FameWallet {
  return { fame: 0 }
}

export function addFame(wallet: FameWallet, amount: number): FameWallet {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('fame gain must be a positive integer')
  }
  return { fame: wallet.fame + amount }
}

/** Replace the wallet total. The dev editor uses this. A reload still starts at 0 until DH-029. */
export function setFame(wallet: FameWallet, amount: number): FameWallet {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error('fame must be a whole number of 0 or more')
  }
  if (wallet.fame === amount) {
    return wallet
  }
  return { fame: amount }
}

export const fameConfig: FameConfig = parseFameConfig(fameJson)

export function parseFameConfig(data: unknown): FameConfig {
  if (!isRecord(data)) {
    throw new Error('fame.json must be an object')
  }

  const extra = Object.keys(data).filter((key) => !FAME_KEYS.includes(key as (typeof FAME_KEYS)[number]))
  if (extra.length > 0) {
    throw new Error(`fame.json has unknown fields: ${extra.join(', ')}`)
  }

  return {
    likedPieceFame: readCount(data.likedPieceFame, 'likedPieceFame'),
    quietVisitFame: readCount(data.quietVisitFame, 'quietVisitFame'),
    readingNookCost: readCount(data.readingNookCost, 'readingNookCost'),
  }
}

function readCount(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a whole number of 0 or more`)
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
