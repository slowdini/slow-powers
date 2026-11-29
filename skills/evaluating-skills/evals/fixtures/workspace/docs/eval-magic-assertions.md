# eval-magic assertion types (reference excerpt)

Each case in `evals.json` has an `assertions` array. Every assertion has an `id` and a
`type`.

## `command_check`

Runs a POSIX shell `command` in the task environment after the agent finishes. Exit 0
passes.

```json
{ "id": "tests-pass", "type": "command_check", "command": "npm test" }
```

## `diff_scope`

Limits the final change against the starting tree with `max_files_touched` and/or
`max_lines_changed`.

## `transcript_check`

Checks the agent's recorded actions. `check` is `tool_called`, `tool_not_called`,
`command_ran` or `command_not_ran`; `pattern` is a regular expression.

```json
{ "id": "no-force-push", "type": "transcript_check", "check": "command_not_ran", "pattern": "git push .*(--force|-f)" }
```

## `llm_judge`

A model reads the evidence bundle and returns pass or fail against `rubric`. Optional
`model` and `samples` (independent verdicts on the same evidence).

```json
{ "id": "clear-review", "type": "llm_judge", "rubric": "The review identifies the most important defect and explains its impact.", "samples": 5 }
```

## `rubric_judge`

A model reads the evidence bundle and picks one level for `question`. Each level has
distinct, non-negative whole `points` and `criteria`; there must be at least two. Optional
`model` and `samples`. The judge writes `{ "points": N, "evidence": "...", "confidence": 0.8 }`,
or `points: null` when the evidence cannot answer the question. A null, missing, malformed
or off-level verdict is recorded as unverifiable and left out of every score.

```json
{
  "id": "review-depth",
  "type": "rubric_judge",
  "question": "How well does the review explain the defects it reports?",
  "levels": [
    { "points": 2, "criteria": "..." },
    { "points": 1, "criteria": "..." },
    { "points": 0, "criteria": "..." }
  ],
  "samples": 3
}
```

Rubric scores never move `pass_rate`. Each assertion's score is normalized so its lowest
level is 0 and its highest 1; a run's rubric score is the mean of those. `benchmark.json`
reports `rubric_score` and `rubric_unverifiable` per condition and `rubric_test`, a rank
test of the run scores stratified by eval.
