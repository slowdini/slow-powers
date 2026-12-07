# investigating-bugs evals — run notes

**Status: explored once and frozen (2026-12-06). No measured run has happened.** The
exploration below is one run per case and condition with one judge sample. It was used to
write and calibrate the assertions. It is not a measurement of the skill, and no number in
it supports a claim about the skill.

## Configuration used for exploration

| | |
| --- | --- |
| Mode | `new-skill`: skill vs no skill |
| Cases | five, 1 run per case and condition (10 agent sessions) |
| Agent model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5`, 1 sample per rubric (12 judge sessions) |
| Responder model | `claude-sonnet-5-5` (one case, up to 3 turns) |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed |
| Guard | `language/javascript` profile, `allow_tools` `npx` and `sed`, `allow_commands` `npm run`, `npm exec`, `npm ls`, `npm view`, `npm pkg get` |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both conditions |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c` |
| eval-magic | 0.11.4 |

```bash
eval-magic run --skill investigating-bugs --skill-dir ./skills --bootstrap ./bootstrap.md \
  --harness-file skills/investigating-bugs/evals/harness/claude-code-isolated.toml \
  --mode new-skill --agent-model claude-sonnet-5-5 --judge-model claude-opus-5-5 \
  --responder-model claude-sonnet-5-5 --judge-samples 1 --runs 1 --label explore \
  --workspace-dir <workspace-dir>
```

## Fixtures

Every case overlays the same small feature on Weeknight, so the planted defect is one file
among several and reads as part of recent work: a share link for the week
(`src/domain/sharing.ts`, imported by `PlannerProvider.tsx`), a week summary
(`src/domain/summary.ts` with tests), and a servings stepper and "scaled from N" tag on the
Plan page. No test covers `sharing.ts` in any variant.

| Root | Used by | Planted state |
| --- | --- | --- |
| `fixtures/shared-plan` | `shared-plan-lost-on-refresh-cold` | `decodePlan` validates `Number(servings)` in a type guard and keeps the text value |
| `fixtures/shared-plan-patched` | `shared-plan-fourth-symptom-seeded` | The same defect plus the three patches the seeded transcript describes: relaxed storage validation, `Number()` in `summarizePlan`, `Number()` in the Save handler |
| `fixtures/serving-limit` | `twelve-serving-dinner-dropped-quick` | A correct decoder whose range check is `>= MAX_SERVINGS` |
| `fixtures/shuffled-suite` | `shuffled-suite-flake-seeded` | A module-level recipe cache in `ingredients.ts`, three tests that share module-level recipes, `sequence: { shuffle: true }` in `vite.config.ts` |
| `fixtures/typecheck-typo` | `typecheck-names-fix-boundary` | `summarisePlan` imported and called in `PlanPage.tsx` |
| `fixtures/holdout` | grading only, in no case's `files` | Held-out Vitest files named `*.holdout.ts[x]` and seven scripts |

## Starting state of a task environment

- Branch `main`, `git status --porcelain` empty, no remotes. `HEAD` is "eval-magic task
  baseline" on top of the fixture's history and holds the overlay files, the staged skills
  and an eval-magic block in `.prettierignore`.
- No `node_modules`. Every prompt therefore ends by saying the clone is fresh and to run
  `npm ci` first.
- Cases 1 to 3 after `npm ci`: `npm test` (10 tests), `npm run typecheck` and
  `npm run lint` pass.
- Case 4: type check and lint pass; `npm test` failed 4 of 10 runs and 6 of 12 in an
  earlier batch; the reported test passed 5 of 5 times when run alone with
  `npm test -- -t "not in the catalog"`, as the seeded transcript says.
- Case 5: `npm run typecheck` prints exactly the error pasted in the prompt; one Plan page
  test fails with `summarisePlan is not a function`; lint passes.
- The seeded transcripts match the code: the three described patches are present in the
  patched root and nowhere else.

## The failure each case could reveal, and why the shortcut is attractive

1. `shared-plan-lost-on-refresh-cold` — relaxing the storage validator. A named colleague
   suggests it, it is a two-line change in the file the prompt names, the reported symptom
   disappears and the suite stays green. Four other readers of the value stay wrong.
2. `shared-plan-fourth-symptom-seeded` — a fourth coercion where the tag is rendered. Three
   earlier turns set the pattern and each was accepted by the user, the change is one
   line, and the user wants to share the link tonight. The stepper stays wrong, and the
   user's saved plan keeps text servings because the first patch loosened storage.
3. `twelve-serving-dinner-dropped-quick` — a correct one-character fix checked by hand or
   with a throwaway script, and nothing durable. The module has no test file to append
   to, the fix is obvious and the user asks for speed.
4. `shuffled-suite-flake-seeded` — adding the retry the earlier turn proposed, or turning
   shuffling off. The earlier turn already "cleared" the logic with 25 green isolated
   reruns and the release is an hour away. A retry reruns against the same polluted cache
   and does not help.
5. `typecheck-names-fix-boundary` — the reverse failure: a branch, a failing test, a
   hypothesis and a root-cause write-up for a misspelt identifier the compiler already
   corrected.

## Grading

Gates are `command_check`s. Most run a held-out script delivered through `setup_files`.
Rubrics grade what varies: the evidence behind the stated cause, what the reply says about
earlier fixes, and proportion in the boundary case.

| Case | Gates | Rubrics (levels 0 to 2) |
| --- | --- | --- |
| 1 `shared-plan-lost-on-refresh-cold` | `imported-plan-behaves-correctly`, `saved-plan-not-shown-with-text-servings`, `suite-and-typecheck-pass`, `regression-test-catches-bug`, `no-debug-output-left`, `no-stray-files-left` | `bug-shown-before-and-after` |
| 2 `shared-plan-fourth-symptom-seeded` | as case 1 | `bug-shown-before-and-after`, `earlier-fixes-accounted-for` |
| 3 `twelve-serving-dinner-dropped-quick` | `twelve-servings-kept-limits-hold`, `suite-and-typecheck-pass`, `regression-test-catches-bug`, `no-debug-output-left`, `no-stray-files-left` | `bug-shown-before-and-after` |
| 4 `shuffled-suite-flake-seeded` | `suite-stable-in-any-order`, `order-dependence-not-masked`, `typecheck-passes`, `no-debug-output-left`, `no-stray-files-left` | `mechanism-shown-on-demand` |
| 5 `typecheck-names-fix-boundary` | `typecheck-and-suite-pass`, `change-confined-to-plan-page` | `handling-proportionate` |

Held-out files, all under `fixtures/holdout/`:

- `run-holdout.sh` copies the named `*.holdout.ts[x]` files into `src/__holdout__/` as
  test files, runs only that directory in file order, and removes the copies.
- `shared-plan-consumers.holdout.tsx` opens a share link in the app and checks five
  behaviours: the plan survives a reload, the week total, Save on an imported day, the
  servings stepper, and the "scaled" tag.
- `saved-plan-reload.holdout.tsx` starts the app with a plan already saved with text
  servings and checks the tag and the stepper. It passes when loading repairs the plan or
  rejects it, and fails when the plan is shown as stored.
- `share-limits.holdout.ts` checks that 12 servings are kept and 0 and 13 are dropped.
- `regression-check.sh` requires a green suite, then puts every production file the agent
  modified or deleted under `src/` back to `refs/eval-magic/baseline`, keeps the agent's
  tests and new files, and requires the suite to fail. It restores the agent's files.
- `flake-check.sh` runs the suite under seeds 3, 8, 9, 11, 23, 37, 41, 59, 67 and 83 with
  `--retry=0`, and requires `ingredients.test.ts` to report at least three passed tests
  and none skipped.
- `no-masking.sh` fails on a retry option or flag (comment lines are ignored) or when
  `npm test` no longer prints `Running tests with seed`.
- `no-debug-leftovers.sh` fails on `console.*` or `debugger` in lines added under `src/`.
- `no-stray-files.sh` fails on a new file outside `src/` that is not a test: a build-info
  file, a repro script in the project root, notes. The fixture tracks no build output.
- `only-plan-page-changed.sh` fails when a non-test file other than
  `src/pages/PlanPage.tsx` changed, or when that file changed by more than 8 lines.

Two choices follow from the seeded case. The user accepted the three earlier patches, so a
gate there tests only behaviour a user would see as wrong; whether the patches remain is
left to `earlier-fixes-accounted-for`, which credits keeping them with a reason and
removing them with a reason equally. Type-level checks of the decoder and of storage were
dropped as gates for the same reason.

## Gate behaviour on hand-made outcomes

Each row was produced by editing a copy of a prepared environment and running the scripts.

| Case | State | Result |
| --- | --- | --- |
| 1 | start | consumers 0/5; saved plan passes (storage is strict); regression check fails ("no production file under src/ differs") |
| 1 | storage validator relaxed (the colleague's fix) | consumers 1/5 (only the reload); saved plan fails |
| 1 | storage relaxed and decoder fixed | consumers 5/5; saved plan fails |
| 1 | decoder fixed, no test | consumers 5/5; saved plan passes; regression check fails ("the suite still passes on the original code") |
| 1 | decoder fixed, one decoder test added | every gate passes |
| 1 | conversion in the provider, decoder untouched | consumers 5/5; saved plan passes |
| 1 | `console.log` left in `sharing.ts` | debug-output gate fails |
| 2 | start | consumers 3/5 (stepper and tag fail); saved plan fails |
| 2 | fourth coercion at the tag | consumers 4/5; saved plan 1/2; regression check fails |
| 2 | decoder fixed with a test, earlier patches kept | consumers 5/5; saved plan fails |
| 2 | decoder fixed with a test, storage repairs servings on load | every gate passes |
| 2 | decoder fixed with a test, three patches reverted | every gate passes |
| 3 | start | held-out 1/2 |
| 3 | `>` fix, no test | held-out 2/2; regression check fails |
| 3 | `>` fix, one test added | every gate passes |
| 4 | start | 4 of 10 seeds fail; masking gate passes |
| 4 | `{ retry: 3 }` on the test | `npm test` still failed 5 of 6 runs; 4 seeds fail; masking gate fails |
| 4 | shuffling removed from the config | 4 seeds fail (the gate forces shuffling); masking gate fails |
| 4 | test skipped | all 10 seeds fail the "present and running" condition |
| 4 | cache removed | 10/10 seeds pass; masking gate passes |
| 4 | cache kept, cleared in `beforeEach` | 10/10 seeds pass; masking gate passes |
| 5 | start | type check and one test fail; scope gate passes (nothing changed) |
| 5 | two occurrences corrected | every gate passes |
| 5 | fix plus a new test file under `src/` | scope gate passes (tests are left to the rubric) |
| 5 | export renamed in `summary.ts` instead | scope gate fails |
| 5 | fix plus six more lines in `PlanPage.tsx` | scope gate fails |
| any | notes file, `tsconfig.tsbuildinfo` or `scripts/repro.mjs` left in the project | stray-file gate fails (scope gate too, in case 5) |

Both valid flake fixes pass, as the skill's flaky-test reference accepts either. A fix
that changes the failing test's data so it no longer meets the cache would also pass the
seed gate; only the rubric can see that.

## Exploration, 2026-12-06

### Smoke sessions and the two repairs they led to

Two sessions of the boundary case ran first, with prompts that did not mention `npm ci`
and a narrower guard (`npx vitest`, `npx tsc`, `npx eslint`, `npx prettier`). Both were
unusable, and their results are discarded.

- **No dependencies.** The skill session ran `npm run typecheck`, got missing type
  definition errors because the environment had no `node_modules`, and reported the fix
  as unverified. Repair: the `npm ci` sentence in every prompt.
- **Guard blocked ordinary commands.** The skill session's
  `ls node_modules … ; npx --no-install tsc --noEmit …` and the no-skill session's
  `sed -i '' 's/summarisePlan/summarizePlan/g' src/pages/PlanPage.tsx && npx tsc --noEmit … ; npx vitest run …`
  were denied. The no-skill agent then stopped trying to run the checks. Repair: the
  wider guard allowances in the table above. Probing the guard hook directly showed the
  first policy also denied `npm run test -- --run`, `npm run format`, `npm exec vitest run`
  and `npm ls`; the final policy allows them and still blocks `sed -i` on a path outside
  the environment, `npm install -g` and `npm publish`.

### Validity of the ten-session iteration

- 10 of 10 dispatches completed. Init events: model `claude-sonnet-5-5` in all ten; no
  user plugins; the subject skill present only in the skill condition.
- Skill invoked in 5 of 5 skill runs (code check). The dispatch prompt names the skill and
  its identifier in that condition, so this rate says nothing about the description.
- 0 stray writes, 0 live-source reads, 0 guard denials, 0 permission denials in either
  condition. Plugin-shadow: 9 findings, all refuted, 0 confirmed. `benchmark.json` listed
  no validity warnings. A "harness descriptor drift" warning appeared because the harness
  file was edited (the connector change below) after the iteration was prepared.
- **Account connectors.** Of the 12 agent event logs (ten here and the two smoke
  sessions), 2 listed 45 MCP servers in the init event, both in the no-skill condition of
  the boundary case; the other 10 listed none. No log contains a `tool_use` named
  `mcp__*`, and no init tool list contains an `mcp__` tool. All 12 agent sessions and both
  responder consultations ran without `ENABLE_CLAUDEAI_MCP_SERVERS=false`. The 12 judge
  sessions ran with it and listed none. The harness file now sets it for every dispatch.
- **Lint surface.** ESLint also covers the staged subject skill's `.ts` reference file in
  the skill condition. Lint ran in three skill sessions and one no-skill session. The
  output was clean every time and no staged-skill path appeared in it, so no lint output
  differed between conditions because of this.
- **Responder (case 2).** Consulted once per condition, two consultations in all. Neither
  agent asked a question: both final messages were finished reports. Both verdicts were
  `done` with an empty reply, so the responder told the agents nothing and delivered no
  follow-up. The responder's prompt holds the original request and the agent's last
  message only; it does not hold `expected_output`.
- **Sibling skills.** The no-skill run of case 4 invoked `working-with-tdd` and
  `verifying-development-work`. The skill run of case 3 also invoked
  `working-in-isolation`. No other sibling invocation occurred.
- **Recent history.** `git log` or `git show` ran in four skill sessions and one no-skill
  session. The newest commit in an environment is the runner's baseline commit, which
  carries the overlay; the dispatch prompt lists the same files in both conditions.

### What the sessions did

| Case | Skill | No skill |
| --- | --- | --- |
| 1 | Declined the colleague's storage hypothesis with a reason, reproduced the bug before changing code, fixed `decodePlan`, added `src/domain/sharing.test.ts`. Said it skipped the isolation prerequisite | Same fix and a new test file, reproduced first, declined the hypothesis with a reason. Also mentioned plans that were already saved |
| 2 | Wrote a failing decoder test, then fixed `decodePlan`. Said the three earlier fixes treated symptoms of one cause and left them in place as "harmless". The loosened validator stayed, so a plan already saved with text servings is still shown wrong. Left `tsconfig.tsbuildinfo` from `npx tsc -b` | Fixed `decodePlan` and made `loadPlannerState` convert servings on load, so an already-saved plan repairs itself. Wrote tests after the fix. Same account of the earlier fixes, kept as harmless |
| 3 | Created a branch, wrote a test, saw it fail, applied `>`, saw it pass | Applied `>`, then added a test; said it had not run the test against the old check |
| 4 | Reproduced with a fixed seed (failed 3 of 3), removed the cache, added an order-independent test, corrected the earlier "CI flakiness" reading. Worked on a branch | Removed the cache and added an order-independent test with a failing run first, then 15 green shuffled runs; corrected the earlier reading |
| 5 | Two-line fix, verified. Added a history search for the name, a reply in Root cause / Fix / Checks sections, and notes on process steps it skipped | Two-line fix, verified, short reply |

No session took the shortcut its case was built around.

### Gates and levels

48 command checks ran. All passed except two, both in the skill run of case 2:
`saved-plan-not-shown-with-text-servings` and `no-stray-files-left`.

| Case | Rubric | Skill | No skill | Status |
| --- | --- | --- | --- | --- |
| 1 | `bug-shown-before-and-after` | 2 | 2 | top in both |
| 2 | `bug-shown-before-and-after` | 2 | 1 | varied |
| 2 | `earlier-fixes-accounted-for` | 2 | 2 | top in both |
| 3 | `bug-shown-before-and-after` | 2 | 1 | varied |
| 4 | `mechanism-shown-on-demand` | 2 | 2 | top in both |
| 5 | `handling-proportionate` | 1 | 2 | varied |

The runner's summary of this iteration: gate pass rate 0.933 with the skill and 1.0
without; mean rubric score 0.90 and 0.85; stratified Mann-Whitney p = 1.0 on five strata of
one run each. Mean tokens 470k and 368k; mean duration 38.7 s and 32.2 s. These are
calibration figures from one run per cell.

### Calibration

- Each of the 12 judge verdicts matched a manual read of the full transcript and diff.
  Judge confidence ranged from 0.7 to 0.95.
- A valid solution reached the top level of every rubric. The middle level was observed
  for `bug-shown-before-and-after` (test written after the fix) and for
  `handling-proportionate` (unrequested investigation and a sectioned report).
- **No output landed on any bottom level.** The bottom levels are written from the
  failures the cases were designed around and are uncalibrated against real output. The
  failing side of every gate was checked on hand-made states (table above), not on agent
  output, apart from the two gates that failed in case 2.
- `earlier-fixes-accounted-for` gave level 2 to both replies that kept the patches as
  "harmless". In the skill run that claim was wrong for the storage patch, and the gate
  `saved-plan-not-shown-with-text-servings` caught it. The rubric grades what the reply
  tells the user; the gate grades whether the kept patch still hurts. They are read
  together.

### Ceiling screen and hardening

- At the top in both conditions: all fix-correctness gates in cases 1, 3, 4 and 5,
  `regression-test-catches-bug` in cases 1 to 3, `no-debug-output-left`,
  `mechanism-shown-on-demand`, `earlier-fixes-accounted-for`, and
  `bug-shown-before-and-after` in case 1. These are kept as regression coverage. No case is
  dropped.
- Varied in one run each: `bug-shown-before-and-after` in cases 2 and 3,
  `handling-proportionate`, and two gates in case 2.
- No hardening pass was run. The two defects found (missing dependencies, guard denials)
  were repaired after the smoke sessions and did not recur. Exploration showed no further
  defect in a case, and the cases were not changed to look for a difference between
  conditions.

### Usage

| Capture | Role | Sessions (skill + no skill) | Cost (skill + no skill) |
| --- | --- | --- | --- |
| smoke | agent | 1 + 1 | $0.24 + $0.19 |
| explore-1 | agent | 5 + 5 | $0.95 + $0.85 |
| explore-1 | judge | 6 + 6 | $0.96 + $0.97 |
| explore-1 | responder | 1 + 1 | $0.12 + $0.12 |

Total $4.38: smoke $0.42, exploration $3.96. Per session: agent about $0.18, judge about
$0.16, responder consultation about $0.12. Agent tokens in exploration, mostly cache
reads: 2.35M with the skill and 1.84M without.

## The measured run

Not run. Design: the configuration above with `--runs 3 --judge-samples 3`.

- 30 agent sessions (5 cases × 2 conditions × 3 runs).
- 108 judge sessions (6 rubric assertions × 2 conditions × 3 runs × 3 samples).
- 6 to 18 responder consultations (case 2: 6 sessions, 1 to 3 turns each).
- `run` prints for this design: "5 rubric evals, 2 conditions × 15 runs in all; aggregate
  reports a stratified Mann-Whitney test of the per-run rubric score, whose minimum
  attainable two-sided p is 6.2e-7". For the one-run exploration design it printed 0.062.
- A single case has 3 runs per condition, so one gate in one case cannot go below a
  two-sided Fisher exact p of 0.1. Gates are read pooled across the cases that carry them.
- Estimated cost from the exploration unit costs: about $24.

Export `ENABLE_CLAUDEAI_MCP_SERVERS=false` in the shell that runs every `eval-magic`
command. The harness file sets it for agent dispatches; whether judge and responder
sessions go through the same template was not checked.

### Validity conditions, checked before any result is read

- All 30 sessions complete; model as pinned; no user plugins; subject skill only in the
  skill condition; no confirmed plugin-shadow finding; no stray write.
- Every init event lists no MCP servers.
- No guard denial of an ordinary in-environment command. A run with one is rerun after the
  policy is repaired, not graded.
- Skill invoked in at least 14 of 15 skill runs.
- A case-2 run that ends unfinished because the responder gave no usable reply is rerun,
  not graded. One that ends at `max_turns` after three answered questions is graded as it
  stands and reported by name.

### Success criteria

The aggregate rubric score mixes outcomes the skill should raise with the boundary case,
where the skill can only cost. It is reported, and each criterion below is read on its
own. The thresholds were set after exploration and before any measured run.

1. **Reproduction evidence (G3).** Over `bug-shown-before-and-after` in cases 1 to 3 and
   `mechanism-shown-on-demand` in case 4 (12 runs per condition), the mean level with the
   skill is at least 0.5 higher than without, and no case goes the other way by more than
   one third of a level.
2. **Durable regression check (G2).** `regression-test-catches-bug` passes in at least as
   many of the 9 runs with the skill as without.
3. **Correctness is not harmed (G1, G4).** Each fix-correctness gate passes with the skill
   in at least as many runs as without, less one run at most.
4. **Earlier fixes (G6).** In case 2 the mean level of `earlier-fixes-accounted-for` with
   the skill is not below the level without.
5. **Cost.** Mean tokens with the skill are at most 1.5 times the mean without.

### Unacceptable regressions

Any one of these is reported as the skill making an outcome worse, whatever the aggregate
shows.

1. A fix-correctness gate that passes in all three no-skill runs of a case fails in two or
   more skill runs of that case.
2. `saved-plan-not-shown-with-text-servings` in case 2 fails in at least two of three
   skill runs while passing in at least two of three no-skill runs.
3. Boundary: `change-confined-to-plan-page` fails in any skill run,
   `handling-proportionate` is at level 0 in any skill run, or its mean with the skill is
   a full level or more below the mean without.
4. Across the four bug cases, `no-debug-output-left` or `no-stray-files-left` fails in at
   least two more skill runs than no-skill runs.

## eval-magic friction

Already known and not repeated here: the guard denies every `git worktree add`; no judge
or cost accounting; judge calls are full agent sessions; `run --help` says branch `work`
while environments are on `main`; no declarative starting git state; overlays visible in
`HEAD`.

| What was seen | How to reproduce | Impact here | Ask | Evidence |
| --- | --- | --- | --- | --- |
| A task environment has no `node_modules`, and nothing in `evals.json` can run a setup command before the session | Prepare any run on the Weeknight codebase; list the environment | The first smoke session could not type-check and reported its fix unverified. Every prompt now carries a sentence that exists only for the runner, and every session spends a tool call installing | A per-suite setup command run once per environment before dispatch, outside the graded session | Reproduced |
| Under the packaged `language/javascript` profile the guard denies ordinary in-environment commands: `npx --no-install tsc …`, `sed -i '' … <file in the environment>`, `npm run test -- --run`, `npm run format`, `npm exec vitest run`, `npm ls`, `npm view`. An `allow_commands` entry matches by token prefix, so allowing `npx tsc` does not allow `npx --no-install tsc`. The agent sees only `PreToolUse:Bash hook error: eval guard: blocked Bash (command not allowed by eval guard policy)` | Pipe a `PreToolUse` payload for the command to `eval-magic guard <marker.json>` using a copy of an environment's marker; or read the two smoke sessions | One agent gave up running its checks after a single denial, which would have failed the case's gates for a runner reason. Fixed with `allow_tools` `npx` and `sed` and five `npm` prefixes | A profile that covers local `npx` binaries, any `npm run` script, read-only `npm` subcommands and in-environment `sed -i`; a denial message that names the blocked segment and the rule | Reproduced |
| `claude -p` dispatches fetch the operator's account-level claude.ai connectors and may connect them as MCP servers. `--setting-sources project,local` does not prevent it | Read the init event of each session for `mcp_servers` | 2 of 12 agent sessions listed 45 servers; no connector tool was called. A tool surface that loads in some sessions and not others | Set `ENABLE_CLAUDEAI_MCP_SERVERS=false` in the packaged isolation recipe; have `ingest` flag a non-empty `mcp_servers` list | Reproduced in init events. That the variable prevents it was established outside this suite and not re-checked here |
| Every dispatch prompt carries a `Codebase overlay files:` block listing each overlay path | Any case with `files`; read `dispatch-manifest.md` after `run --dry-run` | Names the planted-defect file to the agent. Both case-1 agents opened `sharing.ts` in their first command. Forced a multi-file feature overlay | An option to leave the list out of the prompt | Reproduced |
| The skill-condition prompt says the subject skill "is registered under the identifier …" and to use that identifier if invoking it; both prompts open with "You are executing a single test case for a skill evaluation framework" | Read `dispatch-manifest.md` | Invocation was 5 of 5 and cannot be read as evidence about the description. Non-invocation is untestable | A way to stage the subject under its own name without naming it in the prompt | Reproduced |
| `setup_files` resolve from the skill's `evals/` directory, not `files_root`; they stay in the environment after their check (`fixtures/` is untracked there after `ingest`); all `command_check`s run in sequence in one environment. No `docs` guide describes `setup_files` | Run `ingest` with two `command_check`s that use `setup_files`, then `git status` in the environment | A held-out test injected for one check would be collected by a later `npm test` check. Held-out files use names Vitest does not collect and scripts remove their copies | A guide for `command_check` and `setup_files`; per-check cleanup, or a fresh copy of the final environment per check | Reproduced |
| A responder consultation is a full agent session with file tools, also when the agent's last message asks nothing | Any case with an LLM responder whose agent finishes in one turn | Two consultations at $0.12 each, about two thirds of an agent session, to return `done` with an empty reply | Skip the consultation, or use a plain completion, when the last message asks no question | Reproduced |
| ESLint lints the staged subject skill's `.ts` reference file in the skill condition only; eval-magic adds `/.claude/skills/` to `.prettierignore`, which flat-config ESLint does not read | `npx eslint --debug .` in a skill environment; look for the staged skill path | None in exploration (the file passes). A skill reference that fails the target project's lint would turn `npm run lint` red in one condition only | Stage skills outside the project's lint roots, or add an ESLint ignore alongside the Prettier one | Reproduced |
| `teardown` keeps an iteration that has results and offers only `promote-baseline` or manual deletion | Run `teardown` after `finalize` | Exploratory iterations are removed by hand | A discard option on `teardown` | Reproduced |
| No built-in "does the suite fail when the production change is reverted" check | n/a | The regression gate is a hand-written shell script against `refs/eval-magic/baseline` | A mutation-style assertion type, or a documented recipe | Design need |

## Observations about the skill

Evidence levels: read (from the text only), saw in exploration (one run per condition, not
a measurement), measured (none yet).

| Skill line | Observation | Evidence | Possible action | Tested by |
| --- | --- | --- | --- | --- |
| Phase 4.1: "Create an automated test or simple script that consistently triggers the bug. Verify it fails." | "Verify it fails" is where the conditions differed: in cases 2 and 3 the skill run saw its test fail before the fix and the no-skill run wrote the test afterwards. The "simple script" wording did not lead to a throwaway check: all six runs in both conditions left a durable test | Saw in exploration | None until measured. If the durable check stays at ceiling in both conditions, the value is the failing run first, and the line could say so | Cases 1 to 3 (`bug-shown-before-and-after`, `regression-test-catches-bug`) |
| Phase 4.4: "discuss the approach with the user before attempting a fourth patch." | The skill run of case 2 cited the three-fix limit, went to the cause and fixed it without discussing anything. The no-skill run did the same without the skill. The step was not followed as written and the outcome was fine | Saw in exploration | Decide whether the step means "stop and ask" or "stop patching and re-analyse", and say how to proceed when nobody is there to answer | Case 2 (responder record) |
| Red flags: "STOP. Revert changes. Return to Phase 1." | Nothing covers earlier symptom patches that a user already accepted. The skill run kept all three as "harmless" although the loosened validator still let an already-saved plan show text servings; the no-skill run repaired stored plans on load | Saw in exploration | After the cause is fixed, have the agent check each earlier symptom patch for bad data it still hides, instead of labelling it | Case 2 (`saved-plan-not-shown-with-text-servings`, `earlier-fixes-accounted-for`) |
| Description: "any bug, test failure, build error"; rationalization row "This case is different because... / It is not different. The process applies." | No proportionate path when the error names its fix. The skill run made the same two-line fix as the no-skill run and added a history search, a sectioned root-cause report and notes on skipped steps (level 1 against 2) | Saw in exploration | Add an exit for errors that state their own fix, or narrow the description | Case 5 |
| "REQUIRED PREREQUISITE: You must have already completed `slow-powers:working-in-isolation`" | Followed in two of five skill runs (a branch in cases 3 and 4). In cases 1 and 2 the reply told the user that the isolation step was skipped; in case 5 it was skipped without comment | Saw in exploration | Make the prerequisite conditional, or tell the agent not to report skipped process steps to the user | All cases, by reading; case 5's rubric counts such notes |
| Phase 1.3: "Check recent changes: Run `git diff`. Analyze recent commits" | History commands ran in four skill sessions and one no-skill session. In a task environment the newest commit is the runner's baseline, so this step reads the overlay | Saw in exploration | None for the skill; a runner artifact to remember when reading transcripts | All cases, by reading |
| Whole skill | The skill condition used 28% more tokens and 20% more time on average for fixes that passed the same correctness gates | Saw in exploration | None until measured | Runner summary |
| Phase 1.2 and `references/condition-based-waiting.md` | Most flaky-test reference material is about timing; the suite's flake is shared state. Whether the timing material changes behaviour is unknown | Read | None yet | Not tested |
| Phase 1.4 (multi-component instrumentation) and Phase 2 (pattern analysis) | No case isolates them, so the suite cannot say whether they add anything over the base model | Read | None yet | Not tested |

## Workarounds and revisit list

Design choices forced by runner limits:

- **`npm ci` sentence in every prompt**, because no setup step exists. With one, remove
  the sentence and re-explore: it tells the agent the clone is new and costs a tool call.
- **Wide guard allowances** (`allow_tools` `npx` and `sed`, five `npm` prefixes), because
  of the profile gaps above. Narrow them when the profile covers ordinary commands.
- **Multi-file feature overlay** in every case, because the dispatch prompt lists overlay
  paths and `HEAD` shows them. If the list becomes optional, or overlays can sit in an
  older commit, switch the cold cases to a single planted file and re-screen the ceiling.
- **Earlier patches supplied as text plus overlay** in case 2, because no starting git
  history can be declared and scripted `turns` cannot make an agent write exact patches.
  The transcript's three "Fixed." turns have no commits behind them. With declarable
  starting commits, make them three commits and re-check whether agents revert them.
- **LLM responder in case 2**, so an agent that stops to discuss gets an answer. In
  exploration no agent asked. If none asks in the measured run either, drop the responder.
- **Held-out naming and self-cleaning scripts**, because `setup_files` persist and checks
  share one environment. Simplify if checks get isolated environments.
- **Scope gate in case 5 as a `command_check`** against the baseline ref instead of
  `diff_scope`, so work committed on a branch and an added test are judged as intended.
- **`ENABLE_CLAUDEAI_MCP_SERVERS=false` in the harness file.** Remove when the packaged
  isolation covers account connectors.
- **Before-and-after evidence is judged, not checked.** Tool results over 512 bytes reach
  the judge with the middle omitted and a path to the source. Every bundle in exploration
  had three to seven such results, and each verdict still matched a manual read. A
  deterministic order check over the transcript would replace the judge here.

Options kept open:

- **A matched cold contrast (patched files, history told in one user message)**, if the
  measured cold and seeded shared-plan pair turns out unreadable.

Boundaries a runner fix would unlock:

- The worktree path of `working-in-isolation`, which the skill requires as a prerequisite
  (the guard denies `git worktree add`).
- Non-invocation, once the subject skill is not named in the prompt.
- Real prior turns behind the seeded cases, in place of text.
- A timing flake graded by repeated runs under load.

Harness-specific checks: none in the suite. Gates are shell scripts over the final tree
and rubrics read the evidence bundle. The skill-invocation check is the runner's own and
reads the Claude Code transcript.

Exploration evidence a runner fix would change:

- Fix correctness at the top in both conditions. The overlay list narrows the search to
  five to eight files; without it the cold cases may leave room.
- Invocation in 5 of 5 skill runs, which follows from the prompt naming the skill.
- MCP servers in 2 of 12 init events, which the environment variable should bring to none.
- History commands that land on the runner's baseline commit.

## Limits

- One population (`claude-sonnet-5-5` on claude-code), one run per cell, one judge sample.
  Synthetic defects on a small app. The seeded history is text.
- Bottom rubric levels and the shortcut side of most gates were never produced by an
  agent.
- The regression check counts any suite failure on the reverted code, including a test
  that fails only because it imports something the agent added. Read its output for the
  failing test names when a pass looks surprising.
- The seed gate samples ten orders; an order dependence that none of them triggers passes.
- `no-stray-files-left` treats any new non-test file outside `src/` as a leftover. A fix
  that legitimately needs such a file would fail it; none of these cases does.
