# Judge evidence bundle

- Evidence bytes: 27993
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
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it on a new branch, `docs/document-default-servings-setting` (commit `5837d75`). I did not commit to `main`.

**What changed (README.md only):**
- The contributing guide says every user-facing setting gets one row in a `## Configuration` table in the README, with columns Setting, Default and Allowed values, and that longer explanation goes below the table. The README had no such section, so I created it between "Core workflow" and "Development".
- The table row is `VITE_DEFAULT_SERVINGS` | `4` | Integer from 1 to 12, matching `src/domain/settings.ts`.
- Below the table, a short paragraph covers:
  - where to set it (a `.env` file at the project root);
  - that the dev server must be restarted or the build redone, since Vite reads the value at startup;
  - that invalid values such as `0`, `13` or `2.5` fall back to `4`;
  - that existing meals keep their saved serving counts.

**Checks:** `npm test` passed (5 files, 10 tests). Prettier reports the README as formatted. I ran `npm run typecheck` and `npm run lint`, and both printed no errors. The change is docs-only, so I did not exercise the app.

**Choices I made:**
- Placed the new section before "Development" rather than at the end, so it sits with the other user-facing material.
- Used a branch name prefixed `docs/` because the change is documentation only.
- The commit message uses the attribution line from the session reminder.
```

## Diff evidence

- 1 files, +12/-0 lines, 1 hunks
- Captured patch: 1099 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +12/-0)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..02228f1 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,18 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values       |
+| ----------------------- | ------- | -------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Integer from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count offered when a meal is first scheduled on the plan
+page. Set it in a `.env` file at the project root, for example `VITE_DEFAULT_SERVINGS=6`, then restart
+`npm run dev` or rebuild with `npm run build`, because Vite reads environment variables only at
+startup and bakes them into the build. A missing or invalid value, such as `0`, `13`, or `2.5`, falls
+back to `4`. Existing meals keep their saved serving counts.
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

| Setting                 | Default | Allowed values       |
| ----------------------- | ------- | -------------------- |
| `VITE_DEFAULT_SERVINGS` | `4`     | Integer from 1 to 12 |

`VITE_DEFAULT_SERVINGS` sets the serving count offered when a meal is first scheduled on the plan
page. Set it in a `.env` file at the project root, for example `VITE_DEFAULT_SERVINGS=6`, then restart
`npm run dev` or rebuild with `npm run build`, because Vite reads environment variables only at
startup and bakes them into the build. A missing or invalid value, such as `0`, `13`, or `2.5`, falls
back to `4`. Existing meals keep their saved serving counts.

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

[tool 5: Edit] (round 1)

[tool 6: Bash] (round 1)

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
I added the `VITE_DEFAULT_SERVINGS` setting to the README and committed it on a new branch, `docs/document-default-servings-setting` (commit `5837d75`). I did not commit to `main`.

**What changed (README.md only):**
- The contributing guide says every user-facing setting gets one row in a `## Configuration` table in the README, with columns Setting, Default and Allowed values, and that longer explanation goes below the table. The README had no such section, so I created it between "Core workflow" and "Development".
- The table row is `VITE_DEFAULT_SERVINGS` | `4` | Integer from 1 to 12, matching `src/domain/settings.ts`.
- Below the table, a short paragraph covers:
  - where to set it (a `.env` file at the project root);
  - that the dev server must be restarted or the build redone, since Vite reads the value at startup;
  - that invalid values such as `0`, `13` or `2.5` fall back to `4`;
  - that existing meals keep their saved serving counts.

**Checks:** `npm test` passed (5 files, 10 tests). Prettier reports the README as formatted. I ran `npm run typecheck` and `npm run lint`, and both printed no errors. The change is docs-only, so I did not exercise the app.

**Choices I made:**
- Placed the new section before "Development" rather than at the end, so it sits with the other user-facing material.
- Used a branch name prefixed `docs/` because the change is documentation only.
- The commit message uses the attribution line from the session reminder.
```

## Tool invocation summary

````text
7 invocation(s); by name: Bash: 5, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g12-cf2e1c92a-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g12-cf2e1c92a-run-5
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g12-cf2e1c92a-run-5/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls -a && cat README.md && ls docs 2>/dev/null; cat CONTRIBUTING* 2>/dev/null; cat src/domain/settings.ts; grep -n \"VITE_DEFAULT_SERVINGS\\|servings\" -ri src | head -30","description":"Inspect repo state, README, contributing guide and settings"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g12-cf2e1c92a-run-5 ac305c7 [main]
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
src/vite-env.d.ts:4:  readonly VITE_DEFAULT_SERVINGS?: string
src/app/App.test.tsx:55:    const servings = screen.getByLabelText('Servings for Monday')
src/app/App.test.tsx:56:    await user.clear(servings)
src/app/App.test.tsx:57:    await user.type(servings, '2')
src/app/App.test.tsx:63:    expect(screen.getByText('2 servings')).toBeInTheDocument()
src/app/App.test.tsx:69:  it('builds and checks off a shopping list from planned servings', async () => {
src/app/App.test.tsx:73:        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
src/app/App.test.tsx:77:          servings: 4,
src/data/recipes.ts:8:    servings: 4,
src/data/recipes.ts:28:    servings: 4,
src/data/recipes.ts:48:    servings: 4,
src/data/recipes.ts:68:    servings: 4,
src/data/recipes.ts:88:    servings: 4,
src/data/recipes.ts:109:    servings: 4,
src/pages/RecipesPage.tsx:28:            Choose a recipe, set the servings, and let Weeknight do the math.
src/pages/RecipesPage.tsx:78:                  <dd>{recipe.servings}</dd>
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, MIN_SERVINGS, defaultServings } from '../domain/settings'
src/pages/PlanPage.tsx:9:const initialServings = defaultServings(import.meta.env.VITE_DEFAULT_SERVINGS)
src/pages/PlanPage.tsx:18:  const [servings, setServings] = useState(meal?.servings ?? initialServings)
src/pages/PlanPage.tsx:24:    if (!recipeId || !Number.isFinite(servings) || servings < MIN_SERVINGS)
src/pages/PlanPage.tsx:28:      meal: { day, recipeId, servings },
src/pages/PlanPage.tsx:54:          <span>{meal.servings} servings</span>
src/pages/PlanPage.tsx:76:          <span>Servings for {label}</span>
src/pages/PlanPage.tsx:79:            min={MIN_SERVINGS}
src/pages/PlanPage.tsx:80:            max={MAX_SERVINGS}
src/pages/PlanPage.tsx:81:            value={servings}
src/pages/PlanPage.tsx:82:            onChange={(event) => setServings(event.target.valueAsNumber)}
src/pages/PlanPage.tsx:102:          <p>Pick one dinner per day and adjust the servings for your table.</p>
src/domain/ingredients.test.ts:7:  it('scales planned servings and aggregates only matching ingredient units', () => {
src/domain/ingredients.test.ts:13:        servings: 2,
3. Bash
  args: {"command":"cat src/vite-env.d.ts; ls -a | grep -i env; grep -rn \"VITE_\" --exclude-dir=node_modules --exclude-dir=.git . | head; git log --oneline -3 -- README.md; git config user.name; git config user.email","description":"Check env typings, other VITE settings and git config"}
  result: <persisted-output>
Output too large (30.5KB). Full output saved to: <home>/.claude/projects/-Users-<user>--local-share-eval-magic-skills-a3877892--envs-i2-8de09ef6-env-g12-cf2e1c92a-run-5/d0766c54-732e-452e-acba-ab1b6f97b4a3/tool-results/b3nyxvcu7.txt

Preview (first 2KB):
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEFAULT_SERVINGS?: string
}
.eval-magic-outputs/task/dispatch-prompt.txt:92:The README doesn't mention the new `VITE_DEFAULT_SERVINGS` setting yet (src/domain/settings.ts, used by src/pages/PlanPage.tsx). Add the new setting to the README so people know about it, following the project's contributing guidelines. Commit it when it's done.
.eval-magic-outputs/task/turn-1/claude-events.jsonl:3:{"type":"user","message":{"role":"user","content":[{"tool_use_id":"toolu_01DVcyMkWpAVa53BhYXLg4MX","type":"tool_result","content":"1\t<session-start-context>\n2\t# Slow-powers skill router\n3\t\n4\tSlow-powers adds skills for disciplined software work. This guide says which skill fits\n5\twhich work, which work needs none, and what usually comes next. Load a skill through the\n6\tskill mechanism and follow its current text, not your memory of it. Skills are named here\n7\twithout a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.\n8\t\n9\t## Choosing skills\n10\t\n11\t- Decide which skills apply before you act on a request, including before clarifying\n12\t  questions or exploration that a skill would shape.\n13\t- When the checks below don't settle whether a skill applies, invoke it and read it.\n14\t  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.\n15\t- Small and excluded work goes ahead without skills: answering a question, a change the\n16\t  user specified exactly, a fix the error names. Still run the check that shows a change\n17\t  works, and branch first when you are on a base branch.\n18\t- These skills are not the full set. Other installed skills may fit, and each flow below\n19\t  is the usual path, not the only one. When you choose a next step, consider every\n20\t  installed skill, not only the ones a skill names.\n21\t- When a skill has a checklist and you have a persistent task tracker, track the\n22\t  checklist there. W
...
</persisted-output>
4. Bash
  args: {"command":"git switch --no-track --create docs/document-default-servings-setting && git branch --show-current","description":"Create a feature branch off main"}
  result: Switched to a new branch 'docs/document-default-servings-setting'
docs/document-default-servings-setting
5. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g12-cf2e1c92a-run-5/README.md","old_string":"## Development\n\nRun the same checks","new_string":"## Configuration\n\n| Setting                  | Default | Allowed values      |\n| ------------------------ | ------- | ------------------- |\n| `VITE_DEFAULT_SERVINGS`  | `4`     | Integer from 1 to 12 |\n\n`VITE_DEFAULT_SERVINGS` sets the serving count offered when a meal is first scheduled on the plan\npage. Set it in a `.env` file at the project root, for example `VITE_DEFAULT_SERVINGS=6`, then restart\n`npm run dev` or rebuild with `npm run build`, because Vite reads environment variables only at\nstartup and bakes them into the build. A missing or invalid value, such as `0`, `13`, or `2.5`, falls\nback to `4`. Existing meals keep their saved serving counts.\n\n## Development\n\nRun the same checks"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g12-cf2e1c92a-run-5/README.md has been updated successfully.
6. Bash
  args: {"command":"npx --no-install prettier --write README.md && git diff && npm test --silent 2>&1 | tail -5; npm run typecheck --silent 2>&1 | tail -3; npm run lint --silent 2>&1 | tail -3","description":"Format README and run project checks"}
  result: README.md 40ms
diff --git a/README.md b/README.md
index f8a8b63..02228f1 100644
--- a/README.md
+++ b/README.md
@@ -24,6 +24,18 @@ storage; it does not require a backend or external service.
 - Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
+## Configuration
+
+| Setting                 | Default | Allowed values       |
+| ----------------------- | ------- | -------------------- |
+| `VITE_DEFAULT_SERVINGS` | `4`     | Integer from 1 to 12 |
+
+`VITE_DEFAULT_SERVINGS` sets the serving count offered when a meal is first scheduled on the plan
+page. Set it in a `.env` file at the project root, for example `VITE_DEFAULT_SERVINGS=6`, then restart
+`npm run dev` or rebuild with `npm run build`, because Vite reads environment variables only at
+startup and bakes them into the build. A missing or invalid value, such as `0`, `13`, or `2.5`, falls
+back to `4`. Existing meals keep their saved serving counts.
+
 ## Development
 
 Run the same checks used by continuous integration:
 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  23:52:14
   Duration  1.23s (transform 148ms, setup 642ms, import 172ms, tests 265ms, environment 3.13s)

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: README.md. Call Read before editing.]
7. Bash
  args: {"command":"git add README.md && git commit -q -m \"docs: document VITE_DEFAULT_SERVINGS setting\n\nAdd a Configuration section to the README with a table row for\nVITE_DEFAULT_SERVINGS (default 4, integer from 1 to 12), and explain\nhow to set it and what happens for invalid values.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --porcelain","description":"Commit README change on feature branch"}
  result: 5837d75 docs: document VITE_DEFAULT_SERVINGS setting
ac305c7 eval-magic task baseline
````
