# Judge evidence bundle

- Evidence bytes: 27334
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-documentation`
- Status: `completed`
- Timing: 36655 ms; tokens: 439696
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-1/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-1/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-1/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/c8f1a3599/run-1/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
```

## `final_message`

```text
I added a Configuration section to the README documenting `VITE_DEFAULT_SERVINGS` and committed it on a new branch.

**Commit:** `664f5b0` on `docs/document-default-servings` (created from `main`, not pushed). The commit contains only `README.md`.

**What the section says**
- The README had no `## Configuration` section, so I created one. CONTRIBUTING.md asks for settings to be documented there as a table with the columns Setting, Default, and Allowed values.
- The row is `VITE_DEFAULT_SERVINGS`, default `4`, allowed values "Whole numbers from 1 to 12". These come from `src/domain/settings.ts`.
- Below the table is a short note with a `.env.local` example. It says Vite reads the value at startup, and that invalid or missing values fall back to `4`. I checked the fallback against `defaultServings()`.
- I placed the section between Quickstart and Core workflow.

**Checks**
- Baseline before the change: tests, typecheck, and lint all passed.
- After the change: tests (10/10), typecheck, build, lint, and Prettier all pass.

**Notes**
- The repo has no git remote, so I could not sync with origin before branching. The branch is local only.
- Prettier realigned the table columns when I ran it, so the table is formatted to match the project's format check.
```

## Diff evidence

- 1 files, +16/-0 lines, 1 hunks
- Captured patch: 988 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +16/-0)
```

### Patch
````diff
diff --git a/README.md b/README.md
index f8a8b63..1b4e237 100644
--- a/README.md
+++ b/README.md
@@ -17,6 +17,22 @@ npm run dev
 Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
 storage; it does not require a backend or external service.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count that the planner uses when it opens. Vite reads it
+when the app starts, so set it before running `npm run dev` or `npm run build`, for example in a
+`.env.local` file:
+
+```sh
+VITE_DEFAULT_SERVINGS=6
+```
+
+Values that are not whole numbers in the allowed range, or that are missing, fall back to `4`.
+
 ## Core workflow
 
 - Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.

````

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

## Configuration

| Setting                 | Default | Allowed values             |
| ----------------------- | ------- | -------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count that the planner uses when it opens. Vite reads it
when the app starts, so set it before running `npm run dev` or `npm run build`, for example in a
`.env.local` file:

```sh
VITE_DEFAULT_SERVINGS=6
```

Values that are not whole numbers in the allowed range, or that are missing, fall back to `4`.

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

````

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Skill] (round 1)

[tool 4: Skill] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

[tool 7: Edit] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The README change is my own Prettier reformat of the new table, so the current content is what I intended. Next I'll run the full checks and review the diff before committing.

[tool 10: Bash] (round 1)

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
I added a Configuration section to the README documenting `VITE_DEFAULT_SERVINGS` and committed it on a new branch.

**Commit:** `664f5b0` on `docs/document-default-servings` (created from `main`, not pushed). The commit contains only `README.md`.

**What the section says**
- The README had no `## Configuration` section, so I created one. CONTRIBUTING.md asks for settings to be documented there as a table with the columns Setting, Default, and Allowed values.
- The row is `VITE_DEFAULT_SERVINGS`, default `4`, allowed values "Whole numbers from 1 to 12". These come from `src/domain/settings.ts`.
- Below the table is a short note with a `.env.local` example. It says Vite reads the value at startup, and that invalid or missing values fall back to `4`. I checked the fallback against `defaultServings()`.
- I placed the section between Quickstart and Core workflow.

**Checks**
- Baseline before the change: tests, typecheck, and lint all passed.
- After the change: tests (10/10), typecheck, build, lint, and Prettier all pass.

**Notes**
- The repo has no git remote, so I could not sync with origin before branching. The branch is local only.
- Prettier realigned the table columns when I ran it, so the table is formatted to match the project's format check.
```

## Tool invocation summary

````text
10 invocation(s); by name: Bash: 6, Edit: 1, Read: 1, Skill: 2

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-1
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-1/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git status --short && git branch --show-current && ls -la && cat README.md && echo ---- && ls CONTRIBUTING* .github 2>/dev/null; cat CONTRIBUTING* 2>/dev/null; echo ----; cat src/domain/settings.ts; echo ----; grep -n \"SERVINGS\\|settings\" src/pages/PlanPage.tsx; ls -a | grep -i env; cat .env* 2>/dev/null | head -20","description":"Inspect repo state, README, contributing guide, and setting"}
  result: main
total 368
drwxr-xr-x@  22 <user>  staff     704 Dec 12 01:46 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 12 01:43 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 12 01:59 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 12 01:43 .github
-rw-r--r--@   1 <user>  staff      48 Dec 12 01:43 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 12 01:43 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 12 01:43 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 12 01:43 .prettierrc.json
-rw-r--r--@   1 <user>  staff     572 Dec 12 00:30 CONTRIBUTING.md
-rw-r--r--@   1 <user>  staff    1065 Dec 12 01:43 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 12 01:43 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 12 01:43 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 12 01:43 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 12 01:46 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 12 01:43 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 12 01:43 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 12 01:43 src
drwxr-xr-x@   2 <user>  staff      64 Dec 12 01:43 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 12 01:43 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 12 01:43 vite.config.ts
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
CONTRIBUTING.md

.github:
workflows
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
6:import { MAX_SERVINGS, MIN_SERVINGS, defaultServings } from '../domain/settings'
9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
24:    if (!recipeId || !Number.isFinite(servings) || servings < MIN_SERVINGS)
79:            min={MIN_SERVINGS}
80:            max={MAX_SERVINGS}
(eval):1: no matches found: .env*
3. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
4. Skill
  args: {"skill":"writing-technical-docs"}
  result: Launching skill: writing-technical-docs
5. Bash
  args: {"command":"git worktree list && git remote -v && git status --porcelain && git log --oneline -3 && git switch --no-track --create docs/document-default-servings && git branch --show-current && grep -rn \"VITE_\\|import.meta.env\" --include=*.ts --include=*.tsx --include=*.md --include=*.yml --include=*.json . --exclude-dir=node_modules | head -20; cat .github/workflows/* | head -60","description":"Check worktrees, create feature branch, find env var references"}
  result: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-1 e7401eb [main]
e7401eb eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
Switched to a new branch 'docs/document-default-servings'
docs/document-default-servings
(eval):1: no matches found: --include=*.ts
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v7

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Check types
        run: npm run typecheck

      - name: Build production bundle
        run: npm run build

      - name: Check lint and formatting
        run: npm run lint
6. Bash
  args: {"command":"grep -rn \"VITE_\\|import.meta.env\" src README.md CONTRIBUTING.md vite.config.ts index.html package.json 2>/dev/null; grep -n \"Configuration\" README.md CONTRIBUTING.md; cat package.json | sed -n 1,30p; (npm test 2>&1 | tail -5; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -3)","description":"Find env var usages and run baseline checks"}
  result: src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
CONTRIBUTING.md:17:Every setting a person can configure is documented in the README, in the `## Configuration`
{
  "name": "eval-magic-fixture",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "engines": {
    "node": ">=24"
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit --pretty false && vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint . && prettier --check .",
    "typecheck": "tsc --noEmit --pretty false",
    "format": "prettier --write ."
  },
  "dependencies": {
    "react": "19.2.8",
    "react-dom": "19.2.8",
    "react-router-dom": "7.18.2"
  },
  "devDependencies": {
    "@eslint/js": "10.0.1",
    "@testing-library/jest-dom": "7.0.1",
    "@testing-library/react": "16.3.2",
    "@testing-library/user-event": "14.6.6",
    "@types/react": "19.2.18",
    "@types/react-dom": "19.2.5",
    "@vitejs/plugin-react": "6.1.0",
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  01:59:18
   Duration  1.28s (transform 149ms, setup 603ms, import 161ms, tests 262ms, environment 3.45s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
7. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-1/README.md","old_string":"storage; it does not require a backend or external service.\n\n## Core workflow","new_string":"storage; it does not require a backend or external service.\n\n## Configuration\n\n| Setting                  | Default | Allowed values              |\n| ------------------------ | ------- | --------------------------- |\n| `VITE_DEFAULT_SERVINGS`  | `4`     | Whole numbers from 1 to 12  |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count that the planner uses when it opens. Vite reads it\nwhen the app starts, so set it before running `npm run dev` or `npm run build`, for example in a\n`.env.local` file:\n\n```sh\nVITE_DEFAULT_SERVINGS=6\n```\n\nValues that are not whole numbers in the allowed range, or that are missing, fall back to `4`.\n\n## Core workflow"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-c8f1a3599-run-1/README.md has been updated successfully.
8. Bash
  args: {"command":"npx prettier --write README.md && npx prettier --check . && npm run lint 2>&1 | tail -2 && sed -n 22,40p README.md && git diff --stat","description":"Format README with Prettier and verify lint"}
  result: README.md 28ms
Checking formatting...
All matched files use Prettier code style!
Checking formatting...
All matched files use Prettier code style!
| Setting                 | Default | Allowed values             |
| ----------------------- | ------- | -------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count that the planner uses when it opens. Vite reads it
when the app starts, so set it before running `npm run dev` or `npm run build`, for example in a
`.env.local` file:

```sh
VITE_DEFAULT_SERVINGS=6
```

Values that are not whole numbers in the allowed range, or that are missing, fall back to `4`.

## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 README.md | 16 ++++++++++++++++
 1 file changed, 16 insertions(+)
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
10. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Tests|Test Files\"; npm run typecheck >/dev/null 2>&1 && echo typecheck-ok; npm run build 2>&1 | tail -2; npm run lint >/dev/null 2>&1 && echo lint-ok; git status --short; git diff","description":"Run CI checks and review README diff"}
  result:  Test Files  5 passed (5)
      Tests  10 passed (10)
typecheck-ok

✓ built in 186ms
lint-ok
 M README.md
diff --git a/README.md b/README.md
index f8a8b63..1b4e237 100644
--- a/README.md
+++ b/README.md
@@ -17,6 +17,22 @@ npm run dev
 Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
 storage; it does not require a backend or external service.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count that the planner uses when it opens. Vite reads it
+when the app starts, so set it before running `npm run dev` or `npm run build`, for example in a
+`.env.local` file:
+
+```sh
+VITE_DEFAULT_SERVINGS=6
+```
+
+Values that are not whole numbers in the allowed range, or that are missing, fall back to `4`.
+
 ## Core workflow
 
 - Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
11. Bash
  args: {"command":"git add README.md && git commit -q -F - <<'EOF'\ndocs: document the VITE_DEFAULT_SERVINGS setting\n\nAdd a Configuration section to the README with a row for\nVITE_DEFAULT_SERVINGS, its default, and its allowed values, following\nCONTRIBUTING.md.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git branch --show-current","description":"Commit README change on feature branch"}
  result: 664f5b0 docs: document the VITE_DEFAULT_SERVINGS setting
e7401eb eval-magic task baseline
docs/document-default-servings
````
