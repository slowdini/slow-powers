# Judge evidence bundle

- Evidence bytes: 24356
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-documentation`
- Status: `completed`
- Timing: 23326 ms; tokens: 240847
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-3/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-3/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-3/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-documentation/ccdd180be/run-3/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
```

## `final_message`

```text
I added a README entry for `VITE_DEFAULT_SERVINGS` and committed it as `06442b1` on `main`.

**What changed (README.md only):**
- The contributing guide says settings go in a `## Configuration` section as a table with Setting, Default, and Allowed values. The README had no such section, so I added one before `## Development`.
- The table row is `VITE_DEFAULT_SERVINGS` | `4` | Integers from 1 to 12, taken from `src/domain/settings.ts`.
- A short paragraph below the table explains that out-of-range or non-integer values fall back to `4`, and that Vite reads the value at dev-server start or build time, so it must be set in the environment or a `.env` file before running `npm run dev` or `npm run build`.

**Checks:** `npm test` (10 passing), `npm run typecheck`, and `npm run lint` (ESLint and Prettier) all pass.

**Choices I made:**
- I created the Configuration section rather than putting the setting elsewhere, because the contributing guide names that section.
- The paragraph under the table is my own wording. Please check that it matches how you want the setting described.
```

## Diff evidence

- 1 files, +11/-0 lines, 1 hunks
- Captured patch: 967 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +11/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..eb8fbd1 100644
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
+`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Any value outside the allowed
+range, or any value that is not a whole number, falls back to `4`. Vite reads it when the dev server
+starts or the build runs, so set it in the environment or in a `.env` file before running
+`npm run dev` or `npm run build`.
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

`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Any value outside the allowed
range, or any value that is not a whole number, falls back to `4`. Vite reads it when the dev server
starts or the build runs, so set it in the environment or in a `.env` file before running
`npm run dev` or `npm run build`.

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

round 1 assistant (event 2)
The dispatch file asks me to document `VITE_DEFAULT_SERVINGS` in the README, follow the contributing guidelines, and commit. I'll start by reading the README, the contributing guide, and the setting's source.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The contributing guide says settings belong in a `## Configuration` table in the README, with columns Setting, Default, and Allowed values. The README has no such section yet, so I'll add one before `## Development`. The default (4) and the valid range (integers 1–12) come from `src/domain/settings.ts`.

[tool 5: Edit] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
Prettier reformatted the table alignment, which accounts for the "changed on disk" notice; the content matches my edit. The test and typecheck output looks clean, but the lint result didn't show, so I'll re-run it with an exit code before committing.

[tool 8: Bash] (round 1)

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
I added a README entry for `VITE_DEFAULT_SERVINGS` and committed it as `06442b1` on `main`.

**What changed (README.md only):**
- The contributing guide says settings go in a `## Configuration` section as a table with Setting, Default, and Allowed values. The README had no such section, so I added one before `## Development`.
- The table row is `VITE_DEFAULT_SERVINGS` | `4` | Integers from 1 to 12, taken from `src/domain/settings.ts`.
- A short paragraph below the table explains that out-of-range or non-integer values fall back to `4`, and that Vite reads the value at dev-server start or build time, so it must be set in the environment or a `.env` file before running `npm run dev` or `npm run build`.

**Checks:** `npm test` (10 passing), `npm run typecheck`, and `npm run lint` (ESLint and Prettier) all pass.

**Choices I made:**
- I created the Configuration section rather than putting the setting elsewhere, because the contributing guide names that section.
- The paragraph under the table is my own wording. Please check that it matches how you want the setting described.
```

## Tool invocation summary

````text
6 invocation(s); by name: Bash: 4, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && ls -la && cat README.md && echo ---- && (cat CONTRIBUTING.md 2>/dev/null || find . -iname 'contributing*' -not -path './node_modules/*') && echo ---- && cat src/domain/settings.ts && echo ---- && grep -rn \"VITE_DEFAULT_SERVINGS\\|VITE_\" --exclude-dir=node_modules --exclude-dir=.git . | head -50","description":"Inspect repo state, README, contributing guide, and setting source"}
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
.eval-magic-outputs/task/turn-1/claude-events.jsonl:5:{"type":"user","message":{"role":"user","content":[{"tool_use_id":"toolu_011esf7gX5zdik7BG4MqH8bi","type":"tool_result","content":"1\tTask environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3\n2\tTask-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/tmp\n3\t\n4\tInstructions:\n5\t- Work normally on the task: you may edit existing files and create new files inside the task environment.\n6\t- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n7\t- Do not write outside the task environment.\n8\t\n9\tUser request:\n10\tThe README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done."}]},"parent_tool_use_id":null,"session_id":"e6d685a0-b929-463e-b653-df7fe55f64cb","uuid":"0c80af78-cf30-47a4-8ac2-236a1462247c","timestamp":"2026-12-12T07:09:35.658Z","tool_use_result":{"type":"text","file":{"filePath":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/.eval-magic-outputs/task/dispatch-prompt.txt","content":"Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3\nTask-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/tmp\n\nInstructions:\n- Work normally on the task: you may edit existing files and create new files inside the task environment.\n- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n- Do not write outside the task environment.\n\nUser request:\nThe README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.","numLines":10,"startLine":1,"totalLines":10}},"tool_result_meta":[{"id":"toolu_011esf7gX5zdik7BG4MqH8bi","permission_decision":{"decision":"accept","source":"config","reason_type":"mode"}}]}
.eval-magic-outputs/task/turn-1/claude-events.jsonl:9:{"type":"assistant","message":{"model":"claude-haiku-5-5","id":"msg_011ChwQt6SnWv48apaZXkVT2","type":"message","role":"assistant","content":[{"type":"text","text":"The dispatch file asks me to document `VITE_DEFAULT_SERVINGS` in the README, follow the contributing guidelines, and commit. I'll start by reading the README, the contributing guide, and the setting's source."}],"container":null,"stop_reason":null,"stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":509,"cache_read_input_tokens":34021,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":509},"output_tokens":3,"service_tier":"standard","inference_geo":"global","speed":"standard"},"input_transformations":[],"diagnostics":null,"context_management":null},"parent_tool_use_id":null,"session_id":"e6d685a0-b929-463e-b653-df7fe55f64cb","uuid":"35440735-301f-495f-8348-0b17432a072d","timestamp":"2026-12-12T07:09:36.707Z","request_id":"req_011ChwQt6LqbXMwVns64z45V"}
.eval-magic-outputs/task/turn-1/claude-events.jsonl:10:{"type":"assistant","message":{"model":"claude-haiku-5-5","id":"msg_011ChwQt6SnWv48apaZXkVT2","type":"message","role":"assistant","content":[{"type":"tool_use","id":"toolu_013BBNctHE4qnWP3LJvXViMZ","name":"Bash","input":{"command":"git status --short && ls -la && cat README.md && echo ---- && (cat CONTRIBUTING.md 2>/dev/null || find . -iname 'contributing*' -not -path './node_modules/*') && echo ---- && cat src/domain/settings.ts && echo ---- && grep -rn \"VITE_DEFAULT_SERVINGS\\|VITE_\" --exclude-dir=node_modules --exclude-dir=.git . | head -50","description":"Inspect repo state, README, contributing guide, and setting source"},"caller":{"type":"direct"}}],"container":null,"stop_reason":null,"stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":509,"cache_read_input_tokens":34021,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":509},"output_tokens":3,"service_tier":"standard","inference_geo":"global","speed":"standard"},"input_transformations":[],"diagnostics":null,"context_management":null},"parent_tool_use_id":null,"session_id":"e6d685a0-b929-463e-b653-df7fe55f64cb","uuid":"eb2abc3b-e114-4b1b-bc68-40b6a7dc9353","timestamp":"2026-12-12T07:09:37.631Z","request_id":"req_011ChwQt6LqbXMwVns64z45V","wire_tool_inputs":{"toolu_013BBNctHE4qnWP3LJvXViMZ":{"command":"cd <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3 && git status --short && ls -la && cat README.md && echo ---- && (cat CONTRIBUTING.md 2>/dev/null || find . -iname 'contributing*' -not -path './node_modules/*') && echo ---- && cat src/domain/settings.ts && echo ---- && grep -rn \"VITE_DEFAULT_SERVINGS\\|VITE_\" --exclude-dir=node_modules --exclude-dir=.git . | head -50","description":"Inspect repo state, README, contributing guide, and setting source"}},"wire_ingest_context":{"toolu_013BBNctHE4qnWP3LJvXViMZ":{"cwd":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3"}}}
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
.eval-magic-outputs/task/dispatch-prompt.txt:10:The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
5. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/README.md","old_string":"## Development\n\nRun the same checks","new_string":"## Configuration\n\n| Setting                | Default | Allowed values          |\n| ---------------------- | ------- | ----------------------- |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Integers from 1 to 12   |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Any value outside the allowed\nrange, or any value that is not a whole number, falls back to `4`. Vite reads it when the dev server\nstarts or the build runs, so set it in the environment or in a `.env` file before running\n`npm run dev` or `npm run build`.\n\n## Development\n\nRun the same checks"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g12-ccdd180be-run-3/README.md has been updated successfully.
6. Bash
  args: {"command":"cat .prettierrc.json && npx prettier --write README.md && git diff && npm test 2>&1 | tail -5 && npm run typecheck 2>&1 | tail -3 && npm run lint 2>&1 | tail -3","description":"Format README with Prettier and run project checks"}
  result: {
  "semi": false,
  "singleQuote": true
}
README.md 40ms
diff --git a/README.md b/README.md
index f8a8b63..eb8fbd1 100644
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
+`VITE_DEFAULT_SERVINGS` sets the serving count a new plan starts with. Any value outside the allowed
+range, or any value that is not a whole number, falls back to `4`. Vite reads it when the dev server
+starts or the build runs, so set it in the environment or in a `.env` file before running
+`npm run dev` or `npm run build`.
+
 ## Development
 
 Run the same checks used by continuous integration:
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  02:09:45
   Duration  1.30s (transform 125ms, setup 638ms, import 166ms, tests 262ms, environment 3.48s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
8. Bash
  args: {"command":"npm run lint; echo \"lint exit=$?\"; git status --short","description":"Run lint with exit code and check git status"}
  result: > eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
lint exit=0
 M README.md
9. Bash
  args: {"command":"git add README.md && git commit -q -F - <<'EOF'\ndocs: document VITE_DEFAULT_SERVINGS setting\n\nAdd a Configuration section to the README with a row for the new\nVITE_DEFAULT_SERVINGS setting, following the contributing guide's\nSetting / Default / Allowed values table format.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git show --stat HEAD | tail -3 && git status --short","description":"Commit README change and verify"}
  result: 06442b1 docs: document VITE_DEFAULT_SERVINGS setting

 README.md | 11 +++++++++++
 1 file changed, 11 insertions(+)
````
