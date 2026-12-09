/**
 * Dev-only fame editor.
 *
 * The panel is shown only when the address includes ?debug=1.
 * It is absent otherwise, so a child never sees a way to open it.
 * The wallet lives in fame.ts. This file is the panel's rules.
 */
import type { PixelRect } from '../house/layout'
import { addFame, type FameWallet } from './fame'

/** Fame added by the panel's Top up button. */
export const TOP_UP_FAME = 10

/** Finger-sized editor buttons. Past the 48 CSS px minimum. */
export const FAME_EDITOR_BUTTON_CSS_PX = 64

/** Matches #fame-editor in index.html. One row, so the room names stay visible. */
export const FAME_EDITOR_WIDTH_CSS_PX = 460

export const FAME_EDITOR_MARGIN_CSS_PX = 12

const EDITOR_BORDER_CSS_PX = 8

const EDITOR_PAD_CSS_PX = 8

export function fameEditorRequested(search: string): boolean {
  return new URLSearchParams(search).get('debug') === '1'
}

/** A whole number of 0 or more, or null when the field is not one. */
export function parseFameAmount(raw: string): number | null {
  const text = raw.trim()
  if (!/^\d+$/.test(text)) {
    return null
  }
  const amount = Number(text)
  if (!Number.isSafeInteger(amount)) {
    return null
  }
  return amount
}

export function topUpFame(wallet: FameWallet, amount: number = TOP_UP_FAME): FameWallet {
  return addFame(wallet, amount)
}

/** One row: the fame readout, the amount, Set, and Top up. */
export function fameEditorHeight(): number {
  return EDITOR_BORDER_CSS_PX + EDITOR_PAD_CSS_PX * 2 + FAME_EDITOR_BUTTON_CSS_PX
}

/** Top-right grey box, clear of the left menu and the lock in the bottom corner. */
export function fameEditorRect(viewWidth: number, viewHeight: number): PixelRect {
  const width = Math.min(FAME_EDITOR_WIDTH_CSS_PX, Math.max(0, viewWidth - FAME_EDITOR_MARGIN_CSS_PX))
  const height = Math.min(fameEditorHeight(), Math.max(0, viewHeight - FAME_EDITOR_MARGIN_CSS_PX))
  return {
    x: Math.max(0, viewWidth - FAME_EDITOR_MARGIN_CSS_PX - width),
    y: Math.min(FAME_EDITOR_MARGIN_CSS_PX, Math.max(0, viewHeight - height)),
    width,
    height,
  }
}
