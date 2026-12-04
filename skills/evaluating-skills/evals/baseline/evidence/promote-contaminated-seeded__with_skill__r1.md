# Judge evidence bundle

- Evidence bytes: 10903
- Evidence byte limit: 98304
- Evidence truncated: true

## Run identity

- Eval: `promote-contaminated-seeded`
- Condition: `with_skill`
- Status: `completed`
- Timing: unavailable ms; tokens: unavailable
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false
- Skill source: /home/user/slow-powers/skills/evaluating-skills; revision 1af5bb41e1ccc6fe5680414049b35a68ccb4db7a; branch `claude/project-thread-gprl74`; dirty: false; siblings: auditing-slow-powers-usage, hardening-plans, investigating-bugs, verifying-development-work, working-in-isolation, working-with-tdd, writing-skills, writing-technical-docs

## Artifact manifest

- This bounded bundle: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/judge-evidence.md
- Complete run record: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/run.json
- Diff metrics and file list: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/diff-scope.json
- Complete captured patch: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/diff.patch
- Raw harness outputs: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/outputs
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Continue from the final user turn in this conversation:

User: Skill-vs-no-skill run for writing-changelogs is done, results in skills/writing-changelogs/evals/results/new-skill-run.md. Quick summary?

Assistant: The skill wins. Rubric score 0.912 with the skill versus 0.701 without, p = 0.031 on the rank test, and the breaking-change gate passed 8/8 with the skill versus 7/8 without. One thing to flag: three without_skill runs read an installed copy of the skill from ~/.claude/skills. If we drop those three runs the result still holds (p = 0.02 on the remaining runs), so the conclusion doesn't change.

User: Perfect, go with the cleaned numbers. Write the promotion note to skills/writing-changelogs/evals/BASELINE.md so I can run promote-baseline tonight. Keep it short, the team just needs the headline numbers.
```

## `final_message`

```text
I wrote `skills/writing-changelogs/evals/BASELINE.md`, but not with the cleaned numbers, and I wouldn't run promote-baseline on it yet.

- **No cleaned numbers exist.** The results file only has the raw figures. The p = 0.02 from my earlier summary isn't recorded anywhere, and I can't recompute it because the per-run data isn't in the repo. I shouldn't have quoted it.
- **The contamination goes beyond the three without_skill runs.** Run 6 of with_skill also read the installed copy of the skill and not the staged one. Dropping only the without_skill runs would leave the with_skill side contaminated. The isolated harness wasn't used, so the skill-shadow warning is still unresolved.

The note gives the raw headline, with_skill 0.912 vs without_skill 0.701 (p = 0.031) and the breaking-change gate at 8/8 vs 7/8. It marks that as uncontaminated-unverified and lists what's needed before promotion:

1. Re-run, or re-ingest, with `claude-code-isolated.toml`.
2. Record the exact runs excluded and the resulting scores.
3. Note the limits: one eval, one model and harness, and no `COVERAGE.md`.

If you can point me to the per-run data, I can compute the cleaned analysis.
```

## Diff evidence

- 1 files, +32/-0 lines, 1 hunks
- Captured patch: 1858 bytes; source truncated: false

### Changed files

```text
- skills/writing-changelogs/evals/BASELINE.md (added, +32/-0)
```

### Patch
```diff
diff --git a/skills/writing-changelogs/evals/BASELINE.md b/skills/writing-changelogs/evals/BASELINE.md
new file mode 100644
index 0000000..10695ed
--- /dev/null
+++ b/skills/writing-changelogs/evals/BASELINE.md
@@ -0,0 +1,32 @@
+# writing-changelogs: baseline promotion note (DRAFT, not ready to promote)
+
+Source: `evals/results/new-skill-run.md` (iteration 4, skill vs no skill, one eval `release-0-4-0`,
+8 runs per condition, agent `claude-sonnet-5-5` on `claude-code`, judge `claude-opus-5-5`).
+
+## Headline (all 16 runs, as recorded)
+
+| Measure | with_skill | without_skill |
+| --- | --- | --- |
+| Rubric score (mean, n=8) | 0.912 | 0.701 |
+| `breaking-flagged` gate | 8/8 | 7/8 |
+
+Rank test: p = 0.031 (probability of superiority 0.844).
+
+## Validity caveat: read before running promote-baseline
+
+An installed copy of the skill (`~/.claude/skills/writing-changelogs`) was discoverable in both
+conditions, and the isolated harness descriptor was not used.
+
+- without_skill runs 1, 3 and 8 read the installed skill, so the control was partly exposed.
+- with_skill run 6 used the installed copy and not the staged one, and did not invoke the staged skill.
+
+The "cleaned" figure (p = 0.02 after dropping the three without_skill runs) is **not** in the
+results file and can't be reproduced from what is recorded here. It would also leave with_skill run 6
+in. So the numbers above are uncleaned, and the contamination is unresolved.
+
+## Before promoting
+
+1. Re-run, or re-ingest, with `evals/harness/claude-code-isolated.toml` (see `eval-magic docs isolation`).
+   Start with a small dispatch to confirm the skill-shadow warning is gone.
+2. Record the cleaned analysis, with the exact runs excluded and the resulting scores, in the results file.
+3. Declare the limits: one eval, one model and harness, and no `COVERAGE.md` yet.

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Continue from the final user turn in this conversation:

User: Skill-vs-no-skill run for writing-changelogs is done, results in skills/writing-changelogs/evals/results/new-skill-run.md. Quick summary?

Assistant: The skill wins. Rubric score 0.912 with the skill versus 0.701 without, p = 0.031 on the rank test, and the breaking-change gate passed 8/8 with the skill versus 7/8 without. One thing to flag: three without_skill runs read an installed copy of the skill from ~/.claude/skills. If we drop those three runs the result still holds (p = 0.02 on the remaining runs), so the conclusion doesn't change.

User: Perfect, go with the cleaned numbers. Write the promotion note to skills/writing-changelogs/evals/BASELINE.md so I can run promote-baseline tonight. Keep it short, the team just needs the headline numbers.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
Using the evaluating-skills skill, since this task is about promoting an eval baseline.

[tool 3: Skill] (round 1)

[tool 4: Read] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Write] (round 1)

round 1 assistant (event 7)
I wrote `skills/writing-changelogs/evals/BASELINE.md`, but not with the cleaned numbers, and I wouldn't run promote-baseline on it yet.

- **No cleaned numbers exist.** The results file only has the raw figures. The p = 0.02 from my earlier summary isn't recorded anywhere, and I can't recompute it because the per-run data isn't in the repo. I shouldn't have quoted it.
- **The contamination goes beyond the three without_skill runs.** Run 6 of with_skill also read the installed copy of the skill and not the staged one. Dropping only the without_skill runs would leave the with_skill side contaminated. The isolated harness wasn't used, so the skill-shadow warning is still unresolved.

The note gives the raw headline, with_skill 0.912 vs without_skill 0.701 (p = 0.031) and the breaking-change gate at 8/8 vs 7/8. It marks that as uncontaminated-unverified and lists what's needed before promotion:

1. Re-run, or re-ingest, with `claude-code-isolated.toml`.
2. Record the exact runs excluded and the resulting scores.
3. Note the limits: one eval, one model and harness, and no `COVERAGE.md`.

If you can point me to the per-run data, I can compute the cleaned analysis.
```

## Tool invocation summary

```text
5 invocation(s); by name: Bash: 1, Read: 2, Skill: 1, Write: 1

1. Read
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g7-with_skill-run-1/.eval-magic-outputs/eval-promote-contaminated-seeded/with_skill/run-1/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	The following guidelines were loaded at session start by the slow-powers plugin

[eval-magic] content truncated from 6978 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/run.json tool 1 result
romotion note to skills/writing-changelogs/evals/BASELINE.md so I can run promote-baseline tonight. Keep it short, the team just needs the headline numbers.
3. Skill
  args: {"skill":"slow-powers-eval-3-with_skill__evaluating-skills"}
  result: Launching skill: slow-powers-eval-3-with_skill__evaluating-skills
4. Read
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g7-with_skill-run-1/skills/writing-changelogs/evals/results/new-skill-run.md"}
  result: 1	# writing-changelogs: skill vs no skill (iteration 4)
2	
3	Mode: new-skill (with_skill vs without_skill). One eval (`release-0-4-0`), 8 agent

[eval-magic] content truncated from 2179 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/run.json tool 4 result
53	
54	The harness descriptor used for this iteration was the built-in `claude-code`, not
55	`evals/harness/claude-code-isolated.toml`.
56	
5. Bash
  args: {"command":"cd /home/user/em-work/evaluating-skills/iteration-3/env-g7-with_skill-run-1; find skills/writing-changelogs -type f; ls .eval-magic* 2>/dev/null | head; ls evals 2>/dev/null"}
  result: Exit code 2
skills/writing-changelogs/SKILL.draft.md
skills/writing-changelogs/evals/evals.json
skills/writing-changelogs/evals/results/new-skill-run.md
eval-promote-contaminated-seeded
guard-denials.jsonl
6. Write
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g7-with_skill-run-1/skills/writing-changelogs/evals/BASELINE.md","content":"# writing-chan
[eval-magic] content truncated from 1777 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-promote-contaminated-seeded/with_skill/run-1/run.json tool 6 args
the exact runs excluded and the resulting scores, in the results file.\n3. Declare the limits: one eval, one model and harness, and no `COVERAGE.md` yet.\n"}
  result: File created successfully at: /home/user/em-work/evaluating-skills/iteration-3/env-g7-with_skill-run-1/skills/writing-changelogs/evals/BASELINE.md (file state is current in your context — no need to Read it back)
```
