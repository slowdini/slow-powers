# Whole-plugin eval notes

Run configuration, the comparison's limits, and results for the whole-plugin suite. Goals and the
cases that cover them are in `COVERAGE.md`.

## Comparison

| | Treatment (`with_skill`) | Control (`without_skill`) |
| --- | --- | --- |
| Skills | The eight shipped skills, staged under their real names in `.claude/skills/` | None |
| Bootstrap | `bootstrap.md`, inlined at the top of the dispatch prompt | None |
| Everything else | Identical: task, codebase, guard, harness, model, run settings | |

`--bootstrap-scope treatment` keeps the bootstrap out of the control, so the control stays "no
plugin" when the bootstrap changes. `--neutral-prompt` removes eval framing from both arms and
stages skills under their real names, so `slow-powers:<skill>` cross-references resolve.

## Run configuration

- **Population:** Claude Code with `claude-haiku-5-5` as agent, judge, and responder. Results
  describe this model on this harness only. Earlier per-skill campaigns saw smaller skill deltas
  on Haiku than on Sonnet.
- **Codebase:** `slowdini/eval-magic-fixture` at `b6d269c1`, with `npm ci` as the suite's `setup`.
- **Harness descriptor:** `harness/claude-code-isolated.toml` adds
  `--setting-sources project,local` to every session, so an installed copy of the plugin reaches
  neither arm nor the judges. It declares `isolates_live_sources` on the evidence of the first
  dispatch's init events: no `slow-powers:*` skill, user plugin or MCP server in either arm.
- **Runner:** eval-magic 0.12.0 plus `--bootstrap-scope` and `--evals-dir`
  (slowdini/eval-magic#453), built from eval-magic `dev` at `65285be`. CI needs the first release
  that includes them.
- **Command:** `bun run evals:plugin` with the model flags, `--runs`, and `--judge-samples` for the
  pass, then the generated `RUNBOOK.md`.

```sh
bun run evals:plugin -- --agent-model claude-haiku-5-5 --judge-model claude-haiku-5-5 \
  --responder-model claude-haiku-5-5 --runs 5 --judge-samples 3
```

## Limits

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

## Results

### Measured baseline (2026-12-12)

Promoted to `baseline/` from iteration 3: `bootstrap.md` at `11b9e4c`, the eight skills at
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
