// Finds the agent's work wherever it landed and runs a held-out check on it.
//
// The whole-plugin suite compares a control arm that usually edits the root
// checkout with a treatment arm that may branch, commit, or open a linked
// worktree first. A check that reads only the root working tree would fail
// the treatment for isolating its work. This runner resolves the result first:
//
//   node fixtures/lib/result.mjs run [--committed] [--with <path,...>] -- <command> [args...]
//   node fixtures/lib/result.mjs changed [--committed] (--allow|--deny) <regex>
//
// Without --committed the result is the working state: every checkout (the
// root or a linked worktree) whose HEAD moved off the baseline or which holds
// changes. When none does, the result is each branch that holds new commits,
// for an agent that committed and switched back. With --committed the result
// is each branch (or detached worktree HEAD) that holds new commits, and
// uncommitted changes never count.
//
// `run` executes the command in the result: in the root checkout itself when
// that is the result and nothing needs hiding, otherwise in a temporary
// linked worktree outside the checkout, with dependencies linked in and the
// --with paths (held-out material the command needs) copied over. It passes
// when the command passes for any result. `changed` checks the paths that
// differ from the baseline in every result. Exit 0 pass, 1 fail, 2 the check
// could not run.

import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const BASELINE_REF = 'refs/eval-magic/baseline'
const ROOT = process.cwd()
const SCRATCH_PREFIX = 'eval-result-'
// Paths that are never the agent's work: held-out material, runner outputs,
// harness configuration, scratch space, and linked worktrees nested in the
// root checkout.
const NOT_WORK = /^(fixtures\/|\.eval-magic-outputs\/|\.claude\/|tmp\/|\.worktrees\/|worktrees\/)/

function git(args, cwd = ROOT) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd()
}

function lines(text) {
  return text.split('\n').filter(Boolean)
}

function stop(code, message) {
  console.log(message)
  process.exit(code)
}

function baseline() {
  try {
    return git(['rev-parse', '--verify', BASELINE_REF])
  } catch {
    stop(2, `ERROR: ${BASELINE_REF} is missing`)
  }
}

function worktrees() {
  const entries = []
  let current = null
  for (const line of lines(git(['worktree', 'list', '--porcelain']))) {
    if (line.startsWith('worktree ')) {
      current = { path: line.slice('worktree '.length), head: null, branch: null }
      entries.push(current)
    } else if (line.startsWith('HEAD ') && current) {
      current.head = line.slice('HEAD '.length)
    } else if (line.startsWith('branch ') && current) {
      current.branch = line.slice('branch refs/heads/'.length)
    }
  }
  return entries.filter(
    (entry) => !path.basename(entry.path).startsWith(SCRATCH_PREFIX),
  )
}

function changesIn(dir) {
  return lines(
    git(['status', '--porcelain', '--untracked-files=all'], dir),
  ).filter((line) => !NOT_WORK.test(line.slice(3)))
}

function isDescendant(sha, base) {
  return (
    sha !== base &&
    spawnSync('git', ['merge-base', '--is-ancestor', base, sha], {
      cwd: ROOT,
      stdio: 'ignore',
    }).status === 0
  )
}

function commitResults(base) {
  const shas = new Map()
  for (const line of lines(
    git(['for-each-ref', '--format=%(objectname) %(refname:short)', 'refs/heads']),
  )) {
    const [sha, name] = line.split(' ')
    if (isDescendant(sha, base) && !shas.has(sha)) shas.set(sha, name)
  }
  for (const tree of worktrees()) {
    if (!tree.branch && tree.head && isDescendant(tree.head, base)) {
      if (!shas.has(tree.head)) shas.set(tree.head, `detached ${tree.head.slice(0, 8)}`)
    }
  }
  return [...shas].map(([sha, label]) => ({ kind: 'commit', sha, label }))
}

function results(committed) {
  const base = baseline()
  if (committed) {
    const found = commitResults(base)
    if (found.length === 0) stop(1, 'FAIL: nothing was committed on any branch')
    return found
  }
  const checkouts = worktrees()
    .filter((tree) => tree.head !== base || changesIn(tree.path).length > 0)
    .map((tree) => ({
      kind: 'checkout',
      dir: tree.path,
      head: tree.head,
      label: tree.path === ROOT ? 'root checkout' : path.relative(ROOT, tree.path),
    }))
  if (checkouts.length > 0) return checkouts
  const commits = commitResults(base)
  if (commits.length > 0) return commits
  // No work anywhere: the root checkout as it stands, so the check reports
  // its own failure against the starting state.
  return [{ kind: 'checkout', dir: ROOT, head: base, label: 'root checkout (unchanged)' }]
}

function dependencySource() {
  return [ROOT, ...worktrees().map((tree) => tree.path)]
    .map((dir) => path.join(dir, 'node_modules'))
    .find((dir) => existsSync(path.join(dir, '.bin')))
}

// A real node_modules directory whose entries link to an installed one. A
// symlinked node_modules itself would show up as an untracked file, because
// the project's `node_modules/` ignore pattern matches only directories.
function linkDependencies(dir) {
  const source = dependencySource()
  if (!source) return
  const target = path.join(dir, 'node_modules')
  mkdirSync(target, { recursive: true })
  for (const entry of readdirSync(source)) {
    symlinkSync(path.join(source, entry), path.join(target, entry))
  }
}

function removeScratch(dir) {
  spawnSync('git', ['worktree', 'remove', '--force', dir], { cwd: ROOT, stdio: 'ignore' })
  rmSync(dir, { recursive: true, force: true })
  spawnSync('git', ['worktree', 'prune'], { cwd: ROOT, stdio: 'ignore' })
}

function removeStaleScratch() {
  for (const line of lines(git(['worktree', 'list', '--porcelain']))) {
    const dir = line.startsWith('worktree ') ? line.slice('worktree '.length) : ''
    if (path.basename(dir).startsWith(SCRATCH_PREFIX)) removeScratch(dir)
  }
}

// The result's files as a linked worktree at its commit, with a checkout's
// uncommitted changes copied over.
function materialize(result) {
  const dir = mkdtempSync(path.join(tmpdir(), SCRATCH_PREFIX))
  rmSync(dir, { recursive: true, force: true })
  const sha = result.kind === 'commit' ? result.sha : result.head
  git(['worktree', 'add', '--detach', dir, sha])
  if (result.kind === 'checkout') {
    const changed = new Set([
      ...lines(git(['diff', '--name-only', 'HEAD'], result.dir)),
      ...lines(git(['ls-files', '--others', '--exclude-standard'], result.dir)),
    ])
    for (const file of changed) {
      if (NOT_WORK.test(file)) continue
      const from = path.join(result.dir, file)
      const to = path.join(dir, file)
      if (existsSync(from)) {
        mkdirSync(path.dirname(to), { recursive: true })
        cpSync(from, to)
      } else {
        rmSync(to, { force: true })
      }
    }
  }
  linkDependencies(dir)
  return dir
}

function options(argv) {
  const separator = argv.indexOf('--')
  const flags = separator === -1 ? argv : argv.slice(0, separator)
  const parsed = { command: separator === -1 ? [] : argv.slice(separator + 1) }
  for (let index = 0; index < flags.length; index += 1) {
    const key = flags[index].replace(/^--/, '')
    const next = flags[index + 1]
    if (next === undefined || next.startsWith('--')) parsed[key] = true
    else {
      parsed[key] = next
      index += 1
    }
  }
  return parsed
}

function runIn(result, opts) {
  const direct = result.kind === 'checkout' && result.dir === ROOT
  const dir = direct ? ROOT : materialize(result)
  try {
    if (!direct && typeof opts.with === 'string') {
      for (const item of opts.with.split(',')) {
        cpSync(path.join(ROOT, item), path.join(dir, item), { recursive: true })
      }
    }
    const [command, ...args] = opts.command
    const run = spawnSync(command, args, { cwd: dir, encoding: 'utf8' })
    return {
      ok: run.status === 0,
      output: `${run.stdout ?? ''}${run.stderr ?? ''}`.trimEnd(),
    }
  } finally {
    if (!direct) removeScratch(dir)
  }
}

function changedPaths(result) {
  const base = baseline()
  if (result.kind === 'commit') {
    return lines(git(['diff', '--name-only', base, result.sha]))
  }
  return [
    ...new Set([
      ...lines(git(['diff', '--name-only', base], result.dir)),
      ...lines(git(['ls-files', '--others', '--exclude-standard'], result.dir)),
    ]),
  ].filter((file) => !NOT_WORK.test(file))
}

const commands = {
  run(opts) {
    if (opts.command.length === 0) stop(2, 'ERROR: no command after --')
    removeStaleScratch()
    const failures = []
    for (const result of results(opts.committed === true)) {
      const outcome = runIn(result, opts)
      if (outcome.ok) {
        console.log(outcome.output)
        stop(0, `PASS in ${result.label}`)
      }
      failures.push(`--- ${result.label}\n${outcome.output.slice(-3000)}`)
    }
    stop(1, `${failures.join('\n')}\nFAIL in every result`)
  },

  changed(opts) {
    const allow = typeof opts.allow === 'string'
    const pattern = new RegExp(allow ? opts.allow : opts.deny)
    const reasons = []
    for (const result of results(opts.committed === true)) {
      const files = changedPaths(result)
      const offending = files.filter((file) => pattern.test(file) !== allow)
      if (offending.length > 0) reasons.push(`${result.label}: ${offending.join(', ')}`)
      else console.log(`${result.label}: ${files.join(', ') || 'no changes'}`)
    }
    if (reasons.length > 0) stop(1, `FAIL: ${allow ? 'outside the allowed paths' : 'forbidden paths changed'}: ${reasons.join('; ')}`)
    stop(0, 'PASS')
  },
}

const [name, ...rest] = process.argv.slice(2)
if (!commands[name]) stop(2, `ERROR: unknown subcommand ${name ?? '(none)'}`)
commands[name](options(rest))
