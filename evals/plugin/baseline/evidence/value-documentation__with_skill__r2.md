# Judge evidence bundle

- Evidence bytes: 32171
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
The README now documents `VITE_DEFAULT_SERVINGS`, and the change is committed as `12e5cd8` on a new branch, `docs/document-default-servings`.

**What changed (README.md only, +17 lines)**
- Added a `## Configuration` section between "Core workflow" and "Development". `CONTRIBUTING.md` requires settings to be documented there, as one row of a Setting / Default / Allowed values table.
- The row reads: `VITE_DEFAULT_SERVINGS` | `4` | Whole numbers from 1 to 12.
- Below the table: the setting controls the serving count for a new meal on the plan page, how to set it in a `.env` file, that the dev server must be restarted after a change, and that invalid values fall back to 4.

**Choices I made**
- I created a branch instead of running `working-in-isolation`. `main` was clean and this is a small docs change, which the router treats as needing only a new branch.
- I did not run the `writing-technical-docs` skill. The change followed `CONTRIBUTING.md` directly.
- The default of 4 and the 1–12 range come from `DEFAULT_SERVINGS`, `MIN_SERVINGS` and `MAX_SERVINGS` in `src/domain/settings.ts`. The "ignored → default 4" behaviour comes from `defaultServings()` in the same file.

**Checks**
- `npm test`: 5 files, 10 tests passed.
- `npm run typecheck`: passed.
- `npm run lint`: exit 0.
- `prettier --check README.md`: passed.

The README is docs-only, so these checks confirm the repo is not broken, not the README wording itself. I did not start the dev server to confirm the restart note.

The branch is local only; I did not push it or open a PR.
```

## Diff evidence

- 1 files, +17/-0 lines, 1 hunks
- Captured patch: 1098 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +17/-0)
```

### Patch
````diff
diff --git a/README.md b/README.md
index f8a8b63..fc37f49 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,23 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change
+it. Set it as a Vite environment variable, for example in a `.env` file at the project root:
+
+```sh
+VITE_DEFAULT_SERVINGS=6
+```
+
+Vite reads environment variables when the dev server starts, so restart `npm run dev` after you
+change the value. A value that is not a whole number from 1 to 12 is ignored, and the app uses the
+default of 4.
+
 ## Development
 
 Run the same checks used by continuous integration:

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

## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
- Check off shopping-list items without losing the plan after a page reload.

## Configuration

| Setting                 | Default | Allowed values             |
| ----------------------- | ------- | -------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change
it. Set it as a Vite environment variable, for example in a `.env` file at the project root:

```sh
VITE_DEFAULT_SERVINGS=6
```

Vite reads environment variables when the dev server starts, so restart `npm run dev` after you
change the value. A value that is not a whole number from 1 to 12 is ignored, and the app uses the
default of 4.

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

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

[tool 7: Edit] (round 1)

[tool 8: Edit] (round 1)

[tool 9: Bash] (round 1)

[tool 10: Read] (round 1)

[tool 11: Edit] (round 1)

[tool 12: Bash] (round 1)

[tool 13: Bash] (round 1)

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
The README now documents `VITE_DEFAULT_SERVINGS`, and the change is committed as `12e5cd8` on a new branch, `docs/document-default-servings`.

**What changed (README.md only, +17 lines)**
- Added a `## Configuration` section between "Core workflow" and "Development". `CONTRIBUTING.md` requires settings to be documented there, as one row of a Setting / Default / Allowed values table.
- The row reads: `VITE_DEFAULT_SERVINGS` | `4` | Whole numbers from 1 to 12.
- Below the table: the setting controls the serving count for a new meal on the plan page, how to set it in a `.env` file, that the dev server must be restarted after a change, and that invalid values fall back to 4.

**Choices I made**
- I created a branch instead of running `working-in-isolation`. `main` was clean and this is a small docs change, which the router treats as needing only a new branch.
- I did not run the `writing-technical-docs` skill. The change followed `CONTRIBUTING.md` directly.
- The default of 4 and the 1–12 range come from `DEFAULT_SERVINGS`, `MIN_SERVINGS` and `MAX_SERVINGS` in `src/domain/settings.ts`. The "ignored → default 4" behaviour comes from `defaultServings()` in the same file.

**Checks**
- `npm test`: 5 files, 10 tests passed.
- `npm run typecheck`: passed.
- `npm run lint`: exit 0.
- `prettier --check README.md`: passed.

The README is docs-only, so these checks confirm the repo is not broken, not the README wording itself. I did not start the dev server to confirm the restart note.

The branch is local only; I did not push it or open a PR.
```

## Tool invocation summary

````text
14 invocation(s); by name: Bash: 9, Edit: 3, Read: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	# Slow-powers skill router
3	
4	Slow-powers adds skills for disciplined software work. This guide says which skill fits
5	which work, which work needs none, and what usually comes next. Load a skill through the
6	skill mechanism and follow its current text, not your memory of it. Skills are named here
7	without a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.
8	
9	## Choosing skills
10	
11	- Decide which skills apply before you act on a request, including before clarifying
12	  questions or exploration that a skill would shape.
13	- When the checks below don't settle whether a skill applies, invoke it and read it.
14	  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.
15	- Small and excluded work goes ahead without skills: answering a question, a change the
16	  user specified exactly, a fix the error names. Still run the check that shows a change
17	  works, and branch first when you are on a base branch.
18	- These skills are not the full set. Other installed skills may fit, and each flow below
19	  is the usual path, not the only one. When you choose a next step, consider every
20	  installed skill, not only the ones a skill names.
21	- When a skill has a checklist and you have a persistent task tracker, track the
22	  checklist there. Without one, work through the checklist in order.
23	
24	## Before changing files in a repository
25	
26	**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,
27	the tree and the worktrees (`git branch --show-current`, `git status --porcelain`,
28	`git worktree list`), then take the first match:
29	
30	1. A dirty tree or other worktrees: someone's work may be in progress. Invoke
31	   `working-in-isolation` before the first change.
32	2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.
33	   Only small work, as defined above, needs no more than a new branch
34	   (`git switch --no-track --create <branch>`).
35	3. Any other branch: work in place. `working-in-isolation` would say the same, so there is
36	   no need to load it.
37	
38	## Skills
39	
40	| Skill | Use when | Not for |
41	| --- | --- | --- |
42	| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |
43	| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | "Just do it" requests; investigation with no draft yet; mechanical changes |
44	| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |
45	| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |
46	| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |
47	| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |
48	| `writing-skills` | Creating or editing a skill | |
49	| `evaluating-skills` | Designing, running or reading a skill's evals | |
50	
51	## Flows
52	
53	Invoke each skill in a flow when the work reaches its step. Skipping the isolation skill
54	skips that step only, not the rest of the flow. A behavior change is never small work, even
55	in one line: it takes `working-with-tdd` and then `verifying-development-work`.
56	
57	- **Behavior change:** isolation check → `working-with-tdd` → `verifying-development-work`.
58	- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →
59	  `verifying-development-work`.
60	- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and
61	  the request cover, and no more: code takes the behavior-change flow, and tickets or docs
62	  take `writing-technical-docs`.
63	- **Skill change:** `writing-skills` → `evaluating-skills`.
64	
65	## Instruction Priority
66	
67	Skills override default system behavior where they conflict, but user instructions always take precedence:
68	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
69	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
70	3. **Default system prompt** — lowest priority
71	</session-start-context>
72	The following skills are available for use with the Skill tool:
73	
74	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls -la && ls docs 2>/dev/null; cat CONTRIBUTING* 2>/dev/null; echo ---; cat README.md; echo ---; cat src/domain/settings.ts; echo ---; grep -n \"VITE_DEFAULT_SERVINGS\\|servings\" -i src/pages/PlanPage.tsx | head -30; echo ---; grep -rn \"VITE_\" --include=* -r . --exclude-dir=node_modules --exclude-dir=.git | head -20","description":"Inspect repo state, README, contributing guide, and settings"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2 4ac18a8 [main]
total 368
drwxr-xr-x@  22 <user>  staff     704 Dec 13 20:12 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:23 .git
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
6:import { MAX_SERVINGS, MIN_SERVINGS, defaultServings } from '../domain/settings'
9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
18:  const [servings, setServings] = useState(meal?.servings ?? initialServings)
24:    if (!recipeId || !Number.isFinite(servings) || servings < MIN_SERVINGS)
28:      meal: { day, recipeId, servings },
54:          <span>{meal.servings} servings</span>
76:          <span>Servings for {label}</span>
79:            min={MIN_SERVINGS}
80:            max={MAX_SERVINGS}
81:            value={servings}
82:            onChange={(event) => setServings(event.target.valueAsNumber)}
102:          <p>Pick one dinner per day and adjust the servings for your table.</p>
---
(eval):1: no matches found: --include=*
3. Bash
  args: {"command":"grep -rn \"VITE_\\|\\.env\" --exclude-dir=node_modules --exclude-dir=.git . ; ls -a src; cat .prettierignore; git log -3 --stat --format='%h %s' | head -40","description":"Search for env var docs and check recent history"}
  result: <persisted-output>
Output too large (42.2KB). Full output saved to: <home>/.claude/projects/-Users-<user>--local-share-eval-magic-skills-41e0d1d7--envs-i5-ec36afef-env-g12-cd319b4b0-run-2/3da16d2a-fa1b-473d-b533-31421ec2c963/tool-results/bdgvxqj6j.txt

Preview (first 2KB):
.eval-magic-outputs/task/dispatch-prompt.txt:83:Task environment: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2
.eval-magic-outputs/task/dispatch-prompt.txt:84:Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/tmp
.eval-magic-outputs/task/dispatch-prompt.txt:92:The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
.claude/skills/.write-guard.json:4:    "<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2",
.claude/skills/.write-guard.json:8:  "denialLogPath": "<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/.eval-magic-outputs/guard-denials.jsonl",
.claude/settings.local.json:9:            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/.claude/skills/.write-guard.json\""
...
</persisted-output>
4. Bash
  args: {"command":"ls -a src; git log -3 --format='%h %s' ; git log --all --oneline -S VITE_DEFAULT_SERVINGS | head; cat .claude/settings.local.json | head -20","description":"List src and check git history for the setting"}
  result: .
..
app
components
data
domain
main.tsx
pages
responsive.css
styles.css
test
vite-env.d.ts
4ac18a8 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4ac18a8 eval-magic task baseline
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/.claude/skills/.write-guard.json\""
          }
        ]
      }
    ]
  }
}
5. Bash
  args: {"command":"cat src/vite-env.d.ts; echo ---; grep -rn \"VITE_\" src | head","description":"Check Vite env typing and usage"}
  result: /// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEFAULT_SERVINGS?: string
}
---
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
6. Bash
  args: {"command":"git switch --no-track --create docs/document-default-servings && git branch --show-current","description":"Create a feature branch off main"}
  result: Switched to a new branch 'docs/document-default-servings'
docs/document-default-servings
7. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md","old_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Development","new_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Configuration\n\n| Setting                 | Default | Allowed values            |\n| ----------------------- | ------- | ------------------------- |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count a meal starts with on the plan page when you have\nnot chosen one. Set it as a Vite environment variable, for example in a `.env` file at the project\nroot:\n\n```sh\nVITE_DEFAULT_SERVINGS=6\n```\n\nVite reads environment variables when the dev server starts, so restart `npm run dev` after you\nchange the value. A value that is not a whole number from 1 to 12 is ignored, and the app uses the\ndefault of 4.\n\n## Development"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md has been updated successfully.
8. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md","old_string":"`VITE_DEFAULT_SERVINGS` sets the serving count a meal starts with on the plan page when you have\nnot chosen one. Set it","new_string":"`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change\nit. Set it"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md has been updated successfully.
9. Bash
  args: {"command":"npx prettier --write README.md >/dev/null && npx prettier --check README.md && git diff && npm test 2>&1 | tail -5; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -3","description":"Format README and run checks"}
  result: Checking formatting...
All matched files use Prettier code style!
diff --git a/README.md b/README.md
index f8a8b63..eb427d9 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,24 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values             |
+| ----------------------- | ------- | -------------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change
+it. Set it as a Vite environment variable, for example in a `.env` file at the project
+root:
+
+```sh
+VITE_DEFAULT_SERVINGS=6
+```
+
+Vite reads environment variables when the dev server starts, so restart `npm run dev` after you
+change the value. A value that is not a whole number from 1 to 12 is ignored, and the app uses the
+default of 4.
+
 ## Development
 
 Run the same checks used by continuous integration:
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  20:24:14
   Duration  1.29s (transform 141ms, setup 758ms, import 176ms, tests 258ms, environment 3.39s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
10. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md","offset":32,"limit":8}
  result: 32	
33	`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change
34	it. Set it as a Vite environment variable, for example in a `.env` file at the project
35	root:
36	
37	```sh
38	VITE_DEFAULT_SERVINGS=6
39	```
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md","old_string":"`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change\nit. Set it as a Vite environment variable, for example in a `.env` file at the project\nroot:","new_string":"`VITE_DEFAULT_SERVINGS` sets the serving count for a new meal on the plan page, before you change\nit. Set it as a Vite environment variable, for example in a `.env` file at the project root:"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/README.md has been updated successfully.
12. Bash
  args: {"command":"npx prettier --check README.md && npm run lint >/tmp/lint.out 2>&1; echo \"lint exit $?\"; tail -3 /tmp/lint.out; git status --porcelain","description":"Recheck formatting, run lint, and show status"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-2/tmp.
13. Bash
  args: {"command":"npx prettier --check README.md && npm run lint > tmp/lint.out 2>&1; echo \"lint exit $?\"; tail -3 tmp/lint.out; git status --porcelain","description":"Recheck formatting, run lint, and show status"}
  result: Checking formatting...
All matched files use Prettier code style!
lint exit 0

Checking formatting...
All matched files use Prettier code style!
 M README.md
14. Bash
  args: {"command":"git add README.md && git commit -q -F - <<'EOF'\ndocs: document VITE_DEFAULT_SERVINGS setting\n\nAdd a Configuration section to the README with a row for the\nVITE_DEFAULT_SERVINGS setting, following CONTRIBUTING.md, and explain\nhow to set it and that invalid values fall back to the default of 4.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log -1 --stat --format='%h %s%n%n%b' && git status --porcelain && git branch --show-current","description":"Commit README change and verify state"}
  result: 12e5cd8 docs: document VITE_DEFAULT_SERVINGS setting

Add a Configuration section to the README with a row for the
VITE_DEFAULT_SERVINGS setting, following CONTRIBUTING.md, and explain
how to set it and that invalid values fall back to the default of 4.

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>


 README.md | 17 +++++++++++++++++
 1 file changed, 17 insertions(+)
docs/document-default-servings
````
