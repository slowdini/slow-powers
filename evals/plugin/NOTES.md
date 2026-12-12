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
  neither arm nor the judges.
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

## Results

No runs recorded.
