# Baseline — plugin

Committed reference output from a canonical eval run. Regenerate with
`eval-magic promote-baseline --iteration 2` after aggregating, passing the same skill,
workspace and harness flags as the run. The ephemeral workspace (run records, timing,
dispatch files, produced outputs) stays in the eval home, outside this directory, and is
reclaimable by `eval-magic teardown` once promoted (this commit's marker).

Local paths in these files are written with placeholders: `<workspace>` for the eval home,
`<suite>`, `<skill>` and `<codebase>` for the recorded sources, `<home>` for the home directory
and `<user>` for the user name. Judges graded the original text.

| Field | Value |
|-------|-------|
| Mode | new-skill |
| Iteration | iteration-2 |
| Harness | claude-code |
| Guard armed | true |
| Bootstrap scope | treatment |
| Agent model | claude-haiku-5-5 |
| Judge model | claude-haiku-5-5 |
| Responder model | claude-haiku-5-5 |
| Conditions | with_skill, without_skill |
| Run timestamp | 2026-12-14T04:38:00.337Z |
| Label | Routing out of skills (#318): bootstrap.md @ aae33db, eight skills with routing lines cut, Haiku 5.5 on Claude Code, 5 runs x 3 judge samples |
| Eval suite | plugin: <suite> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git |
| Skill sources | evaluating-skills: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>hardening-plans: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>investigating-bugs: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>verifying-development-work: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>working-in-isolation: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>working-with-tdd: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>writing-skills: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git<br>writing-technical-docs: <skill> (dc8e8a9); origin https://github.com/slowdini/slow-powers.git |
| Codebase | https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f (b6d269c) |
| Promoted from commit | 5d56490 |

Files:
- `benchmark.json` — aggregate grading / duration / token deltas, per-role usage and cost totals, plus per-assertion pass or sampled-vote counts.
- `grading/<eval-id>__<condition>.json` (multi-run cells add an `__r<k>` suffix per run) — assertion results, sampled verdicts, and judge rationales.
- `evidence/<eval-id>__<condition>.md` (multi-run cells add an `__r<k>` suffix per run) — the exact bounded run evidence inlined for judge tasks.
- `NOTES.md` — operator-authored observations for this baseline (never overwritten by promote).

