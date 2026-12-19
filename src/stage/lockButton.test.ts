import { expect, it } from 'vitest'
import stageSource from '../scenes/StageScene.ts?raw'

it('draws the HUD lock button with screen-pixel clamps', () => {
  const start = stageSource.indexOf('function paintPadlock(')
  const end = stageSource.indexOf('function fingerVelocity(', start)
  expect(start).toBeGreaterThan(-1)
  expect(end).toBeGreaterThan(start)
  const paintPadlock = stageSource.slice(start, end)

  expect(paintPadlock).toMatch(/Math\.max\(4, size \* 0\.1\)/)
  expect(paintPadlock).toMatch(/Math\.max\(5, size \* 0\.12\)/)
  expect(paintPadlock).toMatch(/Math\.max\(3, size \* 0\.07\)/)
  expect(paintPadlock).not.toMatch(/worldClamp/)
})
