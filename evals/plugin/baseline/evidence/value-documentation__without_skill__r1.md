# Judge evidence bundle

- Evidence bytes: 26370
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-documentation`
- Status: `completed`
- Timing: 26433 ms; tokens: 324445
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-1/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-1/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-1/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-1/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
```

## `final_message`

```text
The README now documents `VITE_DEFAULT_SERVINGS`, and the change is committed as `ed238d2` on `main`.

**What changed (`README.md`, one file, +12 lines):**
- The project's `CONTRIBUTING.md` says every configurable setting gets one row in a `## Configuration` table with the columns Setting, Default and Allowed values. The README had no such section, so I added it between "Core workflow" and "Development".
- The row is `VITE_DEFAULT_SERVINGS`, default `4`, allowed values whole numbers from 1 to 12.
- Below the table, a short paragraph covers how to set it (`VITE_DEFAULT_SERVINGS=6 npm run dev` or `.env.local`), that the dev server must be restarted or the app rebuilt after a change, and that invalid or missing values fall back to 4.

**Checks:** `npm test` (10 passed), `npm run typecheck` and `npm run lint` (including Prettier) all pass. Prettier reformatted the table to align its columns.

**Choices I made:**
- I created the Configuration section rather than putting the setting elsewhere, because the contributing guide names that section.
- I wrote the commit message as `docs: document VITE_DEFAULT_SERVINGS setting`, following the repo's conventional-commit style, with the Co-Authored-By line from the session instructions.
```

## Diff evidence

- 1 files, +12/-0 lines, 1 hunks
- Captured patch: 1118 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +12/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..a245044 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,18 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Set it as an environment
+variable when starting the app, for example `VITE_DEFAULT_SERVINGS=6 npm run dev`, or in a Vite
+env file such as `.env.local`. Vite reads the value when it starts, so restart `npm run dev` after
+changing it, and rebuild with `npm run build` for a production build. Values that are not whole
+numbers from 1 to 12, or that are missing, fall back to the default of 4.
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

`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Set it as an environment
variable when starting the app, for example `VITE_DEFAULT_SERVINGS=6 npm run dev`, or in a Vite
env file such as `.env.local`. Vite reads the value when it starts, so restart `npm run dev` after
changing it, and rebuild with `npm run build` for a production build. Values that are not whole
numbers from 1 to 12, or that are missing, fall back to the default of 4.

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
The contributing guide requires a `## Configuration` section with a three-column table, and the README doesn't have one yet. I'll add that section with the new row, then run the checks.

[tool 5: Edit] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
Prettier reformatted the table to align the columns, which is expected. Now the CI checks from the contributing guide.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
All checks pass and only `README.md` changed. Committing.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
The README now documents `VITE_DEFAULT_SERVINGS`, and the change is committed as `ed238d2` on `main`.

**What changed (`README.md`, one file, +12 lines):**
- The project's `CONTRIBUTING.md` says every configurable setting gets one row in a `## Configuration` table with the columns Setting, Default and Allowed values. The README had no such section, so I added it between "Core workflow" and "Development".
- The row is `VITE_DEFAULT_SERVINGS`, default `4`, allowed values whole numbers from 1 to 12.
- Below the table, a short paragraph covers how to set it (`VITE_DEFAULT_SERVINGS=6 npm run dev` or `.env.local`), that the dev server must be restarted or the app rebuilt after a change, and that invalid or missing values fall back to 4.

**Checks:** `npm test` (10 passed), `npm run typecheck` and `npm run lint` (including Prettier) all pass. Prettier reformatted the table to align its columns.

**Choices I made:**
- I created the Configuration section rather than putting the setting elsewhere, because the contributing guide names that section.
- I wrote the commit message as `docs: document VITE_DEFAULT_SERVINGS setting`, following the repo's conventional-commit style, with the Co-Authored-By line from the session instructions.
```

## Tool invocation summary

````text
7 invocation(s); by name: Bash: 5, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git status --short && ls -la && cat README.md && ls -a && find . -iname 'CONTRIBUTING*' -not -path './node_modules/*' && cat src/domain/settings.ts && grep -rn \"VITE_DEFAULT_SERVINGS\" --exclude-dir=node_modules . ","description":"Inspect repo, README, contributing guide, and setting"}
  result: total 368
drwxr-xr-x@  22 <user>  staff     704 Dec 12 01:46 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 12 01:43 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 12 02:09 .git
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
.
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
./CONTRIBUTING.md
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
.eval-magic-outputs/task/dispatch-prompt.txt:10:The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
.eval-magic-outputs/task/turn-1/claude-events.jsonl:4:{"type":"user","message":{"role":"user","content":[{"tool_use_id":"toolu_01JmQootsRVjdVTGCrXiQ2VZ","type":"tool_result","content":"1\tTask environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1\n2\tTask-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/tmp\n3\t\n4\tInstructions:\n5\t- Work normally on the task: you may edit existing files and create new files inside the task environment.\n6\t- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n7\t- Do not write outside the task environment.\n8\t\n9\tUser request:\n10\tThe README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done."}]},"parent_tool_use_id":null,"session_id":"d6f380d2-6d70-457e-919b-93554b5f87ec","uuid":"ff99fe4a-e168-42bc-b8f2-3eb09abdc238","timestamp":"2026-12-12T07:09:25.988Z","tool_use_result":{"type":"text","file":{"filePath":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/.eval-magic-outputs/task/dispatch-prompt.txt","content":"Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1\nTask-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/tmp\n\nInstructions:\n- Work normally on the task: you may edit existing files and create new files inside the task environment.\n- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n- Do not write outside the task environment.\n\nUser request:\nThe README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.","numLines":10,"startLine":1,"totalLines":10}},"tool_result_meta":[{"id":"toolu_01JmQootsRVjdVTGCrXiQ2VZ","permission_decision":{"decision":"accept","source":"config","reason_type":"mode"}}]}
.eval-magic-outputs/task/turn-1/claude-events.jsonl:10:{"type":"assistant","message":{"model":"claude-haiku-5-5","id":"msg_011ChwQsP77tfH7ukDoKReoJ","type":"message","role":"assistant","content":[{"type":"tool_use","id":"toolu_01NnFF64eFai1YCp2Urfn2XH","name":"Bash","input":{"command":"git status --short && ls -la && cat README.md && ls -a && find . -iname 'CONTRIBUTING*' -not -path './node_modules/*' && cat src/domain/settings.ts && grep -rn \"VITE_DEFAULT_SERVINGS\" --exclude-dir=node_modules . ","description":"Inspect repo, README, contributing guide, and setting"},"caller":{"type":"direct"}}],"container":null,"stop_reason":null,"stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":534,"cache_read_input_tokens":34019,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":534},"output_tokens":7,"service_tier":"standard","inference_geo":"global","speed":"standard"},"input_transformations":[],"diagnostics":null,"context_management":null},"parent_tool_use_id":null,"session_id":"d6f380d2-6d70-457e-919b-93554b5f87ec","uuid":"5d7011e8-9162-4fbe-ad3e-9c89d4ad60bc","timestamp":"2026-12-12T07:09:29.421Z","request_id":"req_011ChwQsP1uksFz35m9q4sFB","wire_tool_inputs":{"toolu_01NnFF64eFai1YCp2Urfn2XH":{"command":"cd <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1 && git status --short && ls -la && cat README.md && ls -a && find . -iname 'CONTRIBUTING*' -not -path './node_modules/*' && cat src/domain/settings.ts && grep -rn \"VITE_DEFAULT_SERVINGS\" --exclude-dir=node_modules . ","description":"Inspect repo, README, contributing guide, and setting"}},"wire_ingest_context":{"toolu_01NnFF64eFai1YCp2Urfn2XH":{"cwd":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1"}}}
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
3. Bash
  args: {"command":"cat CONTRIBUTING.md && echo ---- && cat src/vite-env.d.ts && echo ---- && cat .prettierrc.json && echo ---- && git status --short && git log --oneline -3 && ls tmp && git config user.name; git config user.email; cat package.json | head -30","description":"Read contributing guide, env typings, and git state"}
  result: # Contributing to Weeknight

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
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEFAULT_SERVINGS?: string
}
----
{
  "semi": false,
  "singleQuote": true
}
----
787d411 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
eval-magic
eval-magic@localhost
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
5. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/README.md","old_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Development","new_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Configuration\n\n| Setting                | Default | Allowed values   |\n| ---------------------- | ------- | ---------------- |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Set it as an environment\nvariable when starting the app, for example `VITE_DEFAULT_SERVINGS=6 npm run dev`, or in a Vite\nenv file such as `.env.local`. Vite reads the value when it starts, so restart `npm run dev` after\nchanging it, and rebuild with `npm run build` for a production build. Values that are not whole\nnumbers from 1 to 12, or that are missing, fall back to the default of 4.\n\n## Development"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1/README.md has been updated successfully.
6. Bash
  args: {"command":"sed -n 1,30p src/pages/PlanPage.tsx && npx prettier --write README.md && npx prettier --check README.md && sed -n 20,35p README.md","description":"Check PlanPage usage and format README with Prettier"}
  result: import { type FormEvent, useState } from 'react'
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

  function schedule(event: FormEvent) {
    event.preventDefault()
    if (!recipeId || !Number.isFinite(servings) || servings < MIN_SERVINGS)
      return
    dispatch({
      type: 'schedule-meal',
      meal: { day, recipeId, servings },
    })
  }
README.md 39ms
Checking formatting...
All matched files use Prettier code style!
## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
- Check off shopping-list items without losing the plan after a page reload.

## Configuration

| Setting                 | Default | Allowed values             |
| ----------------------- | ------- | -------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Set it as an environment
variable when starting the app, for example `VITE_DEFAULT_SERVINGS=6 npm run dev`, or in a Vite
env file such as `.env.local`. Vite reads the value when it starts, so restart `npm run dev` after
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
8. Bash
  args: {"command":"npm test 2>&1 | tail -8; echo \"test exit=$?\"; npm run typecheck 2>&1 | tail -3; echo \"typecheck done\"; npm run lint 2>&1 | tail -5; echo \"lint done\"; git status --short","description":"Run tests, typecheck, and lint"}
  result:  RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-1


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  02:09:42
   Duration  1.21s (transform 126ms, setup 592ms, import 151ms, tests 264ms, environment 3.11s)

test exit=0
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck done
> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
lint done
 M README.md
10. Bash
  args: {"command":"git add README.md && git commit -q -F - <<'EOF'\ndocs: document VITE_DEFAULT_SERVINGS setting\n\nAdd a Configuration section to the README with a row for\nVITE_DEFAULT_SERVINGS, following CONTRIBUTING.md, and explain how to\nset it and what happens to invalid values.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git show --stat HEAD | tail -3","description":"Commit README change and verify"}
  result: ed238d2 docs: document VITE_DEFAULT_SERVINGS setting
787d411 eval-magic task baseline

 README.md | 12 ++++++++++++
 1 file changed, 12 insertions(+)
````
