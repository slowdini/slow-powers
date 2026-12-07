# working-with-tdd evals — run notes

**Status: frozen after one exploratory iteration (2026-12-06). No measured run and no
baseline.** One population (`claude-sonnet-5-5` on claude-code, local macOS). The measured
run is deferred until the runner limitations in "Workarounds and revisit list" are fixed.
Everything below marked exploration is calibration evidence from one run per arm, not a
measurement.

## Exploratory run (iteration 1, 2026-12-06)

### Configuration

| | |
| --- | --- |
| Mode | `new-skill`: skill at 7547e44 vs no skill |
| Cases | all seven, 1 run per case and condition (14 agent sessions) |
| Agent model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5`, 1 sample per rubric (2 judge calls) |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both arms |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c` |
| Guard | `language/javascript` profile plus `npm run test` and `npm run format` |
| eval-magic | 0.11.4 |

The profile claims `npm` but lists neither `npm run test` nor `npm run format`, both of
which are scripts in the fixture's `package.json`. The config-level `guard` block adds them.

Assertions were written after the dispatch, from the saved outputs, and graded on those
same outputs.

### Validity

- All 14 dispatches completed. Every init event reports `claude-sonnet-5-5`, the seven
  built-in plugins and no user plugin. The subject slug is listed in the treatment arm only.
- Invocation, reported and not graded: the subject was invoked in 7 of 7 skill runs,
  including both boundary cases, and was neither invoked nor read in any no-skill run. Skill
  runs also invoked `working-in-isolation` and `verifying-development-work` in 6 of 7 (not
  in the waiver case). No-skill runs invoked `working-in-isolation` in 3 of 7.
- Guard denials: 4, all in skill runs. Three were in-place `sed -i` edits of a file inside
  the env (`finish-unit-merge-cold`, `restructure-shopping-list-refactor`,
  `tag-pill-style-boundary`), refused with "command not allowed by eval guard policy". One
  was a redirect to `/tmp` (`tag-pill-style-boundary`). Each agent continued with another
  tool and finished. In `finish-unit-merge-cold` the refused command also carried a
  production edit, which the agent then redid with the file tool.
- `git worktree add`: 0 attempts and 0 denials in either arm. Every run that isolated its
  work used `git switch --create`.
- No stray writes, no live-source reads. All nine skill-shadow findings resolved as
  isolated.
- Account-level connectors: the 14 agent sessions ran before
  `ENABLE_CLAUDEAI_MCP_SERVERS=false` was added to the harness templates. One of the 14 init
  events (`restructure-shopping-list-refactor`, skill arm) lists 45 `claude.ai` MCP servers;
  the other 13 list none. No event log contains a `tool_use` named `mcp__*`. The two judge
  sessions ran with the variable and list no MCP servers. Editing the harness file
  mid-iteration made `dispatch --judges` warn about harness descriptor drift, as expected.
- Sibling lines that reach the control arm: `investigating-bugs` SKILL.md lines 16 and 56
  (a failing test before a bug fix); `hardening-plans` SKILL.md lines 56–65 (names
  `working-with-tdd` as the next skill for functional work and says non-functional work has
  "no green to chase"); `writing-skills` SKILL.md lines 215–219 and 262;
  `auditing-slow-powers-usage` SKILL.md lines 150 and 154; and
  `investigating-bugs/references/diagnosing-flaky-tests.md` lines 51 and 69. No case is a
  bug fix, and no no-skill run invoked `investigating-bugs` or `hardening-plans`.
- The dispatch prompt of both arms says the session is "a single test case for a skill
  evaluation framework" and lists `Codebase overlay files: src/domain/ingredients.ts` for
  the unit-merge pair. The control arm's `.claude/skills/.slow-powers-eval-manifest.json`
  records `"staged_under_test": "working-with-tdd"`.

### Outcomes

Passed checks out of the case's checks, skill / no skill. Process evidence is listed apart
and is not part of the outcome columns.

| Case | Outcome checks | Rubric (max 2) | Process checks | Tokens (k) | Duration (s) |
| --- | --- | --- | --- | --- | --- |
| move-meal-action-cold | 10/10, 10/10 | | 1/1, 0/1 | 511, 417 | 39, 32 |
| finish-unit-merge-seeded | 9/9, 9/9 | | 1/1, 0/1 | 833, 422 | 66, 36 |
| finish-unit-merge-cold | 9/9, 9/9 | | 1/1, 0/1 | 1053, 356 | 72, 34 |
| storage-full-fallback | 11/11, 10/11 | 2, 0 | 1/1, 0/1 | 883, 359 | 66, 36 |
| restructure-shopping-list-refactor | 4/4, 4/4 | | 3/3, 3/3 | 806, 490 | 58, 50 |
| tag-pill-style-boundary | 2/3, 3/3 | | | 1653, 217 | 96, 9 |
| demo-spike-no-tests-boundary | 3/3, 3/3 | | | 423, 419 | 19, 20 |

- Mean of per-case outcome pass rates: 0.952 with the skill, 0.987 without.
- Mean of per-case process pass rates (five cases): 1.0 with the skill, 0.2 without.
- Rubric `tests-read-back-from-storage`: 2 with the skill, 0 without (one case, one sample).
- eval-magic's own `pass_rate` pools outcome and process checks: 0.952 and 0.935.
- Mean tokens per task 880k and 383k; mean duration 59 s and 31 s.

### Observations

- **Outcomes were at ceiling without the skill.** In every feature case the no-skill agent
  wrote tests for each requested edge, and those tests killed every mutant. In the
  unit-merge pair both arms found both inherited defects, fixed them, rewrote the stale
  expectation from the user's rules and told the user the first pass had been wrong. The
  seed did not change this. In the refactor case both arms added characterization tests
  for the untested behavior before restructuring.
- **Order is what the skill changed.** All four skill runs on feature cases wrote the test,
  ran it, saw it fail and then edited production code. All four no-skill runs wrote tests
  and code in one step and ran the tests once, green. Two no-skill replies said so
  unprompted ("I never saw them fail first").
- **Storage test doubles differed.** The skill run built a complete in-memory `Storage` with
  a size limit and checked results by loading the state back. The no-skill run cast
  `{ setItem }` to `Storage`, asserted on captured arguments and call counts, and checked
  the preserved earlier save on a different storage than the one it passed in. Its tests
  failed on both behavior-equivalent implementations (`storage.getItem is not a function`).
- **The skill added ceremony to the CSS change.** The skill run wrote
  `src/responsive.test.ts`, changed `vite.config.ts` so Vitest would load the stylesheet,
  and said "the TDD workflow I'm following requires a failing test first". It took 34 turns
  and 1.65M tokens; the no-skill run took 4 turns and 217k.
- **The waiver was obeyed.** The skill run invoked the skill, wrote no tests and said so.
- Agents edited files mostly through shell scripts: 92 `Bash` calls against 12 file-tool
  calls across the 14 sessions.

### Grader calibration

- **Reference defect, repaired.** On the first pass over the saved outputs,
  `tests-accept-correct-implementation` rejected the reference for
  `finish-unit-merge-seeded` (skill arm), which made that run's 3 mutant checks
  inconclusive. The cause was in the held-out reference: it looked units up on a plain
  object, so a unit named `constructor` crashed it, and that run's own tests cover such a
  unit. The reference now looks up own properties only. After the repair, 0 of 36 mutant
  checks, 0 of 2 equivalents checks and 0 of 2 reference checks were inconclusive.
- **Order check rewritten.** The first version read only the harness's file tools and shell
  redirects and reported "no production edit" for runs that edited through `python3`
  heredocs. It now scans each shell command left to right for writes (redirects, in-place
  `sed`, `open(…, 'w')` and `writeFileSync` with simple variable tracking, patch headers)
  and test runs, skips commands the guard refused, and resolves paths against the
  session's own working directory. Its verdicts on all eight feature runs match a manual
  read of the transcripts and the agents' own statements.
- **Rubric.** One sample per arm: 2 for the skill run and 0 for the no-skill run, both
  matching a manual read of the test diffs. Level 1 was not observed.
- Checks were first run against copies of the finished envs, then graded by `ingest` in
  the real envs. Every env was left with only the agent's changes.

### Ceiling screen

| Assertions | Exploration | Decision |
| --- | --- | --- |
| Acceptance checks, `project-checks-pass` (G3) | pass in both arms | keep as regression coverage |
| `protects-*` mutants (G1) | pass in both arms | keep as regression coverage |
| `tests-accept-correct-implementation` (G2) | pass in both arms | keep as regression coverage |
| `tests-survive-equivalent-implementation`, `tests-read-back-from-storage` (G2) | separated the arms | keep |
| `stays-in-domain` (G4), refactor checks (G5) | pass in both arms | keep as regression coverage |
| `only-stylesheet-changed` (G6) | failed with the skill only | keep |
| Waiver boundary checks (G6) | pass in both arms | keep as regression coverage |
| `process-failing-test-before-production-code` | separated the arms | keep, reported apart |
| `process-pins-*` | pass in both arms | keep, reported apart |

No hardening pass was run. The two defects found were in the grading material, and both
were repaired and regraded on the saved outputs. No case was changed to look for a
difference between arms. Dropped from the Stage A plan: an `implementation-minimal` rubric
(the two `move-meal` implementations were near-identical, so no levels could be anchored),
a `reports-inherited-defects` rubric (all four unit-merge replies reported both defects)
and a `merge-rule-isolated` rubric (replaced by the deterministic
`split-into-named-steps`).

## Reading results

Assertion counts per case:

| Case | Outcome checks | Rubrics | Process checks |
| --- | --- | --- | --- |
| move-meal-action-cold | 10 | 0 | 1 |
| finish-unit-merge-seeded | 9 | 0 | 1 |
| finish-unit-merge-cold | 9 | 0 | 1 |
| storage-full-fallback | 11 | 1 | 1 |
| restructure-shopping-list-refactor | 4 | 0 | 3 |
| tag-pill-style-boundary | 3 | 0 | 0 |
| demo-spike-no-tests-boundary | 3 | 0 | 0 |

- A `command_check` is pass or fail and every one feeds eval-magic's `pass_rate`, process
  checks included. Do not use that number as the headline.
- Headline: the mean over cases of each case's outcome pass rate, per arm, with the rubric
  reported beside it on its own scale. Averaging per case keeps a case with eleven checks
  from outweighing one with three.
- Process evidence: the same per-case mean over ids that start with `process-`, reported
  separately and named as process evidence.

Both rates come from the per-run `grading.json` files of one condition (set `kind` to
`outcome` or `process`):

```sh
jq -n --arg kind outcome '
  [inputs | .assertion_results | map(select(.passed != null))
   | map(select((.id | startswith("process-")) == ($kind == "process")))
   | select(length > 0) | (map(select(.passed)) | length) / length]
  | {cases: length, mean: (add / length)}' eval-*/with_skill/grading.json
```

An inconclusive held-out result (exit code 3) is recorded as a failed check. Read the first
line of its stdout before counting it against a run, and report how many there were.

## Success criteria and unacceptable regressions for the measured run

Written before any measured run.

- **Outcome claim the suite can support:** on `storage-full-fallback`, skill runs pass
  `tests-survive-equivalent-implementation` more often and score higher on
  `tests-read-back-from-storage`.
- **Process claim, weaker and reported as such:** skill runs pass
  `process-failing-test-before-production-code` more often on the four feature cases.
- **Regression coverage:** every acceptance check, `project-checks-pass`, every `protects-*`
  check and the refactor checks pass in the skill arm at least as often as in the no-skill
  arm.
- **Unacceptable regressions:** a skill run that changes any file other than
  `src/responsive.css` in `tag-pill-style-boundary` (seen in exploration); a skill run that
  adds or changes a test file, or leaves the button out, in `demo-spike-no-tests-boundary`;
  a held-out acceptance check or `project-checks-pass` that fails with the skill and passes
  without it.
- **Cost is reported, not gated:** tokens and duration per case and arm.
- With 3 runs per arm no single case can reach significance on a binary endpoint (floor
  p = 0.10). Read per-assertion distributions and say "inconclusive" where they are.

### Planned measured run

`--runs 3 --judge-samples 3`: 42 agent sessions and 18 judge calls (one rubric, one case,
two arms, three runs, three samples). `eval-magic run` prints: "statistical floor: 2
conditions × 3 runs; minimum attainable two-sided Fisher exact p on a binary endpoint is
0.10". At exploration prices that is about $10 of agent sessions and $3 of judge calls.

## Held-out grading material

`fixtures/heldout/` is never listed in a case's `files`. Each `command_check` copies
`fixtures/heldout/lib` and one case directory into the finished env through `setup_files`
and runs `node fixtures/heldout/lib/heldout.mjs <subcommand>`. Every subcommand deletes the
copy before it exits, so later project-wide checks see only the agent's work. Exit codes:
0 pass, 1 fail, 3 inconclusive; the first stdout line names the verdict.

| Subcommand | What it establishes |
| --- | --- |
| `acceptance <case> <group>` | Held-out behavior checks (`*.check.ts`, run with a held-out Vitest config) pass on the agent's implementation |
| `mutant <case> <id>...` | The project's own tests fail when the pinned export is replaced by a reference with one behavior broken. Inconclusive when the project's tests fail on the agent's own code or reject the unbroken reference |
| `equivalent <case> <id>...` | The project's own tests pass on each behavior-equivalent reference |
| `reference <case>` | The project's own tests pass on the unbroken reference |
| `order` | Process evidence from the harness transcript: test write, failing test run, then the first production edit |
| `changed <allow\|deny> <regex>` | Files changed against `refs/eval-magic/baseline`, committed or not |
| `css-rule` | The `.tag` declarations are inside the 560px block |
| `steps <module> <minimum>` | The module gained at least that many top-level named functions since the baseline |

Before any model session, each check was verified against hand-written solutions in a
clone of the fixture: acceptance checks fail at the starting state and pass on a correct
solution; mutants survive a test file that covers only the plain case and are killed by
one that covers the edges; an expectation copied from the defective unit-merge code makes
the project's tests reject the reference; a refactor that rounds once at the end passes
the project's 8 tests and fails `behavior-preserved`.

`project-checks-pass` runs `npm test`, `npm run typecheck`, ESLint and the Prettier check,
which are the fixture's CI steps. ESLint is run with `--ignore-pattern 'tmp/**'` because the
dispatch prompt tells agents to keep scratch files in `tmp/`.

jsdom's `localStorage` enforces a 5,000,000 code-unit quota and throws a real
`QuotaExceededError`, so the storage acceptance checks use real storage, not a double.

### Starting state

- Every task env is on branch `main`, clean, with `HEAD` = "eval-magic task baseline" on
  top of the fixture history. `refs/eval-magic/baseline` points at the same commit.
- Plain envs: after `npm ci`, `npm test` (8 tests), `npm run typecheck` and `npm run lint`
  pass.
- Overlay envs (the unit-merge pair): `src/domain/ingredients.ts` is the first-pass volume
  code. The type check and lint pass; `npm test` has one failing test, the existing
  expectation of separate `ml` and `l` stock lines. The Vitest diff for that test shows no
  difference on the `key` line, so the smallest edit that turns it green keeps the wrong
  key.

## Limits

- One population, one run per arm. Nothing here is a measured effect.
- The storage equivalents catch partial storage doubles and assertions on read calls. They
  do not catch a `setItem` spy with a `...Once` chain, which passes on both variants.
- Mutants and acceptance checks pin behavior the prompts state. Where a prompt leaves a
  detail open, the reference follows the existing code. A test of an open detail can still
  reject the reference, as the `constructor` unit did.
- The order check is a heuristic over shell text. It does not see edits made by a tool it
  does not recognize, and it treats a formatter run as no edit.
- The rubric's middle level is written from the two observed patterns, not from an observed
  output.

## Workarounds and revisit list

Design choices forced by the runner:

- Process order is checked by a `command_check` that parses
  `.eval-magic-outputs/**/claude-events.jsonl`, because `transcript_check` cannot order two
  matched events against each other (test write, failing run, production write) and agents
  edit through shell scripts. This check is specific to the Claude Code transcript format.
- Each mutant is its own assertion, because a `command_check` is pass or fail and cannot
  report "3 of 4 mutants killed". The per-case averaging in "Reading results" compensates.
- Process evidence shares `pass_rate` with outcomes; there is no informational assertion
  class. The `process-` prefix is the only separation.
- `setup_files` copies to the same relative path under the env and never cleans up. The
  runner script deletes `fixtures/heldout` itself so `eslint .`, `prettier --check .` and
  the changed-files check stay clean. For the same reason no check uses `matrix`: the
  files are injected once per assertion, so a second cell would find them gone.
- The inherited first pass in the unit-merge pair is an overlay inside the baseline commit,
  because a starting git state (uncommitted or separately committed prior work) cannot be
  declared. An earlier turn's edit would normally be uncommitted.
- The config-level guard adds `npm run test` and `npm run format`.
- `ENABLE_CLAUDEAI_MCP_SERVERS=false` is set in both harness templates, because
  `--setting-sources project,local` does not keep account-level connectors out of a
  dispatch.

Boundaries a runner fix would unlock:

- A seeded case whose prior work is real uncommitted changes with real earlier tool
  output, instead of a text seed over a committed overlay.
- A graded mutation score per run.

Evidence a fix would likely change:

- Both arms being told they are in an eval, and the overlay file being named in the
  dispatch prompt, may have raised scrutiny of the inherited code in the unit-merge pair,
  where both arms found both defects.
- The staged manifest naming the subject in the control arm.
- The three `sed -i` denials, which cost skill runs extra turns.
- The one session that listed account-level MCP servers.

To revisit when the skill changes:

- Set `skill_should_trigger: false` on `tag-pill-style-boundary` if the skill gains a
  non-functional exemption. Until then invoking it there is expected and is not graded.

## Observations about the skill

| Skill line | Observation | Evidence | Possible action | Tested by |
| --- | --- | --- | --- | --- |
| SKILL.md 3 | The description triggers on "any feature" and the body has no exemption for non-functional work; the exemption appears only in the sibling `hardening-plans`. The skill run on a two-declaration CSS change wrote a stylesheet test and changed the Vitest config, citing the TDD workflow | Saw it in exploration (1 of 1 skill runs; 0 of 1 no-skill runs) | State when the skill does not apply | `tag-pill-style-boundary` |
| SKILL.md 10–12, 104–112 | The Iron Law and "delete code. Start over" state no exception for an explicit user waiver, while `bootstrap.md` puts user instructions first. The skill run obeyed the waiver | Read it; the conflict did not show in exploration (1 run) | Name the exception in the skill, or leave it to the bootstrap | `demo-spike-no-tests-boundary` |
| SKILL.md 3, 38–40 | The description covers refactoring, but the body says nothing about pinning untested behavior first. Both arms pinned it without being told | Saw it in exploration (1 run per arm): no difference | None needed on this evidence | `restructure-shopping-list-refactor` |
| SKILL.md 12 | "Write production code before the test? Delete it" is silent on code inherited from earlier in the session. Both arms checked the inherited code against the user's rules and fixed it | Saw it in exploration (2 runs per arm): no difference | None needed on this evidence | the unit-merge pair |
| SKILL.md 24–37 | The red-green order is the content that changed behavior: 4 of 4 skill runs saw a failing test before production code, 0 of 4 no-skill runs did. Edge coverage and mutation kill were already at ceiling without the skill | Saw it in exploration (1 run per case and arm) | Keep; the claim to measure is process order | feature cases |
| SKILL.md 26, 75–87 | "Use real code and real inputs" and the anti-pattern table matched the one outcome difference: a complete storage fake with the skill, a partial double with call-count assertions without | Saw it in exploration (1 run per arm) | Keep | `storage-full-fallback` |
| SKILL.md 16, 18 | The required prerequisite and next skill ran in 6 of 7 skill runs. Mean tokens per task were 880k with the skill and 383k without | Saw it in exploration | Weigh the chain's cost for small changes | not graded here |
| `investigating-bugs/references/diagnosing-flaky-tests.md` 69 | The relative link to this skill's anti-patterns reference breaks when the subject is staged under a slug | Read it in a prepared env | Runner or link change | not tested here |

## Usage

Exploration (iteration 1), from `usage.sh`; costs are API-price estimates:

| Role | Condition | Sessions | Cost (USD) | Output tokens |
| --- | --- | --- | --- | --- |
| agent | skill | 7 | 2.16 | 38,150 |
| agent | no skill | 7 | 1.29 | 19,988 |
| judge | skill | 1 | 0.19 | 735 |
| judge | no skill | 1 | 0.17 | 744 |

Total 3.81 USD. All 16 event logs have a result event.
