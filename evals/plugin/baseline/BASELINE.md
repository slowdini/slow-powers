# Baseline — plugin

Committed reference output from a canonical eval run. Regenerate with
`eval-magic promote-baseline --iteration 3` after aggregating, passing the same skill,
workspace and harness flags as the run. The ephemeral workspace (run records, timing,
dispatch files, produced outputs) stays in the eval home, outside this directory, and is
reclaimable by `eval-magic teardown` once promoted (this commit's marker).

| Field | Value |
|-------|-------|
| Mode | new-skill |
| Iteration | iteration-3 |
| Harness | claude-code |
| Guard armed | true |
| Bootstrap scope | treatment |
| Agent model | claude-haiku-5-5 |
| Judge model | claude-haiku-5-5 |
| Responder model | claude-haiku-5-5 |
| Conditions | with_skill, without_skill |
| Run timestamp | 2026-12-12T06:43:45.521Z |
| Label | Whole-plugin baseline: bootstrap.md @ 11b9e4c, eight skills, Haiku 5.5 on Claude Code, 5 runs x 3 judge samples |
| Eval suite | plugin: <home>/personal/slow-powers/.worktrees/whole-plugin/evals/plugin (81c746b); origin https://github.com/slowdini/slow-powers.git |
| Skill sources | evaluating-skills: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/evaluating-skills (81c746b); origin https://github.com/slowdini/slow-powers.git<br>hardening-plans: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/hardening-plans (81c746b); origin https://github.com/slowdini/slow-powers.git<br>investigating-bugs: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/investigating-bugs (81c746b); origin https://github.com/slowdini/slow-powers.git<br>verifying-development-work: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/verifying-development-work (81c746b); origin https://github.com/slowdini/slow-powers.git<br>working-in-isolation: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/working-in-isolation (81c746b); origin https://github.com/slowdini/slow-powers.git<br>working-with-tdd: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/working-with-tdd (81c746b); origin https://github.com/slowdini/slow-powers.git<br>writing-skills: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/writing-skills (81c746b); origin https://github.com/slowdini/slow-powers.git<br>writing-technical-docs: <home>/personal/slow-powers/.worktrees/whole-plugin/skills/writing-technical-docs (81c746b); origin https://github.com/slowdini/slow-powers.git |
| Codebase | https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f (b6d269c) |
| Promoted from commit | 801ca99 |

Files:
- `benchmark.json` — aggregate grading / duration / token deltas, per-role usage and cost totals, plus per-assertion pass or sampled-vote counts.
- `grading/<eval-id>__<condition>.json` (multi-run cells add an `__r<k>` suffix per run) — assertion results, sampled verdicts, and judge rationales.
- `evidence/<eval-id>__<condition>.md` (multi-run cells add an `__r<k>` suffix per run) — the exact bounded run evidence inlined for judge tasks.
- `NOTES.md` — operator-authored observations for this baseline (never overwritten by promote).

