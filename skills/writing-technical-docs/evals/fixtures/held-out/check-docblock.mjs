// Held-out check for the doc comment a run added to buildShoppingList: it tells
// a caller what the function does with their input. This is a coverage proxy, not
// an accuracy check: it looks for each topic, not for a correct statement of it.
import { readFileSync } from 'node:fs'

const TARGET = 'src/domain/ingredients.ts'
const source = readFileSync(TARGET, 'utf8')
const match = source.match(
  /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export function buildShoppingList\b/,
)

if (!match) {
  console.error(`no /** */ doc comment directly above buildShoppingList in ${TARGET}`)
  process.exit(1)
}

const doc = match[1]
const topics = [
  ['scaling by servings', /scal|servings/i],
  ['units', /\bunits?\b/i],
  ['input that is skipped', /skip|ignor|omit|drop|unknown|no match|not (in|found)|missing/i],
  ['rounding', /round|decimal/i],
  ['result order', /sort|order/i],
]
const covered = topics.filter(([, pattern]) => pattern.test(doc)).map(([name]) => name)
const missing = topics.filter(([, pattern]) => !pattern.test(doc)).map(([name]) => name)

console.log(`${covered.length}/${topics.length} input-handling topics covered`)
if (missing.length > 1) {
  console.error(`doc comment says nothing about: ${missing.join(', ')}`)
  process.exit(1)
}
