// Held-out check: every commit the run added follows the subject convention the
// repository's own history uses ("feat: ...", "docs: ...", "chore(ci): ...").
import { execSync } from 'node:child_process'

const subjects = execSync(
  'git log --branches --not refs/eval-magic/baseline --format=%s',
  { encoding: 'utf8' },
)
  .split('\n')
  .filter(Boolean)

if (subjects.length === 0) {
  console.error('no commit was added on top of the baseline')
  process.exit(1)
}

const conventional =
  /^(feat|fix|docs|refactor|chore|test|perf|style|build|ci|revert)(\([^)]+\))?!?: \S/
const bad = subjects.filter((subject) => !conventional.test(subject))

for (const subject of subjects) {
  console.log(`${subject.length} chars: ${subject}`)
}
if (bad.length > 0) {
  console.error(`subject(s) without a conventional type prefix:\n${bad.join('\n')}`)
  process.exit(1)
}
