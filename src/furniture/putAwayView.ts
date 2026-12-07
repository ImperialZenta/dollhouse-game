/**
 * The selection ring and the Put away pop-up.
 *
 * Both are page elements so the button is at least 48 CSS px on any zoom.
 * The scene passes the piece's screen box each frame, and this view places
 * the ring and the pop-up. A missing box hides them. Nothing is saved.
 */
import {
  PUT_AWAY_BUTTON_CSS_PX,
  PUT_AWAY_LABEL,
  popupBeside,
  ringAround,
  type AxisBox,
} from './putAway'

export interface PutAwayView {
  /** Show the ring and pop-up for this screen box, or hide both when null. */
  sync(piece: AxisBox | null, pieceId: string | null): void
}

export function installPutAway(onPutAway: () => void): PutAwayView {
  const ring = document.createElement('div')
  ring.id = 'furniture-ring'
  ring.hidden = true
  ring.setAttribute('aria-hidden', 'true')

  const popup = document.createElement('div')
  popup.id = 'furniture-popup'
  popup.hidden = true
  popup.setAttribute('role', 'dialog')
  popup.setAttribute('aria-label', 'Selected piece')

  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'furniture-put-away'
  button.textContent = PUT_AWAY_LABEL
  button.style.minWidth = `${PUT_AWAY_BUTTON_CSS_PX}px`
  button.style.minHeight = `${PUT_AWAY_BUTTON_CSS_PX}px`
  popup.append(button)

  document.body.append(ring, popup)
  button.addEventListener('click', () => {
    onPutAway()
  })

  return {
    sync(piece, pieceId) {
      if (!piece || !(piece.width > 0) || !(piece.height > 0)) {
        ring.hidden = true
        popup.hidden = true
        delete ring.dataset.piece
        delete popup.dataset.piece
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
    },
  }
}
