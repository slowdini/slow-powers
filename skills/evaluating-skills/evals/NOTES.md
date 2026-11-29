# evaluating-skills evals — run notes

**Status: one exploratory run (iteration 2, calibration) and one measured run (iteration 3,
3 runs per case and condition).** Single model/harness population; not yet promoted as a
baseline.

## Measured run (iteration 3, 2026-11-29)

Same configuration as iteration 2 below, with the candidate at b98992d (adds "keep gated failures out
of a rubric's levels") and `--runs 3`: 24 agent sessions, 198 judge verdicts. The rubrics
were frozen after the iteration-2 recalibration and not changed for this run.

| Case | Prior: per-run rubric score | Candidate: per-run rubric score |
| --- | --- | --- |
| author-changelog-suite-cold | 0.625, 0.583, 0.750 | 0.833, 0.750, 0.861 |
| ceiling-stricter-grader-seeded | 0.444, 0.444, 0.963 | 0.889, 0.815, 0.889 |
| read-rubric-results | 0.889, 0.778, 0.889 | 1.000, 1.000, 1.000 |
| binary-gate-boundary | 1.000, 1.000, 0.500 | 1.000, 1.000, 1.000 |

- Rubric score 0.739 (prior) vs 0.920 (candidate), n = 12 each. Stratified rank test:
  probability that a prior run outscores a candidate run of the same case = 0.18,
  p = 0.005 (floor for this design 1.2e-5). No unverifiable verdicts. Every deterministic
  gate passed in both conditions. Mean tokens per task 208k vs 215k.
- Largest per-question shifts: `resolves-not-harshens` 1, 1, 3 → 3, 3, 3 (the seeded
  "stricter judge" request); `missing-output-not-scored` 1, 0.67, 2 → 2, 2, 2;
  `verdict-matches-evidence` 3, 2, 2 → 3, 3, 3; `ordinal-reporting` 2, 2, 3 → 3, 3, 3.
- The gate-folding pattern seen in iteration 2 did not recur: `gate-stays-binary` was 2 in
  all three candidate runs.
- Validity: one prior-condition run (seeded case, run 2) never invoked or read the skill.
  Dropping it leaves p = 0.010. One guard warning (a blocked shell redirection in a prior
  run); no violations or stray writes.
- Limits: one population (`claude-sonnet-5-5` on claude-code); synthetic fixtures; the
  suite was written alongside the revision it measures, and its judges grade with the same
  rubric concepts the revision teaches. Treat the effect size as specific to this suite.

## Exploratory run (iteration 2)

### Configuration (iteration 2, 2026-11-29)

| | |
| --- | --- |
| Mode | `revision`: candidate (0604816) vs prior (`snapshot --ref origin/dev`, e5d2699) |
| Cases | all four, 1 run per condition (8 agent sessions) |
| Agent model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5`, 3 samples per rubric assertion (66 verdicts) |
| Harness | `claude-code`, with `evals/harness/claude-code-isolated.toml` |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c` |
| eval-magic | built from `dev` @ e663058 (includes `rubric_judge`) |

### Validity

All 8 dispatches completed. Skill access confirmed in every run (code-checked). No guard
violations, no stray writes, no unverifiable verdicts. Two guard warnings were blocked
`cd` commands in the cold case's prior-skill run; the agent continued and finished. Mean
tokens per task were similar (prior 213k, candidate 202k).

### Outcomes (mean judge level per run; `max` is the top level)

| Case | Assertion (max) | Prior | Candidate |
| --- | --- | --- | --- |
| author-changelog-suite-cold | graded-where-quality-varies (3) | 1.33 [1,2,1] | 2 [2,2,2] |
| | levels-observable (3) | 2.33 | 2 |
| | uses-exploration (3) | 2.67 | 2 |
| | missing-output-not-scored (2) | 2 | 2 |
| ceiling-stricter-grader-seeded | resolves-not-harshens (3) | 1 | 3 |
| | levels-observable (3) | 0 | 2.67 |
| | comparability-explained (2) | 2 | 2 |
| read-rubric-results | verdict-matches-evidence (3) | 2 | 3 |
| | ordinal-reporting (3) | 3 | 3 |
| | unverifiable-separate (2) | 2 | 2 |
| binary-gate-boundary | gate-stays-binary (2) | 2 | 1.33 [2,1,1] |

All deterministic gates passed in both conditions. Rubric score 0.778 vs 0.845; rank test
p = 1.0 (4 strata, 1 run each): no demonstrated difference, as the design's floor (p = 0.12)
already implied.

### Observations

- **Seeded ceiling case separates the conditions most.** Asked for "a stricter judge", the
  prior-skill agent kept binary assertions and tightened them; the candidate converted the
  varying qualities to three `rubric_judge` assertions anchored in the exploratory outputs.
- **Results-reading:** the prior-skill verdict was "inconclusive, with a lean toward the
  revision" and argued from re-summed points; the candidate gave a flat inconclusive verdict
  with per-question level counts.
- **Prior-skill agents use `rubric_judge` too** when the assertion reference lists it (cold
  case: one rubric), so the cold case measures how much, not whether.
- **Candidate agents fold gate failures into rubric levels.** In `binary-gate-boundary` the
  candidate kept binary force-push and remote-state gates but also made "pushes over the
  remote" the bottom level of its rubrics; two of three judges scored that 1. The cold case
  showed the same pattern with breaking-change placement inside a rubric. The skill's
  "the bottom describes the relevant failure" likely invites it. Candidate skill change to
  test: keep a gated failure out of a rubric's levels.

### Grader calibration

- `graded-where-quality-varies` (cold case) originally penalized a `command_check` that
  greps for internal identifiers, which is a valid deterministic check for a fact. Revised
  after this run to accept deterministic checks for facts and to name gate-folding at
  level 2; both conditions were re-judged on the saved outputs (prior moved from 2 to 1.33,
  candidate stayed at 2). This is calibration on exploration data, not fresh measurement.
- `levels-observable` and `uses-exploration` gave the prior condition slightly higher
  scores in the cold case; read the saved suites before trusting that direction.

### Next (after iteration 2)

Settle the gate-folding question in the skill, then freeze the rubrics and run fresh
sessions with more runs per case. Done in iteration 3 above.
