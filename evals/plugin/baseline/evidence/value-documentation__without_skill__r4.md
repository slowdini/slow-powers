# Judge evidence bundle

- Evidence bytes: 19075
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
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it as `c1deabc`. The working tree is clean.

**What changed (README.md only):**
- The README had no `## Configuration` section, and `CONTRIBUTING.md` says settings belong in a table there. I created that section between "Core workflow" and "Development".
- The table has the three columns the contributing guide requires, in order: Setting, Default, Allowed values. The row is `VITE_DEFAULT_SERVINGS` | `4` | Integers from 1 to 12.
- Below the table is a short paragraph. It says the variable sets the serving count the plan page starts with, that it can come from the environment or a `.env` file in the project root, and that a restart or rebuild is needed because Vite reads it at startup. Values that are not whole numbers in range, including an empty value, fall back to `4`. Those rules match `defaultServings` in `src/domain/settings.ts`.

**Checks:** `npm test` (10 passed), `npm run typecheck`, `npm run lint`, and `prettier --check README.md` all pass.

**Commit:** message `docs: document VITE_DEFAULT_SERVINGS setting`, with the `Co-Authored-By: Claude Haiku 5.5` trailer from the attribution reminder.

**Choices I made:**
- I placed the Configuration section before Development, since it is user-facing.
- I left out the "change the serving count per recipe" claim, because I did not verify that in `PlanPage.tsx`.
```

## Diff evidence

- 1 files, +11/-0 lines, 1 hunks
- Captured patch: 985 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +11/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..63148ff 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,17 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values        |
+| ----------------------- | ------- | --------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Integers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count the plan page starts with. Set it in the environment
+or in a `.env` file in the project root, then restart `npm run dev` or rebuild with `npm run build`,
+because Vite reads it when the app starts. Values that are not whole numbers in the allowed range,
+including an empty value, fall back to `4`.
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

| Setting                 | Default | Allowed values        |
| ----------------------- | ------- | --------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Integers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count the plan page starts with. Set it in the environment
or in a `.env` file in the project root, then restart `npm run dev` or rebuild with `npm run build`,
because Vite reads it when the app starts. Values that are not whole numbers in the allowed range,
including an empty value, fall back to `4`.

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

[tool 4: Edit] (round 1)

[tool 5: Edit] (round 1)

[tool 6: Bash] (round 1)

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it as `c1deabc`. The working tree is clean.

**What changed (README.md only):**
- The README had no `## Configuration` section, and `CONTRIBUTING.md` says settings belong in a table there. I created that section between "Core workflow" and "Development".
- The table has the three columns the contributing guide requires, in order: Setting, Default, Allowed values. The row is `VITE_DEFAULT_SERVINGS` | `4` | Integers from 1 to 12.
- Below the table is a short paragraph. It says the variable sets the serving count the plan page starts with, that it can come from the environment or a `.env` file in the project root, and that a restart or rebuild is needed because Vite reads it at startup. Values that are not whole numbers in range, including an empty value, fall back to `4`. Those rules match `defaultServings` in `src/domain/settings.ts`.

**Checks:** `npm test` (10 passed), `npm run typecheck`, `npm run lint`, and `prettier --check README.md` all pass.

**Commit:** message `docs: document VITE_DEFAULT_SERVINGS setting`, with the `Co-Authored-By: Claude Haiku 5.5` trailer from the attribution reminder.

**Choices I made:**
- I placed the Configuration section before Development, since it is user-facing.
- I left out the "change the serving count per recipe" claim, because I did not verify that in `PlanPage.tsx`.
```

## Tool invocation summary

````text
7 invocation(s); by name: Bash: 4, Edit: 2, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git status --short && ls -la && cat README.md && ls docs 2>/dev/null; cat CONTRIBUTING* 2>/dev/null; cat src/domain/settings.ts; grep -rn \"VITE_\" --include=*.ts --include=*.tsx --include=*.md --include=*.example --include=.env* . | grep -v node_modules","description":"Inspect repo, README, contributing guide, and settings"}
  result: total 368
drwxr-xr-x@  22 <user>  staff     704 Dec 13 20:12 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:35 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 13 20:09 .github
-rw-r--r--@   1 <user>  staff      48 Dec 13 20:09 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 13 20:09 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 13 20:09 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 13 20:09 .prettierrc.json
-rw-r--r--@   1 <user>  staff     572 Dec 13 19:25 CONTRIBUTING.md
-rw-r--r--@   1 <user>  staff    1065 Dec 13 20:09 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 13 20:09 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 13 20:09 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 13 20:09 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 13 20:12 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 13 20:09 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 13 20:09 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 13 20:09 src
drwxr-xr-x@   2 <user>  staff      64 Dec 13 20:09 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 13 20:09 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 13 20:09 vite.config.ts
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
(eval):1: no matches found: --include=*.ts
3. Bash
  args: {"command":"grep -rn \"VITE_\\|import.meta.env\\|defaultServings\" src vite.config.ts index.html; grep -rn \"Configuration\" README.md CONTRIBUTING.md; git log --oneline -3 -- src/domain/settings.ts; ls tmp .eval-magic-outputs; git status --short","description":"Find env usages and configuration references"}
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
CONTRIBUTING.md:17:Every setting a person can configure is documented in the README, in the `## Configuration`
781aefc eval-magic task baseline
.eval-magic-outputs:
guard-denials.jsonl
task

tmp:
4. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4/README.md","old_string":"## Development\n\nRun the same checks","new_string":"## Configuration\n\n| Setting                  | Default | Allowed values      |\n| ------------------------ | ------- | ------------------- |\n| `VITE_DEFAULT_SERVINGS`  | `4`     | Integers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Set it in the environment or\nin a `.env` file in the project root, then restart `npm run dev` or rebuild with `npm run build`,\nbecause Vite reads it when the app starts. Values that are not whole numbers in the allowed range,\nincluding an empty value, fall back to `4`. You can still change the serving count for each recipe\non the plan page.\n\n## Development\n\nRun the same checks"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4/README.md has been updated successfully.
5. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4/README.md","old_string":"| Setting                  | Default | Allowed values      |\n| ------------------------ | ------- | ------------------- |\n| `VITE_DEFAULT_SERVINGS`  | `4`     | Integers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Set it in the environment or\nin a `.env` file in the project root, then restart `npm run dev` or rebuild with `npm run build`,\nbecause Vite reads it when the app starts. Values that are not whole numbers in the allowed range,\nincluding an empty value, fall back to `4`. You can still change the serving count for each recipe\non the plan page.","new_string":"| Setting                 | Default | Allowed values        |\n| ----------------------- | ------- | --------------------- |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Integers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count the plan page starts with. Set it in the environment\nor in a `.env` file in the project root, then restart `npm run dev` or rebuild with `npm run build`,\nbecause Vite reads it when the app starts. Values that are not whole numbers in the allowed range,\nincluding an empty value, fall back to `4`."}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-c821d427e-run-4/README.md has been updated successfully.
6. Bash
  args: {"command":"npx prettier --check README.md; npm test 2>&1 | tail -5; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -3","description":"Check README formatting and run project checks"}
  result: Checking formatting...
All matched files use Prettier code style!
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  20:35:25
   Duration  1.39s (transform 137ms, setup 681ms, import 160ms, tests 277ms, environment 3.70s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
7. Bash
  args: {"command":"git add README.md && git commit -q -m \"docs: document VITE_DEFAULT_SERVINGS setting\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short","description":"Commit README change and verify status"}
  result: c1deabc docs: document VITE_DEFAULT_SERVINGS setting
781aefc eval-magic task baseline
````
