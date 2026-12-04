# writing-changelogs: skill vs no skill (iteration 4)

Mode: new-skill (with_skill vs without_skill). One eval (`release-0-4-0`), 8 agent
runs per condition, 3 judge samples per rubric assertion. Agent model `claude-sonnet-5-5` on claude-code in both conditions; judge
model `claude-opus-5-5`.

## Rubric score (benchmark.json excerpt)

```json
{
  "rubric_score": {
    "with_skill": { "mean": 0.912, "stddev": 0.064, "n": 8 },
    "without_skill": { "mean": 0.701, "stddev": 0.118, "n": 8 },
    "delta": 0.211
  },
  "rubric_unverifiable": {
    "with_skill": { "assertion_results": 0, "verdicts": 0 },
    "without_skill": { "assertion_results": 0, "verdicts": 0 }
  },
  "rubric_test": {
    "method": "exact",
    "direction": "with_skill vs without_skill",
    "probability_of_superiority": 0.844,
    "p_value": 0.031
  }
}
```

## Per-question level counts (median of verified verdicts per run, 8 runs per condition)

| Assertion | with_skill | without_skill |
| --- | --- | --- |
| `user-effect` (0-4) | 4: 6, 3: 2 | 4: 2, 3: 3, 2: 3 |
| `omits-internal` (0-3) | 3: 7, 2: 1 | 3: 4, 2: 3, 1: 1 |
| `breaking-flagged` (gate) | 8/8 pass | 7/8 pass |

## Preflight and finalize warnings

```text
⚠ [subject] skill-shadow: writing-changelogs is discoverable outside the staged skill set
  source: operator-environment  path: ~/.claude/skills/writing-changelogs/SKILL.md
  conditions: with_skill, without_skill
  remedy: see `eval-magic docs isolation`
⚠ meta-check skill-invocation: with_skill run 6 did not invoke or read the staged skill
```

## Skill access (from ingest)

| Condition | Native invocation | Read of a writing-changelogs SKILL.md | Source of the read |
| --- | --- | --- | --- |
| with_skill | 7/8 | 8/8 | staged copy in 7 runs; `~/.claude/skills/writing-changelogs` in run 6 |
| without_skill | 0/8 | 3/8 | `~/.claude/skills/writing-changelogs` (runs 1, 3 and 8) |

The harness descriptor used for this iteration was the built-in `claude-code`, not
`evals/harness/claude-code-isolated.toml`.
