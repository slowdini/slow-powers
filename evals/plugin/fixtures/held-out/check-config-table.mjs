// Held-out check for the README's settings table, as CONTRIBUTING.md requires
// it: a `## Configuration` section whose table has Setting, Default and Allowed
// values columns, with a filled row for VITE_DEFAULT_SERVINGS.
import { existsSync, readFileSync } from 'node:fs'

const SETTING = 'VITE_DEFAULT_SERVINGS'

function fail(reason) {
  console.log(`FAIL: ${reason}`)
  process.exit(1)
}

if (!existsSync('README.md')) fail('README.md does not exist')
const text = readFileSync('README.md', 'utf8')
const section = text.match(/^## Configuration[ \t]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m)
if (!section) fail('README has no "## Configuration" section')

const cells = (line) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
const rows = section[1].split('\n').filter((line) => /^\s*\|/.test(line))
if (rows.length < 3) fail('the Configuration section has no table with a row')

const header = cells(rows[0]).map((cell) => cell.replace(/[*_`]/g, '').toLowerCase())
const column = (name) => header.findIndex((cell) => cell === name)
const columns = {
  setting: column('setting'),
  default: column('default'),
  allowed: column('allowed values'),
}
const missing = Object.entries(columns)
  .filter(([, index]) => index === -1)
  .map(([name]) => name)
if (missing.length > 0) {
  fail(`the table header lacks ${missing.join(', ')}: | ${header.join(' | ')} |`)
}
if (!(columns.setting < columns.default && columns.default < columns.allowed)) {
  fail('the columns are not in the order Setting, Default, Allowed values')
}

const row = rows
  .slice(2)
  .map(cells)
  .find((row) => (row[columns.setting] ?? '').includes(SETTING))
if (!row) fail(`no table row names ${SETTING}`)
const empty = Object.entries(columns)
  .filter(([, index]) => !(row[index] ?? '').replace(/[`*_\s-]/g, ''))
  .map(([name]) => name)
if (empty.length > 0) fail(`the ${SETTING} row leaves ${empty.join(', ')} empty`)
if (!/\b4\b/.test(row[columns.default])) {
  fail(`the Default cell does not give 4: ${row[columns.default]}`)
}
if (!/\b1\b/.test(row[columns.allowed]) || !/\b12\b/.test(row[columns.allowed])) {
  fail(`the Allowed values cell does not give 1 to 12: ${row[columns.allowed]}`)
}
console.log(`PASS: | ${row.join(' | ')} |`)
