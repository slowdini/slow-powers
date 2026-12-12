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

## Results

### Measured baseline

Not yet recorded.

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
