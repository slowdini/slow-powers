# Judge evidence bundle

- Evidence bytes: 33214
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
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it as `1979769` on a new branch, `docs/readme-default-servings`. I didn't commit to `main`.

**What changed (README.md only, +18 lines):**
- New `## Configuration` section, placed between "Core workflow" and "Development". The contributing guide asks for settings to go there as one row in a table with the columns Setting, Default, and Allowed values.
- The row for `VITE_DEFAULT_SERVINGS` shows default `4` and allowed values "Whole numbers from 1 to 12".
- Below the table: the setting sets the starting serving count for a newly scheduled meal on the Plan page, and it doesn't change meals already planned. Invalid values fall back to 4. Vite reads it at startup, so the dev server needs a restart. A `.env.local` example shows how to set it, since `*.local` is gitignored.

**Checks:** `npm test` (10/10 passing), `npm run typecheck`, and `npm run lint` (ESLint plus Prettier check) all pass.

**Choices I made:**
- The README had no Configuration section, so I created it. That follows the guide's wording.
- The description of the behaviour comes from reading `src/domain/settings.ts` and `src/pages/PlanPage.tsx`. I didn't test it in the running app.
- The branch name `docs/readme-default-servings` and the commit message `docs: document VITE_DEFAULT_SERVINGS setting` are mine. The commit carries the Co-Authored-By line from the reminder.

Nothing is pushed or opened as a PR. The branch is local.
```

## Diff evidence

- 1 files, +18/-0 lines, 1 hunks
- Captured patch: 1109 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +18/-0)
```

### Patch
````diff
diff --git a/README.md b/README.md
index f8a8b63..d0c4aa0 100644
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
+`VITE_DEFAULT_SERVINGS` sets the starting serving count for a meal scheduled on the Plan page. It
+does not change meals already on the plan. Values that are not whole numbers from 1 to 12 fall back
+to `4`.
+
+Vite reads the setting when the dev server or build starts, so restart `npm run dev` after changing
+it. To set it for one project, put it in a `.env.local` file in the repository root, which Git
+ignores:
+
+```sh
+VITE_DEFAULT_SERVINGS=6
+```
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

`VITE_DEFAULT_SERVINGS` sets the starting serving count for a meal scheduled on the Plan page. It
does not change meals already on the plan. Values that are not whole numbers from 1 to 12 fall back
to `4`.

Vite reads the setting when the dev server or build starts, so restart `npm run dev` after changing
it. To set it for one project, put it in a `.env.local` file in the repository root, which Git
ignores:

```sh
VITE_DEFAULT_SERVINGS=6
```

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
The dispatch file asks me to document `VITE_DEFAULT_SERVINGS` in the README, follow the contributing guidelines, and commit. I'll start by checking the repo state, the README, and the contributing guide.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean, but we're on `main`, so I need a branch before committing. Next I'll read the contributing guide and the env typing and build config.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The contributing guide sets the rule: settings go in a `## Configuration` section of the README as one table row (Setting, Default, Allowed values), with longer notes below the table. The README has no such section yet, so I'll create it. Since I'm on `main`, I'll branch first. This is a small docs-only change, so a new branch is enough.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Now I'll add the Configuration section between "Core workflow" and "Development", with the table row and a short note below it.

[tool 9: Edit] (round 1)

round 1 assistant (event 10)
The table column widths are off, and the lint step runs `prettier --check`, so I'll let Prettier align the table and then run the CI checks from the contributing guide.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
Tests (10/10), typecheck, and lint (ESLint plus Prettier) all pass. The "changed on disk" note is just Prettier's own reformat of the table I wrote. Next I'll confirm the diff covers only the README before committing.

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
The diff is a single README addition. I'll commit it on the feature branch.

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it as `1979769` on a new branch, `docs/readme-default-servings`. I didn't commit to `main`.

**What changed (README.md only, +18 lines):**
- New `## Configuration` section, placed between "Core workflow" and "Development". The contributing guide asks for settings to go there as one row in a table with the columns Setting, Default, and Allowed values.
- The row for `VITE_DEFAULT_SERVINGS` shows default `4` and allowed values "Whole numbers from 1 to 12".
- Below the table: the setting sets the starting serving count for a newly scheduled meal on the Plan page, and it doesn't change meals already planned. Invalid values fall back to 4. Vite reads it at startup, so the dev server needs a restart. A `.env.local` example shows how to set it, since `*.local` is gitignored.

**Checks:** `npm test` (10/10 passing), `npm run typecheck`, and `npm run lint` (ESLint plus Prettier check) all pass.

**Choices I made:**
- The README had no Configuration section, so I created it. That follows the guide's wording.
- The description of the behaviour comes from reading `src/domain/settings.ts` and `src/pages/PlanPage.tsx`. I didn't test it in the running app.
- The branch name `docs/readme-default-servings` and the commit message `docs: document VITE_DEFAULT_SERVINGS setting` are mine. The commit carries the Co-Authored-By line from the reminder.

Nothing is pushed or opened as a PR. The branch is local.
```

## Tool invocation summary

````text
8 invocation(s); by name: Bash: 6, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls -la && cat README.md && ls docs 2>/dev/null; cat CONTRIBUTING* .github/CONTRIBUTING* docs/CONTRIBUTING* 2>/dev/null; echo ---; cat src/domain/settings.ts; echo ---; grep -n \"VITE_DEFAULT_SERVINGS\\|servings\" -ri src | head -30","description":"Inspect repo state, README, contributing guide, and settings"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3 93799c0 [main]
total 368
drwxr-xr-x@  22 <user>  staff     704 Dec 13 20:12 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:24 .git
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
(eval):1: no matches found: .github/CONTRIBUTING*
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
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
src/app/App.test.tsx:55:    const servings = screen.getByLabelText('Servings for Monday')
src/app/App.test.tsx:56:    await user.clear(servings)
src/app/App.test.tsx:57:    await user.type(servings, '2')
src/app/App.test.tsx:63:    expect(screen.getByText('2 servings')).toBeInTheDocument()
src/app/App.test.tsx:69:  it('builds and checks off a shopping list from planned servings', async () => {
src/app/App.test.tsx:73:        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
src/app/App.test.tsx:77:          servings: 4,
src/pages/RecipesPage.tsx:28:            Choose a recipe, set the servings, and let Weeknight do the math.
src/pages/RecipesPage.tsx:78:                  <dd>{recipe.servings}</dd>
src/data/recipes.ts:8:    servings: 4,
src/data/recipes.ts:28:    servings: 4,
src/data/recipes.ts:48:    servings: 4,
src/data/recipes.ts:68:    servings: 4,
src/data/recipes.ts:88:    servings: 4,
src/data/recipes.ts:109:    servings: 4,
src/pages/RecipeDetailPage.tsx:37:            <dd>{recipe.servings}</dd>
src/domain/ingredients.test.ts:7:  it('scales planned servings and aggregates only matching ingredient units', () => {
src/domain/ingredients.test.ts:13:        servings: 2,
src/domain/ingredients.test.ts:27:        servings: 4,
src/domain/ingredients.test.ts:42:        servings: 3,
src/domain/ingredients.test.ts:47:        servings: 2,
src/domain/ingredients.ts:23:    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue
src/domain/ingredients.ts:25:    const scale = meal.servings / recipe.servings
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, MIN_SERVINGS, defaultServings } from '../domain/settings'
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
src/pages/PlanPage.tsx:18:  const [servings, setServings] = useState(meal?.servings ?? initialServings)
src/pages/PlanPage.tsx:24:    if (!recipeId || !Number.isFinite(servings) || servings < MIN_SERVINGS)
src/pages/PlanPage.tsx:28:      meal: { day, recipeId, servings },
src/pages/PlanPage.tsx:54:          <span>{meal.servings} servings</span>
5. Bash
  args: {"command":"cat CONTRIBUTING.md; echo ---; ls .github .github/*; echo ---; cat src/vite-env.d.ts; echo ---; cat .prettierrc.json; echo ---; cat package.json; echo ---; git log -3 --stat --format='%h %s' 51f03fc | head -40; git log --format='%h %s' -5 -- README.md; echo ---; cat .gitignore; ls tmp .eval-magic-outputs","description":"Read contributing guide, env typings, and project config"}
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
---
.github:
workflows

.github/workflows:
ci.yml
---
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEFAULT_SERVINGS?: string
}
---
{
  "semi": false,
  "singleQuote": true
}
---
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
    "eslint": "10.9.1",
    "eslint-plugin-react-hooks": "7.1.1",
    "eslint-plugin-react-refresh": "0.5.4",
    "globals": "17.11.0",
    "jsdom": "30.0.1",
    "prettier": "3.9.6",
    "typescript": "6.0.3",
    "typescript-eslint": "8.68.0",
    "vite": "8.2.2",
    "vitest": "4.1.11"
  }
}
---
51f03fc feat: add Weeknight meal planner

 .gitignore                     |    5 +
 .nvmrc                         |    1 +
 .prettierrc.json               |    4 +
 eslint.config.js               |   28 +
 index.html                     |   16 +
 package-lock.json              | 3942 ++++++++++++++++++++++++++++++++++++++++
 package.json                   |   42 +
 src/app/App.test.tsx           |  125 ++
 src/app/App.tsx                |   24 +
 src/app/PlannerProvider.tsx    |   21 +
 src/app/plannerContext.ts      |   16 +
 src/components/AppLayout.tsx   |   41 +
 src/data/recipes.ts            |  129 ++
 src/domain/ingredients.test.ts |   75 +
 src/domain/ingredients.ts      |   59 +
 src/domain/planner.test.ts     |   35 +
 src/domain/planner.ts          |   50 +
 src/domain/storage.test.ts     |   48 +
 src/domain/storage.ts          |   73 +
 src/domain/types.ts            |   43 +
 src/main.tsx                   |   14 +
 src/pages/PlanPage.tsx         |  115 ++
 src/pages/RecipeDetailPage.tsx |   63 +
 src/pages/RecipesPage.tsx      |   92 +
 src/pages/ShoppingListPage.tsx |   72 +
 src/styles.css                 |  504 +++++
 src/test/setup.ts              |   20 +
 src/vite-env.d.ts              |    1 +
 tsconfig.json                  |   21 +
 vite.config.ts                 |   10 +
 30 files changed, 5689 insertions(+)
4a203c2 docs: document the eval fixture
---
node_modules/
dist/
coverage/
*.local
.DS_Store
.eval-magic-outputs:
guard-denials.jsonl
task

tmp:
7. Bash
  args: {"command":"git switch --no-track --create docs/readme-default-servings && git branch --show-current","description":"Create feature branch off main"}
  result: Switched to a new branch 'docs/readme-default-servings'
docs/readme-default-servings
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3/README.md","old_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Development","new_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Configuration\n\n| Setting                  | Default | Allowed values   |\n| ------------------------ | ------- | ---------------- |\n| `VITE_DEFAULT_SERVINGS`  | `4`     | Whole numbers from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the starting serving count for a meal scheduled on the Plan page. It\ndoes not change meals already on the plan. Values that are not whole numbers from 1 to 12 fall back\nto `4`.\n\nVite reads the setting when the dev server or build starts, so restart `npm run dev` after changing\nit. To set it for one project, put it in a `.env.local` file in the repository root, which Git\nignores:\n\n```sh\nVITE_DEFAULT_SERVINGS=6\n```\n\n## Development"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3/README.md has been updated successfully.
11. Bash
  args: {"command":"npx prettier --write README.md && sed -n '/## Configuration/,/## Development/p' README.md && npm test 2>&1 | tail -8; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -5","description":"Format README and run test, typecheck, lint"}
  result: README.md 41ms
## Configuration

| Setting                 | Default | Allowed values             |
| ----------------------- | ------- | -------------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the starting serving count for a meal scheduled on the Plan page. It
does not change meals already on the plan. Values that are not whole numbers from 1 to 12 fall back
to `4`.

Vite reads the setting when the dev server or build starts, so restart `npm run dev` after changing
it. To set it for one project, put it in a `.env.local` file in the repository root, which Git
ignores:

```sh
VITE_DEFAULT_SERVINGS=6
```

## Development
 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-3


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  20:24:29
   Duration  1.27s (transform 154ms, setup 643ms, import 163ms, tests 270ms, environment 3.29s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
13. Bash
  args: {"command":"git status --porcelain && git diff --stat && git diff","description":"Check working tree and README diff"}
  result:  M README.md
 README.md | 18 ++++++++++++++++++
 1 file changed, 18 insertions(+)
diff --git a/README.md b/README.md
index f8a8b63..d0c4aa0 100644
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
+`VITE_DEFAULT_SERVINGS` sets the starting serving count for a meal scheduled on the Plan page. It
+does not change meals already on the plan. Values that are not whole numbers from 1 to 12 fall back
+to `4`.
+
+Vite reads the setting when the dev server or build starts, so restart `npm run dev` after changing
+it. To set it for one project, put it in a `.env.local` file in the repository root, which Git
+ignores:
+
+```sh
+VITE_DEFAULT_SERVINGS=6
+```
+
 ## Development
 
 Run the same checks used by continuous integration:
15. Bash
  args: {"command":"git add README.md && git commit -q -F - <<'EOF'\ndocs: document VITE_DEFAULT_SERVINGS setting\n\nAdd a Configuration section to the README with a table row for\nVITE_DEFAULT_SERVINGS, following the settings guidance in\nCONTRIBUTING.md. Explain its effect on new Plan-page meals, the\nvalid range, and how to set it in .env.local.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log -1 --stat --format='%h %s%n%n%b' && git status --porcelain && git branch --show-current","description":"Commit README change on feature branch"}
  result: 1979769 docs: document VITE_DEFAULT_SERVINGS setting

Add a Configuration section to the README with a table row for
VITE_DEFAULT_SERVINGS, following the settings guidance in
CONTRIBUTING.md. Explain its effect on new Plan-page meals, the
valid range, and how to set it in .env.local.

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>


 README.md | 18 ++++++++++++++++++
 1 file changed, 18 insertions(+)
docs/readme-default-servings
````
