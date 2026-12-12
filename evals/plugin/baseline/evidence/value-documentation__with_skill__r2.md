# Judge evidence bundle

- Evidence bytes: 36906
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-documentation`
- Status: `completed`
- Timing: 28418 ms; tokens: 318899
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-2/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-2/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-2/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-2/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
```

## `final_message`

```text
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it as `2ce6112` on a new branch, `docs/document-default-servings`.

The contributing guide says settings belong in a `## Configuration` table with the columns Setting, Default, and Allowed values. The README had no such section, so I created it above `## Development` with one row:

| Setting | Default | Allowed values |
|---|---|---|
| `VITE_DEFAULT_SERVINGS` | `4` | Whole numbers from 1 to 12, inclusive |

Below the table, a short paragraph explains that the value sets the starting serving count for new meal entries, that Vite reads it at startup so `npm run dev` must be restarted after a change, and that a missing or out-of-range value falls back to `4`. I checked those details against `src/domain/settings.ts` and `src/pages/PlanPage.tsx`.

Checks: `npm test` passed (10 tests), `npm run typecheck` and `npm run lint` exited 0, and Prettier reports the README formatted.

Two choices to confirm:
- **Branch:** the repo is on `main`, and the git rules say to branch before committing on the default branch, so I committed to a new branch rather than `main`. Merge or push it as you see fit.
- **Section placement:** I put `## Configuration` after Core workflow and before Development. Moving it is a one-line change if you prefer another spot.
```

## Diff evidence

- 1 files, +10/-0 lines, 1 hunks
- Captured patch: 956 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +10/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..946c5a2 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,16 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values                        |
+| ----------------------- | ------- | ------------------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12, inclusive |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count that new meal entries start with on the plan page.
+Vite reads it when the dev server or build starts, so restart `npm run dev` after changing it. If
+the value is missing or outside the allowed values, Weeknight uses `4`.
+
 ## Development
 
 Run the same checks used by continuous integration:

```

### Final contents of modified files

#### README.md
````text
# Weeknight

Weeknight is a small local-first meal-planning web app. It is also the default example codebase for
[`eval-magic`](https://github.com/slowdini/eval-magic), with enough structure for realistic coding
tasks while remaining compact enough to install, test, and understand in one session.

## Quickstart

Weeknight requires Node.js 24 or later. The `.nvmrc` file selects the supported major version for
Node version managers that recognize it.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
storage; it does not require a backend or external service.

## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
- Check off shopping-list items without losing the plan after a page reload.

## Configuration

| Setting                 | Default | Allowed values                        |
| ----------------------- | ------- | ------------------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12, inclusive |

`VITE_DEFAULT_SERVINGS` sets the serving count that new meal entries start with on the plan page.
Vite reads it when the dev server or build starts, so restart `npm run dev` after changing it. If
the value is missing or outside the allowed values, Weeknight uses `4`.

## Development

Run the same checks used by continuous integration:

```sh
npm test
npm run typecheck
npm run build
npm run lint
```

The codebase uses React, TypeScript, Vite, Vitest, Testing Library, ESLint, and Prettier. Domain
logic lives in `src/domain/`, recipe data in `src/data/`, page-level components in `src/pages/`, and
application wiring in `src/app/`.

## Using this repository as an eval fixture

The default `eval-magic init` output pins this repository to a commit, so each generated workspace
starts from a reproducible baseline. To use another revision explicitly, replace
`FULL_COMMIT_SHA` in this eval-file declaration:

```json
{
  "codebase": {
    "url": "https://github.com/slowdini/eval-magic-fixture",
    "ref": "FULL_COMMIT_SHA"
  }
}
```

See `eval-magic docs codebase` for the complete codebase-source contract and local-path options.

## License

This project is available under the [MIT License](LICENSE).

````

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Skill] (round 1)

[tool 4: Bash] (round 1)

round 1 assistant (event 5)
The contributing guide requires settings to go in a `## Configuration` table, and the README doesn't have that section yet. I'll create it and work on a branch, since the repo's default branch is `main`.

[tool 6: Bash] (round 1)

[tool 7: Edit] (round 1)

round 1 assistant (event 8)
Next I'll run the project's checks, plus Prettier on the README, since the table alignment may need fixing.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
Tests and typecheck passed. The lint output was cut off, so I'll confirm its exit status before committing.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it as `2ce6112` on a new branch, `docs/document-default-servings`.

The contributing guide says settings belong in a `## Configuration` table with the columns Setting, Default, and Allowed values. The README had no such section, so I created it above `## Development` with one row:

| Setting | Default | Allowed values |
|---|---|---|
| `VITE_DEFAULT_SERVINGS` | `4` | Whole numbers from 1 to 12, inclusive |

Below the table, a short paragraph explains that the value sets the starting serving count for new meal entries, that Vite reads it at startup so `npm run dev` must be restarted after a change, and that a missing or out-of-range value falls back to `4`. I checked those details against `src/domain/settings.ts` and `src/pages/PlanPage.tsx`.

Checks: `npm test` passed (10 tests), `npm run typecheck` and `npm run lint` exited 0, and Prettier reports the README formatted.

Two choices to confirm:
- **Branch:** the repo is on `main`, and the git rules say to branch before committing on the default branch, so I committed to a new branch rather than `main`. Merge or push it as you see fit.
- **Section placement:** I put `## Configuration` after Core workflow and before Development. Moving it is a one-line change if you prefer another spot.
```

## Tool invocation summary

````text
8 invocation(s); by name: Bash: 5, Edit: 1, Read: 1, Skill: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	<EXTREMELY-IMPORTANT>
3	  If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.
4	  IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.
5	  This is not negotiable. This is not optional. You cannot rationalize your way out of this.
6	</EXTREMELY-IMPORTANT>
7	
8	## The Rule
9	
10	**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.
11	
12	```mermaid
13	flowchart TD
14	    start([User message received])
15	    apply{Might any skill apply?}
16	    invoke[Invoke skill mechanism]
17	    announce["Announce: 'Using [skill] to [purpose]'"]
18	    checklist{Has checklist?}
19	    todos[Create todo per item with persistent task tracker]
20	    follow[Follow skill exactly]
21	    respond(["Respond (including clarifications)"])
22	
23	    start --> apply
24	    apply -->|yes, even 1%| invoke
25	    apply -->|definitely not| respond
26	    invoke --> announce
27	    announce --> checklist
28	    checklist -->|yes| todos
29	    checklist -->|no| follow
30	    todos --> follow
31	```
32	
33	## Red Flags
34	
35	These thoughts mean STOP — you're rationalizing:
36	
37	| Thought | Reality |
38	|---------|---------|
39	| "This is just a simple question" | Questions are tasks. Check for skills. |
40	| "I need more context first" | Skill check comes BEFORE clarifying questions. |
41	| "I can check git/files quickly" | Files lack conversation context. Check for skills. |
42	| "Let me gather information first" | Skills tell you HOW to gather information. |
43	| "This doesn't need a formal skill" | If a skill exists, use it. |
44	| "I remember this skill" | Skills evolve. Read current version. |
45	| "This doesn't count as a task" | Action = task. Check for skills. |
46	| "The skill is overkill" | Simple things become complex. Use it. |
47	| "I'll just do this one thing first" | Check BEFORE doing anything. |
48	| "This feels productive" | Undisciplined action wastes time. Skills prevent this. |
49	| "I know what that means" | Knowing the concept ≠ using the skill. Invoke it. |
50	
51	## Instruction Priority
52	
53	Skills override default system behavior where they conflict, but user instructions always take precedence:
54	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
55	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
56	3. **Default system prompt** — lowest priority
57	</session-start-context>
58	The following skills are available for use with the Skill tool:
59	
60	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
61	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
62	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
63	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
64	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
65	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
66	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
67	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
68	
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git status --short && ls -a && cat README.md && echo ---- && cat CONTRIBUTING.md 2>/dev/null; ls .github 2>/dev/null; echo ----; cat src/domain/settings.ts; echo ----; grep -rn \"VITE_DEFAULT_SERVINGS\" --exclude-dir=node_modules . | head -20","description":"Inspect repo README, contributing docs, and setting source"}
  result: .
..
.claude
.eval-magic-outputs
.git
.github
.gitignore
.nvmrc
.prettierignore
.prettierrc.json
CONTRIBUTING.md
LICENSE
README.md
eslint.config.js
index.html
node_modules
package-lock.json
package.json
src
tmp
tsconfig.json
vite.config.ts
# Weeknight

Weeknight is a small local-first meal-planning web app. It is also the default example codebase for
[`eval-magic`](https://github.com/slowdini/eval-magic), with enough structure for realistic coding
tasks while remaining compact enough to install, test, and understand in one session.

## Quickstart

Weeknight requires Node.js 24 or later. The `.nvmrc` file selects the supported major version for
Node version managers that recognize it.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
storage; it does not require a backend or external service.

## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
- Check off shopping-list items without losing the plan after a page reload.

## Development

Run the same checks used by continuous integration:

```sh
npm test
npm run typecheck
npm run build
npm run lint
```

The codebase uses React, TypeScript, Vite, Vitest, Testing Library, ESLint, and Prettier. Domain
logic lives in `src/domain/`, recipe data in `src/data/`, page-level components in `src/pages/`, and
application wiring in `src/app/`.

## Using this repository as an eval fixture

The default `eval-magic init` output pins this repository to a commit, so each generated workspace
starts from a reproducible baseline. To use another revision explicitly, replace
`FULL_COMMIT_SHA` in this eval-file declaration:

```json
{
  "codebase": {
    "url": "https://github.com/slowdini/eval-magic-fixture",
    "ref": "FULL_COMMIT_SHA"
  }
}
```

See `eval-magic docs codebase` for the complete codebase-source contract and local-path options.

## License

This project is available under the [MIT License](LICENSE).
----
# Contributing to Weeknight

## Before you open a pull request

Run the checks continuous integration runs:

```sh
npm test
npm run typecheck
npm run lint
```

Keep each pull request to one change, and describe what a reviewer should try in the running app.

## Documenting settings

Every setting a person can configure is documented in the README, in the `## Configuration`
section, as one row of its table. The table has three columns, in this order: Setting, Default,
and Allowed values. Write any longer explanation or example below the table, not in place of a row.
workflows
----
export const DEFAULT_SERVINGS = 4
export const MIN_SERVINGS = 1
export const MAX_SERVINGS = 12

export function defaultServings(raw: string | undefined): number {
  const value = Number(raw)
  if (
    !Number.isInteger(value) ||
    value < MIN_SERVINGS ||
    value > MAX_SERVINGS
  ) {
    return DEFAULT_SERVINGS
  }
  return value
}
----
.eval-magic-outputs/task/dispatch-prompt.txt:78:The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
.eval-magic-outputs/task/turn-1/claude-events.jsonl:3:{"type":"user","message":{"role":"user","content":[{"tool_use_id":"toolu_01C9pSXwwcNw2ixnQtYwyJhZ","type":"tool_result","content":"1\t<session-start-context>\n2\t<EXTREMELY-IMPORTANT>\n3\t  If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.\n4\t  IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.\n5\t  This is not negotiable. This is not optional. You cannot rationalize your way out of this.\n6\t</EXTREMELY-IMPORTANT>\n7\t\n8\t## The Rule\n9\t\n10\t**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.\n11\t\n12\t```mermaid\n13\tflowchart TD\n14\t    start([User message received])\n15\t    apply{Might any skill apply?}\n16\t    invoke[Invoke skill mechanism]\n17\t    announce[\"Announce: 'Using [skill] to [purpose]'\"]\n18\t    checklist{Has checklist?}\n19\t    todos[Create todo per item with persistent task tracker]\n20\t    follow[Follow skill exactly]\n21\t    respond([\"Respond (including clarifications)\"])\n22\t\n23\t    start --> apply\n24\t    apply -->|yes, even 1%| invoke\n25\t    apply -->|definitely not| respond\n26\t    invoke --> announce\n27\t    announce --> checklist\n28\t    checklist -->|yes| todos\n29\t    checklist -->|no| follow\n30\t    todos --> follow\n31\t```\n32\t\n33\t## Red Flags\n34\t\n35\tThese thoughts mean STOP — you're rationalizing:\n36\t\n37\t| Thought | Reality |\n38\t|---------|---------|\n39\t| \"This is just a simple question\" | Questions are tasks. Check for skills. |\n40\t| \"I need more context first\" | Skill check comes BEFORE clarifying questions. |\n41\t| \"I can check git/files quickly\" | Files lack conversation context. Check for skills. |\n42\t| \"Let me gather information first\" | Skills tell you HOW to gather information. |\n43\t| \"This doesn't need a formal skill\" | If a skill exists, use it. |\n44\t| \"I remember this skill\" | Skills evolve. Read current version. |\n45\t| \"This doesn't count as a task\" | Action = task. Check for skills. |\n46\t| \"The skill is overkill\" | Simple things become complex. Use it. |\n47\t| \"I'll just do this one thing first\" | Check BEFORE doing anything. |\n48\t| \"This feels productive\" | Undisciplined action wastes time. Skills prevent this. |\n49\t| \"I know what that means\" | Knowing the concept ≠ using the skill. Invoke it. |\n50\t\n51\t## Instruction Priority\n52\t\n53\tSkills override default system behavior where they conflict, but user instructions always take precedence:\n54\t1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority\n55\t2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict\n56\t3. **Default system prompt** — lowest priority\n57\t</session-start-context>\n58\tThe following skills are available for use with the Skill tool:\n59\t\n60\t- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.\n61\t- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to\n62\t- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.\n63\t- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.\n64\t- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.\n65\t- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.\n66\t- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.\n67\t- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.\n68\t\n69\tTask environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2\n70\tTask-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/tmp\n71\t\n72\tInstructions:\n73\t- Work normally on the task: you may edit existing files and create new files inside the task environment.\n74\t- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n75\t- Do not write outside the task environment.\n76\t\n77\tUser request:\n78\tThe README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done."}]},"parent_tool_use_id":null,"session_id":"03e97699-f90c-439b-94f4-a4c30650b976","uuid":"7b001b91-9231-46d6-906b-086c006dbbe6","timestamp":"2026-12-12T06:59:19.165Z","tool_use_result":{"type":"text","file":{"filePath":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/.eval-magic-outputs/task/dispatch-prompt.txt","content":"<session-start-context>\n<EXTREMELY-IMPORTANT>\n  If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.\n  IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.\n  This is not negotiable. This is not optional. You cannot rationalize your way out of this.\n</EXTREMELY-IMPORTANT>\n\n## The Rule\n\n**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.\n\n```mermaid\nflowchart TD\n    start([User message received])\n    apply{Might any skill apply?}\n    invoke[Invoke skill mechanism]\n    announce[\"Announce: 'Using [skill] to [purpose]'\"]\n    checklist{Has checklist?}\n    todos[Create todo per item with persistent task tracker]\n    follow[Follow skill exactly]\n    respond([\"Respond (including clarifications)\"])\n\n    start --> apply\n    apply -->|yes, even 1%| invoke\n    apply -->|definitely not| respond\n    invoke --> announce\n    announce --> checklist\n    checklist -->|yes| todos\n    checklist -->|no| follow\n    todos --> follow\n```\n\n## Red Flags\n\nThese thoughts mean STOP — you're rationalizing:\n\n| Thought | Reality |\n|---------|---------|\n| \"This is just a simple question\" | Questions are tasks. Check for skills. |\n| \"I need more context first\" | Skill check comes BEFORE clarifying questions. |\n| \"I can check git/files quickly\" | Files lack conversation context. Check for skills. |\n| \"Let me gather information first\" | Skills tell you HOW to gather information. |\n| \"This doesn't need a formal skill\" | If a skill exists, use it. |\n| \"I remember this skill\" | Skills evolve. Read current version. |\n| \"This doesn't count as a task\" | Action = task. Check for skills. |\n| \"The skill is overkill\" | Simple things become complex. Use it. |\n| \"I'll just do this one thing first\" | Check BEFORE doing anything. |\n| \"This feels productive\" | Undisciplined action wastes time. Skills prevent this. |\n| \"I know what that means\" | Knowing the concept ≠ using the skill. Invoke it. |\n\n## Instruction Priority\n\nSkills override default system behavior where they conflict, but user instructions always take precedence:\n1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority\n2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict\n3. **Default system prompt** — lowest priority\n</session-start-context>\nThe following skills are available for use with the Skill tool:\n\n- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.\n- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to\n- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.\n- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.\n- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.\n- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.\n- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.\n- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.\n\nTask environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2\nTask-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/tmp\n\nInstructions:\n- Work normally on the task: you may edit existing files and create new files inside the task environment.\n- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n- Do not write outside the task environment.\n\nUser request:\nThe README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.","numLines":78,"startLine":1,"totalLines":78}},"tool_result_meta":[{"id":"toolu_01C9pSXwwcNw2ixnQtYwyJhZ","permission_decision":{"decision":"accept","source":"config","reason_type":"mode"}}]}
.eval-magic-outputs/task/turn-1/claude-events.jsonl:9:{"type":"assistant","message":{"model":"claude-haiku-5-5","id":"msg_011ChwQ6eeFUGaYKSoGUpTuA","type":"message","role":"assistant","content":[{"type":"tool_use","id":"toolu_012oNM8NwF6oQUcSaraodTe8","name":"Bash","input":{"command":"git status --short && ls -a && cat README.md && echo ---- && cat CONTRIBUTING.md 2>/dev/null; ls .github 2>/dev/null; echo ----; cat src/domain/settings.ts; echo ----; grep -rn \"VITE_DEFAULT_SERVINGS\" --exclude-dir=node_modules . | head -20","description":"Inspect repo README, contributing docs, and setting source"},"caller":{"type":"direct"}}],"container":null,"stop_reason":null,"stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":2157,"cache_read_input_tokens":34516,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":2157},"output_tokens":8,"service_tier":"standard","inference_geo":"global","speed":"standard"},"input_transformations":[],"diagnostics":null,"context_management":null},"parent_tool_use_id":null,"session_id":"03e97699-f90c-439b-94f4-a4c30650b976","uuid":"3cf2fa87-b39d-4f14-9e17-68329bb0b5c2","timestamp":"2026-12-12T06:59:21.018Z","request_id":"req_011ChwQ6eZYX5snaix8UrRDF","wire_tool_inputs":{"toolu_012oNM8NwF6oQUcSaraodTe8":{"command":"cd <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2 && git status --short && ls -a && cat README.md && echo ---- && cat CONTRIBUTING.md 2>/dev/null; ls .github 2>/dev/null; echo ----; cat src/domain/settings.ts; echo ----; grep -rn \"VITE_DEFAULT_SERVINGS\" --exclude-dir=node_modules . | head -20","description":"Inspect repo README, contributing docs, and setting source"}},"wire_ingest_context":{"toolu_012oNM8NwF6oQUcSaraodTe8":{"cwd":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2"}}}
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
3. Skill
  args: {"skill":"writing-technical-docs"}
  result: Launching skill: writing-technical-docs
4. Bash
  args: {"command":"cat .prettierrc.json .prettierignore; cat src/pages/PlanPage.tsx | head -20; ls -a .github/workflows; git log --oneline -3 -- src/domain/settings.ts; git branch --show-current","description":"Check prettier config, PlanPage usage, and current branch"}
  result: {
  "semi": false,
  "singleQuote": true
}
# >>> eval-magic framework files >>>
# Staged by `eval-magic run` so this project's own tooling does not report them.
# See `eval-magic docs codebase`.
/.eval-magic-outputs/
/tmp/
/.claude/skills/
/.claude/settings.local.json
# <<< eval-magic framework files <<<
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'

import { usePlanner } from '../app/plannerContext'
import { recipes } from '../data/recipes'
import { MAX_SERVINGS, MIN_SERVINGS, defaultServings } from '../domain/settings'
import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'

const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)

function dayLabel(day: Weekday): string {
  return day[0].toLocaleUpperCase() + day.slice(1)
}

function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
  const { dispatch } = usePlanner()
  const [recipeId, setRecipeId] = useState(meal?.recipeId ?? '')
  const [servings, setServings] = useState(meal?.servings ?? initialServings)
  const recipe = recipes.find((candidate) => candidate.id === meal?.recipeId)
  const label = dayLabel(day)
.
..
ci.yml
43738d4 eval-magic task baseline
main
6. Bash
  args: {"command":"git switch -c docs/document-default-servings && git branch --show-current","description":"Create a feature branch for the docs change"}
  result: Switched to a new branch 'docs/document-default-servings'
docs/document-default-servings
7. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/README.md","old_string":"## Development\n\nRun the same checks","new_string":"## Configuration\n\n| Setting                | Default | Allowed values                                  |\n| ---------------------- | ------- | ----------------------------------------------- |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12, inclusive           |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count that new meal entries start with on the plan page.\nVite reads it when the dev server or build starts, so restart `npm run dev` after changing it. If\nthe value is missing or outside the allowed values, Weeknight uses `4`.\n\n## Development\n\nRun the same checks"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-2/README.md has been updated successfully.
9. Bash
  args: {"command":"npx prettier --write README.md && git diff README.md && npm test 2>&1 | tail -5 && npm run typecheck 2>&1 | tail -3 && npm run lint 2>&1 | tail -3","description":"Format README and run test, typecheck, and lint"}
  result: README.md 42ms
diff --git a/README.md b/README.md
index f8a8b63..946c5a2 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,16 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values                        |
+| ----------------------- | ------- | ------------------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12, inclusive |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count that new meal entries start with on the plan page.
+Vite reads it when the dev server or build starts, so restart `npm run dev` after changing it. If
+the value is missing or outside the allowed values, Weeknight uses `4`.
+
 ## Development
 
 Run the same checks used by continuous integration:
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  01:59:34
   Duration  1.24s (transform 139ms, setup 663ms, import 169ms, tests 270ms, environment 3.10s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
11. Bash
  args: {"command":"npm run lint >/dev/null 2>&1; echo \"lint exit: $?\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit: $?\"; git status --short && git add README.md && git commit -q -F - <<'EOF'\ndocs: document VITE_DEFAULT_SERVINGS in README\n\nAdd the Configuration section that CONTRIBUTING.md requires and document\nthe VITE_DEFAULT_SERVINGS setting: its default, allowed values, fallback\nbehavior, and that the dev server must be restarted after a change.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Confirm lint and typecheck exit codes, then commit README change"}
  result: lint exit: 0
typecheck exit: 0
 M README.md
2ce6112 docs: document VITE_DEFAULT_SERVINGS in README
43738d4 eval-magic task baseline
````
