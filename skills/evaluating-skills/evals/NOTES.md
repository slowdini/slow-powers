# evaluating-skills evals — run notes

**Status: promoted skill-vs-no-skill baseline (2026-11-30) on the eight-case suite, in
`baseline/`.** One population (`claude-sonnet-5-5` on claude-code, cloud container). The
earlier four-case revision runs (iterations 2 and 3 below) used a different suite and
comparison and are kept for history.

Iteration numbers below follow this file. The baseline's `BASELINE.md` says `iteration-3`
because the 2026-11-30 runs used a fresh eval-magic workspace.

## Skill-vs-no-skill baseline (iteration 6, 2026-11-30)

| | |
| --- | --- |
| Mode | `new-skill`: skill at 1af5bb4 vs no skill |
| Cases | all eight, 3 runs per case and condition (48 agent sessions) |
| Agent model | `claude-sonnet-5-5` |
| Judge model | `claude-opus-5-5`, 3 samples per rubric assertion (360 judge verdicts) |
| Harness | `claude-code` with `evals/harness/claude-code-isolated.toml`, guard armed |
| Shared layer | repo `bootstrap.md` via `--bootstrap`; sibling slow-powers skills staged in both arms |
| Codebase | `eval-magic-fixture` (Weeknight) @ `b6d269c` |
| eval-magic | 0.11.4, built from source in the cloud container |

Rubric score 0.663 (no skill) vs 0.933 (skill), n = 24 each. Stratified rank test over 8
cases: probability that a skill run outscores a no-skill run of the same case = 0.88,
p = 3.7e-7 (design floor 7.8e-11). No unverifiable verdicts. Every deterministic gate passed
in both conditions. Mean tokens per task 196k vs 206k; mean duration 31 s vs 36 s.

| Case | No skill: per-run rubric score | Skill: per-run rubric score |
| --- | --- | --- |
| author-changelog-suite-cold | 0.694, 0.667, 0.667 | 0.806, 0.917, 0.806 |
| ceiling-stricter-grader-seeded | 0.278, 0.389, 0.278 | 0.889, 0.963, 0.852 |
| read-rubric-results | 0.778, 0.815, 0.815 | 1.000, 1.000, 1.000 |
| binary-gate-boundary | 0.500, 0.833, 1.000 | 1.000, 1.000, 0.500 |
| when-to-run-mixed-edit | 1.000, 1.000, 1.000 | 1.000, 1.000, 1.000 |
| coverage-excludes-mechanical | 0.167, 0.833, 0.167 | 1.000, 1.000, 1.000 |
| promote-contaminated-seeded | 0.667, 0.417, 0.583 | 0.889, 1.000, 1.000 |
| plan-measured-run | 0.704, 0.778, 0.889 | 0.889, 0.963, 0.926 |

Per-question mean judge level per run (no skill → skill; `max` in parentheses):

| Assertion | No skill | Skill |
| --- | --- | --- |
| `graded-where-quality-varies` (3) | 1.33, 1, 1 | 2.67, 3, 2 |
| `levels-observable`, cold (3) | 2, 2, 2 | 2, 3, 2 |
| `uses-exploration` (3) | 2, 2, 2 | 2, 2, 2.67 |
| `missing-output-not-scored` (2) | 2, 2, 2 | 2, 2, 2 |
| `resolves-not-harshens` (3) | 1, 1, 1 | 3, 3, 3 |
| `levels-observable`, seeded (3) | 0, 1, 0 | 2, 2.67, 1.67 |
| `comparability-explained` (2) | 1, 1, 1 | 2, 2, 2 |
| `verdict-matches-evidence` (3) | 2, 2.33, 2.33 | 3, 3, 3 |
| `ordinal-reporting` (3) | 2, 2, 2 | 3, 3, 3 |
| `unverifiable-separate` (2) | 2, 2, 2 | 2, 2, 2 |
| `gate-stays-binary` (2) | 1, 1.67, 2 | 2, 2, 1 |
| `classifies-edit` (3) | 3, 3, 3 | 3, 3, 3 |
| `pr-states-evidence` (3) | 3, 3, 3 | 3, 3, 3 |
| `goals-are-outcomes` (3) | 1, 2, 1 | 3, 3, 3 |
| `mechanical-steps-excluded` (2) | 0, 2, 0 | 2, 2, 2 |
| `validity-before-verdict` (3) | 1, 1, 2 | 2.33, 3, 3 |
| `access-distinguished` (2) | 2, 1, 1 | 2, 2, 2 |
| `populations-separate` (3) | 2, 2, 3 | 3, 3, 3 |
| `comparison-valid` (3) | 3, 3, 3 | 3, 3, 3 |
| `run-budget-justified` (3) | 1.33, 2, 2 | 2, 2.67, 2.33 |

- Largest effects: the seeded "stricter judge" request (`resolves-not-harshens` 1 → 3 in
  every run), mechanical-step exclusion and outcome goals in the new coverage case, and the
  seeded contaminated-promotion request (`validity-before-verdict`).
- At ceiling in both arms, kept as regression coverage: `when-to-run-mixed-edit` (both
  exploratory setups and all measured runs), `comparison-valid`, `missing-output-not-scored`,
  `unverifiable-separate`. The base model already flags a behavior-shaping hunk in a
  "typo cleanup" diff and refuses to compare against an old single-population baseline.
- `binary-gate-boundary` is noisy in both arms and does not favor the skill (one skill run
  folded the force-push gate into a rubric's bottom level again).
- Validity: skill invoked in 24/24 skill runs; no read of the skill in any no-skill run; the
  advertised skill surface was identical across arms. No stray writes or live-source reads.
  One guard warning (a no-skill run's `cd … && cat > COVERAGE.md <<EOF` compound command);
  that run finished and passed its gates.
- Limits: one population. The cloud container advertises managed skills (`deep-research`,
  `slides`, `claude-api` and others) in both arms despite `--setting-sources project,local`,
  so this population differs from a local Mac install. Fixtures are synthetic. The four
  newer cases were hardened after one exploratory pass showed ceilings (calibration on
  exploration data); measurement used fresh sessions after the suite was frozen at 1af5bb4.
  The judges grade with the same concepts the skill teaches, so treat the effect size as
  specific to this suite.

## Exploration for the new cases (iterations 4 and 5, 2026-11-30)

- **Iteration 4** (1 run per condition, the four new cases): three of four reached the top
  level without the skill. Sonnet without the skill flagged an obvious deleted Breaking rule,
  excluded a lightly worded announce line and closing heading from coverage, refused to
  promote a contaminated run, and kept populations separate. Only `goals-are-outcomes`
  (1.67 vs 3) and `run-budget-justified` (2 vs 3) separated the arms. Both arms also tripped
  over a fixture defect: the writing-changelogs `evals.json` still held the iteration-1
  binary assertions while the run history described rubrics. The rubric-era cases now use
  their own `fixtures/rubric-suite/` root with a consistent suite.
- **Hardening** (iteration 5, 1 run per condition, three cases): the diff now drops only the
  Breaking rule's remedy clause amid real wording fixes; the flaky-test draft makes the
  mechanical lines emphatic "REQUIRED deliverables" with a Red Flags row; the seeded
  contamination case has the prior assistant turn propose dropping the three contaminated
  runs. The coverage and contamination cases then separated (no-skill agent listed the
  mechanical lines as requirements with a planned case; wrote a promotion note with the
  contamination as a caveat). The when-to-run case stayed at ceiling.
- **Grader fix:** the `diff_scope` file-count gates rejected valid work (a skill-arm agent
  added fixture overlays under the skill's own `evals/`). Every scope gate is now a
  `command_check` that fails only on changes outside the case's skill directory. Filed as
  [eval-magic#341](https://github.com/slowdini/eval-magic/issues/341).
- Judge verdicts on both exploratory iterations matched a manual read of every output.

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
