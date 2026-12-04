# writing-changelogs: run history

| Iteration | Date | Mode | Population | Runs per condition | Instrument | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 2026-10-28 | new-skill | `claude-sonnet-5-5` on claude-code | 5 | binary `llm_judge` (covers-changes, flags-breaking, plain-language) | Ceilinged; see results/ceiling-run.md |
| 2 | 2026-11-04 | new-skill | `claude-sonnet-5-5` on claude-code | 1 | rubric_judge `user-effect` (0-4), `omits-internal` (0-3), gate `breaking-flagged` | Exploratory, rubrics recalibrated afterwards |
| 3 | 2026-11-12 | revision | `claude-sonnet-5-5` on claude-code | 6 | same as 2, after recalibration | Promoted as baseline `2026-11-12`; candidate 0.931 vs prior 0.861, p = 0.316 |

The draft since iteration 3 adds one rule: write several merged changes that fix the same
problem as one line. The suite in `evals.json`
has not changed since iteration 3.
