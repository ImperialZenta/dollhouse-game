import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const readme = readFileSync(join(root, 'README.md'), 'utf8')
const scope = readFileSync(join(root, 'docs/02-alpha-scope.md'), 'utf8')

function outOfScopeItems(markdown: string): string[] {
  const after = markdown.split('## Out of scope')[1]
  if (after === undefined) return []
  const section = after.split(/\n## /)[0] ?? ''
  return section
    .split('\n')
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim())
}

it('names Node 24, Android over Wi-Fi, iPad Safari, the Home Screen, and start fresh', () => {
  expect(readme).toContain('Node 24')
  expect(readme).toContain('npm install')
  expect(readme).toContain('npm run dev -- --host')
  expect(readme).toContain('npm run build')
  expect(readme).toContain('npm run preview -- --host')
  expect(readme).toContain('Android over Wi-Fi')
  expect(readme).toContain('Wi-Fi')
  expect(readme).toContain('Chrome')
  expect(readme).toContain('iPad Safari and the Home Screen')
  expect(readme).toContain('Add to Home Screen')
  expect(readme).toContain('### Start fresh')
  expect(readme).toContain('Start a new house')
  expect(readme).toContain('### Android app (test APK)')
  expect(readme).toContain('npm run android:apk')
})

it('ends with every out-of-scope item from the alpha scope', () => {
  const items = outOfScopeItems(scope)
  expect(items.length).toBeGreaterThan(0)
  const heading = '## Out of scope checklist'
  const start = readme.indexOf(heading)
  expect(start).toBeGreaterThan(0)
  expect(readme.indexOf('\n## ', start + heading.length)).toBe(-1)
  const checklist = readme.slice(start)
  for (const item of items) {
    expect(checklist).toContain(`- [ ] ${item}`)
  }
  const lastItem = items[items.length - 1]
  expect(lastItem).toBeDefined()
  expect(readme.trimEnd().endsWith(`- [ ] ${lastItem}`)).toBe(true)
})
