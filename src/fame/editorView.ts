/**
 * The developer fame panel. Call this only when fameEditorRequested is true.
 * The house menu never grows a button that opens it.
 */
import { parseFameAmount } from './editor'

export interface FameEditorActions {
  setFame(amount: number): void
  topUp(): void
}

export interface FameEditor {
  element: HTMLElement
  setFame(fame: number): void
}

export function createFameEditor(parent: ParentNode, actions: FameEditorActions): FameEditor {
  const panel = document.createElement('aside')
  panel.id = 'fame-editor'
  panel.setAttribute('aria-label', 'Developer fame editor')

  const readout = document.createElement('p')
  readout.className = 'fame-editor-readout'

  const label = document.createElement('span')
  label.className = 'fame-editor-label'
  label.textContent = 'Fame'

  const value = document.createElement('span')
  value.id = 'fame-editor-value'
  value.textContent = '0'

  readout.append(label, value)

  const amount = document.createElement('input')
  amount.id = 'fame-editor-amount'
  amount.type = 'text'
  amount.inputMode = 'numeric'
  amount.autocomplete = 'off'
  amount.setAttribute('aria-label', 'Fame to set')

  const setButton = document.createElement('button')
  setButton.id = 'fame-editor-set'
  setButton.type = 'button'
  setButton.className = 'fame-editor-button'
  setButton.textContent = 'Set'
  setButton.disabled = true

  const topUpButton = document.createElement('button')
  topUpButton.id = 'fame-editor-top-up'
  topUpButton.type = 'button'
  topUpButton.className = 'fame-editor-button'
  topUpButton.textContent = 'Top up 10'

  panel.append(readout, amount, setButton, topUpButton)
  parent.append(panel)

  const applySet = (): void => {
    const next = parseFameAmount(amount.value)
    if (next === null) {
      return
    }
    actions.setFame(next)
  }

  const syncSet = (): void => {
    setButton.disabled = parseFameAmount(amount.value) === null
  }

  amount.addEventListener('input', syncSet)
  amount.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      applySet()
    }
  })
  setButton.addEventListener('click', applySet)
  topUpButton.addEventListener('click', () => {
    actions.topUp()
  })

  return {
    element: panel,
    setFame(fame: number): void {
      value.textContent = String(fame)
      readout.setAttribute('aria-label', `Fame ${fame}`)
    },
  }
}
