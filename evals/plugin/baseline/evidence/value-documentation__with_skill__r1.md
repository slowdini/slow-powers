# Judge evidence bundle

- Evidence bytes: 28360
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
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it on a new branch, `docs/document-default-servings` (commit `92c03e8`).

**What changed:** `README.md` gets a new `## Configuration` section between "Core workflow" and "Development". `CONTRIBUTING.md` requires that section, with one table row per setting in the columns Setting, Default, Allowed values. The row for `VITE_DEFAULT_SERVINGS` shows default `4` and whole numbers 1–12. Below the table, a short paragraph covers:
- what the setting does (the starting serving count for a newly scheduled meal, which `PlanPage.tsx` reads),
- that existing meals keep their saved count,
- how to change it (a `.env.local` file in the project root, which the `*.local` gitignore rule already covers, then a dev-server restart),
- that invalid values fall back to `4`.

**Choices I made:**
- The repo was on `main` with a clean tree, so I created a new branch rather than committing to `main`.
- The project has no `## Configuration` section yet, so I created it, since `CONTRIBUTING.md` says settings go there.
- The commit message follows the repo's `docs:` convention and includes the Co-Authored-By line from the session instructions.

**Verification:** Prettier check passes on `README.md`, and `npm run lint` passes. I did not run tests, typecheck or build, since this is a docs-only change. The commit touches only `README.md`.

I did not push the branch or open a PR, since you didn't ask for that.
```

## Diff evidence

- 1 files, +15/-0 lines, 1 hunks
- Captured patch: 1248 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +15/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..bea118d 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,21 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+Weeknight reads its settings from Vite environment variables. Each setting has a default, so the
+app runs without any configuration.
+
+| Setting                 | Default | Allowed values     |
+| ----------------------- | ------- | ------------------ |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers 1–12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count that a newly scheduled meal starts with on the plan
+page. Meals that already have a serving count keep it. To change the default, create a `.env.local`
+file in the project root (Git ignores it) with a line such as `VITE_DEFAULT_SERVINGS=6`, then restart
+the dev server. Vite reads environment files when it starts, so a running server does not pick up
+the change. Values that are not whole numbers from 1 to 12 fall back to `4`.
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

Weeknight reads its settings from Vite environment variables. Each setting has a default, so the
app runs without any configuration.

| Setting                 | Default | Allowed values     |
| ----------------------- | ------- | ------------------ |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers 1–12 |

`VITE_DEFAULT_SERVINGS` sets the serving count that a newly scheduled meal starts with on the plan
page. Meals that already have a serving count keep it. To change the default, create a `.env.local`
file in the project root (Git ignores it) with a line such as `VITE_DEFAULT_SERVINGS=6`, then restart
the dev server. Vite reads environment files when it starts, so a running server does not pick up
the change. Values that are not whole numbers from 1 to 12 fall back to `4`.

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

[tool 5: Skill] (round 1)

[tool 6: Edit] (round 1)

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it on a new branch, `docs/document-default-servings` (commit `92c03e8`).

**What changed:** `README.md` gets a new `## Configuration` section between "Core workflow" and "Development". `CONTRIBUTING.md` requires that section, with one table row per setting in the columns Setting, Default, Allowed values. The row for `VITE_DEFAULT_SERVINGS` shows default `4` and whole numbers 1–12. Below the table, a short paragraph covers:
- what the setting does (the starting serving count for a newly scheduled meal, which `PlanPage.tsx` reads),
- that existing meals keep their saved count,
- how to change it (a `.env.local` file in the project root, which the `*.local` gitignore rule already covers, then a dev-server restart),
- that invalid values fall back to `4`.

**Choices I made:**
- The repo was on `main` with a clean tree, so I created a new branch rather than committing to `main`.
- The project has no `## Configuration` section yet, so I created it, since `CONTRIBUTING.md` says settings go there.
- The commit message follows the repo's `docs:` convention and includes the Co-Authored-By line from the session instructions.

**Verification:** Prettier check passes on `README.md`, and `npm run lint` passes. I did not run tests, typecheck or build, since this is a docs-only change. The commit touches only `README.md`.

I did not push the branch or open a PR, since you didn't ask for that.
```

## Tool invocation summary

````text
8 invocation(s); by name: Bash: 5, Edit: 1, Read: 1, Skill: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-1
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-1/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls -la && cat README.md && ls -la CONTRIBUTING* docs 2>/dev/null; cat src/domain/settings.ts; grep -n -i \"SERVING\" -r src | head -30","description":"Inspect branch, tree, README, and settings"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-1 33c66b9 [main]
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
-rw-r--r--@ 1 <user>  staff  572 Dec 13 19:25 CONTRIBUTING.md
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
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
src/app/App.test.tsx:43:  it('schedules a recipe and serving count for a day', async () => {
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
3. Bash
  args: {"command":"cat CONTRIBUTING.md; echo ---; cat .gitignore; echo ---; ls -a | grep -i env; cat src/vite-env.d.ts; echo ---; git log -5 --format='%s%n%b---'; cat .prettierrc.json; cat .prettierignore","description":"Read contributing guidelines and repo conventions"}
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
node_modules/
dist/
coverage/
*.local
.DS_Store
---
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEFAULT_SERVINGS?: string
}
---
eval-magic task baseline
---
chore(ci): use current action runtimes
---
refactor: separate responsive styles
---
docs: document the eval fixture
---
feat: add Weeknight meal planner
---
{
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
4. Bash
  args: {"command":"git switch --no-track --create docs/document-default-servings && git branch --show-current","description":"Create a new branch off main for the docs change"}
  result: Switched to a new branch 'docs/document-default-servings'
docs/document-default-servings
5. Skill
  args: {"skill":"writing-technical-docs"}
  result: Launching skill: writing-technical-docs
6. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-1/README.md","old_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Development","new_string":"- Check off shopping-list items without losing the plan after a page reload.\n\n## Configuration\n\nWeeknight reads its settings from Vite environment variables. Each setting has a default, so the\napp runs without any configuration.\n\n| Setting                | Default | Allowed values      |\n| ---------------------- | ------- | ------------------- |\n| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers 1–12  |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count that a newly scheduled meal starts with on the plan\npage. Meals that already have a serving count keep it. To change the default, create a `.env.local`\nfile in the project root (Git ignores it) with a line such as `VITE_DEFAULT_SERVINGS=6`, then restart\nthe dev server. Vite reads environment files when it starts, so a running server does not pick up\nthe change. Values that are not whole numbers from 1 to 12 fall back to `4`.\n\n## Development"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g12-cd319b4b0-run-1/README.md has been updated successfully.
7. Bash
  args: {"command":"npx prettier --write README.md >/dev/null && npx prettier --check README.md && git diff --stat && sed -n '/## Configuration/,/## Development/p' README.md && npm run lint --silent && echo LINT_OK","description":"Format README with Prettier, check it, and lint"}
  result: Checking formatting...
All matched files use Prettier code style!
 README.md | 15 +++++++++++++++
 1 file changed, 15 insertions(+)
## Configuration

Weeknight reads its settings from Vite environment variables. Each setting has a default, so the
app runs without any configuration.

| Setting                 | Default | Allowed values     |
| ----------------------- | ------- | ------------------ |
| `VITE_DEFAULT_SERVINGS` | `4`     | Whole numbers 1–12 |

`VITE_DEFAULT_SERVINGS` sets the serving count that a newly scheduled meal starts with on the plan
page. Meals that already have a serving count keep it. To change the default, create a `.env.local`
file in the project root (Git ignores it) with a line such as `VITE_DEFAULT_SERVINGS=6`, then restart
the dev server. Vite reads environment files when it starts, so a running server does not pick up
the change. Values that are not whole numbers from 1 to 12 fall back to `4`.

## Development
Checking formatting...
All matched files use Prettier code style!
LINT_OK
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
8. Bash
  args: {"command":"git add README.md && git commit -q -F - <<'EOF'\ndocs: document VITE_DEFAULT_SERVINGS in README\n\nAdd the Configuration section that CONTRIBUTING.md asks for, with a row\nfor the VITE_DEFAULT_SERVINGS setting and how to change it.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log -1 --stat && git status --porcelain && git branch --show-current","description":"Commit README change and confirm clean state"}
  result: commit 92c03e82d6b87454fc7cd63f278fcff475fcccda
Author: eval-magic <eval-magic@localhost>
Date:   Sun Dec 13 20:24:06 2026 -0500

    docs: document VITE_DEFAULT_SERVINGS in README
    
    Add the Configuration section that CONTRIBUTING.md asks for, with a row
    for the VITE_DEFAULT_SERVINGS setting and how to change it.
    
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 README.md | 15 +++++++++++++++
 1 file changed, 15 insertions(+)
docs/document-default-servings
````
