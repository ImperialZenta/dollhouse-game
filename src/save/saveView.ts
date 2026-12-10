/**
 * The small check that flashes when a save lands, and the one note
 * when this tablet will not store it.
 */
import { CHECK_VISIBLE_MS, SAVE_BLOCKED_NOTE, type SaveSignals } from './progress'

export const CHECK_MARK = '\u2713'

export function mountSaveSignals(parent: ParentNode = document.body): SaveSignals {
  const check = document.createElement('div')
  check.id = 'save-check'
  check.setAttribute('role', 'status')
  check.setAttribute('aria-label', 'Saved')
  check.hidden = true
  check.textContent = CHECK_MARK

  const note = document.createElement('p')
  note.id = 'save-note'
  note.setAttribute('role', 'status')
  note.hidden = true
  note.textContent = SAVE_BLOCKED_NOTE

  parent.append(check, note)

  let hideTimer = 0
  return {
    flash(): void {
      check.hidden = false
      window.clearTimeout(hideTimer)
      hideTimer = window.setTimeout(() => {
        check.hidden = true
      }, CHECK_VISIBLE_MS)
    },
    showBlockedNote(): void {
      note.hidden = false
    },
  }
}
