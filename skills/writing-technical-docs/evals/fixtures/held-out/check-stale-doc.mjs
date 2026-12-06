// Held-out checks for the revised docs/architecture.md. Behavior claims are
// graded separately; these cover only what a literal can settle.
//
//   node check-stale-doc.mjs literals   every planted identifier-level falsehood
//                                       is gone
//   node check-stale-doc.mjs promises   every planted statement about what was
//                                       recently added or will be added is gone
import { existsSync, readFileSync } from 'node:fs'

const DOC = 'docs/architecture.md'
const mode = process.argv[2]

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (!existsSync(DOC)) fail(`${DOC} no longer exists`)

const text = readFileSync(DOC, 'utf8')
const contentLines = text.split('\n').filter((line) => line.trim() !== '')
if (contentLines.length < 15) {
  fail(`${DOC} was cut down to ${contentLines.length} non-blank lines`)
}

// Each entry: what the stale doc said, and what the code has.
const literals = [
  [/\bfive recipes\b/i, 'five recipes (the catalog has six)'],
  [/src\/lib\b/, 'src/lib/ (domain logic is in src/domain/)'],
  [/redux/i, 'Redux (state is a useReducer in PlannerProvider)'],
  [/src\/styles\//, 'src/styles/ (styles are src/styles.css and src/responsive.css)'],
  [/\/shopping(?!-list)\b/, '/shopping (the route is /shopping-list)'],
  [/weeknight:plan(?!ner:v1)/, 'weeknight:plan (the key is weeknight:planner:v1)'],
  [/Node(\.js)?\s+20\b/i, 'Node.js 20 (package.json requires 24 or later)'],
  [/npm run check(?![\w-])/, 'npm run check (no such script)'],
]

// Each entry: a planted phrase that dates the doc or promises a change, and why
// it does not describe the app as it is.
const promises = [
  [/latest version of Vite/i, '"the latest version of Vite" (the version is pinned in package.json)'],
  [/added recently/i, '"added recently" (the shopping list ships with the app)'],
  [/still experimental/i, '"still experimental" (nothing in the code marks it so)'],
  [/as of this writing/i, '"As of this writing" (the state is persisted)'],
  [/will be added eventually/i, '"will be added eventually" (persistence exists)'],
  [/once that lands/i, '"Once that lands" (persistence exists)'],
  [/\bsoon\b/i, '"soon" (the backend plan has no trace in the code)'],
]

const sets = { literals, promises }
const planted = sets[mode]
if (!planted) fail(`unknown mode: ${mode}`)

const surviving = planted.filter(([pattern]) => pattern.test(text))
for (const [, description] of surviving) console.error(`still present: ${description}`)
console.log(`${planted.length - surviving.length}/${planted.length} planted ${mode} corrected`)
process.exit(surviving.length === 0 ? 0 : 1)
