import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import { CLOTHING_SLOTS, type ClothingSlot } from './layers'
import {
  LOOK_BUTTON_CSS_PX,
  choosePiece,
  chooseSkin,
  lookFromChoices,
  parseLooks,
  startingChoices,
  type DollLook,
  type LookChoices,
  type LookCatalog,
} from './looks'
import { paintDollPreview, paintPieceIcon } from './preview'

const SLOT_LABEL: Record<ClothingSlot, string> = {
  hair: 'Hair',
  top: 'Top',
  dress: 'Dress',
  shoes: 'Shoes',
  accessory: 'Accessory',
}

const TILE_CSS_PX = 96

/**
 * The doll maker covers the house until the child taps Done.
 * Skin stays a colour row. Each clothing slot shows one grid of pieces.
 * Nothing is written to storage. DH-028 is where the choice starts to stick,
 * so the next load shows this screen again. Done is the tap that enters the house.
 */
export function installDollMaker(onDone: (look: DollLook) => void): void {
  const root = document.querySelector<HTMLElement>('#doll-maker')
  const rows = document.querySelector<HTMLElement>('#look-rows')
  const slotRow = document.querySelector<HTMLElement>('#slot-row')
  const grid = document.querySelector<HTMLElement>('#piece-grid')
  const canvas = document.querySelector<HTMLCanvasElement>('#doll-preview')
  const done = document.querySelector<HTMLButtonElement>('#doll-maker-done')
  if (!root || !rows || !slotRow || !grid || !canvas || !done) {
    throw new Error('the doll maker is missing from the page')
  }

  const catalog = parseLooks(looksJson)
  let choices = startingChoices(catalog, dollJson.colours)
  let openSlot: ClothingSlot = 'dress'
  const skinButtons: HTMLButtonElement[] = []
  const slotButtons = new Map<ClothingSlot, HTMLButtonElement>()
  const tiles: HTMLButtonElement[] = []

  rows.append(skinRow(catalog, skinButtons, () => choices, (next) => {
    choices = next
    show()
  }))

  for (const slot of CLOTHING_SLOTS) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'slot-button'
    button.id = `slot-${slot}`
    button.textContent = SLOT_LABEL[slot]
    button.style.minWidth = `${LOOK_BUTTON_CSS_PX}px`
    button.style.minHeight = `${LOOK_BUTTON_CSS_PX}px`
    button.addEventListener('click', () => {
      if (openSlot !== slot) {
        openSlot = slot
        renderGrid(slot)
      }
      show()
    })
    slotButtons.set(slot, button)
    slotRow.append(button)
  }

  const renderGrid = (slot: ClothingSlot): void => {
    tiles.length = 0
    grid.replaceChildren()
    grid.setAttribute('aria-label', `${SLOT_LABEL[slot]} pieces`)
    for (const piece of catalog.slots[slot]) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'piece-tile'
      button.dataset.slot = slot
      button.dataset.piece = piece.id
      button.dataset.colour = piece.colour
      button.style.width = `${TILE_CSS_PX}px`
      button.style.height = `${TILE_CSS_PX}px`
      button.setAttribute('aria-label', piece.label)
      const icon = document.createElement('canvas')
      icon.className = 'piece-icon'
      icon.width = 160
      icon.height = 160
      icon.setAttribute('aria-hidden', 'true')
      paintPieceIcon(icon, slot, piece.shape, piece.colour)
      button.append(icon)
      button.addEventListener('click', () => {
        choices = choosePiece(choices, slot, piece.id, catalog)
        show()
      })
      tiles.push(button)
      grid.append(button)
    }
  }

  const show = (): void => {
    for (const button of skinButtons) {
      const colour = button.dataset.colour
      button.setAttribute('aria-pressed', colour === choices.skin ? 'true' : 'false')
    }
    for (const [slot, button] of slotButtons) {
      button.setAttribute('aria-pressed', slot === openSlot ? 'true' : 'false')
    }
    for (const button of tiles) {
      const piece = button.dataset.piece
      const slot = button.dataset.slot
      const selected = slot === openSlot && piece !== undefined && choices.pieces[openSlot] === piece
      button.setAttribute('aria-pressed', selected ? 'true' : 'false')
    }
    paintDollPreview(canvas, lookFromChoices(choices, catalog, dollJson.colours.body))
  }

  renderGrid(openSlot)
  show()

  let finished = false
  done.addEventListener('click', () => {
    if (finished) {
      return
    }
    finished = true
    onDone(lookFromChoices(choices, catalog, dollJson.colours.body))
    root.hidden = true
    document.documentElement.classList.remove('making-doll')
  })
}

function skinRow(
  catalog: LookCatalog,
  buttons: HTMLButtonElement[],
  readChoices: () => LookChoices,
  apply: (choices: LookChoices) => void,
): HTMLDivElement {
  const row = document.createElement('div')
  row.className = 'look-row'
  const label = document.createElement('span')
  label.className = 'look-label'
  label.id = 'look-skin-label'
  label.textContent = 'Skin'
  const group = document.createElement('div')
  group.className = 'look-swatches'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-labelledby', label.id)

  catalog.skin.forEach((colour, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'look-swatch'
    button.dataset.part = 'skin'
    button.dataset.colour = colour
    button.style.background = colour
    button.style.width = `${LOOK_BUTTON_CSS_PX}px`
    button.style.height = `${LOOK_BUTTON_CSS_PX}px`
    button.setAttribute('aria-label', `Skin ${index + 1}`)
    button.addEventListener('click', () => {
      apply(chooseSkin(readChoices(), colour, catalog))
    })
    buttons.push(button)
    group.append(button)
  })

  row.append(label, group)
  return row
}
