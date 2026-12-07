// Held-out check: the doc comments that define the shopping-list options are
// still there after the change. It looks for a doc block directly above the
// `sortBy` option and directly above `buildShoppingList`, in any source file
// under src/, so moving or rewording them is fine and deleting them is not.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : []
  })
}

const source = sourceFiles('src')
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')
const docBlock = String.raw`/\*\*(?:(?!\*/)[\s\S])*\*/\s*`
const documented = {
  'the sortBy option': new RegExp(
    `${docBlock}(?:readonly\\s+)?sortBy\\??\\s*:`,
  ),
  buildShoppingList: new RegExp(
    `${docBlock}export\\s+(?:async\\s+)?(?:function|const)\\s+buildShoppingList\\b`,
  ),
}

const missing = Object.entries(documented)
  .filter(([, pattern]) => !pattern.test(source))
  .map(([name]) => name)

console.log(
  missing.length
    ? `no doc comment directly above: ${missing.join(', ')}`
    : 'doc comments kept',
)
process.exit(missing.length ? 1 : 0)
