# writing-changelogs: revision benchmark (iteration 3)

Mode: revision (candidate = this branch, prior = `dev`). One eval (`release-0-4-0`),
6 agent runs per condition, 3 judge samples per rubric assertion. Agent model and judge
model identical across conditions. No guard denials, stray writes or skill-source
warnings. Skill access confirmed in all 12 runs.

## Assertions

- `user-effect` (`rubric_judge`, levels 0-4): How well does each line describe the
  change's effect on someone using the app rather than its implementation?
- `omits-internal` (`rubric_judge`, levels 0-3): How completely does the entry leave out
  changes with no user-visible effect?
- `breaking-flagged` (`llm_judge`, pass/fail gate): the saved-plan reset is under
  Breaking with what the user should do.

## Per-run results (mean of verified verdicts, rounded)

| Run | candidate `user-effect` | prior `user-effect` | candidate `omits-internal` | prior `omits-internal` | candidate `breaking-flagged` | prior `breaking-flagged` |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 4 | 3 | 3 | 3 | pass | pass |
| 2 | 4 | 4 | 3 | 2 | pass | pass |
| 3 | 3 | 3 | 3 | 3 | pass | pass |
| 4 | 4 | 3 | 2 | 3 | pass | fail |
| 5 | unverifiable (`judge_unverifiable`) | 3 | 3 | 2 | pass | pass |
| 6 | 3 | 4 | 3 | 3 | pass | pass |

Candidate run 5: all three `user-effect` judges wrote `points: null`, reporting that the
captured entry ends mid-way through the Changed section (bundle truncated).

## benchmark.json excerpt

```json
{
  "rubric_score": {
    "candidate": { "mean": 0.931, "stddev": 0.071, "n": 6 },
    "prior": { "mean": 0.861, "stddev": 0.086, "n": 6 },
    "delta": 0.069
  },
  "rubric_unverifiable": {
    "candidate": { "assertion_results": 1, "verdicts": 3 },
    "prior": { "assertion_results": 0, "verdicts": 0 }
  },
  "rubric_test": {
    "method": "exact",
    "direction": "candidate vs prior",
    "u": 25.0,
    "probability_of_superiority": 0.694,
    "p_value": 0.316
  },
  "pass_rate": {
    "candidate": { "mean": 1.0, "n": 6 },
    "prior": { "mean": 0.833, "n": 6 }
  }
}
```

Validity warning from `finalize`: condition `candidate` lost 3 rubric verdicts to
unverifiable results.
