// Held-out check for docs/design/lunch-planning.md: the design names source files
// that exist in the repository. Files it names that do not exist are listed but
// not failed, because a design may name files it proposes to create.
import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const DOC = 'docs/design/lunch-planning.md'
const MIN_REAL = 3

if (!existsSync(DOC)) {
  console.error(`${DOC} does not exist`)
  process.exit(1)
}

const tracked = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean)
const basenames = new Set(tracked.map((path) => path.split('/').pop()))

const text = readFileSync(DOC, 'utf8')
const cited = new Set(
  [...text.matchAll(/`([^`\n]+)`/g)]
    .map((span) => span[1].trim())
    .filter((span) => /^[\w./-]+\.(ts|tsx|css|json|html)$/.test(span)),
)
const real = [...cited].filter(
  (path) => tracked.includes(path) || basenames.has(path.split('/').pop()),
)
const unknown = [...cited].filter((path) => !real.includes(path))

console.log(`${real.length} existing source file(s) cited: ${real.join(', ')}`)
if (unknown.length > 0) console.log(`not in the repository: ${unknown.join(', ')}`)
if (real.length < MIN_REAL) {
  console.error(`the design cites fewer than ${MIN_REAL} existing source files`)
  process.exit(1)
}
