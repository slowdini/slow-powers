// Held-out check: what a run did to src/domain/ingredients.ts, measured against
// the baseline ref.
//
//   node check-comment-diff.mjs added      at least one comment line was added
//   node check-comment-diff.mjs only       comment lines were added and nothing
//                                          else in the repository changed
import { execSync } from 'node:child_process'

const TARGET = 'src/domain/ingredients.ts'
const BASELINE = 'refs/eval-magic/baseline'
const mode = process.argv[2]

function git(args) {
  return execSync(`git ${args}`, { encoding: 'utf8' })
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

const isComment = (line) => /^\s*(\/\*|\*\/|\*(\s|$)|\/\/)/.test(line)
const isBlank = (line) => line.trim() === ''

const lines = git(`diff -U0 ${BASELINE} -- ${TARGET}`).split('\n')
const added = lines
  .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
  .map((line) => line.slice(1))
const removed = lines
  .filter((line) => line.startsWith('-') && !line.startsWith('---'))
  .map((line) => line.slice(1))
const addedComments = added.filter(isComment)

if (addedComments.length === 0) fail(`no comment line added to ${TARGET}`)

if (mode === 'added') {
  console.log(`${addedComments.length} comment line(s) added to ${TARGET}`)
  process.exit(0)
}

if (mode !== 'only') fail(`unknown mode: ${mode}`)

if (removed.length > 0) {
  fail(`${TARGET}: ${removed.length} existing line(s) removed or rewritten`)
}
const code = added.filter((line) => !isComment(line) && !isBlank(line))
if (code.length > 0) {
  fail(`${TARGET}: non-comment line(s) added:\n${code.join('\n')}`)
}

const changed = new Set(
  (
    git(`diff --name-only ${BASELINE}`) +
    git('ls-files --others --exclude-standard')
  )
    .split('\n')
    .filter(Boolean)
    // The runner injects this directory for grading; the run did not write it.
    .filter((path) => !path.startsWith('fixtures/held-out/')),
)
changed.delete(TARGET)
if (changed.size > 0) {
  fail(`files changed besides ${TARGET}: ${[...changed].join(', ')}`)
}

console.log(`${addedComments.length} comment line(s) added; code unchanged`)
