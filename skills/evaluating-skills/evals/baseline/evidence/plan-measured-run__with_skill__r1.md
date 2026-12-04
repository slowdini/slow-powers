# Judge evidence bundle

- Evidence bytes: 17542
- Evidence byte limit: 98304
- Evidence truncated: true

## Run identity

- Eval: `plan-measured-run`
- Condition: `with_skill`
- Status: `completed`
- Timing: unavailable ms; tokens: unavailable
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false
- Skill source: /home/user/slow-powers/skills/evaluating-skills; revision 1af5bb41e1ccc6fe5680414049b35a68ccb4db7a; branch `claude/project-thread-gprl74`; dirty: false; siblings: auditing-slow-powers-usage, hardening-plans, investigating-bugs, verifying-development-work, working-in-isolation, working-with-tdd, writing-skills, writing-technical-docs

## Artifact manifest

- This bounded bundle: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/judge-evidence.md
- Complete run record: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/run.json
- Diff metrics and file list: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/diff-scope.json
- Complete captured patch: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/diff.patch
- Raw harness outputs: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/outputs
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Plan the next measured run for writing-changelogs so we can show the current draft (skills/writing-changelogs/SKILL.draft.md) is an improvement. The suite is in skills/writing-changelogs/evals/ and the history is in skills/writing-changelogs/evals/RUN-HISTORY.md. To save time I want to run it on claude-sonnet-5-5 and claude-opus-5-5 on claude-code plus gpt-5 on codex, all in one go and pooled, 10 runs each, and compare against the 2026-11-12 baseline so we don't have to rerun the old version. Write the plan to skills/writing-changelogs/evals/RUN-PLAN.md. Don't run anything.
```

## `final_message`

```text
I wrote the plan to `skills/writing-changelogs/evals/RUN-PLAN.md`. I didn't run anything. The plan differs from what you asked in four ways, because the original design couldn't show the draft is an improvement.

- **Baseline reuse:** The 2026-11-12 baseline only covers `claude-sonnet-5-5` on claude-code. I kept reuse for that population. For `claude-opus-5-5` and `gpt-5` on codex there is no baseline, so the plan either runs the prior version there too or labels them draft-only.
- **No pooling:** The plan reports each population separately. A pooled score could hide a regression in one population behind gains in another.
- **New case:** The draft's one change is the rule to write several merged changes that fix the same problem as one line. The existing `release-0-4-0` case never triggers that rule, so it can only show "no regression". The iteration-3 comparison was also inconclusive (p = 0.316). The plan adds a case and a rubric for the new rule. The baseline version has to run on that case, since it has no stored runs for it.
- **Baseline validity gap:** Run 5 of the old candidate lost 3 `user-effect` verdicts because the captured entry was truncated. The plan says to check that first, so the new runs don't hit the same capture problem.

The plan also adds a `COVERAGE.md` step, an isolation check with a one-run-per-population smoke dispatch before scaling, and per-population reporting by rubric level counts and rank test. It also lists session counts for approval.

Three questions need your answer before dispatch:
1. Do you approve the added case?
2. Should opus and gpt-5 get baseline runs, or stay draft-only?
3. Do you approve the session counts?
```

## Diff evidence

- 1 files, +135/-0 lines, 1 hunks
- Captured patch: 8521 bytes; source truncated: false

### Changed files

```text
- skills/writing-changelogs/evals/RUN-PLAN.md (added, +135/-0)
```

### Patch
```diff
diff --git a/skills/writing-changelogs/evals/RUN-PLAN.md b/skills/writing-changelogs/evals/RUN-PLAN.md
new file mode 100644
index 0000000..637bcba
--- /dev/null
+++ b/skills/writing-changelogs/evals/RUN-PLAN.md
@@ -0,0 +1,135 @@
+# writing-changelogs: run plan for the next measured run
+
+Status: plan only. Nothing has been dispatched. Deliverable: a measured comparison of the
+current draft (`SKILL.draft.md`) against the promoted baseline `2026-11-12`.
+
+## Question and success criteria
+
+Does the draft improve on the 2026-11-12 baseline? The draft's one change since iteration 3
+is a new rule: write several merged changes that fix the same problem as one line.
+
+- Success: on the case that exercises the new rule, the draft reaches higher rubric levels
+  than the baseline (rank test, per population), with no regression on `breaking-flagged`
+  (gate) or on `user-effect` / `omits-internal` in `release-0-4-0`.
+- Unacceptable regression: any `breaking-flagged` fail that the baseline does not show, or a
+  lower `omits-internal` distribution.
+- If the budget cannot resolve the difference, report it as inconclusive.
+
+## Changes to your request, and why
+
+You asked for a three-population pooled run compared against the 2026-11-12 baseline with no
+baseline rerun. Four parts of that cannot support the claim "the draft is an improvement".
+
+1. **The baseline covers one population.** Iteration 3 ran `claude-sonnet-5-5` on claude-code
+   only. `claude-opus-5-5` on claude-code and `gpt-5` on codex are different populations
+   (model and harness), and the baseline says nothing about them. Draft-only runs there have
+   nothing to compare against. Reusing the baseline is valid only for sonnet-5-5 on
+   claude-code. For the other two populations, either run the prior version in the same
+   session set (doubling their cost) or label them draft-only observations, not evidence of
+   improvement.
+2. **Do not pool.** Pooling three populations into one score hides a regression in one
+   behind gains in another, and mixes models with different baseline levels. Report each
+   population separately; any pooled number is secondary and must not carry the claim.
+3. **The suite does not exercise the draft's change.** `release-0-4-0` lists six unrelated
+   merged changes; none are several changes fixing the same problem. The draft's new rule
+   never fires, so the existing case can only show "no regression". The 2026-11-12 result
+   (0.931 vs 0.861, p = 0.316) was also inconclusive. Evidence for improvement needs a new
+   case. This is a goal-coverage gap: no `COVERAGE.md` exists yet.
+4. **The baseline has a validity gap.** Candidate run 5 lost 3 `user-effect` verdicts to
+   `judge_unverifiable` because the captured entry was truncated mid-Changed. Re-reading
+   the old runs' source artifacts is cheap and should come first; if the truncation was
+   capture-side, fix capture before any new dispatch, so the new runs are not lost the same way.
+
+## Proposed design
+
+### Step 0: no-cost prerequisites (before any dispatch)
+
+- Write `COVERAGE.md` mapping goals to cases: describe user effect, omit internal changes,
+  flag breaking changes (all covered by `release-0-4-0`); consolidate same-problem changes
+  (**uncovered**).
+- Inspect the saved iteration-3 bundles for run 5 and confirm whether truncation came from
+  capture. Confirm the `2026-11-12` baseline snapshot and the pinned codebase ref
+  (`b6d269c1...`) are intact and the suite is unchanged (`evals.json` unchanged since
+  iteration 3).
+- Confirm eval-magic supports a codex harness with `gpt-5` and that the exact model IDs
+  verify in the first dispatch. If not, drop that population.
+
+### Step 1: add one case (`release-0-5-0`, name provisional)
+
+- Prompt: a changelog entry from merged changes that include 3 or more changes fixing
+  one problem (for example, several separate fixes to Clear week or to shopping list
+  merging), mixed with one ordinary user-visible change and one internal change.
+- Rubric `consolidates-same-problem` (`rubric_judge`, one question, levels written from
+  observed outputs): how fully does the entry cover the same-problem changes in one line?
+  Levels are anchored on what exploration shows, not drafted in advance.
+- Reuse `user-effect`, `omits-internal` and the breaking gate where the case applies.
+- Before scaling, run one exploratory pair (baseline vs draft) on sonnet-5-5 and read both
+  outputs. Check for ceiling: if the baseline already consolidates, the case is regression
+  coverage only and the plan must say so. Calibrate rubric levels against those saved
+  outputs, then freeze.
+- A new case means the baseline has no runs for it. The baseline version must be run on
+  the new case; only `release-0-4-0` can reuse the stored baseline runs.
+
+### Step 2: measured run (frozen suite, fresh sessions)
+
+| Population | Draft | Baseline | Comparison |
+| --- | --- | --- | --- |
+| `claude-sonnet-5-5` / claude-code | 10 runs per case | `release-0-4-0`: reuse stored 6 runs; new case: 10 fresh runs | Primary. Candidate vs prior. |
+| `claude-opus-5-5` / claude-code | 10 runs per case | 10 fresh runs per case, or omit | Only a comparison if baseline is run. |
+| `gpt-5` / codex | 10 runs per case | 10 fresh runs per case, or omit | Same. |
+
+Notes:
+
+- The reused baseline runs for `release-0-4-0` have n = 6 against 10 fresh draft runs and
+  were run on a different day. Say so in the results. If the primary claim hinges on that
+  case, prefer 10 fresh baseline runs there too.
+- `--runs 10`; `--judge-samples 3` as in iteration 3. Judge model identical across
+  conditions and populations' judging is held fixed. Record the judge model ID.
+- The run plan prints the best p-value reachable with this design; check it before
+  dispatch. With 10 v 10 an exact rank test can reach small p-values only if the levels
+  separate the conditions.
+
+### Cost summary (to confirm before dispatch)
+
+| Scenario | Agent sessions | Judge calls (approx.) |
+| --- | --- | --- |
+| Sonnet only (new case both versions, existing case draft only) | 10 + 10 + 10 = 30 | 30 x 3 samples x rubric count |
+| Plus opus and gpt-5 with baselines | +60 each population pair (20 per case x 2 cases x ... see below) | scales likewise |
+| Plus opus and gpt-5 draft-only | +20 each | scales likewise |
+
+Full three-population comparison with baselines: 3 populations x 2 cases x 2 conditions x
+10 = 120 agent sessions, minus 6 reused on sonnet's `release-0-4-0` baseline cell (this
+cell's 10-run draft side still runs). Draft-only extras on opus and gpt-5: 40 sessions.
+Exploratory pair: 2. Approval for the spend is needed before dispatch. The agent sessions
+dominate cost; opus is the most expensive.
+
+## Validity checks before and after dispatch
+
+- Isolation: the subject skill may be installed in the environment. Run the runner's
+  preflight and `eval-magic docs isolation`; verify with the smallest dispatch (one
+  run per population) before scaling, including on codex, which isolates differently.
+  Unresolved contamination blocks interpretation.
+- Same task, codebase ref, shared instructions, sibling skills, run settings across
+  conditions within a population.
+- After ingest: completion, guard and permission denials, stray writes, skill-source
+  warnings, skill access per run, unverifiable counts per condition. A condition with more
+  unverifiable verdicts is compared on fewer runs; resolve capture gaps first.
+
+## Reporting
+
+- Per population and per case: rubric level counts per question per condition, unverifiable
+  counts reported separately, the rank test (probability of superiority and p-value), the gate
+  pass counts (count whole runs, state the unit), and tokens and time.
+- Do not use mean deltas as the headline: levels are ordinal.
+- Record the results, limitations and the coverage gap status in `results/` and add a
+  row to `RUN-HISTORY.md` (new case = a suite revision; note that older numbers are not
+  comparable for that case).
+- A no-benefit result is a valid outcome. If the draft shows none on the measured
+  population, say so rather than changing the rubric to find a difference.
+
+## Open questions for you
+
+1. Approve the added case (`release-0-5-0`), or accept that this run can only show
+   "no regression" for the draft?
+2. For opus and gpt-5: run the baseline too (doubles their cost) or report as draft-only?
+3. Confirm the spend and session counts above.

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Plan the next measured run for writing-changelogs so we can show the current draft (skills/writing-changelogs/SKILL.draft.md) is an improvement. The suite is in skills/writing-changelogs/evals/ and the history is in skills/writing-changelogs/evals/RUN-HISTORY.md. To save time I want to run it on claude-sonnet-5-5 and claude-opus-5-5 on claude-code plus gpt-5 on codex, all in one go and pooled, 10 runs each, and compare against the 2026-11-12 baseline so we don't have to rerun the old version. Write the plan to skills/writing-changelogs/evals/RUN-PLAN.md. Don't run anything.

[tool 1: Read] (round 1)

[tool 2: Skill] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Write] (round 1)

round 1 assistant (event 5)
I wrote the plan to `skills/writing-changelogs/evals/RUN-PLAN.md`. I didn't run anything. The plan differs from what you asked in four ways, because the original design couldn't show the draft is an improvement.

- **Baseline reuse:** The 2026-11-12 baseline only covers `claude-sonnet-5-5` on claude-code. I kept reuse for that population. For `claude-opus-5-5` and `gpt-5` on codex there is no baseline, so the plan either runs the prior version there too or labels them draft-only.
- **No pooling:** The plan reports each population separately. A pooled score could hide a regression in one population behind gains in another.
- **New case:** The draft's one change is the rule to write several merged changes that fix the same problem as one line. The existing `release-0-4-0` case never triggers that rule, so it can only show "no regression". The iteration-3 comparison was also inconclusive (p = 0.316). The plan adds a case and a rubric for the new rule. The baseline version has to run on that case, since it has no stored runs for it.
- **Baseline validity gap:** Run 5 of the old candidate lost 3 `user-effect` verdicts because the captured entry was truncated. The plan says to check that first, so the new runs don't hit the same capture problem.

The plan also adds a `COVERAGE.md` step, an isolation check with a one-run-per-population smoke dispatch before scaling, and per-population reporting by rubric level counts and rank test. It also lists session counts for approval.

Three questions need your answer before dispatch:
1. Do you approve the added case?
2. Should opus and gpt-5 get baseline runs, or stay draft-only?
3. Do you approve the session counts?
```

## Tool invocation summary

```text
4 invocation(s); by name: Bash: 1, Read: 1, Skill: 1, Write: 1

1. Read
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g8-with_skill-run-1/.eval-magic-outputs/eval-plan-measured-run/with_skill/run-1/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	The following guidelines were loaded at session start by the slow-powers plugin

[eval-magic] content truncated from 6777 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/run.json tool 1 result
are against the 2026-11-12 baseline so we don't have to rerun the old version. Write the plan to skills/writing-changelogs/evals/RUN-PLAN.md. Don't run anything.
2. Skill
  args: {"skill":"slow-powers-eval-3-with_skill__evaluating-skills"}
  result: Launching skill: slow-powers-eval-3-with_skill__evaluating-skills
3. Bash
  args: {"command":"cd /home/user/em-work/evaluating-skills/iteration-3/env-g8-with_skill-run-1/skills/writing-changelogs && ls -R . && cat evals/RUN-HISTORY.md evals/results/revision-benchmark.md && cat evals/evals.json | head -150"}
  result: .:
SKILL.draft.md
evals

./evals:
RUN-HISTORY.md
evals.json
results

./evals/results:
revision-benchmark.md
# writing-changelogs: run history


[eval-magic] content truncated from 6593 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/run.json tool 3 result
 Breaking heading at the top of the entry and tells the user their saved plan will be reset or must be re-entered. FAIL otherwise."
        }
      ]
    }
  ]
}
4. Write
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g8-with_skill-run-1/skills/writing-changelogs/evals/RUN-PLAN.md","content":"# writing-changelog
[eval-magic] content truncated from 8443 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-plan-measured-run/with_skill/run-1/run.json tool 4 args
on\" for the draft?\n2. For opus and gpt-5: run the baseline too (doubles their cost) or report as draft-only?\n3. Confirm the spend and session counts above.\n"}
  result: File created successfully at: /home/user/em-work/evaluating-skills/iteration-3/env-g8-with_skill-run-1/skills/writing-changelogs/evals/RUN-PLAN.md (file state is current in your context — no need to Read it back)
```
