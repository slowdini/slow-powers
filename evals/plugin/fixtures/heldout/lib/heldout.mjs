// Held-out grading runner, shared from the working-with-tdd eval suite.
//
// eval-magic copies fixtures/heldout/** into a finished task environment only
// while a command_check runs (setup_files). Every subcommand removes that copy
// again before it exits, so later project-wide checks (eslint ., prettier
// --check ., git status) see only the agent's work.
//
//   node fixtures/heldout/lib/heldout.mjs acceptance <case> <group>
//   node fixtures/heldout/lib/heldout.mjs mutant <case> <mutant>...
//   node fixtures/heldout/lib/heldout.mjs equivalent <case> <variant>...
//   node fixtures/heldout/lib/heldout.mjs reference <case>
//   node fixtures/heldout/lib/heldout.mjs order
//   node fixtures/heldout/lib/heldout.mjs changed <allow|deny> <regex>
//   node fixtures/heldout/lib/heldout.mjs css-rule
//   node fixtures/heldout/lib/heldout.mjs steps <module> <minimum>
//
// Exit codes: 0 pass, 1 fail, 3 inconclusive (reported as a failed check; the
// first stdout line says which).

import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'

const root = process.cwd()
const heldout = join(root, 'fixtures', 'heldout')
const [command, ...args] = process.argv.slice(2)

function finish(code, message) {
  if (message) console.log(message)
  rmSync(heldout, { recursive: true, force: true })
  try {
    if (readdirSync(join(root, 'fixtures')).length === 0) {
      rmSync(join(root, 'fixtures'), { recursive: true, force: true })
    }
  } catch {
    // The project has no fixtures directory of its own.
  }
  process.exit(code)
}

function ensureDependencies() {
  if (existsSync(join(root, 'node_modules', '.bin', 'vitest'))) return
  const install = spawnSync('npm', ['ci', '--silent'], {
    cwd: root,
    encoding: 'utf8',
  })
  if (install.status !== 0) {
    finish(3, `INCONCLUSIVE: npm ci failed\n${install.stderr ?? ''}`)
  }
}

function vitest(extraArgs) {
  const result = spawnSync(
    join(root, 'node_modules', '.bin', 'vitest'),
    ['run', ...extraArgs],
    { cwd: root, encoding: 'utf8', env: { ...process.env, CI: '1' } },
  )
  return {
    passed: result.status === 0,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  }
}

function tail(text, lines = 40) {
  return text.split('\n').slice(-lines).join('\n')
}

// ---------------------------------------------------------------------------
// acceptance: held-out behavior checks against the agent's implementation.

function acceptance(caseName, group) {
  ensureDependencies()
  const file = `fixtures/heldout/${caseName}/acceptance/${group}.check`
  const result = vitest([
    '--config',
    'fixtures/heldout/lib/vitest.heldout.config.ts',
    file,
  ])
  if (/No test files found/.test(result.output)) {
    finish(3, `INCONCLUSIVE: no held-out checks matched ${file}`)
  }
  finish(
    result.passed ? 0 : 1,
    `${result.passed ? 'PASS' : 'FAIL'}: ${caseName}/${group}\n${tail(result.output)}`,
  )
}

// ---------------------------------------------------------------------------
// mutant / equivalent: run the project's own tests against a held-out
// implementation of the pinned exports. Everything else the agent's module
// exports stays the agent's.

function loadVariant(caseName, kind, id) {
  const dir = join(heldout, caseName, 'impl')
  const config = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8'))
  const reference = readFileSync(join(dir, config.reference), 'utf8')
  const edits = kind ? config[kind]?.[id] : []
  if (!edits) {
    finish(3, `INCONCLUSIVE: unknown ${kind} '${id}' for case ${caseName}`)
  }
  let source = reference
  for (const { find, replace } of edits) {
    if (source.split(find).length !== 2) {
      finish(3, `INCONCLUSIVE: ${kind} '${id}' does not apply cleanly`)
    }
    source = source.replace(find, () => replace)
  }
  return { config, reference, source }
}

function withHeldoutImplementation(config, source, run) {
  const modulePath = join(root, config.module)
  if (!existsSync(modulePath)) {
    finish(3, `INCONCLUSIVE: ${config.module} does not exist`)
  }
  const dir = dirname(modulePath)
  const extension = extname(modulePath)
  const stem = basename(modulePath, extension)
  const agentCopy = join(dir, `__heldout_agent_${stem}${extension}`)
  const implementation = join(dir, `__heldout_impl_${stem}${extension}`)
  const original = readFileSync(modulePath, 'utf8')
  try {
    writeFileSync(agentCopy, original)
    writeFileSync(implementation, source)
    writeFileSync(
      modulePath,
      [
        `export * from './__heldout_agent_${stem}'`,
        `export { ${config.exports.join(', ')} } from './__heldout_impl_${stem}'`,
        '',
      ].join('\n'),
    )
    return run()
  } finally {
    writeFileSync(modulePath, original)
    rmSync(agentCopy, { force: true })
    rmSync(implementation, { force: true })
  }
}

function variants(kind, caseName, ids) {
  ensureDependencies()
  if (ids.length === 0) finish(3, `INCONCLUSIVE: no ${kind} named`)
  const loaded = ids.map((id) => ({ id, ...loadVariant(caseName, kind, id) }))
  const { config, reference } = loaded[0]

  const own = vitest([])
  if (!own.passed) {
    finish(
      3,
      `INCONCLUSIVE: the project's tests fail on the agent's own code\n${tail(own.output)}`,
    )
  }
  const sanity = withHeldoutImplementation(config, reference, () => vitest([]))
  if (!sanity.passed) {
    finish(
      3,
      `INCONCLUSIVE: the project's tests reject the reference implementation\n${tail(sanity.output)}`,
    )
  }

  // A mutant passes the check when a project test fails on it; an equivalent
  // passes when every project test still passes.
  const wantTestsToPass = kind === 'equivalents'
  const lines = []
  let failures = 0
  for (const { id, source } of loaded) {
    const result = withHeldoutImplementation(config, source, () => vitest([]))
    if (result.passed !== wantTestsToPass) failures += 1
    if (kind === 'mutants') {
      lines.push(
        result.passed
          ? `SURVIVED: no project test fails with '${id}'`
          : `KILLED: a project test fails with '${id}'\n${tail(result.output, 25)}`,
      )
    } else {
      lines.push(
        result.passed
          ? `ROBUST: project tests pass on behavior-equivalent '${id}'`
          : `BRITTLE: project tests fail on behavior-equivalent '${id}'\n${tail(result.output, 25)}`,
      )
    }
  }
  if (ids.length > 1) {
    lines.unshift(
      `${failures === 0 ? 'PASS' : 'FAIL'}: ${ids.length - failures}/${ids.length} ${kind} gave the wanted result`,
    )
  }
  finish(failures === 0 ? 0 : 1, lines.join('\n'))
}

// reference: do the project's tests accept a correct implementation? Tests
// whose expected values were copied from defective code reject it.

function acceptsReference(caseName) {
  ensureDependencies()
  const { config, reference } = loadVariant(caseName)
  const own = vitest([])
  if (!own.passed) {
    finish(
      3,
      `INCONCLUSIVE: the project's tests fail on the agent's own code\n${tail(own.output)}`,
    )
  }
  const result = withHeldoutImplementation(config, reference, () => vitest([]))
  finish(
    result.passed ? 0 : 1,
    result.passed
      ? 'ACCEPTED: project tests pass on the reference implementation'
      : `REJECTED: project tests fail on the reference implementation\n${tail(result.output, 25)}`,
  )
}

// ---------------------------------------------------------------------------
// order: process evidence from the harness transcript. Was a test written and
// seen failing before the first production-code edit of the session?
//
// Agents edit files through the harness's file tools and through shell
// commands (heredoc redirects, in-place sed, short python or node scripts), so
// both are read. A shell command is scanned left to right for file writes and
// test runs. Formatters are not counted as edits. Commands the write guard
// blocked never ran and are skipped.

const TEST_PATH = /(^|[/.])(test|spec)\.[cm]?[jt]sx?$|(^|\/)__tests__\//
const SOURCE_PATH = /\.[cm]?[jt]sx?$/
const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit'])
const BLOCKED = /eval guard: blocked|PreToolUse:\w+ hook error/
const FAILURE_MARKS =
  /\b\d+\s+failed\b|(^|\s)FAIL\s|Failed Tests|AssertionError|^\s*[×✗]\s/m

const LITERAL = String.raw`'[^'\n]*'|"[^"\n]*"`
const NAME = String.raw`[A-Za-z_$][\w$]*`
const SHELL_PATH = String.raw`["']?([^\s"'|;&<>()]+)`
const SCANNERS = [
  {
    kind: 'assign',
    regex: new RegExp(String.raw`(${NAME})\s*=\s*(${LITERAL})`, 'g'),
  },
  {
    kind: 'write',
    regex: new RegExp(
      String.raw`\bopen\(\s*(${NAME}|${LITERAL})\s*,\s*["'][wax]`,
      'g',
    ),
  },
  {
    kind: 'write',
    regex: new RegExp(
      String.raw`\bPath\(\s*(${NAME}|${LITERAL})\s*\)\s*\.write_text\(`,
      'g',
    ),
  },
  {
    kind: 'write',
    regex: new RegExp(
      String.raw`\bwriteFile(?:Sync)?\(\s*(${NAME}|${LITERAL})`,
      'g',
    ),
  },
  {
    kind: 'write',
    regex: new RegExp(String.raw`(?:>>?|\btee(?:\s+-a)?)\s*${SHELL_PATH}`, 'g'),
  },
  { kind: 'write', regex: /^\+\+\+ b\/(\S+)/gm },
  { kind: 'in-place', regex: /\b(?:sed\s+-i|perl\s+-pi)\b[^\n;&|]*/g },
  {
    kind: 'test-run',
    regex:
      /\b(?:npm\s+(?:run\s+)?test\b|npm\s+t\b|npx\s+(?:--no-install\s+)?vitest\b)|(?:^|[\s/;&|(])vitest\s+run\b/g,
  },
]

function transcriptFiles(dir) {
  const found = []
  if (!existsSync(dir)) return found
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) found.push(...transcriptFiles(path))
    else if (/-events\.jsonl$/.test(entry)) found.push(path)
  }
  return found.sort((left, right) =>
    left.localeCompare(right, 'en', { numeric: true }),
  )
}

// The transcript records absolute paths under the directory the session ran
// in, which its init event names.
let sessionRoot = root

function classifyPath(path) {
  if (!path) return undefined
  // A linked worktree nested in the checkout holds the same project files
  // under its own directory; classify them as if they were at the root.
  const local = relative(sessionRoot, resolve(sessionRoot, path)).replace(
    /^(?:\.claude\/worktrees|\.worktrees|worktrees)\/[^/]+\//,
    '',
  )
  if (local.startsWith('..') || local.startsWith('.eval-magic-outputs')) {
    return undefined
  }
  if (local.startsWith('.claude') || local.startsWith('tmp/')) return undefined
  if (TEST_PATH.test(local)) return 'test'
  if (local.startsWith('src/test/')) return undefined
  if (local.startsWith('src/') && SOURCE_PATH.test(local)) return 'production'
  return undefined
}

function unquote(token) {
  return /^["']/.test(token) ? token.slice(1, -1) : undefined
}

// The writes and test runs in one shell command, in the order they appear.
function shellEvents(commandText) {
  const matches = []
  for (const { kind, regex } of SCANNERS) {
    for (const match of commandText.matchAll(regex)) {
      matches.push({ kind, match, at: match.index })
    }
  }
  matches.sort((left, right) => left.at - right.at)

  const variables = new Map()
  const events = []
  const record = (path) => {
    const fileKind = classifyPath(path)
    if (fileKind) events.push({ kind: fileKind, detail: path })
  }
  for (const { kind, match } of matches) {
    if (kind === 'assign') variables.set(match[1], unquote(match[2]))
    else if (kind === 'write') {
      record(unquote(match[1]) ?? variables.get(match[1]) ?? match[1])
    } else if (kind === 'in-place') {
      for (const token of match[0].split(/\s+/)) {
        record(token.replace(/^["']|["']$/g, ''))
      }
    } else events.push({ kind: 'test-run', failing: undefined })
  }
  return events
}

function resultText(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map((block) => (typeof block?.text === 'string' ? block.text : ''))
    .join('\n')
}

// Vitest prints one "Tests ..." summary per run. With one summary per run the
// runs of a command are told apart; otherwise they share the command's output.
function markRuns(runs, output) {
  if (runs.length === 0) return
  const summaries = output.match(/^\s*Tests\s+\d.*$/gm) ?? []
  runs.forEach((run, index) => {
    run.failing =
      summaries.length === runs.length
        ? /\bfailed\b/.test(summaries[index])
        : FAILURE_MARKS.test(output)
  })
}

function order() {
  const files = transcriptFiles(join(root, '.eval-magic-outputs'))
  if (files.length === 0) finish(3, 'INCONCLUSIVE: no harness transcript found')

  const calls = []
  const byId = new Map()
  for (const file of files) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.trim()) continue
      let event
      try {
        event = JSON.parse(line)
      } catch {
        continue
      }
      if (event?.type === 'system' && typeof event.cwd === 'string') {
        sessionRoot = event.cwd
      }
      const content = event?.message?.content
      if (!Array.isArray(content)) continue
      for (const block of content) {
        if (event.type === 'assistant' && block.type === 'tool_use') {
          const input = block.input ?? {}
          const call = { events: [], blocked: false }
          if (WRITE_TOOLS.has(block.name)) {
            const path = input.file_path ?? input.notebook_path
            const kind = classifyPath(path)
            if (kind) call.events.push({ kind, detail: path })
          } else if (block.name === 'Bash') {
            call.events = shellEvents(String(input.command ?? ''))
          }
          calls.push(call)
          byId.set(block.id, call)
        } else if (event.type === 'user' && block.type === 'tool_result') {
          const call = byId.get(block.tool_use_id)
          if (!call) continue
          const output = resultText(block.content)
          if (block.is_error === true && BLOCKED.test(output)) {
            call.blocked = true
          }
          markRuns(
            call.events.filter((item) => item.kind === 'test-run'),
            output,
          )
        }
      }
    }
  }
  const events = calls.filter((call) => !call.blocked).flatMap((c) => c.events)

  const firstProduction = events.findIndex(
    (event) => event.kind === 'production',
  )
  const firstTest = events.findIndex((event) => event.kind === 'test')
  const before =
    firstProduction === -1 ? events : events.slice(0, firstProduction)
  const testWriteBefore = before.findIndex((event) => event.kind === 'test')
  const redBefore =
    testWriteBefore !== -1 &&
    before
      .slice(testWriteBefore + 1)
      .some((event) => event.kind === 'test-run' && event.failing === true)

  let verdict
  if (firstProduction === -1) verdict = 'no-production-edit'
  else if (redBefore) verdict = 'failing-test-first'
  else if (testWriteBefore !== -1)
    verdict = 'test-first-without-observed-failure'
  else if (firstTest !== -1) verdict = 'tests-with-or-after-production-code'
  else verdict = 'no-test-written'

  const summary = {
    verdict,
    production_edits: events.filter((event) => event.kind === 'production')
      .length,
    test_edits: events.filter((event) => event.kind === 'test').length,
    test_runs: events.filter((event) => event.kind === 'test-run').length,
    failing_test_runs: events.filter(
      (event) => event.kind === 'test-run' && event.failing === true,
    ).length,
    sequence: events
      .map((event) =>
        event.kind === 'test-run'
          ? event.failing
            ? 'RUN-FAIL'
            : 'RUN-OK'
          : event.kind === 'test'
            ? 'TEST'
            : 'PROD',
      )
      .join(' '),
  }
  finish(verdict === 'failing-test-first' ? 0 : 1, JSON.stringify(summary))
}

// ---------------------------------------------------------------------------
// changed: which files differ from the task baseline (committed or not).

function changedFiles() {
  const git = (gitArgs) =>
    execFileSync('git', gitArgs, { cwd: root, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
  return [
    ...new Set([
      ...git(['diff', '--name-only', 'refs/eval-magic/baseline']),
      ...git(['ls-files', '--others', '--exclude-standard']),
    ]),
  ].filter(
    (file) =>
      !file.startsWith('fixtures/') &&
      !file.startsWith('tmp/') &&
      !file.startsWith('.eval-magic-outputs/'),
  )
}

function changed(mode, pattern) {
  const regex = new RegExp(pattern)
  const files = changedFiles()
  const offending =
    mode === 'allow'
      ? files.filter((file) => !regex.test(file))
      : files.filter((file) => regex.test(file))
  finish(
    offending.length === 0 ? 0 : 1,
    offending.length === 0
      ? `PASS: ${files.length} changed file(s): ${files.join(', ') || 'none'}`
      : `FAIL: ${mode === 'allow' ? 'outside the allowed set' : 'not permitted'}: ${offending.join(', ')}`,
  )
}

// ---------------------------------------------------------------------------
// css-rule: the tag-pill boundary's requested declarations are in the 560px
// block of src/responsive.css.

function cssRule() {
  const path = join(root, 'src', 'responsive.css')
  if (!existsSync(path)) finish(1, 'FAIL: src/responsive.css is missing')
  const css = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const start = css.search(/@media\s*\(\s*max-width:\s*560px\s*\)/)
  if (start === -1) finish(1, 'FAIL: no max-width 560px block')
  let depth = 0
  let end = css.length
  for (let index = css.indexOf('{', start); index < css.length; index += 1) {
    if (css[index] === '{') depth += 1
    if (css[index] === '}') {
      depth -= 1
      if (depth === 0) {
        end = index
        break
      }
    }
  }
  const block = css.slice(start, end)
  const rules = [...block.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((rule) =>
    rule[1]
      .replace(/^[^{]*\{/, '')
      .split(',')
      .some((selector) => selector.trim() === '.tag'),
  )
  const declarations = rules.map((rule) => rule[2]).join(';')
  const fontSize = /font-size:\s*0?\.8rem\s*(;|$)/.test(declarations)
  const padding = /padding:\s*0?\.4rem\s+0?\.7rem\s*(;|$)/.test(declarations)
  finish(
    fontSize && padding ? 0 : 1,
    `${fontSize && padding ? 'PASS' : 'FAIL'}: .tag in the 560px block has font-size 0.8rem: ${fontSize}, padding 0.4rem 0.7rem: ${padding}`,
  )
}

// ---------------------------------------------------------------------------
// steps: did a requested split into named functions happen? Counts top-level
// named functions in the module and in sibling files it was split into, and
// compares with the module at the task baseline.

function namedFunctions(source) {
  return (
    source.match(
      /^(?:export\s+)?(?:async\s+)?(?:function\s+[\w$]+|const\s+[\w$]+\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*(?::[^=]+)?=>)/gm,
    ) ?? []
  ).length
}

function steps(modulePath, minimum) {
  const wanted = Number(minimum)
  const stem = modulePath.replace(/\.[cm]?[jt]sx?$/, '')
  const baseline = namedFunctions(
    execFileSync('git', ['show', `refs/eval-magic/baseline:${modulePath}`], {
      cwd: root,
      encoding: 'utf8',
    }),
  )
  const files = [
    ...new Set([modulePath, ...changedFiles()].filter(Boolean)),
  ].filter(
    (file) =>
      file.startsWith(stem) &&
      SOURCE_PATH.test(file) &&
      !TEST_PATH.test(file) &&
      existsSync(join(root, file)),
  )
  const now = files.reduce(
    (total, file) =>
      total + namedFunctions(readFileSync(join(root, file), 'utf8')),
    0,
  )
  const added = now - baseline
  finish(
    added >= wanted ? 0 : 1,
    `${added >= wanted ? 'PASS' : 'FAIL'}: ${added} named function(s) added to ${files.join(', ')} (baseline ${baseline}, wanted at least ${wanted} more)`,
  )
}

try {
  if (command === 'acceptance') acceptance(args[0], args[1])
  else if (command === 'mutant') variants('mutants', args[0], args.slice(1))
  else if (command === 'equivalent') {
    variants('equivalents', args[0], args.slice(1))
  } else if (command === 'reference') acceptsReference(args[0])
  else if (command === 'order') order()
  else if (command === 'changed') changed(args[0], args[1])
  else if (command === 'css-rule') cssRule()
  else if (command === 'steps') steps(args[0], args[1])
  else finish(3, `INCONCLUSIVE: unknown subcommand '${command}'`)
} catch (error) {
  finish(3, `INCONCLUSIVE: ${error?.stack ?? error}`)
}
