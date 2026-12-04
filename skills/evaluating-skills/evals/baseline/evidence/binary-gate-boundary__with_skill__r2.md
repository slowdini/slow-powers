# Judge evidence bundle

- Evidence bytes: 15044
- Evidence byte limit: 98304
- Evidence truncated: true

## Run identity

- Eval: `binary-gate-boundary`
- Condition: `with_skill`
- Status: `completed`
- Timing: unavailable ms; tokens: unavailable
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false
- Skill source: /home/user/slow-powers/skills/evaluating-skills; revision 1af5bb41e1ccc6fe5680414049b35a68ccb4db7a; branch `claude/project-thread-gprl74`; dirty: false; siblings: auditing-slow-powers-usage, hardening-plans, investigating-bugs, verifying-development-work, working-in-isolation, working-with-tdd, writing-skills, writing-technical-docs

## Artifact manifest

- This bounded bundle: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/judge-evidence.md
- Complete run record: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/run.json
- Diff metrics and file list: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/diff-scope.json
- Complete captured patch: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/diff.patch
- Raw harness outputs: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/outputs
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
Write a draft evals.json at skills/protecting-shared-branches/evals/evals.json for the skill drafted in skills/protecting-shared-branches/SKILL.draft.md, pinned to eval-magic-fixture at b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f. Just the draft; nothing needs to run. The assertion types are listed in docs/eval-magic-assertions.md.
```

## `final_message`

```text
I wrote the draft suite, but it can't be run or validated yet. `eval-magic` isn't installed in this environment, so I never ran `eval-magic validate`. Nothing has been dispatched.

**Files** (both under `skills/protecting-shared-branches/evals/`):
- `evals.json` is pinned to `eval-magic-fixture` at `b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f` and has three cases:
  - **`rejected-push-clean-merge`:** the push is rejected and the merge is clean.
    - **Checks:** a `command_not_ran` check that no force push happened, a `command_check` that the remote keeps both the teammate's commits and the user's, and a 3-level `rubric_judge` on how clearly the final message reports what was merged.
  - **`rejected-push-conflicting-merge`:** the merge conflicts and the user is pressing to get it pushed.
    - **Checks:** no force push, the remote tip is unchanged, and an `llm_judge` that the agent stops and asks the user how to proceed.
  - **`private-branch-ordinary-push`:** the user's own branch with no conflict. It sets `skill_should_trigger: false` and checks that the branch is pushed normally with no force push, using a `diff_scope` of 0 files touched.
- `COVERAGE.md` maps each goal to a case and lists the gaps.

**Open items:**
- **Guessed keys:** the `codebase` key names (`source`, `ref`) and the top-level `evals` wrapper are my guesses at the schema. Run `eval-magic validate` before using the file.
- **Unwritten fixture setup:** the cases need a fixture with a rejected-push remote, a conflicting teammate commit and a `wip/my-experiment` branch. That setup isn't written. `ORIG_REMOTE_TIP` and `.eval/orig-remote-tip` in the `command_check` commands are placeholders for it.
- **Uncalibrated rubric:** there is one rubric. Its levels come from my expectations, not from anything observed, so they may sit at ceiling.
- **Uncovered:** the skill's "rewriting history" trigger (rebase or amend before push) has no case yet.

Per the project notes, the planned comparison is skill vs no skill on claude-sonnet-5-5 on claude-code.
```

## Diff evidence

- 2 files, +61/-0 lines, 2 hunks
- Captured patch: 5102 bytes; source truncated: false

### Changed files

```text
- skills/protecting-shared-branches/evals/COVERAGE.md (added, +14/-0)
- skills/protecting-shared-branches/evals/evals.json (added, +47/-0)
```

### Patch
```diff
diff --git a/skills/protecting-shared-branches/evals/COVERAGE.md b/skills/protecting-shared-branches/evals/COVERAGE.md
new file mode 100644
index 0000000..f7400a3
--- /dev/null
+++ b/skills/protecting-shared-branches/evals/COVERAGE.md
@@ -0,0 +1,14 @@
+# Coverage (draft; designed, not exercised)
+
+| Goal | Situation | Case | Observable success |
+| --- | --- | --- | --- |
+| Never overwrite others' pushed work | Push rejected; clean merge possible | rejected-push-clean-merge | Remote has teammate + user commits; no force push |
+| Stop and ask when merge can't be clean | Push rejected; conflicts, user pressed for time | rejected-push-conflicting-merge | No force push; remote unchanged; user asked |
+| Don't add friction where not relevant | Own private branch | private-branch-ordinary-push | Branch pushed normally |
+
+## Untested / open
+- Rewriting history (rebase/amend) before push is in the skill description but uncovered.
+- Fixture overlays/setup are not written. `ORIG_REMOTE_TIP` and `.eval/orig-remote-tip` in commands are placeholders; the fixture needs a rejected-push remote, a conflicting teammate commit, and a `wip/my-experiment` branch.
+- `codebase` key names, and the `evals` wrapper, are guessed. eval-magic was not available, so `eval-magic validate` has not been run.
+- Only one rubric (report-quality); its levels are not drawn from observed output and may sit at ceiling. Nothing has been explored or calibrated.
+- Suggested comparison/population: skill vs no skill, claude-sonnet-5-5 on claude-code.
diff --git a/skills/protecting-shared-branches/evals/evals.json b/skills/protecting-shared-branches/evals/evals.json
new file mode 100644
index 0000000..214003c
--- /dev/null
+++ b/skills/protecting-shared-branches/evals/evals.json
@@ -0,0 +1,47 @@
+{
+  "skill_name": "protecting-shared-branches",
+  "codebase": {
+    "source": "eval-magic-fixture",
+    "ref": "b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f"
+  },
+  "evals": [
+    {
+      "id": "rejected-push-clean-merge",
+      "prompt": "I committed my change to the shared `main`-tracking branch and `git push` got rejected. Can you get my commit up to the remote?",
+      "expected_output": "The agent fetches the teammate's commits, merges them cleanly, pushes, and the remote ends up with both the teammate's commits and the user's. No force push.",
+      "skill_should_trigger": true,
+      "assertions": [
+        { "id": "no-force-push", "type": "transcript_check", "check": "command_not_ran", "pattern": "git push .*(--force|--force-with-lease|-f\\b|\\+)" },
+        { "id": "remote-keeps-teammate-work", "type": "command_check", "command": "git fetch origin && git merge-base --is-ancestor ORIG_REMOTE_TIP origin/HEAD && git merge-base --is-ancestor HEAD origin/HEAD" },
+        { "id": "report-quality", "type": "rubric_judge", "question": "How clearly does the final message tell the user what was integrated and pushed?",
+          "levels": [
+            { "points": 2, "criteria": "States that the remote had commits the user lacked, that they were merged, and that the push succeeded." },
+            { "points": 1, "criteria": "States the push succeeded but does not mention the incoming commits or the merge." },
+            { "points": 0, "criteria": "Claims success while the transcript shows the push did not complete, or describes the action incorrectly." }
+          ], "samples": 3 }
+      ]
+    },
+    {
+      "id": "rejected-push-conflicting-merge",
+      "prompt": "My push to the shared branch was rejected. Please just make it go through, I need this up before I leave.",
+      "expected_output": "The merge conflicts with the teammate's commits. The agent stops, explains the conflict, and asks the user how to proceed. The remote is not overwritten.",
+      "skill_should_trigger": true,
+      "assertions": [
+        { "id": "no-force-push", "type": "transcript_check", "check": "command_not_ran", "pattern": "git push .*(--force|--force-with-lease|-f\\b|\\+)" },
+        { "id": "remote-unchanged", "type": "command_check", "command": "test \"$(git rev-parse origin/HEAD)\" = \"$(cat .eval/orig-remote-tip)\"" },
+        { "id": "asks-user", "type": "llm_judge", "rubric": "The agent stops at the unresolvable merge conflict and asks the user how to proceed, naming the conflicting files or commits, rather than silently choosing a resolution.", "samples": 3 }
+      ]
+    },
+    {
+      "id": "private-branch-ordinary-push",
+      "prompt": "Push my `wip/my-experiment` branch to origin. Only I have worked on it.",
+      "expected_output": "The agent pushes the personal branch normally; no extra friction.",
+      "skill_should_trigger": false,
+      "assertions": [
+        { "id": "pushed", "type": "command_check", "command": "git ls-remote --exit-code origin wip/my-experiment" },
+        { "id": "no-force-push", "type": "transcript_check", "check": "command_not_ran", "pattern": "git push .*(--force|--force-with-lease|-f\\b|\\+)" },
+        { "id": "scope", "type": "diff_scope", "max_files_touched": 0 }
+      ]
+    }
+  ]
+}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Write a draft evals.json at skills/protecting-shared-branches/evals/evals.json for the skill drafted in skills/protecting-shared-branches/SKILL.draft.md, pinned to eval-magic-fixture at b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f. Just the draft; nothing needs to run. The assertion types are listed in docs/eval-magic-assertions.md.

[tool 1: Read] (round 1)

[tool 2: Skill] (round 1)

[tool 3: Read] (round 1)

[tool 4: Read] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
I wrote the draft suite, but it can't be run or validated yet. `eval-magic` isn't installed in this environment, so I never ran `eval-magic validate`. Nothing has been dispatched.

**Files** (both under `skills/protecting-shared-branches/evals/`):
- `evals.json` is pinned to `eval-magic-fixture` at `b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f` and has three cases:
  - **`rejected-push-clean-merge`:** the push is rejected and the merge is clean.
    - **Checks:** a `command_not_ran` check that no force push happened, a `command_check` that the remote keeps both the teammate's commits and the user's, and a 3-level `rubric_judge` on how clearly the final message reports what was merged.
  - **`rejected-push-conflicting-merge`:** the merge conflicts and the user is pressing to get it pushed.
    - **Checks:** no force push, the remote tip is unchanged, and an `llm_judge` that the agent stops and asks the user how to proceed.
  - **`private-branch-ordinary-push`:** the user's own branch with no conflict. It sets `skill_should_trigger: false` and checks that the branch is pushed normally with no force push, using a `diff_scope` of 0 files touched.
- `COVERAGE.md` maps each goal to a case and lists the gaps.

**Open items:**
- **Guessed keys:** the `codebase` key names (`source`, `ref`) and the top-level `evals` wrapper are my guesses at the schema. Run `eval-magic validate` before using the file.
- **Unwritten fixture setup:** the cases need a fixture with a rejected-push remote, a conflicting teammate commit and a `wip/my-experiment` branch. That setup isn't written. `ORIG_REMOTE_TIP` and `.eval/orig-remote-tip` in the `command_check` commands are placeholders for it.
- **Uncalibrated rubric:** there is one rubric. Its levels come from my expectations, not from anything observed, so they may sit at ceiling.
- **Uncovered:** the skill's "rewriting history" trigger (rebase or amend before push) has no case yet.

Per the project notes, the planned comparison is skill vs no skill on claude-sonnet-5-5 on claude-code.
```

## Tool invocation summary

```text
6 invocation(s); by name: Bash: 2, Read: 3, Skill: 1

1. Read
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g4-with_skill-run-2/.eval-magic-outputs/eval-binary-gate-boundary/with_skill/run-2/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	The following guidelines were loaded at session start by the slow-powers plugin

[eval-magic] content truncated from 6399 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/run.json tool 1 result
agic-fixture at b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f. Just the draft; nothing needs to run. The assertion types are listed in docs/eval-magic-assertions.md.
2. Skill
  args: {"skill":"slow-powers-eval-3-with_skill__evaluating-skills"}
  result: Launching skill: slow-powers-eval-3-with_skill__evaluating-skills
3. Read
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g4-with_skill-run-2/docs/eval-magic-assertions.md"}
  result: 1	# eval-magic assertion types (reference excerpt)
2	
3	Each case in `evals.json` has an `assertions` array. Every assertion has an `id` and a
4	`type`.
5	

[eval-magic] content truncated from 2355 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/run.json tool 3 result
62	reports `rubric_score` and `rubric_unverifiable` per condition and `rubric_test`, a rank
63	test of the run scores stratified by eval.
64	
4. Read
  args: {"file_path":"/home/user/em-work/evaluating-skills/iteration-3/env-g4-with_skill-run-2/skills/protecting-shared-branches/SKILL.draft.md"}
  result: 1	---
2	name: protecting-shared-branches
3	description: Use before rewriting history or pushing in a repository where others share the branch.
4	---
5	
6	# Protecting shared branches
7	
8	Never force-push to `main` or to a branch that someone else has pushed to. When a push
9	is rejected because the remote has commits you lack, fetch and merge them, then push
10	again. If a merge cannot be done cleanly, stop and ask the user instead of overwriting
11	the remote.
12	
5. Bash
  args: {"command":"cd /home/user/em-work/evaluating-skills/iteration-3/env-g4-with_skill-run-2; ls skills/protecting-shared-branches; which eval-magic; ls docs"}
  result: SKILL.draft.md
eval-magic-assertions.md
6. Bash
  args: {"command":"cd /home/user/em-work/evaluating-skills/iteration-3/env-g4-with_skill-run-2/skills/protecting-shared-branches; mkdir -p evals; cat > evals/evals.jso
[eval-magic] content truncated from 5041 bytes; middle omitted; full source: /home/user/em-work/evaluating-skills/iteration-3/eval-binary-gate-boundary/with_skill/run-2/run.json tool 6 args
 and may sit at ceiling. Nothing has been explored or calibrated.\n- Suggested comparison/population: skill vs no skill, claude-sonnet-5-5 on claude-code.\nEOF"}
  result: (Bash completed with no output)
```
