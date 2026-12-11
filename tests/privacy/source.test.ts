import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { privacyFindings } from '../../src/privacy/guard'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function walk(dir: string): string[] {
  const files: string[] = []
  for (const name of readdirSync(dir)) {
    const absolute = join(dir, name)
    if (statSync(absolute).isDirectory()) files.push(...walk(absolute))
    else files.push(absolute)
  }
  return files
}

it('searches the game source and finds only the save', () => {
  const files = [join(root, 'index.html'), ...walk(join(root, 'src'))]
  const problems: string[] = []
  for (const absolute of files) {
    const path = relative(root, absolute).replaceAll('\\', '/')
    const text = readFileSync(absolute, 'utf8')
    for (const finding of privacyFindings(path, text)) {
      problems.push(`${path}: ${finding}`)
    }
  }
  expect(problems).toEqual([])
})
