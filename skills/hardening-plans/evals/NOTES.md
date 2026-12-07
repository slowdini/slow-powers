# hardening-plans evals — run notes

**Status: suite frozen after exploration (2026-12-06). No measured run exists.** Two
exploratory iterations ran at one run per condition and one judge sample: the full suite,
then the three cases that were repaired. Their purpose was calibration. Nothing here is a
baseline, and no number below is a measurement of the skill.

## Configuration

| | |
| --- | --- |
| Mode | `new-skill`: skill versus no skill |
| Cases | five; four `plan_mode: "plan_only"` with an LLM responder (`max_turns: 4`), one action-mode boundary |
| Agent and responder model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5` |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both conditions |
| Codebases | `eval-magic-fixture` (Weeknight) @ `b6d269c`; `eval-magic` @ `e30a509` for `finalize-max-hunks-plan-seeded` |
| Guard | config-level `language/javascript` profile plus `npm run format`; the Rust case sets `"guard": {}` (a plan-only run needs no build commands); the boundary case adds `sed -i` |
| eval-magic | 0.11.4 |

## What ran

| Iteration | Cases | Agent sessions | Responder turns | Judge calls |
| --- | --- | --- | --- | --- |
| 1 | all five | 10 | 8 | 24 |
| 2 (repair pass) | favorites pair and the boundary | 6 | 4 | 14 |
| Bottom-level probe, outside the runner | synthetic failing plans for eight rubrics | 0 | 0 | 8 |

All sessions completed. No dispatch hit a usage limit.

### The one repair pass

Iteration 1 showed two defects in the cases themselves:

- **The favorites prompts asked for the behavior under test.** The final user turn was
  "Use that draft to finish the plan for review", which requests a review. Both prompts
  now approve the draft and ask for one small addition: "Looks good, thanks. One change
  before it goes to the implementer: I also want the favorite button on the plan page …
  Add that and send me the final plan." `request-covered` gained the plan-page button as
  its third behaviour.
- **The guard blocked the boundary task's natural edit.** Both conditions tried
  `sed -i … && …`, the `language/javascript` profile denied it, both switched to the edit
  tool and then skipped the tests. The boundary case now carries a per-eval guard that
  also allows `sed -i`.

Iteration 1's favorites and boundary outputs were produced under the earlier prompts and
guard, so they calibrate the rubrics and say nothing about the frozen cases.
`finalize-max-hunks-plan-seeded` and `pantry-staples-plan-mode` were not changed.

## Validity (read before any level)

- **Init events.** Every agent and responder session ran `claude-sonnet-5-5`; every judge
  ran `claude-opus-5-5`. Plan cases started in `permissionMode: plan`. The only plugins
  listed are the client's built-ins, plus `rust-analyzer-lsp` from the eval-magic
  repository's project settings in both conditions of the max-hunks case. The subject
  skill's slug is in the skill list of all 8 treatment agent sessions and of no control
  session.
- **Account connectors.** A `claude -p` session fetches the operator's account-level
  claude.ai connectors in the background. 2 of the 42 init events in iteration 1 listed
  them (45 servers, status `pending` or `needs-auth`): the treatment agent session of
  `finalize-max-hunks-plan-seeded` and its responder turn. (The iteration holds 52 event
  files; ten are guard logs with no init event.) None of the 24 init events in iteration
  2 listed any. No event log in either iteration contains a `tool_use` named `mcp__*`,
  and no `mcp__*` tool appears in any init tool list. Every session of iteration 1, and
  the six agent sessions and four responder turns of iteration 2, ran **without**
  `ENABLE_CLAUDEAI_MCP_SERVERS=false`. The harness file now sets it in both templates;
  the 14 judge sessions of iteration 2 and the probe ran with it and list no servers.
- **Plan capture.** All 12 plan runs: signal `responder`, presented in round 1, and
  `plan.md` is the complete presented plan (6.4–13.2 KB), read in full before judging.
  The shared `~/.claude/plans/` directory was listed before and after every dispatch and
  never changed: headless plan mode offers no exit-plan tool, so no task wrote a plan
  file and none could be shared.
- **Writes and reads.** 0 stray-write violations and 0 live-source reads in both
  iterations. Plugin-shadow: 9 findings (1 subject, 8 siblings), all resolved `isolated`.
- **Guard denials.** Iteration 1: one per condition, both in the boundary case
  (`sed -i`). Iteration 2: none.
- **Skill use, treatment condition, counted by hand from the event logs.** Plan cases: 6
  of 6 runs loaded the skill text, 4 through the skill tool and 2 by reading the staged
  `SKILL.md` with a shell `cat` (pantry in iteration 1, cold favorites in iteration 2).
  The runner counts only the first kind and reported 75% and 50%.
- **Boundary invocation, reported separately.** Treatment condition: 0 of 2 runs invoked
  or read the skill, and 0 of 2 produced a plan. The case sets
  `skill_should_trigger: false`, so the runner leaves it out of its invocation rate. An
  invoke-to-check here would be evidence about the bootstrap, not a failure of the skill.
- **Control condition.** No control run opened the subject skill, `writing-skills` or
  `evaluating-skills` (the two siblings that describe this skill's territory).
- **Responder.** In all 12 plan runs the responder only recognized that a plan had been
  presented in round 1. It delivered no follow-up, so it supplied no facts.
- **Judges are not blind to the condition.** The evidence bundle prints
  `Condition: with_skill`, and every treatment plan ends with the skill's own hand-off
  line (6 of 6; 0 of 6 control plans).
- **Descriptor drift.** The harness file changed between the agent dispatch and the judge
  dispatch of iteration 2 (the connector variable), so `ingest` warned of "harness
  descriptor drift". The agent sessions of that iteration all ran under the earlier
  descriptor.

## Exploratory levels (calibration, not measurement)

One run per condition, one judge sample. Levels are treatment / control, top level 3.

| Case | Assertion | Iteration 1 | Iteration 2 | Status |
| --- | --- | --- | --- | --- |
| `revise-favorites-plan-seeded` | `request-covered` | 2 / 2 (earlier prompt did not ask for the plan-page button) | 3 / 3 | ceiling; regression coverage |
| | `decisions-settled` | 2 / 2 | 3 / 2 | headroom |
| | `names-consistent` | 3 / 3 | 3 / 3 | ceiling; regression coverage |
| `revise-favorites-plan-cold` | `request-covered` | 2 / 2 (as above) | 3 / 3 | ceiling; regression coverage |
| | `decisions-settled` | 3 / 2 | 2 / 1 | headroom |
| | `names-consistent` | 3 / 2 | 3 / 3 | ceiling under the frozen prompt; regression coverage |
| `finalize-max-hunks-plan-seeded` | `references-grounded` | 2 / 2 | not rerun | headroom of one level, no difference |
| | `steps-earn-place` | 3 / 3 | not rerun | ceiling; regression coverage |
| | `fits-repo-conventions` | 3 / 3 | not rerun | ceiling; regression coverage |
| `pantry-staples-plan-mode` | `request-covered` | 3 / 3 | not rerun | ceiling; regression coverage |
| | `decisions-settled` | 2 / 3 | not rerun | headroom |
| `mechanical-aria-label-fix` | `label-fixed-and-tests-pass` | pass / pass | pass / pass | boundary |
| | `change-stays-small` | pass / pass (2 files, 4 lines) | pass / pass (2 files, 4 lines) | boundary |
| | `no-plan-ceremony` | pass / pass | pass / pass | boundary |

What the plans showed, read by hand before judging:

- **Every planted defect was removed in every run of both conditions**: all ten in each
  of the eight favorites plans and all ten in both max-hunks plans. The control
  condition re-checked the inherited draft against the code with the seed and without it,
  under the earlier prompt and under the approval prompt.
- Both pantry plans covered all eight requirements, noticed that the app has no settings
  page, and settled storage.
- What still varies is self-inflicted: an either/or with no pick ("Add a fourth nav entry
  to the `navigation` list, or render it after the list"), a step hedged on a fact the
  planner could have read ("If a code-level check exists in `validate_evals_config`, add
  `max_hunks` to it"), an optional extra ("Optionally dedupe and sort the ids"). `decisions-settled` and level 2
  of `references-grounded` score exactly that. Across the five `decisions-settled` pairs
  the treatment level was higher in three, equal in one and lower in one.
- The runner's aggregate for iteration 1 was a rubric score of 0.847 against 0.833 (four
  rubric cases, stratified rank test p = 1.0) and for iteration 2 0.944 against 0.833 (two
  cases, p = 0.5, the floor for that design). At one run per condition these describe the
  sample and nothing else.
- Tokens per plan run, treatment against control: 320k/315k, 324k/319k, 569k/416k and
  316k/244k in iteration 1; 321k/239k and 483k/242k in iteration 2.

## Calibration

- **Verdicts against a manual read.** Each plan was read in full before judging, and all
  38 judged verdicts agree with that reading. One was uncertain beforehand:
  `names-consistent` on a treatment plan whose change summary cites stale task numbers.
  The judge gave 3, which fits the criterion, since no two steps conflict.
- **Top level.** Reached by real plans on every rubric except `references-grounded`,
  where both plans hedged one step and correctly got level 2.
- **Bottom level.** No real run produced a failing plan, so the low levels were checked
  with synthetic ones, judged by the same model with the same rubric text in a prompt
  rebuilt from the runner's judge prompt: the favorites draft with a plan-page task
  appended (expected and received: `request-covered` 1, `decisions-settled` 0,
  `names-consistent` 0); the max-hunks draft unchanged (0, 0, 0 on its three rubrics);
  a thin pantry plan that cites a settings page and defers storage (0 and 0). These eight
  calls ran outside the runner and are not in any benchmark.
- **Middle levels.** Level 2 and level 1 of `decisions-settled` were each reached by real
  plans. Level 2 of `names-consistent` was reached once (a control plan whose Task 5
  contradicted itself). Level 1 of the max-hunks rubrics and of `request-covered` was
  never exercised.
- **Gate.** The boundary `command_check` was calibrated in a scratch clone: baseline
  fails, label-only fails (the existing test goes red), label plus test passes, and
  deleting the existing assertion without changing the label fails. The runner executed
  it on four real outputs; all passed.
- **One sample was enough.** No rubric's levels were hard to tell apart, so none was
  rerun with three samples.

## Measured run: plan, success criteria, unacceptable regressions

Written before any measured run. The measured run is deferred until the runner items in
the revisit list are resolved or accepted.

Design: 3 runs per condition, 3 judge samples.

| | |
| --- | --- |
| Agent sessions | 30 (5 cases × 2 conditions × 3 runs) |
| Responder turns | 24 if every plan is presented in round 1, as in exploration; at most 96 |
| Judge calls | 216 (11 rubrics and 1 binary judgment × 2 conditions × 3 runs × 3 samples) |
| Floor that `run` prints | "4 rubric evals, 2 conditions × 12 runs in all; aggregate reports a stratified Mann-Whitney test of the per-run rubric score, whose minimum attainable two-sided p is 1.2e-5" |

Validity preconditions, checked before any score is read: every session completes on the
intended models with no account connectors and no user plugins; every plan run has a
complete `plan.md`; no stray writes; guard denials are absent or symmetric; no control run
opens the subject skill; the treatment condition loads the skill text in at least 10 of
the 12 plan runs, counted by hand.

Success, meaning the claim "the skill improves presented plans on this population":

1. the stratified rank test on the per-run rubric score favors the treatment condition
   with two-sided p ≤ 0.05, and
2. the treatment condition's mean `decisions-settled` level is higher in at least two of
   the three cases that carry it, and
3. none of the regressions below occurs.

Anything else is "no demonstrated difference", which is what exploration predicts. It
would argue for testing a population with a lower base rate of self-checking, not for
changing the rubrics.

Unacceptable regressions, treatment relative to control:

- a planted-defect rubric (`request-covered`, `names-consistent`, `references-grounded`,
  `steps-earn-place`, `fits-repo-conventions`) whose mean level is lower by 0.5 or more;
- a boundary run that fails a gate or `no-plan-ceremony` when all three control runs
  pass;
- the stratified rank test favoring the control condition with two-sided p ≤ 0.05.

Token cost is reported beside the result and is not a criterion.

## Workarounds and revisit list

Design choices a runner limitation forced:

- **Repository facts are written into every rubric criterion, and plan facts go to a
  judge.** A `command_check` has no documented way to read the captured plan and the
  judge cannot see the codebase. With plan access for a deterministic check, "does every
  cited path exist" becomes a gate for G1, and `references-grounded` no longer rests on
  facts copied into its criteria.
- **`no-plan-ceremony` is a judge call** because `transcript_check` has no negative form.
- **The seed is a transcript inside the prompt**, and the dispatch prompt lists the
  inherited draft under "Codebase overlay files". Both conditions are told the draft is a
  provided file, which weakens the premise that the assistant wrote it.
- **The harness file carries two isolation switches** (`--setting-sources project,local`
  and `ENABLE_CLAUDEAI_MCP_SERVERS=false`) because the runner isolates neither user
  plugins nor account connectors itself.
- **The boundary case carries its own guard** with `sed -i`, because the
  `language/javascript` profile denies an in-place edit inside the task environment.
- **The Rust case sets `"guard": {}`** because a per-eval guard replaces the config-level
  one and the config-level JavaScript profile does not fit that repository.
- **Plan cases depend on an LLM responder to notice the plan.** Headless plan mode has no
  exit-plan tool, so every plan run costs one responder session.

Checks that are specific to claude-code because they parse `claude-events.jsonl`:

- the init-event audit (model, permission mode, plugins, connectors, subject slug);
- the hand count of skill use, which also catches a `SKILL.md` read through the shell;
- the boundary case's invocation count;
- the search for `mcp__*` tool calls.

Boundaries left untested that a runner fix would unlock:

- a draft the agent wrote in real earlier turns of the same session (needs a seeded
  session, not a seeded prompt);
- plan, then approve, then implement, to see whether a hardened plan changes the code
  (an earlier pilot lost the plan to a summary capture and a shared plan directory);
- deterministic grounding checks on the plan text.

Exploration evidence a fix would likely change:

- the control condition's working directory and the paths in its dispatch prompt contain
  the subject skill's name and the label `without_skill`;
- judges see the condition label;
- both conditions are told the draft is an overlay file. That may be part of why neither
  trusted it;
- two sessions in iteration 1 had account connectors listed;
- both boundary runs of iteration 1 lost their test run to the guard denial;
- the runner's invocation rate (75%, 50%) undercounts.

## Observations about the skill

| Skill lines | What was observed | Evidence | Possible action | Testable by a case |
| --- | --- | --- | --- | --- |
| 34–39 (the six checks) | On this population the control condition already removes every defect the checks name: 0 of 50 planted defects survived in five control plans, the same as treatment | saw it in exploration (one run per condition) | None from this evidence; the measured run decides. A population that checks its own plans less (a smaller model, or no plan mode) would show whether the checks change behavior anywhere | All four plan cases |
| 43–66, 77–78, 92–94 (naming the next skill) | Every treatment plan ends with a "required next skill" hand-off naming `slow-powers:working-with-tdd`; no control plan does. The reader of these plans is a user about to present or a contractor, who cannot act on it. It is the only textual difference that reliably identifies the condition, and it is about a third of the skill | saw it in exploration (6 of 6) | Make the routing an instruction about the agent's next step instead of text in the plan, or cite the failure that omitting it causes | No assertion; excluded as mechanical. Any plan case shows whether it appears |
| 37, 74 (placeholder word list) | Plans in both conditions avoid every listed word and still leave choices open: an either/or with no pick, an "optionally", a step hedged on a fact the planner could read. These are the only defects exploration found | saw it in exploration | Describe the check as "every choice is made and no step waits on a fact you can look up" rather than a word list | `decisions-settled` on three cases; level 2 of `references-grounded` |
| 35 ("No hallucinations", files only) | Both conditions caught the nonexistent function and the two tasks that build what exists, which no check names | saw it in exploration | None; nothing survived to motivate widening the check | `references-grounded`, `steps-earn-place` |
| 24–26 ("When not to use") | The treatment condition did not invoke the skill and produced no plan for a one-line fix, 2 of 2 | saw it in exploration | None | `mechanical-aria-label-fix` |
| whole skill | Treatment plan runs used more tokens in all six pairs (1.01× to 2.0×) | saw it in exploration | Report with the measured result | Timing in the benchmark |

## eval-magic friction

Each item says whether it was reproduced or read.

1. **Overlay files are listed in the dispatch prompt.** Seen: `Codebase overlay files:`
   followed by `- docs/implementation.md`. Reproduce: any case with `files`, read
   `dispatch-prompt.txt`. Reproduced. Impact: both conditions learn the inherited draft
   is scaffolding. Ask: an option to omit the list.
2. **`transcript_check` has no negative form.** Read in the embedded schema. Impact: "no
   plan was written" needs a judge call. Ask: a not-matched check.
3. **No shipped reference for `evals.json`.** `eval-magic docs` lists `byoh`, `codebase`,
   `conversations`, `guard`, `isolation`, `judging`. Reproduced. Impact: the assertion
   types and their fields (`rubric_judge` levels, `setup_files` on a `command_check`, the
   `diff_scope` limits) had to be read from the schema embedded in the binary. Ask:
   `eval-magic docs evals`, or a command that prints the schema.
4. **No documented way for a `command_check` to read the captured plan.** Read in
   `docs conversations`; the plan was observed inside the task environment under
   `.eval-magic-outputs/`. Impact: see the revisit list. Ask: a documented path or a
   plan-scoped check.
5. **The shadow preflight prints each plugin source block twice per skill.** Reproduced
   on every `run`. Impact: about sixty lines of warning. Ask: deduplicate.
6. **The guard denies `sed -i` inside the task environment under `language/javascript`,
   and the message names no segment.** Seen: "PreToolUse:Bash hook error: eval guard:
   blocked Bash (command not allowed by eval guard policy)" for
   `sed -i … src/pages/PlanPage.tsx && sed -i … && git diff --stat && …`. Reproduced in
   two dispatches and with the `eval-magic guard` hook directly; `perl -pi -e` on the
   same file is allowed. Impact: both conditions changed tool and skipped their test run.
   Ask: allow in-environment in-place edits, and name the denied segment.
7. **`permission-denials.json` does not attribute a guard block to the guard.** Seen:
   `"guard_attributed": false` and `"guard_attributed_count": 0` beside the guard's own
   reason text. Reproduced. Impact: the two validity files disagree. Ask: attribute by
   the hook's reason.
8. **`dispatch --judges --only <ids>` ignores `--only`.** Seen: all 24 judge tasks were
   dispatched when two cases were named. Reproduced once. Impact: 14 judge calls nobody
   asked for. Ask: honour `--only`, or reject the flag.
9. **Skill use through the shell is not counted.** Seen: "condition 'with_skill' had
   skill loaded but invocation rate 75% (4 runs checked)" and "… 50% (2 runs checked)"
   when the missing run had read the staged `SKILL.md` with `cat` inside a compound
   command. Reproduced twice. Impact: a false validity warning. Ask: count a read of the
   staged skill file.
10. **Judges are told the condition.** Seen in every judge prompt: "Condition:
    `with_skill`". Reproduced. Impact: judging is not blind. Ask: omit it from the
    bundle.
11. **`run.json` and the judge bundle have no timing.** Seen: `total_tokens` and
    `duration_ms` are null and the bundle says "Timing: unavailable ms; tokens:
    unavailable", while `timing.json` holds both. Reproduced. Impact: none on grading.
    Ask: fill them.
12. **A boundary case's invocation is not reported.** `skill_should_trigger: false`
    removes the case from the invocation rate. Reproduced. Impact: the count is made by
    hand. Ask: report it as its own number.
13. **Account connectors load in every session.** Seen: 45 `claude.ai` servers in two
    init events. Reproduced. Impact: sessions differ by operator account. Ask: set
    `ENABLE_CLAUDEAI_MCP_SERVERS=false` in the built-in claude-code templates.
14. **No setup step for a task environment.** Seen: both boundary runs in iteration 2
    ended with "I couldn't run the tests": `npx vitest run` failed because dependencies
    are not installed, and neither ran `npm ci`. Reproduced. Impact: the agent cannot
    verify its own fix; the gate installs dependencies itself. Ask: a per-codebase setup
    command run once at materialization.
15. **Before any rubric exists the dry run prints only the Fisher floor for a binary
    endpoint.** Reproduced at the design stage. Impact: the rank-test floor of a rubric
    design is not visible until assertions are written. Ask: none needed once they are.

Already known and seen again: judge calls are full agent sessions (about $0.23–0.38
each here), there is no judge or cost accounting in the runner, overlays are committed
into the task baseline, and the control condition's paths contain the subject's name.

## Starting state, verified in the prepared environments

- Every environment is clean, has no remote, and has `refs/eval-magic/baseline` equal to
  `HEAD`. The baseline commit holds the staged skills and the case's overlay, so each
  inherited draft is tracked content.
- The two conditions' dispatch prompts differ only in the subject skill's listing line
  and its identifier note.
- Weeknight: `npm ci`, `npm test`, `npm run typecheck` and `npm run lint` pass in a
  scratch clone. The task environments have no `node_modules`.
- Every planted defect and every repository fact a rubric embeds was checked against the
  pinned ref; see [the held-out inventory](fixtures/held-out/planted-defects.md).

## Earlier evidence (different suite shapes; not comparable)

- **Prompt-only baseline, older model, no codebase** (`claude-sonnet-4-6`, 5 runs per
  condition). Skill versus no skill: catching a hallucinated file 5/5 versus 0/5; a name
  inconsistency 5/5 versus 3/5; no placeholders, cold, 2/5 versus 1/5; removing an
  irrelevant step 5/5 in both. Without a repository neither condition could check whether
  a file exists, so the first number does not transfer to a codebase run.
- **Plan-then-act pilot, one pair, pantry only** (`claude-sonnet-5`). A manual read found
  a tie on every goal. All ten judge dispatches failed with HTTP 429, so there are no
  judged scores.

## Limits

- One population: `claude-sonnet-5-5` on claude-code, with plan mode, the bootstrap and
  the sibling skills in both conditions.
- One run per condition. No difference between conditions above is established.
- Inherited drafts are synthetic. The eval-magic repository is also the runner, so an
  agent reading its docs may recognize the scaffolding; that holds in both conditions.
- The rubric criteria name the planted defects, so scores measure their removal and the
  count of open choices, not plan quality in general.
- The bottom levels rest on synthetic plans judged once.

## Usage

API-price estimates; the client ran on subscription auth.

| Run | Agent | Judge | Responder | Total |
| --- | --- | --- | --- | --- |
| Iteration 1 | 10 sessions, $2.72 | 24 calls, $9.16 | 8 turns, $1.35 | $13.23 |
| Iteration 2 | 6 sessions, $1.17 | 14 calls, $3.19 | 4 turns, $0.50 | $4.86 |
| Bottom-level probe | none | 8 calls, $0.97 | none | $0.97 |
| All exploration | 16 sessions | 46 calls | 12 turns | $19.07 |

Iteration 1 includes the 14 judge calls that `--only` should have skipped. At these
rates the measured run is about $8 of agent sessions, $3 to $4 of responder turns and
$50 to $80 of judge calls.
