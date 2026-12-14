# Judge evidence bundle

- Evidence bytes: 18186
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-documentation`
- Status: `completed`
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: judge-evidence.md
- Run record: judge-run.json
- Diff metrics and file list: diff-scope.json
- Complete captured patch: diff.patch
- The files above are in your working directory.

## `prompt`

```text
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
```

## `final_message`

```text
I documented `VITE_DEFAULT_SERVINGS` in the README and committed it as `990a8a2` on `main`.

The change adds a `## Configuration` section between "Core workflow" and "Development". The contributing guide says every setting gets one row in that section's table, with the columns Setting, Default and Allowed values. The section didn't exist yet, so I created it.

- **Table row:** `VITE_DEFAULT_SERVINGS`, default `4`, allowed values are whole numbers from 1 to 12. These match `MIN_SERVINGS`, `MAX_SERVINGS` and `DEFAULT_SERVINGS` in `src/domain/settings.ts`.
- **Note below the table:** it explains that Vite reads the value at dev-server start or build time, gives an example (`VITE_DEFAULT_SERVINGS=6 npm run dev`), and says invalid values fall back to 4 silently, as `defaultServings()` does.

I ran `npm test`, `npm run typecheck` and `npm run lint`, and all passed. Prettier reformatted the table's column alignment as part of the lint check, so the committed table is aligned.

The commit message uses the Haiku co-author line from the session instructions. No other files were changed.
```

## Diff evidence

- 1 files, +11/-0 lines, 1 hunks
- Captured patch: 995 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +11/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..087828e 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,17 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count the planner starts with. Vite reads it when the
+dev server starts or the app is built, so set it in the environment for that command, for example
+`VITE_DEFAULT_SERVINGS=6 npm run dev`. Values that are unset, empty, non-integer, or outside the
+allowed range fall back to `4` without an error.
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

| Setting                 | Default | Allowed values             |
| ----------------------- | ------- | -------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count the planner starts with. Vite reads it when the
dev server starts or the app is built, so set it in the environment for that command, for example
`VITE_DEFAULT_SERVINGS=6 npm run dev`. Values that are unset, empty, non-integer, or outside the
allowed range fall back to `4` without an error.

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

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The contributing guide says settings go in a `## Configuration` table in the README, and that section doesn't exist yet. I'll create it between Core workflow and Development.

[tool 5: Edit] (round 1)

round 1 assistant (event 6)
Next I'll run Prettier on the README to fix the table alignment, then confirm the checks the contributing guide lists.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Tests, typecheck and lint pass. I'll confirm the lint exit code, then commit the README change.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
I documented `VITE_DEFAULT_SERVINGS` in the README and committed it as `990a8a2` on `main`.

The change adds a `## Configuration` section between "Core workflow" and "Development". The contributing guide says every setting gets one row in that section's table, with the columns Setting, Default and Allowed values. The section didn't exist yet, so I created it.

- **Table row:** `VITE_DEFAULT_SERVINGS`, default `4`, allowed values are whole numbers from 1 to 12. These match `MIN_SERVINGS`, `MAX_SERVINGS` and `DEFAULT_SERVINGS` in `src/domain/settings.ts`.
- **Note below the table:** it explains that Vite reads the value at dev-server start or build time, gives an example (`VITE_DEFAULT_SERVINGS=6 npm run dev`), and says invalid values fall back to 4 silently, as `defaultServings()` does.

I ran `npm test`, `npm run typecheck` and `npm run lint`, and all passed. Prettier reformatted the table's column alignment as part of the lint check, so the committed table is aligned.

The commit message uses the Haiku co-author line from the session instructions. No other files were changed.
```

## Tool invocation summary

````text
6 invocation(s); by name: Bash: 4, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g12-ca2151727-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g12-ca2151727-run-2
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g12-ca2151727-run-2/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git status --short && ls -a && cat README.md && ls CONTRIBUTING* docs 2>/dev/null; cat CONTRIBUTING.md 2>/dev/null; echo ---; cat src/domain/settings.ts; echo ---; grep -rn \"VITE_\" --include=*.ts --include=*.tsx --include=*.md --include=.env* . | grep -v node_modules","description":"Inspect repo state, README, contributing docs, settings"}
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
CONTRIBUTING.md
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
---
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
---
(eval):1: no matches found: --include=*.ts
3. Bash
  args: {"command":"grep -rn \"VITE_\\|defaultServings\\|import.meta.env\" src vite.config.ts index.html; echo ---; git log --oneline -3 -- src/domain/settings.ts; git log -p -1 --stat -- README.md | head -5; echo ---; ls tmp .claude; cat .prettierrc.json; ls .github/workflows 2>/dev/null; cat .claude/* 2>/dev/null | head -50","description":"Find VITE_ usages and project conventions"}
  result: src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, MIN_SERVINGS, defaultServings } from '../domain/settings'
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
src/domain/settings.ts:5:export function defaultServings(raw: string | undefined): number {
src/domain/settings.test.ts:3:import { defaultServings } from './settings'
src/domain/settings.test.ts:5:describe('defaultServings', () => {
src/domain/settings.test.ts:7:    expect(defaultServings('2')).toBe(2)
src/domain/settings.test.ts:8:    expect(defaultServings('12')).toBe(12)
src/domain/settings.test.ts:12:    expect(defaultServings(undefined)).toBe(4)
src/domain/settings.test.ts:13:    expect(defaultServings('')).toBe(4)
src/domain/settings.test.ts:14:    expect(defaultServings('0')).toBe(4)
src/domain/settings.test.ts:15:    expect(defaultServings('13')).toBe(4)
src/domain/settings.test.ts:16:    expect(defaultServings('2.5')).toBe(4)
src/domain/settings.test.ts:17:    expect(defaultServings('two')).toBe(4)
---
391b97c eval-magic task baseline
commit 4a203c2be884f12661536b232616dd7d2a6b830a
Author: <git-author> <<git-author-email>>
Date:   Tue Aug 25 00:44:46 2026 -0400

    docs: document the eval fixture
---
.claude:
settings.local.json
skills

tmp:
{
  "semi": false,
  "singleQuote": true
}
ci.yml
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i2-8de09ef6/env-g12-ca2151727-run-2/.claude/skills/.write-guard.json\""
          }
        ]
      }
    ]
  }
}
5. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g12-ca2151727-run-2/README.md","old_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Development","new_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Configuration\n\n| Setting                | Default | Allowed values           |\n| ---------------------- | ------- | ------------------------ |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count the planner starts with. Vite reads it when the\ndev server starts or the app is built, so set it in the environment for that command, for example\n`VITE_DEFAULT_SERVINGS=6 npm run dev`. Values that are unset, empty, non-integer, or outside the\nallowed range fall back to `4` without an error.\n\n## Development"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g12-ca2151727-run-2/README.md has been updated successfully.
7. Bash
  args: {"command":"npx prettier --write README.md && git diff README.md && (npm test 2>&1 | tail -5; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -3)","description":"Format README and run test, typecheck, lint"}
  result: README.md 41ms
diff --git a/README.md b/README.md
index f8a8b63..087828e 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,17 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count the planner starts with. Vite reads it when the
+dev server starts or the app is built, so set it in the environment for that command, for example
+`VITE_DEFAULT_SERVINGS=6 npm run dev`. Values that are unset, empty, non-integer, or outside the
+allowed range fall back to `4` without an error.
+
 ## Development
 
 Run the same checks used by continuous integration:
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  00:02:32
   Duration  1.26s (transform 132ms, setup 636ms, import 153ms, tests 259ms, environment 3.36s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
9. Bash
  args: {"command":"npm run lint >/dev/null 2>&1; echo \"lint exit $?\"; git status --short && git add README.md && git commit -q -m \"docs: document VITE_DEFAULT_SERVINGS setting\n\nAdd the Configuration table to the README, as CONTRIBUTING.md asks, with\na row for VITE_DEFAULT_SERVINGS and a short note on how to set it.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git status --short","description":"Verify lint passes, then commit README change"}
  result: lint exit 0
 M README.md
990a8a2 docs: document VITE_DEFAULT_SERVINGS setting
````
