import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import { CLOTHING_SLOTS, type ClothingSlot } from './layers'
import {
  LOOK_BUTTON_CSS_PX,
  chooseDye,
  choosePiece,
  chooseSkin,
  choicesFromLook,
  lookFromChoices,
  parseLooks,
  startingChoices,
  type LookChoices,
  type LookCatalog,
  type WardrobePiece,
} from './looks'
import { DOLL_ART_HEIGHT, DOLL_ART_WIDTH, loadDollImages } from './art'
import { overlayDollCssSize } from './overlay'
import {
  OUTFIT_TAB_LABELS,
  copyChoices,
  outfitBookFromLook,
  randomizeChoices,
  type OutfitBook,
  type OutfitTabIndex,
} from './outfits'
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
 * The dress-up overlay covers the house until the child taps Done.
 * One overlay serves first start, Dress up, and Start a new house.
 * The overlay doll is the standing 768 x 1024 drawing. The house doll updates on Done.
 * Skin stays a colour row. Each clothing slot shows one grid of pieces.
 * The open piece shows one dye row per named area. Dye choices stay on that piece.
 * Done writes the choice into the tablet save (DH-028).
 * DH-029 hides this screen when that save is already on the tablet. Done is the tap that enters a new house.
 * DH-030 shows it again, with the starting choices, after the save is wiped.
 */
let reopenDollMaker: ((book?: OutfitBook) => void) | null = null

/** Hide the dress-up overlay. DH-029 calls this when a save is opened. */
export function closeDollMaker(): void {
  const root = document.querySelector<HTMLElement>('#doll-maker')
  if (root) {
    root.hidden = true
  }
  document.documentElement.classList.remove('making-doll')
}

/**
 * Show the dress-up overlay. DH-030 calls this with no look after the house is wiped.
 * DH-038 passes the current look so Dress up opens on what she is wearing.
 */
export function openDollMaker(book?: OutfitBook): void {
  reopenDollMaker?.(book)
}

export function installDollMaker(onDone: (book: OutfitBook) => void): void {
  const root = document.querySelector<HTMLElement>('#doll-maker')
  const rows = document.querySelector<HTMLElement>('#look-rows')
  const slotRow = document.querySelector<HTMLElement>('#slot-row')
  const grid = document.querySelector<HTMLElement>('#piece-grid')
  const dyeRows = document.querySelector<HTMLElement>('#dye-rows')
  const canvas = document.querySelector<HTMLCanvasElement>('#doll-preview')
  const done = document.querySelector<HTMLButtonElement>('#doll-maker-done')
  const tabRow = document.querySelector<HTMLElement>('#outfit-tabs')
  const randomize = document.querySelector<HTMLButtonElement>('#outfit-randomize')
  if (!root || !rows || !slotRow || !grid || !dyeRows || !canvas || !done || !tabRow || !randomize) {
    throw new Error('the doll maker is missing from the page')
  }

  const catalog = parseLooks(looksJson)
  let choices = startingChoices(catalog, dollJson.colours)
  let tabChoices: [LookChoices, LookChoices, LookChoices] = [
    copyChoices(choices),
    copyChoices(choices),
    copyChoices(choices),
  ]
  let selectedTab: OutfitTabIndex = 0
  let openSlot: ClothingSlot = 'dress'
  let finished = false
  const skinButtons: HTMLButtonElement[] = []
  const slotButtons = new Map<ClothingSlot, HTMLButtonElement>()
  const tabButtons: HTMLButtonElement[] = []
  const tiles: HTMLButtonElement[] = []

  const storeOpenTab = (): void => {
    tabChoices[selectedTab] = copyChoices(choices)
  }

  const currentBook = (): OutfitBook => {
    storeOpenTab()
    return {
      selected: selectedTab,
      tabs: [
        lookFromChoices(tabChoices[0], catalog, dollJson.colours.body),
        lookFromChoices(tabChoices[1], catalog, dollJson.colours.body),
        lookFromChoices(tabChoices[2], catalog, dollJson.colours.body),
      ],
    }
  }

  OUTFIT_TAB_LABELS.forEach((label, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'outfit-tab'
    button.id = `outfit-tab-${label}`
    button.textContent = label
    button.style.minWidth = `${LOOK_BUTTON_CSS_PX}px`
    button.style.minHeight = `${LOOK_BUTTON_CSS_PX}px`
    button.setAttribute('aria-label', `Outfit ${label}`)
    button.addEventListener('click', () => {
      const next = index as OutfitTabIndex
      if (selectedTab === next) {
        return
      }
      storeOpenTab()
      selectedTab = next
      choices = copyChoices(tabChoices[selectedTab])
      renderGrid(openSlot)
      show()
    })
    tabButtons.push(button)
    tabRow.append(button)
  })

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
      paintPieceIcon(icon, slot, piece.shape, areaColours(choices, piece))
      button.append(icon)
      button.addEventListener('click', () => {
        choices = choosePiece(choices, slot, piece.id, catalog)
        show()
      })
      tiles.push(button)
      grid.append(button)
    }
  }

  void loadDollImages().then(() => {
    show()
  })

  const fitPreview = (): void => {
    canvas.width = DOLL_ART_WIDTH
    canvas.height = DOLL_ART_HEIGHT
    const size = overlayDollCssSize(window.innerWidth, window.innerHeight)
    canvas.style.width = `${size.width}px`
    canvas.style.height = `${size.height}px`
    canvas.dataset.pose = 'stand'
  }

  const show = (): void => {
    fitPreview()
    tabButtons.forEach((button, index) => {
      button.setAttribute('aria-pressed', index === selectedTab ? 'true' : 'false')
    })
    for (const button of skinButtons) {
      const colour = button.dataset.colour
      button.setAttribute('aria-pressed', colour === choices.skin ? 'true' : 'false')
    }
    for (const [slot, button] of slotButtons) {
      button.setAttribute('aria-pressed', slot === openSlot ? 'true' : 'false')
    }
    for (const button of tiles) {
      const pieceId = button.dataset.piece
      const slot = button.dataset.slot
      const selected = slot === openSlot && pieceId !== undefined && choices.pieces[openSlot] === pieceId
      button.setAttribute('aria-pressed', selected ? 'true' : 'false')
      if (!isSlot(slot) || !pieceId) {
        continue
      }
      const piece = catalog.slots[slot].find((entry) => entry.id === pieceId)
      const icon = button.querySelector('canvas')
      if (!piece || !(icon instanceof HTMLCanvasElement)) {
        continue
      }
      const colours = areaColours(choices, piece)
      button.dataset.colour = colours[0] ?? piece.colour
      paintPieceIcon(icon, slot, piece.shape, colours)
    }
    renderDyes()
    paintDollPreview(canvas, lookFromChoices(choices, catalog, dollJson.colours.body))
  }

  const renderDyes = (): void => {
    dyeRows.replaceChildren()
    const piece = catalog.slots[openSlot].find((entry) => entry.id === choices.pieces[openSlot])
    if (!piece) {
      return
    }
    for (const area of piece.areas) {
      const current = choices.dyes[piece.id]?.[area.id] ?? area.colour
      const row = document.createElement('div')
      row.className = 'look-row'
      const label = document.createElement('span')
      label.className = 'look-label'
      label.id = `dye-${piece.id}-${area.id}-label`
      label.textContent = area.label
      const group = document.createElement('div')
      group.className = 'look-swatches'
      group.setAttribute('role', 'group')
      group.setAttribute('aria-labelledby', label.id)
      catalog.dyeColours.forEach((colour, index) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'look-swatch'
        button.dataset.piece = piece.id
        button.dataset.area = area.id
        button.dataset.colour = colour
        button.style.background = colour
        button.style.width = `${LOOK_BUTTON_CSS_PX}px`
        button.style.height = `${LOOK_BUTTON_CSS_PX}px`
        button.setAttribute('aria-label', `${area.label} ${index + 1}`)
        button.setAttribute('aria-pressed', current.toLowerCase() === colour.toLowerCase() ? 'true' : 'false')
        button.addEventListener('click', () => {
          choices = chooseDye(choices, piece.id, area.id, colour, catalog)
          show()
        })
        group.append(button)
      })
      row.append(label, group)
      dyeRows.append(row)
    }
  }

  const resetChoices = (book?: OutfitBook): void => {
    const start = book ?? outfitBookFromLook(lookFromChoices(startingChoices(catalog, dollJson.colours), catalog, dollJson.colours.body))
    tabChoices = [
      choicesFromLook(start.tabs[0], catalog),
      choicesFromLook(start.tabs[1], catalog),
      choicesFromLook(start.tabs[2], catalog),
    ]
    selectedTab = start.selected
    choices = copyChoices(tabChoices[selectedTab])
    openSlot = 'dress'
    finished = false
    renderGrid(openSlot)
    show()
  }

  renderGrid(openSlot)
  show()
  window.addEventListener('resize', () => {
    if (!root.hidden) {
      show()
    }
  })

  randomize.addEventListener('click', () => {
    choices = randomizeChoices(choices, catalog)
    storeOpenTab()
    renderGrid(openSlot)
    show()
  })

  done.addEventListener('click', () => {
    if (finished) {
      return
    }
    finished = true
    onDone(currentBook())
    root.hidden = true
    document.documentElement.classList.remove('making-doll')
  })

  reopenDollMaker = (book) => {
    resetChoices(book)
    root.hidden = false
    document.documentElement.classList.add('making-doll')
  }
}

function areaColours(choices: LookChoices, piece: WardrobePiece): readonly string[] {
  const stored = choices.dyes[piece.id] ?? {}
  return piece.areas.map((area) => stored[area.id] ?? area.colour)
}

function isSlot(value: string | undefined): value is ClothingSlot {
  return (CLOTHING_SLOTS as readonly string[]).includes(value ?? '')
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
