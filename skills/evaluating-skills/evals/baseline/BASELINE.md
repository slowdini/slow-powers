# Baseline — evaluating-skills

Committed reference output from a canonical eval run. Regenerate with
`eval-magic promote-baseline --iteration 3` after aggregating. The ephemeral workspace (run records, timing,
dispatch files, produced outputs) stays gitignored under `.eval-magic/`
and is reclaimable by `eval-magic teardown` once promoted (this commit's marker).

| Field | Value |
|-------|-------|
| Mode | new-skill |
| Iteration | iteration-3 |
| Harness | claude-code |
| Guard armed | true |
| Agent model | claude-sonnet-5-5 |
| Judge model | claude-opus-5-5 |
| Responder model | unspecified |
| Conditions | with_skill, without_skill |
| Run timestamp | 2026-11-30T07:07:09.606Z |
| Label | measured-new-skill |
| Skill source | /home/user/slow-powers/skills/evaluating-skills (1af5bb4); origin https://github.com/slowdini/slow-powers; staged alongside auditing-slow-powers-usage, hardening-plans, investigating-bugs, verifying-development-work, working-in-isolation, working-with-tdd, writing-skills, writing-technical-docs |
| Codebase | https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f (b6d269c) |
| Promoted from commit | 1af5bb4 |

Files:
- `benchmark.json` — aggregate grading / duration / token deltas plus per-assertion pass or sampled-vote counts.
- `grading/<eval-id>__<condition>.json` (multi-run cells add an `__r<k>` suffix per run) — assertion results, sampled verdicts, and judge rationales.
- `evidence/<eval-id>__<condition>.md` (multi-run cells add an `__r<k>` suffix per run) — the exact bounded run evidence inlined for judge tasks.
- `NOTES.md` — operator-authored observations for this baseline (never overwritten by promote).

