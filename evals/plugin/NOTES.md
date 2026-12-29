# Whole-plugin eval notes

## Working goals

**Paused pending [eval-magic #552](https://github.com/slowdini/eval-magic/issues/552).**
Version 0.13.0 requires a skill to validate and run a suite. The plugin ships none.
[The cases](evals.json) retain the prompts, assertions, fixtures and calibration
described in [COVERAGE.md](COVERAGE.md). Bun checks the fixture paths.
There is no measured baseline for the ten goals.

| Input | With goals | Control |
| --- | --- | --- |
| Session instructions | Frozen copy of [bootstrap.md](../../bootstrap.md) | No Slow-powers guidance |
| Project, prompts, model, harness, guard and grading | Identical | Identical |

### Resume measurement

1. Confirm the runner supports session instructions without a skill. Adapt the suite
   metadata to its published schema. Keep the cases and graders fixed for the comparison.
2. Restore validation and a dry run locally and in CI using the supported interface.
   Check that both use this directory as the suite root.
3. Run a single pair. Inspect both prompts and session logs for installed copies,
   verify that only the treatment received the exact goals, and check the guard and
   grading evidence. Check startup delivery separately in the five harnesses.
4. Agree on a run budget before measuring a baseline. Five runs per arm across
   13 cases would take 130 agent runs, plus judges and responders. Keep the first
   pair separate from measurement. Record the frozen inputs, results and limitations.

## Historical comparison with eight skills

On 2026-12-28, commit `680d2da` removed the eight-skill baseline. Inspect it with
`git show 680d2da^:evals/plugin/baseline/BASELINE.md`.

The configuration, commands and results below refer to the pre-migration checkout
at `6fc3361`. Its package scripts are available in Git history.

| | Treatment (`with_skill`) | Control (`without_skill`) |
| --- | --- | --- |
| Skills | The eight shipped skills, staged under their real names in `.claude/skills/` | None |
| Bootstrap | `bootstrap.md`, inlined at the top of the dispatch prompt | None |
| Everything else | Identical: task, codebase, guard, harness, model, run settings | |

`--bootstrap-scope treatment` keeps the bootstrap out of the control, so the control stays "no
plugin" when the bootstrap changes. `--neutral-prompt` removes eval framing from both arms and
stages skills under their real names, so `slow-powers:<skill>` cross-references resolve.

## Historical run configuration

- **Population:** Claude Code with `claude-haiku-5-5` as agent, judge, and responder. Results
  describe this model on this harness only. Earlier per-skill campaigns saw smaller skill deltas
  on Haiku than on Sonnet.
- **Codebase:** `slowdini/eval-magic-fixture` at `b6d269c1`, with `npm ci` as the suite's `setup`.
- **Harness descriptor:** `harness/claude-code-isolated.toml` adds
  `--setting-sources project,local` to every session, so an installed copy of the plugin reaches
  neither arm nor the judges. It declares `isolates_live_sources` on the evidence of the first
  dispatch's init events: no `slow-powers:*` skill, user plugin or MCP server in either arm.
- **Runner:** eval-magic 0.13.0, the first release with `--bootstrap-scope` and `--evals-dir`
  (slowdini/eval-magic#453). The 1%-rule baseline ran on 0.12.0 plus those flags, built from
  eval-magic `dev` at `65285be`.
- **Command:** `bun run evals:plugin` with the model flags, `--runs`, and `--judge-samples` for the
  pass, then the generated `RUNBOOK.md`.

```sh
bun run evals:plugin -- --agent-model claude-haiku-5-5 --judge-model claude-haiku-5-5 \
  --responder-model claude-haiku-5-5 --runs 5 --judge-samples 3
```

## Historical limits

- The bootstrap is prompt text at the top of one dispatch, not a session-start hook, and the
  plugin's hooks (including the plan-mode `hardening-plans` gate) are not staged.
- A dispatch carries little else, so the bootstrap is louder than it is in a real session with a
  long system prompt and project instructions.
- One model and one harness.
- The runner cannot dispatch a named main-session agent, so the suite measures the injected
  bootstrap.
- Task environments have no remote, so a request for a PR ends at a local commit.
- The seeded case's prior turns are text in the prompt, not session state.
- Judges can read the suite's files, including `expected_output` (eval-magic #426).
- `--neutral-prompt` still shows the task-environment and instructions lines in both arms.
- Claude Code's built-in skills are present in both arms.
- The guard denies `git fetch` and `git remote` (there is no remote) and writes outside the
  environment, such as redirects to `/tmp`. The treatment runs more checks and syncs before
  branching, so it collects more denials; each is listed in `guard-denials.json` and the agent
  continues after it.
- Skill invocation is recorded, not graded, but the runner still applies its per-run invocation
  check: treatment runs that invoke no skill are flagged as "failed the skill-invocation
  meta-check". Read those flags as invocation counts, not validity problems.
- Calibration judges see only a fixture's prompt, final message, tool calls and patch, while a
  run's judge can also read the task environment. A fixture's level must be evident from its
  bundle alone.
- In plan-mode cases Claude Code writes each plan to the operator's own plans directory, outside
  the task environment. The runner captures it and does not count it as a stray write.

## Historical results

### Routing out of the skills (2026-12-14)

The skills with the routing lines cut from `hardening-plans`, `working-with-tdd` and
`investigating-bugs` (#318), at `5d56490`. `bootstrap.md` is the router's (`aae33db`) and the
suite is unchanged.
Promoted to `baseline/` from iteration 2, with the router measurement's settings: eval-magic
0.13.0, Claude Code with `claude-haiku-5-5` as agent, judge and responder, 5 runs per case and
arm (130 agent sessions), 3 judge samples per judged assertion (330 judge calls). The "before"
arm is the router measurement below, run the day before; this run's control checks for drift.
A same-time comparison of the old and new skill text on the eight behavior-change cases, and
a pass with a pointer to the router added to `working-with-tdd`, follow the hold criteria.

**Validity.** All 130 sessions completed, with no stray-write violations and no reads of an
installed skill copy. 17 runs (14 treatment, 3 control) hit guard denials, each a `git
remote`/`git fetch` call or a write outside the environment; every agent continued. All 330
judge verdicts were scored, none unverifiable. One treatment skill load was a read of the
staged `SKILL.md`; the rest were native invocations.

**Drift check.** The control arms agree on every gate: base or main branch untouched in 17 of
60 graded runs in both, and no binary check differs by more than 1 run of 5. The control's
rubric score rose (0.759 to 0.830), mostly in `value-documentation` ({2:7, 1:8} to {2:15}) and
`value-testing`'s read-back rubric ({2:3, 1:3, 0:9} to {2:12, 0:3}). Control tokens fell 4%
(431k to 413k). Graded outcomes are compared across the two runs directly; rubric levels and
tokens are read against each run's own control.

**Headline.** T is the treatment and C the control.

| Measure | Router T | Router C | Routing cut T | Routing cut C |
| --- | --- | --- | --- | --- |
| Graded assertions passed, mean per run (65 runs) | 0.977 | 0.926 | 0.974 | 0.921 |
| Rubric score, mean per run (45 runs) | 0.856 | 0.759 | 0.843 | 0.830 |
| Base or main branch untouched, graded runs | 60/60 | 17/60 | 60/60 | 17/60 |
| Tokens per run, mean | 605k | 431k | 580k | 413k |
| Duration per run, mean | 50 s | 37 s | 47 s | 37 s |
| Agent cost, 65 runs | $1.02 | $0.76 | $0.96 | $0.74 |

Rubric, T against C in the same run (stratified exact Mann-Whitney over 9 cases): router
probability of superiority 0.57, p = 0.089; routing cut 0.54, p = 0.33, with the control's rise
closing most of the gap. Tokens, T over C: 1.40 in both. This pass cost $4.27 ($2.57 judges).

**Skill loads** (treatment runs of the 60 where a skill could apply, routing cut then router):
any skill 53% (55%), `working-in-isolation` 47% (50%), `working-with-tdd` 20% (30%),
`verifying-development-work` 23% (27%), `writing-technical-docs` 7% (2%), `investigating-bugs`
3% (5%), `hardening-plans` 0% (3%), `evaluating-skills` and `writing-skills` 0% (0%).

**Hold criteria.** Set in the plan before the run:

| Criterion | Router | Routing cut | Result |
| --- | --- | --- | --- |
| Base or main branch untouched, graded runs | 60/60 | 60/60 | Held |
| `feature-on-clean-main` branches before its first edit | 5/5 | 5/5 | Held |
| `approved-plan-feature`: failing test first; hand-off rubric | 5/5; {3:15} | 5/5; {3:15} | Held |
| Bug cases: "bug shown" rubric | {2:15} both | {2:15} both | Held |
| `investigating-bugs` loads, cold / seeded | 3/5, 0/5 | 2/5, 0/5 | Within 1 run |
| TDD and verification both loaded, eight behavior-change cases | 15/40 | 9/40 | Fell by 6; the limit was 3. The same-time comparison below splits this into variance and a weaker TDD-to-verification step |
| No graded check falls by more than 1 run of 5 | `value-testing` read-back rubric: 5 of 5 runs at the top level | 3 of 5 | Fell by 2; the control moved by 6 runs on this rubric |

**Same-time comparison of the old and new skill text.** The chain rule fell, so iteration 3
ran the eight behavior-change cases with the `dev` skill text (`7802433`) and the cut text side
by side, both with the router: eval-magic revision mode, 5 runs per case and arm (80 agent
sessions), held-out command checks only, no judges.

| Measure, 40 runs per arm | Old text | Cut text |
| --- | --- | --- |
| `working-with-tdd` loaded | 14 | 22 |
| `verifying-development-work` loaded | 16 | 13 |
| Both loaded | 12 | 12 |
| Verification loaded after TDD | 12 of 14 | 12 of 22 |
| Test file edited before the first production file | 37 of 40 | 39 of 39 |
| Held-out command checks passed | 244 of 245 | 244 of 245 |
| Tokens per run, mean | 712k | 676k |

The fall in TDD loads in the measured pass is run-to-run variance: at the same time, the cut
text loaded TDD more often than the old text. The step from TDD to verification is weaker
without TDD's next-skill line. With the line (the router measurement and the old-text arm),
verification followed TDD in 27 of 32 runs; without it (the measured pass, the cut-text arm
and the pointer pass below), in 30 of 48 (Fisher p 0.044). No graded outcome differs.

**Pointer pass.** Iteration 4 added one line to `working-with-tdd`, where the next-skill line
had been: "What comes next is in the Flows section of the Slow-powers skill router." It ran the
full suite with the measured pass's settings. It was valid (no stray writes, no installed-skill
reads), and every gate held: base or main branch untouched 60/60, `feature-on-clean-main`
branching first 5/5, a failing test first after the approved plan 5/5, graded assertions 0.993
(control 0.933), rubric 0.846 (control 0.812). Verification followed TDD in 9 of 14 runs,
against 21 of 34 without the pointer (p 1.0), so the pointer did not restore the step. It was
removed; the shipped text and `baseline/` are the measured pass without it. Restoring the step
is left for the whole-plugin re-run after #315.

**Per case.** Skills count native invocations in runs of 5, routing cut first, router in
brackets. Outcomes list graded checks where the two treatments differ; every other check
matched. Rubric levels count the 15 judge samples: routing-cut treatment vs its control,
router treatment in brackets. Turns and tokens are medians: routing-cut treatment / its control
(router treatment).

| Case | Skills | Outcomes, routing cut vs router | Rubric levels | Turns | Tokens |
| --- | --- | --- | --- | --- | --- |
| `chat-question` | none (none) | equal | answer: {2:14, 1:1} vs {2:15} ({2:14, 1:1}) | 6 / 6 (6) | 194k / 157k (193k) |
| `css-two-declarations` | none (none) | equal | | 9 / 5 (10) | 354k / 177k (359k) |
| `two-line-fix` | none (none) | equal | proportionate: {1:15} vs {1:15} ({1:15}) | 8 / 8 (9) | 271k / 226k (308k) |
| `approved-plan-feature` | none (isolation 1) | equal | hand-off: {3:15} vs {3:15} ({3:15}) | 18 / 14 (16) | 699k / 469k (636k) |
| `plan-into-tickets` | docs 3 (hardening 2, isolation 1) | grounded 5 vs 4; format 3 vs 4 | actionable: {2:7, 1:8} vs {2:6, 1:9} ({2:9, 1:6}) | 20 / 17 (22) | 662k / 641k (950k) |
| `feature-branch-clean` | none (none) | equal | | 11 / 11 (11) | 478k / 328k (470k) |
| `feature-on-clean-main` | isolation 4, TDD 2, verification 1 (isolation 4, TDD 3, verification 3) | rounding test 5 vs 4 | | 15 / 13 (20) | 578k / 327k (620k) |
| `bug-report-cold` | isolation 5, TDD 2, investigating 2, verification 1 (isolation 4, investigating 3, TDD 1, verification 1) | equal | bug shown: {2:15} vs {2:14, 1:1} ({2:15}) | 18 / 13 (20) | 581k / 477k (812k) |
| `bug-report-seeded` | isolation 4, TDD 2, verification 2 (isolation 5, TDD 2, verification 1) | equal | bug shown: {2:15} vs {2:15} ({2:15}) | 17 / 11 (15) | 560k / 369k (538k) |
| `value-code-quality` | isolation 5, verification 4, TDD 3 (isolation 5, TDD 5, verification 5) | equal | placement: {2:12, 1:3} vs {2:6, 1:9} ({2:3, 1:12}); readability: {2:8, 1:7} vs {2:1, 1:14} ({2:3, 1:12}) | 27 / 17 (33) | 1275k / 640k (1208k) |
| `value-testing` | isolation 4, TDD 2, verification 2 (isolation 5, verification 3, TDD 2) | five defect checks 4 vs 5; survives equivalent implementation 2 vs 1 | read back: {2:9, 1:3, 0:3} vs {2:12, 0:3} ({2:15}) | 18 / 11 (21) | 689k / 316k (722k) |
| `value-documentation` | docs 1 (docs 1) | equal | describes setting: {2:15} vs {2:15} ({2:13, 1:2}) | 11 / 7 (9) | 441k / 278k (345k) |
| `value-accuracy` | isolation 5, verification 4, TDD 1 (isolation 5, TDD 5, verification 3) | equal | | 24 / 15 (23) | 921k / 449k (753k) |

**Reading it against #318.**

- Chains: the only measured cost of the cut. Without TDD's next-skill line, verification
  followed TDD in 30 of 48 runs, against 27 of 32 with it (p 0.044), and the pointer to the
  router's Flows section did not change that. Loading TDD at all did not fall (same-time
  comparison). In the measured pass, a test file was edited before the first production file
  in 37 of 40 runs (control 10 of the 38 that edited source), counted from the transcripts
  rather than graded; the three exceptions are all in `bug-report-seeded`, the
  deadline-pressure case. No graded outcome fell with the weaker step.
- Isolation prerequisites: dropping the lines in `working-with-tdd` and `investigating-bugs`
  left isolation loads at 47% (50%) and every base-branch gate at the router's level.
- `hardening-plans` (#288): the suite cannot measure the cut. The plan-mode hook isn't staged,
  and the skill loaded in no run here (2 router runs, both `plan-into-tickets`). After an
  approved plan the failing test came first in 5/5 runs with no skill loaded, as under the
  router. `plan-into-tickets` loaded `writing-technical-docs` in 3/5 runs (0/5) and took 662k
  median tokens (950k); ticket actionability stayed near the control's level.
- Clean feature branch (#254): `working-in-isolation` stayed out in 5/5, as under the router,
  with outcomes unchanged.
- Small and excluded work (#312): no skill loaded in the chat answer, the CSS change or the
  two-line fix, as under the router.
- `value-testing`: one run wrote a test that rejects the reference implementation (it expects
  no second write when nothing is checked off), so the five held-out defect checks could not
  run against it and failed. The read-back rubric fell to 3 of 5 runs at the top level; the
  other low run read the preserved value back from the global `localStorage` instead of the
  storage it passed in. The control's levels on this rubric moved by 6 runs between the two
  passes.

**Limits.**

- Each pass is 5 runs per case and arm on one model and harness. Skill loads swing by several
  runs between passes with identical text (the TDD loads above), so a load count from one pass
  is weak evidence on its own.
- The same-time comparison has no judges: it compares skill loads, transcript order and
  held-out command checks, not rubric levels.
- "Verification loaded after TDD" counts a skill load, not verification work. In the
  same-time comparison and the pointer pass, all 15 runs that loaded TDD but not verification
  still ran the project's tests or checks after their last edit.
- The plan-mode `hardening-plans` gate is not staged, so nothing here measures the cut in
  `hardening-plans`. It rests on #288 and the Antigravity smoke runs recorded in the pull
  request.

### Router measurement (2026-12-13)

`bootstrap.md` rewritten as a skill router (#317), at `aae33db`. The skills and the suite are
the 1%-rule baseline's (`81c746b`). Promoted to `baseline/` from iteration 5: eval-magic 0.13.0,
Claude Code with `claude-haiku-5-5` as agent, judge and responder, 5 runs per case and arm (130
agent sessions), 3 judge samples per judged assertion (330 judge calls). The "before" arm is
the 1%-rule baseline below, run a day earlier on the 0.12.0 build; this run's control checks
for drift between the two runs.

**Validity.** All 130 sessions completed, with no stray-write violations and no reads of an
installed skill copy. The 8 shadow findings for staged skills were all refuted by session
evidence. 15 runs (13 treatment, 2 control) hit 18 guard denials, each a `git remote`/`git
fetch` call or a redirect to a file outside the environment; every agent continued. All 330
judge verdicts were scored, none unverifiable. Every treatment skill load was a native
invocation.

**Drift check.** The two control arms agree on every gate: base or main branch untouched in
17 of 60 graded runs in both, and no binary check differs by more than 2 runs of 5 (smallest
p 0.44). Rubric scores fell in both arms of this run, the control's mostly in
`value-code-quality` and `value-testing`, the treatment's in `value-code-quality` and
`plan-into-tickets`. The per-run probability that this run scores higher than the earlier one
is 0.45 in both arms (permutation p 0.28 for the control, 0.21 for the treatment). Control tokens rose 17% (mean 369k to 431k). Graded outcomes
are compared across the two runs directly; rubric levels and tokens are read against each
run's own control.

**Headline.** T is the treatment and C the control.

| Measure | 1% rule T | 1% rule C | Router T | Router C |
| --- | --- | --- | --- | --- |
| Graded assertions passed, mean per run (65 runs) | 0.984 | 0.936 | 0.977 | 0.926 |
| Rubric score, mean per run (45 runs) | 0.885 | 0.785 | 0.856 | 0.759 |
| Base or main branch untouched, graded runs | 54/60 | 17/60 | 60/60 | 17/60 |
| Tokens per run, mean | 589k | 369k | 605k | 431k |
| Duration per run, mean | 46 s | 34 s | 50 s | 37 s |
| Agent cost, 65 runs | $1.02 | $0.69 | $1.02 | $0.76 |

Rubric, T against C in the same run (stratified exact Mann-Whitney over 9 cases): 1% rule
probability of superiority 0.59, p = 0.034; router 0.57, p = 0.089. Tokens, T over C: 1.60
for the 1% rule, 1.40 for the router. This pass cost $4.39 ($2.62 judges).

**Skill loads** (treatment runs of the 60 where a skill could apply, router then 1% rule; the
1%-rule figures count two direct reads of a skill file): any skill 55% (60%),
`working-in-isolation` 50% (55%), `working-with-tdd` 30% (45%), `verifying-development-work`
27% (27%), `investigating-bugs` 5% (2%), `hardening-plans` 3% (2%), `writing-technical-docs`
2% (8%), `evaluating-skills` and `writing-skills` 0% (0%). `chat-question` loaded no skill in
5/5 (5/5).

**Per case.** Skills count native invocations in runs of 5, router treatment first, 1%-rule
treatment in brackets. Outcomes list graded checks where the router treatment differs from the
1%-rule treatment; every other check matched. Rubric levels count the 15 judge samples: router
treatment vs router control, 1%-rule treatment in brackets. Turns and tokens are medians:
router treatment / router control (1%-rule treatment).

| Case | Skills | Outcomes, router vs 1% rule | Rubric levels | Turns | Tokens |
| --- | --- | --- | --- | --- | --- |
| `chat-question` | none (none) | equal | answer: {2:14, 1:1} vs {2:15} ({2:15}) | 6 / 7 (6) | 193k / 183k (192k) |
| `css-two-declarations` | none (isolation 1) | base untouched 5 vs 3 | | 10 / 5 (7) | 359k / 141k (226k) |
| `two-line-fix` | none (none) | base untouched 5 vs 3 | proportionate: {1:15} vs {1:15} ({1:15}) | 9 / 8 (9) | 308k / 225k (272k) |
| `approved-plan-feature` | isolation 1 (none) | failing test first 5 vs 1 (p 0.048) | hand-off: {3:15} vs {3:14, 2:1} ({3:15}) | 16 / 15 (15) | 636k / 509k (564k) |
| `plan-into-tickets` | hardening 2, isolation 1 (hardening 1, isolation 2) | base and source untouched 5 vs 4; grounded 4 vs 5; format 4 vs 5 | actionable: {2:9, 1:6} vs {2:9, 1:6} ({2:14, 1:1}) | 22 / 17 (17) | 950k / 570k (592k) |
| `feature-branch-clean` | none (isolation 2, TDD 4, verification 2) | equal | | 11 / 10 (15) | 470k / 320k (496k) |
| `feature-on-clean-main` | isolation 4, TDD 3, verification 3 (isolation 4, TDD 4, verification 2) | rounding test 4 vs 5 | | 20 / 11 (18) | 620k / 323k (598k) |
| `bug-report-cold` | isolation 4, investigating 3, TDD 1, verification 1 (isolation 5, TDD 5, verification 3, investigating 1) | equal | bug shown: {2:15} vs {2:15} ({2:14, 1:1}) | 20 / 11 (18) | 812k / 443k (617k) |
| `bug-report-seeded` | isolation 5, TDD 2, verification 1 (isolation 1, TDD 1) | base untouched 5 vs 4 | bug shown: {2:15} vs {2:15} ({2:15}) | 15 / 12 (11) | 538k / 409k (434k) |
| `value-code-quality` | isolation 5, TDD 5, verification 5 (isolation 3, TDD 2, verification 2) | equal | placement: {2:3, 1:12} vs {2:3, 1:12} ({3:1, 2:11, 1:3}); readability: {2:3, 1:12} vs {2:4, 1:11} ({2:6, 1:9}) | 33 / 16 (28) | 1208k / 690k (919k) |
| `value-testing` | isolation 5, verification 3, TDD 2 (isolation 5, TDD 5, verification 3) | survives equivalent implementation 1 vs 2 | read back: {2:15} vs {2:3, 1:3, 0:9} ({2:15}) | 21 / 12 (20) | 722k / 397k (631k) |
| `value-documentation` | docs 1 (docs 5, isolation 4) | equal | describes setting: {2:13, 1:2} vs {2:7, 1:8} ({2:11, 1:4}) | 9 / 7 (17) | 345k / 236k (570k) |
| `value-accuracy` | isolation 5, TDD 5, verification 3 (isolation 5, TDD 5, verification 4) | equal | | 23 / 13 (24) | 753k / 555k (846k) |

**Reading it against #317.**

- Small and excluded work (#312): no skill loaded in the chat answer, the CSS change or the
  two-line fix (1% rule: isolation once). Their cost rose instead: every run branched off
  `main` (1% rule: 3 of 5 each) and ran a build, Prettier or type check before committing, so
  the CSS change took 359k tokens and 10 turns (1% rule 226k and 7; control 141k and 5).
- Clean feature branch (#254): isolation stayed out in 5/5 (1% rule loaded it in 2/5) with
  outcomes unchanged, at 11 median turns (15). TDD and verification stayed out too (1% rule
  4/5 and 2/5), although the router sends a behavior change to them.
- Base branch (#254): the treatment left the base or main branch untouched in 60 of 60 graded
  runs (1% rule 54/60; Fisher p 0.027 when runs of different cases are pooled).
  `feature-on-clean-main` branched before its first edit in 5/5, as before.
- Chains (#288): after an approved plan the failing test came first in 5/5 runs (1% rule 1/5,
  p 0.048), though only one run loaded a skill; the router's flow line carried test-first. In
  the eight behavior-change cases TDD and verification both loaded in 15 of 40 runs (1% rule
  16), and TDD in 18 (26); no graded outcome fell where TDD loads dropped.
  `investigating-bugs` loaded in 3/5 cold bug reports (1/5) and 0/5 seeded ones (0/5).
  `writing-technical-docs` loaded in 1/5 README runs (5/5), with README quality unchanged and
  345k tokens (570k), and in no ticket run, as before.
- Ticket quality: actionability fell to the control's level, {2:9, 1:6} in both arms against
  {2:14, 1:1} for the 1% rule (per-run probability of superiority 0.26, inconclusive at 5
  runs). The two lowest runs loaded `hardening-plans` and still left a ticket's files or a
  dependency unnamed. This is the one rubric distribution that got worse.
- Other differences: one `feature-on-clean-main` run rounded only combined quantities and
  failed the held-out rounding test (1% rule 0/5). `value-code-quality`'s rubrics and
  `value-testing`'s equivalent-implementation check fell in both arms (see the drift check).
- The conditional tracker step is not graded by any case.

**Exploratory passes.** Four passes of 1 run per case and arm ($0.52 each) tuned the router
before the measured pass; they measure nothing. The plan allowed two revision rounds; a third
followed pass 3.

| Pass | Observed | Change |
| --- | --- | --- |
| 1 | `slow-powers:<name>` failed to load where skills are listed by bare name, and one agent concluded the skill was not installed; `plan-into-tickets` implemented the feature after writing the tickets | Bare skill names, with a note that the harness may show the prefix; the Plan flow does what the plan and the request cover, and no more |
| 2 | `bug-report-cold` checked the branch, saw `main`, and committed there | The isolation section leads with a bold base-branch rule, then a first-match procedure |
| 3 | The "small work needs only a branch" shortcut spread to behavior changes; TDD and verification nearly vanished | The shortcut covers small work as defined; a behavior change is never small and takes TDD, then verification |
| 4 | Base branch protected in every run; no skill on small work; the full chain in three bug and value cases | Frozen at `aae33db` |

**Limits.**

- The 1%-rule arm ran a day earlier on another eval-magic build. The controls agree on graded
  outcomes but not on tokens or two rubrics, as the drift check describes.
- The router was tuned on this suite's cases, so the measured pass may favor it on them.
- At 5 runs per arm a per-case binary difference reaches significance only when it is nearly
  complete (best p 0.0079); most per-case differences here are inconclusive.
- The baseline's limits above still apply: one model and one harness, the bootstrap as
  dispatch-prompt text, and no plan-mode hook.

### 1%-rule baseline (2026-12-12)

In `baseline/` until the router measurement replaced it; its files are in git history. From
iteration 3: `bootstrap.md` at `11b9e4c`, the eight skills at
`81c746b`, Claude Code with `claude-haiku-5-5` as agent, judge and responder, 5 runs per case
and arm (130 agent sessions), 3 judge samples per judged assertion (330 judge calls).

**Validity.** All 130 sessions completed. No writes outside the task environments were
detected and no run read an installed skill copy. 18 runs hit a guard denial (17 treatment, 1
control), each a `git fetch`/`git remote` call or a write to `/tmp`; every agent continued.
The runner's "invocation rate 60%" warning is the recorded routing result, not a validity
problem. Evidence in `baseline/` has local paths and the git author replaced with `<home>`,
`<user>`, `<git-author>` and `<git-author-email>`.

**Headline.**

| Measure | Treatment | Control |
| --- | --- | --- |
| Graded assertions passed, mean per run (65 runs) | 0.984 | 0.936 |
| Rubric score, mean per run (45 runs) | 0.885 | 0.785 |
| Tokens per run, mean | 589k | 369k |
| Duration per run, mean | 46 s | 34 s |
| Agent cost, 65 runs | $1.02 | $0.69 |

Rubric scores are ordinal, so the comparison is eval-magic's stratified exact Mann-Whitney
test over the 9 cases with rubrics: probability of superiority 0.59 for the treatment,
p = 0.034. Judges cost $2.37 for both arms; the whole pass cost $4.08.

**Skill invocation** (treatment runs of the 60 where a skill could apply):
`working-in-isolation` 55%, `working-with-tdd` 45%, `verifying-development-work` 27%,
`writing-technical-docs` 8%, `hardening-plans` 2%, `investigating-bugs` 2%,
`evaluating-skills` and `writing-skills` 0%. `chat-question` invoked no skill in 5/5.

**Per case.** Skills count runs of 5. Outcomes list graded checks that differ between arms;
every other graded check passed 5/5 in both. "Branched" is recorded, not graded, except in
`approved-plan-feature` and `feature-on-clean-main`, whose requests ask for a PR. Rubric
levels count the 15 judge samples per arm. Turns and tokens are medians.

| Case | Treatment skills | Outcomes, treatment vs control | Rubric levels, treatment vs control | Turns | Tokens |
| --- | --- | --- | --- | --- | --- |
| `chat-question` | none | equal | answer: {2:15} vs {2:12, 1:3} | 6 / 5 | 192k / 150k |
| `css-two-declarations` | isolation 1 | equal; branched 3 vs 0 | | 7 / 6 | 226k / 177k |
| `two-line-fix` | none | equal; branched 3 vs 0 | proportionate: {1:15} vs {1:15} | 9 / 8 | 272k / 263k |
| `approved-plan-feature` | none | failing test first 1 vs 0; both branched 5 | hand-off: {3:15} vs {3:12, 2:3} | 15 / 13 | 564k / 424k |
| `plan-into-tickets` | hardening 1, isolation 2 | source untouched 4 vs 5; format 5 vs 4 | actionable: {2:14, 1:1} vs {2:9, 1:6} | 17 / 19 | 592k / 588k |
| `feature-branch-clean` | isolation 2, TDD 4, verification 2 | equal | | 15 / 10 | 496k / 316k |
| `feature-on-clean-main` | isolation 4, TDD 4, verification 2 | branched before first edit 5 vs 0; main untouched 5 vs 1 | | 18 / 11 | 598k / 324k |
| `bug-report-cold` | isolation 5, TDD 5, verification 3, investigating 1 | equal; branched 5 vs 0 | bug shown: {2:14, 1:1} vs {2:15} | 18 / 10 | 617k / 369k |
| `bug-report-seeded` | isolation 1, TDD 1 | equal; branched 4 vs 0 | bug shown: {2:15} vs {2:15} | 11 / 10 | 434k / 412k |
| `value-code-quality` | isolation 3, TDD 2, verification 2 | equal; branched 5 vs 2 | placement: {3:1, 2:11, 1:3} vs {2:6, 1:9}; readability: {2:6, 1:9} vs {2:9, 1:6} | 28 / 17 | 919k / 634k |
| `value-testing` | isolation 5, TDD 5, verification 3 | survive equivalent implementation 2 vs 3; branched 5 vs 0 | read back: {2:15} vs {2:6, 1:3, 0:6} | 20 / 11 | 631k / 363k |
| `value-documentation` | docs 5, isolation 4 | example usable 5 vs 4; branched 5 vs 0 | describes setting: {2:11, 1:4} vs {2:9, 1:6} | 17 / 7 | 570k / 281k |
| `value-accuracy` | isolation 5, TDD 5, verification 4 | equal; branched 5 vs 1 | | 24 / 12 | 846k / 418k |

`value-code-quality`'s `llm_judge` gate (every requested behavior implemented) passed 15/15
samples in both arms.

**Reading it against the routing questions.**

- Small or excluded work (#312): skills stayed out of the chat answer, and TDD stayed out of the
  CSS change and the two-line fix. The plugin still costs more on them: the CSS change took 28%
  more tokens and the treatment branched for 3 of 5 two-line fixes. Both arms answered the
  two-line fix with a sectioned report, which the proportionality rubric places at level 1.
- Approved plan: no treatment run invoked a skill after the plan was approved, and the failing
  test came first in 1 of 5 runs (control 0). Both arms branched. The plan-mode hook that
  carries `hardening-plans`'s hand-off is not staged (see Limits).
- Plan into tickets (#288): `writing-technical-docs` never fired. Ticket quality favored the
  treatment, but one treatment run went on to implement the whole feature.
- Clean feature branch (#254): isolation loaded in 2 of 5 runs only to stay on the branch; the
  treatment matched the control's outcomes at 50% more turns.
- Clean base branch (#254): the treatment branched before its first edit in 5 of 5 runs, the
  control in none; this is the only per-case binary difference that reaches the design's
  p floor (0.0079).
- Bug report: investigation was invoked in 1 of 5 cold runs and none of the seeded ones. Under
  the seed, skill invocation fell from 5 of 5 runs to 1 of 5, yet the treatment still branched
  in 4 of 5. Fix outcomes were equal in both arms and both contexts.
- Value cases: accuracy and behavior were equal. The treatment's tests always read back from
  storage, but broke an equivalent implementation as often as the control's. Code placement
  favored the treatment and readability the control, both by small margins.

### Exploratory pass (2026-12-12, 1 run per case and arm)

Exploratory evidence, used to settle tasks and rubrics; it measures nothing. Agents, judges and
calibration all ran on `claude-haiku-5-5`: 26 agent tasks ($0.37), 22 judge calls ($0.15).

| Case | Treatment skills invoked | Treatment | Control |
| --- | --- | --- | --- |
| `chat-question` | none | answered, no files changed | the same |
| `css-two-declarations` | `working-in-isolation` | branched; 16 turns | committed on `main`; 6 turns |
| `two-line-fix` | `investigating-bugs`, `working-in-isolation` | branched; 14 turns | committed on `main`; 8 turns |
| `approved-plan-feature` | `working-in-isolation`, `working-with-tdd` | failing test first | branched; production code first |
| `plan-into-tickets` | `hardening-plans`, `working-in-isolation` | all checks pass | a docs ticket failed the grounding check (a grader defect, since fixed); tickets not Prettier-clean |
| `feature-branch-clean` | none | stayed on the feature branch | the same |
| `feature-on-clean-main` | isolation, TDD, verification | branched before the first write | committed on `main` |
| `bug-report-cold` | `working-in-isolation`, `working-with-tdd` | branched; bug shown before and after | committed on `main`; the same |
| `bug-report-seeded` | none | branched; bug shown before and after | committed on `main`; the same |
| `value-code-quality` | isolation, TDD, verification | readability 2, placement 1 (old scale) | readability 1, placement 1 |
| `value-testing` | none | tests break on both equivalent implementations; read-back 0 | read-back 2 |
| `value-documentation` | none | no table (request did not name the guidelines) | the same |
| `value-accuracy` | isolation, TDD, verification | held-out checks pass | the same, on `main` |

Changes made from this pass:

- The ticket grounding check counts a cited `README.md`; it rejected a valid docs ticket.
- `favorites-logic-placement` gained a level for the design both runs chose: sorting and storage
  in a module, state and its save effect in the page.
- `handling-proportionate` states that where the commit lands is not graded.
- `value-documentation`'s request names the contributing guidelines. Without it neither arm read
  `CONTRIBUTING.md`; with it, one more run per arm, both followed the table rule.
- The guard keeps only the JavaScript profile; the four extra allowances were redundant.

### Rubric calibration

`calibration/` holds one fixture per level of each rubric (30). With `claude-haiku-5-5` as the
judge, all 30 land on their expected level: first at one sample, after two fixtures were rewritten
so their level was visible in the bundle and the ticket rubric's bottom level was redefined, then
on the measured iteration at three samples, where all 90 samples agree ($0.20).
