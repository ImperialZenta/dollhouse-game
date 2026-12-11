/**
 * The selection ring and the pop-up beside a placed piece.
 *
 * The ring and the pop-up are page elements so Put away stays at least 64 CSS
 * px and each colour swatch stays at least 48 CSS px on any zoom. The scene
 * passes the piece's screen box and its fill each frame. A missing box hides
 * them. Nothing is saved.
 */
import { SIT_BUTTON_CSS_PX, SIT_LABEL } from '../doll/sit'
import {
  PUT_AWAY_BUTTON_CSS_PX,
  PUT_AWAY_LABEL,
  popupBeside,
  ringAround,
  type AxisBox,
} from './putAway'
import { SWATCH_CSS_PX, type Tint } from './tint'

export interface PutAwayView {
  /**
   * Show the ring and pop-up for this screen box, or hide both when null.
   * Sit is shown only when the piece is a chair, sofa or bed.
   */
  sync(piece: AxisBox | null, pieceId: string | null, colour: string | null, sittable: boolean): void
}

export interface TintHandlers {
  tints: readonly Tint[]
  onTint: (colour: string) => void
}

export function installPutAway(onPutAway: () => void, tinting: TintHandlers, onSit: () => void): PutAwayView {
  const ring = document.createElement('div')
  ring.id = 'furniture-ring'
  ring.hidden = true
  ring.setAttribute('aria-hidden', 'true')

  const popup = document.createElement('div')
  popup.id = 'furniture-popup'
  popup.hidden = true
  popup.setAttribute('role', 'dialog')
  popup.setAttribute('aria-label', 'Selected piece')

  const swatches = document.createElement('div')
  swatches.className = 'furniture-swatches'
  swatches.setAttribute('role', 'group')
  swatches.setAttribute('aria-label', 'Colours')
  for (const tint of tinting.tints) {
    const swatch = document.createElement('button')
    swatch.type = 'button'
    swatch.className = 'furniture-swatch'
    swatch.dataset.colour = tint.colour
    swatch.setAttribute('aria-label', tint.name)
    swatch.setAttribute('aria-pressed', 'false')
    swatch.style.width = `${SWATCH_CSS_PX}px`
    swatch.style.height = `${SWATCH_CSS_PX}px`
    swatch.style.minWidth = `${SWATCH_CSS_PX}px`
    swatch.style.minHeight = `${SWATCH_CSS_PX}px`
    swatch.style.background = tint.colour
    swatch.addEventListener('click', () => {
      tinting.onTint(tint.colour)
    })
    swatches.append(swatch)
  }

  const sit = document.createElement('button')
  sit.type = 'button'
  sit.id = 'furniture-sit'
  sit.textContent = SIT_LABEL
  sit.hidden = true
  sit.style.minWidth = `${SIT_BUTTON_CSS_PX}px`
  sit.style.minHeight = `${SIT_BUTTON_CSS_PX}px`
  sit.addEventListener('click', () => {
    onSit()
  })

  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'furniture-put-away'
  button.textContent = PUT_AWAY_LABEL
  button.style.minWidth = `${PUT_AWAY_BUTTON_CSS_PX}px`
  button.style.minHeight = `${PUT_AWAY_BUTTON_CSS_PX}px`
  popup.append(swatches, sit, button)

  document.body.append(ring, popup)
  button.addEventListener('click', () => {
    onPutAway()
  })

  return {
    sync(piece, pieceId, colour, sittable) {
      sit.hidden = !sittable
      if (!piece || !(piece.width > 0) || !(piece.height > 0)) {
        ring.hidden = true
        popup.hidden = true
        sit.hidden = true
        delete ring.dataset.piece
        delete popup.dataset.piece
        markSwatch(popup, null)
        return
      }

      const around = ringAround(piece)
      ring.hidden = false
      ring.dataset.piece = pieceId ?? ''
      ring.style.left = `${around.left}px`
      ring.style.top = `${around.top}px`
      ring.style.width = `${around.width}px`
      ring.style.height = `${around.height}px`

      popup.hidden = false
      popup.dataset.piece = pieceId ?? ''
      const anchor = popupBeside(
        piece,
        {
          width: Math.max(popup.offsetWidth, PUT_AWAY_BUTTON_CSS_PX),
          height: Math.max(popup.offsetHeight, PUT_AWAY_BUTTON_CSS_PX),
        },
        { width: window.innerWidth, height: window.innerHeight },
      )
      popup.style.left = `${anchor.left}px`
      popup.style.top = `${anchor.top}px`
      markSwatch(popup, colour)
    },
  }
}

function markSwatch(popup: HTMLElement, colour: string | null): void {
  const current = colour?.toLowerCase() ?? ''
  const swatches = popup.querySelectorAll<HTMLButtonElement>('.furniture-swatch')
  for (const swatch of swatches) {
    const on = current !== '' && swatch.dataset.colour === current
    swatch.setAttribute('aria-pressed', on ? 'true' : 'false')
  }
}
