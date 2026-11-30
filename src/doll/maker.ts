import dollJson from '../data/doll.json'
import looksJson from '../data/looks.json'
import type { DollColours } from './doll'
import {
  LOOK_BUTTON_CSS_PX,
  LOOK_PARTS,
  chooseLook,
  coloursFromChoices,
  fixedColours,
  parseLooks,
  startingChoices,
  type LookChoices,
  type LookPart,
} from './looks'
import { paintDollPreview } from './preview'

const ROW_LABEL: Record<LookPart, string> = {
  skin: 'Skin',
  hair: 'Hair',
  dress: 'Dress',
}

/**
 * The doll maker covers the house until the child taps Done.
 * Nothing is written to storage. DH-028 is where the choice starts to stick,
 * so the next load shows this screen again. Done is the tap that enters the house.
 */
export function installDollMaker(onDone: (colours: DollColours) => void): void {
  const root = document.querySelector<HTMLElement>('#doll-maker')
  const rows = document.querySelector<HTMLElement>('#look-rows')
  const canvas = document.querySelector<HTMLCanvasElement>('#doll-preview')
  const done = document.querySelector<HTMLButtonElement>('#doll-maker-done')
  if (!root || !rows || !canvas || !done) {
    throw new Error('the doll maker is missing from the page')
  }

  const palette = parseLooks(looksJson)
  const worn = fixedColours(dollJson.colours)
  let choices = startingChoices(palette, dollJson.colours)
  const buttons: HTMLButtonElement[] = []

  for (const part of LOOK_PARTS) {
    const row = document.createElement('div')
    row.className = 'look-row'
    const label = document.createElement('span')
    label.className = 'look-label'
    label.id = `look-${part}-label`
    label.textContent = ROW_LABEL[part]
    const group = document.createElement('div')
    group.className = 'look-swatches'
    group.setAttribute('role', 'group')
    group.setAttribute('aria-labelledby', label.id)

    palette[part].forEach((colour, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'look-swatch'
      button.dataset.part = part
      button.dataset.colour = colour
      button.style.background = colour
      button.style.width = `${LOOK_BUTTON_CSS_PX}px`
      button.style.height = `${LOOK_BUTTON_CSS_PX}px`
      button.setAttribute('aria-label', `${ROW_LABEL[part]} ${index + 1}`)
      button.addEventListener('click', () => {
        choices = chooseLook(choices, part, colour, palette)
        show(choices)
      })
      buttons.push(button)
      group.append(button)
    })

    row.append(label, group)
    rows.append(row)
  }

  const show = (next: LookChoices): void => {
    for (const button of buttons) {
      const part = button.dataset.part
      const colour = button.dataset.colour
      const selected = part !== undefined && colour !== undefined && choicesOf(next, part) === colour
      button.setAttribute('aria-pressed', selected ? 'true' : 'false')
    }
    paintDollPreview(canvas, coloursFromChoices(next, worn))
  }

  show(choices)

  let finished = false
  done.addEventListener('click', () => {
    if (finished) {
      return
    }
    finished = true
    onDone(coloursFromChoices(choices, worn))
    root.hidden = true
    document.documentElement.classList.remove('making-doll')
  })
}

function choicesOf(choices: LookChoices, part: string): string | null {
  if (part === 'skin' || part === 'hair' || part === 'dress') {
    return choices[part]
  }
  return null
}
