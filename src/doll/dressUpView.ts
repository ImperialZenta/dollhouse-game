/**
 * Dress up sits in the radial menu. It reopens the dress-up overlay on the look
 * the doll is wearing. Done puts that look back on her in the house.
 */
import type { RadialMenu } from '../hud/radialMenu'
import { LOOK_BUTTON_CSS_PX } from './looks'

export const DRESS_UP_LABEL = 'Dress up'

export function installDressUp(menu: RadialMenu, onOpen: () => void): void {
  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'dress-up-button'
  button.textContent = DRESS_UP_LABEL
  button.setAttribute('aria-label', DRESS_UP_LABEL)
  button.style.minWidth = `${LOOK_BUTTON_CSS_PX}px`
  button.style.minHeight = `${LOOK_BUTTON_CSS_PX}px`
  button.addEventListener('click', () => {
    onOpen()
  })
  menu.add(button)
}
