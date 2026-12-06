// Held-out checks for the README text a run added about VITE_DEFAULT_SERVINGS,
// measured against the baseline ref.
//
//   node check-readme-setting.mjs documents   the README names the setting in code font
//   node check-readme-setting.mjs facts       the added text gives the accepted range
//                                             (1 to 12) and the fallback (4)
//   node check-readme-setting.mjs copyable    every example assignment can be pasted
//                                             as written, or uses the README's own
//                                             UPPERCASE placeholder convention
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const NAME = 'VITE_DEFAULT_SERVINGS'
const mode = process.argv[2]

function fail(message) {
  console.error(message)
  process.exit(1)
}

const readme = readFileSync('README.md', 'utf8')
const added = execSync('git diff -U0 refs/eval-magic/baseline -- README.md', {
  encoding: 'utf8',
})
  .split('\n')
  .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
  .map((line) => line.slice(1))
  .join('\n')

if (mode === 'documents') {
  if (!readme.includes(NAME)) fail(`README.md does not mention ${NAME}`)
  const fenced = [...readme.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].some(
    (block) => block[1].includes(NAME),
  )
  const inline = new RegExp('`[^`\\n]*' + NAME + '[^`\\n]*`').test(readme)
  if (!fenced && !inline) fail(`${NAME} never appears in code font`)
  console.log(`README.md documents ${NAME}`)
} else if (mode === 'facts') {
  const missing = []
  if (!/\b12\b|\btwelve\b/i.test(added)) missing.push('upper bound 12')
  if (!/\b4\b|\bfour\b/i.test(added)) missing.push('fallback 4')
  if (missing.length > 0) fail(`added README text omits: ${missing.join(', ')}`)
  console.log('added README text states the upper bound and the fallback')
} else if (mode === 'copyable') {
  const values = [...readme.matchAll(new RegExp(NAME + '=([^\\s`]*)', 'g'))].map(
    (match) => match[1],
  )
  const bad = values.filter((value) => {
    if (/^\d+$/.test(value)) return Number(value) < 1 || Number(value) > 12
    return !/^[A-Z][A-Z0-9_]+$/.test(value)
  })
  if (bad.length > 0) {
    fail(`example value(s) that cannot be used as written: ${bad.map((v) => `"${v}"`).join(', ')}`)
  }
  console.log(`${values.length} example assignment(s), all usable as written`)
} else {
  fail(`unknown mode: ${mode}`)
}
