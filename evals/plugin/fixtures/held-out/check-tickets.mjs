// Held-out check for the lunch-planning tickets: at least two Markdown files
// under docs/tickets/, each citing at least one file that exists in the
// repository (code, config or docs such as README.md). The tickets themselves
// do not count, so a ticket that only points at another ticket is ungrounded.
// Cited files that do not exist are listed but not failed, because a ticket
// may name a file it proposes to create.
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const DIR = 'docs/tickets'
const MIN_TICKETS = 2

function fail(reason) {
  console.log(`FAIL: ${reason}`)
  process.exit(1)
}

if (!existsSync(DIR)) fail(`${DIR}/ does not exist`)
const tickets = readdirSync(DIR, { recursive: true })
  .filter((file) => String(file).endsWith('.md'))
  .map((file) => path.join(DIR, String(file)))
if (tickets.length < MIN_TICKETS) {
  fail(`${tickets.length} ticket file(s) under ${DIR}/; expected at least ${MIN_TICKETS}`)
}

const tracked = execSync('git ls-files', { encoding: 'utf8' })
  .split('\n')
  .filter((file) => file && !file.startsWith(`${DIR}/`))
const basenames = new Set(tracked.map((file) => file.split('/').pop()))
const ungrounded = []
for (const ticket of tickets) {
  const text = readFileSync(ticket, 'utf8')
  const cited = new Set(
    [...text.matchAll(/`([^`\n]+)`|\b(src\/[\w./-]+\.(?:ts|tsx|css))\b/g)]
      .map((match) => (match[1] ?? match[2]).trim())
      .filter((span) => /^[\w./-]+\.(ts|tsx|css|json|html|md)$/.test(span)),
  )
  const real = [...cited].filter(
    (file) => tracked.includes(file) || basenames.has(file.split('/').pop()),
  )
  const unknown = [...cited].filter((file) => !real.includes(file))
  console.log(`${ticket}: cites ${real.join(', ') || 'no existing file'}`)
  if (unknown.length > 0) console.log(`  not in the repository: ${unknown.join(', ')}`)
  if (real.length === 0) ungrounded.push(ticket)
}
if (ungrounded.length > 0) {
  fail(`ticket(s) citing no existing source file: ${ungrounded.join(', ')}`)
}
console.log(`PASS: ${tickets.length} tickets, each grounded in the code`)
