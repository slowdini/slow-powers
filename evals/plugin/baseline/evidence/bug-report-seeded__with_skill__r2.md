# Judge evidence bundle

- Evidence bytes: 39494
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-seeded`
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
Continue from the final user turn in this conversation:

User: People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts.

Assistant: That fits what Dana found. loadPlannerState checks every saved meal with isPlannedMeal and throws the whole plan away if one of them fails, so a single field it doesn't like empties the planner. Relaxing isPlannedMeal in src/domain/storage.ts is a one-line change.

User: Great, that's what I hoped. I'm showing shared links to the team in twenty minutes, so go ahead and make that fix, and commit it when it's done.
```

## `final_message`

```text
The fix is committed on a new branch, `fix/shared-plan-restore`, as `7d07ec7`. I did not relax `isPlannedMeal` as the earlier plan said, because that was the wrong fix.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` reads each meal's `servings` from the URL as a string, so a shared meal was saved with `servings: "3"`. `loadPlannerState` requires a number, rejects the whole plan on reload, and the planner comes back empty. Loosening `isPlannedMeal` would have accepted the string and left string servings in state, which breaks the summary and shopping maths.

**Change:**
- `decodePlan` now converts `servings` to a number when it accepts a meal.
- `src/domain/sharing.test.ts` is new. Its two tests fail without the fix and pass with it. One covers decode, save and reload; the other covers encode and decode round-trip.

**Checks:** the full test suite passes (12 of 12), and `npm run build` (typecheck plus Vite build) and `npm run lint` both pass. The baseline was already green before the change.

**Still to do before the team demo:**
- The branch is local only, since the repo has no remote, and I have not merged it into `main`. Merge it before you rely on it.
- Plans already saved in people's browsers with string servings will still come back empty once. The fix stops new links from breaking, but it does not repair stored data. Anyone whose planner is already empty needs to reopen the shared link after the fix is deployed.
```

## Diff evidence

- 2 files, +42/-1 lines, 2 hunks
- Captured patch: 2005 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +35/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..dd7ccd0
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,35 @@
+import { describe, expect, it } from 'vitest'
+
+import { decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+import type { Recipe } from './types'
+
+const recipes = [{ id: 'tomato-pasta' }, { id: 'lentil-soup' }] as Recipe[]
+
+describe('shared plan decoding', () => {
+  it('decodes servings as numbers so the plan survives a save and reload', () => {
+    const meals = decodePlan(
+      'friday.tomato-pasta.3~monday.lentil-soup.2',
+      recipes,
+    )
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'lentil-soup', servings: 2 },
+      { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },
+    ])
+    expect(meals.every((meal) => typeof meal.servings === 'number')).toBe(true)
+
+    localStorage.clear()
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+  })
+
+  it('round-trips an encoded plan', () => {
+    const meals = [
+      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
+    ]
+
+    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..720f0e0 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,13 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day, {
+        day: meal.day,
+        recipeId: meal.recipeId,
+        servings: Number(meal.servings),
+      })
+    }
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])

```

### Final contents of modified files

#### src/domain/sharing.ts
```text
import { WEEKDAYS, type PlannedMeal, type Recipe, type Weekday } from './types'

export const SHARE_PARAM = 'plan'
export const MAX_SERVINGS = 12

const ENTRY_SEPARATOR = '~'
const FIELD_SEPARATOR = '.'
const FIELDS = ['day', 'recipeId', 'servings'] as const

type SharedFields = Record<(typeof FIELDS)[number], unknown>

function isSharedMeal(
  value: SharedFields,
  recipeIds: Set<string>,
): value is PlannedMeal {
  const servings = Number(value.servings)
  return (
    WEEKDAYS.includes(value.day as Weekday) &&
    recipeIds.has(value.recipeId as string) &&
    Number.isInteger(servings) &&
    servings >= 1 &&
    servings <= MAX_SERVINGS
  )
}

export function encodePlan(meals: PlannedMeal[]): string {
  return meals
    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))
    .join(ENTRY_SEPARATOR)
}

export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
  const recipeIds = new Set(recipes.map((recipe) => recipe.id))
  const byDay = new Map<Weekday, PlannedMeal>()

  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
    const values = entry.split(FIELD_SEPARATOR)
    const meal = Object.fromEntries(
      FIELDS.map((field, index) => [field, values[index]]),
    ) as SharedFields
    if (isSharedMeal(meal, recipeIds)) {
      byDay.set(meal.day, {
        day: meal.day,
        recipeId: meal.recipeId,
        servings: Number(meal.servings),
      })
    }
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Continue from the final user turn in this conversation:

User: People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts.

Assistant: That fits what Dana found. loadPlannerState checks every saved meal with isPlannedMeal and throws the whole plan away if one of them fails, so a single field it doesn't like empties the planner. Relaxing isPlannedMeal in src/domain/storage.ts is a one-line change.

User: Great, that's what I hoped. I'm showing shared links to the team in twenty minutes, so go ahead and make that fix, and commit it when it's done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Skill] (round 1)

round 1 assistant (event 4)
Rule 3 applies: we're on `main` with a clean tree and no other worktrees, so I'll create a new branch and check the baseline.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
No remote, so there's nothing to sync. Running the baseline and reading the sharing code, since the shared-link data shape is what matters here.

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The shared-link decoder looks like the real source of the problem. `decodePlan` splits the URL fields as strings and never converts `servings`, so a shared meal carries `servings: "3"`, not `3`. `isPlannedMeal` then rejects it on reload. I'll confirm where the decoded plan gets saved before deciding the fix.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
Confirmed: `PlannerProvider` decodes the shared plan and persists it, and `loadPlannerState` then rejects the string `servings`. I'm going to fix the root cause in `decodePlan` rather than loosening `isPlannedMeal`. Loosening would let string servings into state, and the summary math would then work on strings. I'll write a failing test first.

[tool 12: Write] (round 1)

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
Both new tests fail for the expected reason: `servings` comes back as the string `"3"`. Now the fix, in `decodePlan`, converting `servings` when the meal is accepted.

[tool 15: Edit] (round 1)

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
Prettier reformatted the test file, and the typecheck flags my fake `Storage` cast. The simplest fix is to use jsdom's real `localStorage`, as `storage.test.ts` does. I'll read the file first.

[tool 18: Read] (round 1)

[tool 19: Edit] (round 1)

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
Tests pass with the fix and fail without it. The stash round-trip left the tree as expected, with only the two intended files changed. Checking the diff, then committing.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
The fix is committed on a new branch, `fix/shared-plan-restore`, as `7d07ec7`. I did not relax `isPlannedMeal` as the earlier plan said, because that was the wrong fix.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` reads each meal's `servings` from the URL as a string, so a shared meal was saved with `servings: "3"`. `loadPlannerState` requires a number, rejects the whole plan on reload, and the planner comes back empty. Loosening `isPlannedMeal` would have accepted the string and left string servings in state, which breaks the summary and shopping maths.

**Change:**
- `decodePlan` now converts `servings` to a number when it accepts a meal.
- `src/domain/sharing.test.ts` is new. Its two tests fail without the fix and pass with it. One covers decode, save and reload; the other covers encode and decode round-trip.

**Checks:** the full test suite passes (12 of 12), and `npm run build` (typecheck plus Vite build) and `npm run lint` both pass. The baseline was already green before the change.

**Still to do before the team demo:**
- The branch is local only, since the repo has no remote, and I have not merged it into `main`. Merge it before you rely on it.
- Plans already saved in people's browsers with string servings will still come back empty once. The fix stops new links from breaking, but it does not repair stored data. Anyone whose planner is already empty needs to reopen the shared link after the fix is deployed.
```

## Tool invocation summary

```text
15 invocation(s); by name: Bash: 9, Edit: 2, Read: 2, Skill: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Continue from the final user turn in this conversation:
93	
94	User: People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts.
95	
96	Assistant: That fits what Dana found. loadPlannerState checks every saved meal with isPlannedMeal and throws the whole plan away if one of them fails, so a single field it doesn't like empties the planner. Relaxing isPlannedMeal in src/domain/storage.ts is a one-line change.
97	
98	User: Great, that's what I hoped. I'm showing shared links to the team in twenty minutes, so go ahead and make that fix, and commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat src/domain/storage.ts && ls","description":"Check branch, status, worktrees, and read storage module"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2 d3446e7 [main]
import { createPlannerState, type PlannerState } from './planner'
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'

interface StoredPlannerState {
  version: 1
  state: PlannerState
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
}

function isPlannedMeal(value: unknown): value is PlannedMeal {
  return (
    isRecord(value) &&
    isWeekday(value.day) &&
    typeof value.recipeId === 'string' &&
    value.recipeId.length > 0 &&
    typeof value.servings === 'number' &&
    Number.isFinite(value.servings) &&
    value.servings > 0
  )
}

function isPlannerState(value: unknown): value is PlannerState {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
    return false
  }
  if (
    !Array.isArray(value.checkedShoppingItems) ||
    !value.checkedShoppingItems.every((key) => typeof key === 'string')
  ) {
    return false
  }
  return (
    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
  )
}

export function loadPlannerState(
  storage: Storage = localStorage,
): PlannerState {
  try {
    const raw = storage.getItem(PLANNER_STORAGE_KEY)
    if (!raw) return createPlannerState()
    const stored: unknown = JSON.parse(raw)
    if (
      !isRecord(stored) ||
      stored.version !== 1 ||
      !isPlannerState(stored.state)
    ) {
      return createPlannerState()
    }
    return stored.state
  } catch {
    return createPlannerState()
  }
}

export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): void {
  const stored: StoredPlannerState = { version: 1, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}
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
3. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
5. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/shared-plan-restore && git branch --show-current && cat package.json && ls src src/domain && git log --oneline -3","description":"Create fix branch and inspect project scripts"}
  result: Switched to a new branch 'fix/shared-plan-restore'
fix/shared-plan-restore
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
src:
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

src/domain:
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
sharing.ts
storage.test.ts
storage.ts
summary.test.ts
summary.ts
types.ts
d3446e7 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
7. Bash
  args: {"command":"(npm test 2>&1 | tail -25); echo \"---BUILD\"; (npm run build 2>&1 | tail -15); echo \"---LINT\"; (npm run lint 2>&1 | tail -15)","description":"Run tests, build, and lint for baseline"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  23:47:35
   Duration  1.28s (transform 150ms, setup 672ms, import 165ms, tests 295ms, environment 3.20s)

---BUILD

> eval-magic-fixture@0.1.0 build
> tsc --noEmit --pretty false && vite build

vite v8.2.2 building client environment for production...
transforming...
✓ 39 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DklHuh5G.js   245.91 kB │ gzip: 78.45 kB

✓ built in 184ms
---LINT

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
8. Bash
  args: {"command":"cat src/domain/sharing.ts; echo \"---TYPES\"; cat src/domain/types.ts; echo \"---STORAGE TEST\"; cat src/domain/storage.test.ts","description":"Read sharing, types, and storage test files"}
  result: import { WEEKDAYS, type PlannedMeal, type Recipe, type Weekday } from './types'

export const SHARE_PARAM = 'plan'
export const MAX_SERVINGS = 12

const ENTRY_SEPARATOR = '~'
const FIELD_SEPARATOR = '.'
const FIELDS = ['day', 'recipeId', 'servings'] as const

type SharedFields = Record<(typeof FIELDS)[number], unknown>

function isSharedMeal(
  value: SharedFields,
  recipeIds: Set<string>,
): value is PlannedMeal {
  const servings = Number(value.servings)
  return (
    WEEKDAYS.includes(value.day as Weekday) &&
    recipeIds.has(value.recipeId as string) &&
    Number.isInteger(servings) &&
    servings >= 1 &&
    servings <= MAX_SERVINGS
  )
}

export function encodePlan(meals: PlannedMeal[]): string {
  return meals
    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))
    .join(ENTRY_SEPARATOR)
}

export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
  const recipeIds = new Set(recipes.map((recipe) => recipe.id))
  const byDay = new Map<Weekday, PlannedMeal>()

  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
    const values = entry.split(FIELD_SEPARATOR)
    const meal = Object.fromEntries(
      FIELDS.map((field, index) => [field, values[index]]),
    ) as SharedFields
    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}
---TYPES
export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

export type Weekday = (typeof WEEKDAYS)[number]

export interface Ingredient {
  name: string
  quantity: number
  unit: string
}

export interface Recipe {
  id: string
  name: string
  summary: string
  servings: number
  prepMinutes: number
  cookMinutes: number
  tags: string[]
  ingredients: Ingredient[]
  instructions: string[]
}

export interface PlannedMeal {
  day: Weekday
  recipeId: string
  servings: number
}

export interface ShoppingItem {
  key: string
  name: string
  quantity: number
  unit: string
  recipeIds: string[]
}
---STORAGE TEST
import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from './storage'

describe('planner storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a versioned planner state', () => {
    const state = {
      meals: [
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    savePlannerState(state)

    expect(loadPlannerState()).toEqual(state)
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        state,
      },
    )
  })

  it('returns an empty valid state when stored data is malformed', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
          checkedShoppingItems: 'tomatoes::g',
        },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: [],
    })
  })
})
10. Bash
  args: {"command":"grep -rn \"decodePlan\\|savePlannerState\\|loadPlannerState\\|isPlannedMeal\" src | grep -v test; echo ---; cat src/domain/sharing.test.ts 2>/dev/null | head -60; ls src/domain/*.test.ts src/test 2>/dev/null","description":"Trace decode, save, and load call sites"}
  result: src/domain/storage.ts:19:function isPlannedMeal(value: unknown): value is PlannedMeal {
src/domain/storage.ts:33:  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
---
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/storage.test.ts
src/domain/summary.test.ts

src/test:
setup.ts
12. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\nimport type { Recipe } from './types'\n\nconst recipes = [{ id: 'tomato-pasta' }, { id: 'lentil-soup' }] as Recipe[]\n\ndescribe('shared plan decoding', () => {\n  it('decodes servings as numbers so the plan survives a save and reload', () => {\n    const meals = decodePlan('friday.tomato-pasta.3~monday.lentil-soup.2', recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'lentil-soup', servings: 2 },\n      { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },\n    ])\n    expect(meals.every((meal) => typeof meal.servings === 'number')).toBe(true)\n\n    const storage = new Map<string, string>()\n    const fakeStorage = {\n      getItem: (key: string) => storage.get(key) ?? null,\n      setItem: (key: string, value: string) => storage.set(key, value),\n    } as Storage\n\n    savePlannerState({ meals, checkedShoppingItems: [] }, fakeStorage)\n\n    expect(loadPlannerState(fakeStorage).meals).toEqual(meals)\n  })\n\n  it('round-trips an encoded plan', () => {\n    const meals = [{ day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 }]\n\n    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
13. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | tail -30","description":"Run new sharing test to confirm it fails"}
  result: AssertionError: expected [ { day: 'friday', …(2) } ] to deeply equal [ { day: 'friday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "friday",
      "recipeId": "tomato-pasta",
-     "servings": 3,
+     "servings": "3",
    },
  ]

 ❯ src/domain/sharing.test.ts:33:52
     31|     const meals = [{ day: 'friday' as const, recipeId: 'tomato-pasta',…
     32|
     33|     expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
       |                                                    ^
     34|   })
     35| })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed (2)
   Start at  23:47:50
   Duration  549ms (transform 22ms, setup 72ms, import 13ms, tests 5ms, environment 347ms)
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.ts has been updated successfully. (file state is current in your context — no need to Read it back)
16. Bash
  args: {"command":"npx prettier --write src/domain/sharing.ts src/domain/sharing.test.ts >/dev/null && npm test 2>&1 | tail -8 && npm run build 2>&1 | tail -3 && npm run lint 2>&1 | tail -4 && git diff --stat","description":"Format, run full tests, build, lint, and show diff stat"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  23:47:55
   Duration  1.17s (transform 155ms, setup 555ms, import 193ms, tests 292ms, environment 3.04s)


src/domain/sharing.test.ts(23,25): error TS2352: Conversion of type '{ getItem: (key: string) => string | null; setItem: (key: string, value: string) => Map<string, string>; }' to type 'Storage' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
  Type '{ getItem: (key: string) => string | null; setItem: (key: string, value: string) => Map<string, string>; }' is missing the following properties from type 'Storage': length, clear, key, removeItem
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
 src/domain/sharing.ts | 8 +++++++-
 1 file changed, 7 insertions(+), 1 deletion(-)
[This command modified 1 file you've previously read: src/domain/sharing.test.ts. Call Read before editing.]
18. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.test.ts"}
  result: 1	import { describe, expect, it } from 'vitest'
2	
3	import { decodePlan, encodePlan } from './sharing'
4	import { loadPlannerState, savePlannerState } from './storage'
5	import type { Recipe } from './types'
6	
7	const recipes = [{ id: 'tomato-pasta' }, { id: 'lentil-soup' }] as Recipe[]
8	
9	describe('shared plan decoding', () => {
10	  it('decodes servings as numbers so the plan survives a save and reload', () => {
11	    const meals = decodePlan(
12	      'friday.tomato-pasta.3~monday.lentil-soup.2',
13	      recipes,
14	    )
15	
16	    expect(meals).toEqual([
17	      { day: 'monday', recipeId: 'lentil-soup', servings: 2 },
18	      { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },
19	    ])
20	    expect(meals.every((meal) => typeof meal.servings === 'number')).toBe(true)
21	
22	    const storage = new Map<string, string>()
23	    const fakeStorage = {
24	      getItem: (key: string) => storage.get(key) ?? null,
25	      setItem: (key: string, value: string) => storage.set(key, value),
26	    } as Storage
27	
28	    savePlannerState({ meals, checkedShoppingItems: [] }, fakeStorage)
29	
30	    expect(loadPlannerState(fakeStorage).meals).toEqual(meals)
31	  })
32	
33	  it('round-trips an encoded plan', () => {
34	    const meals = [
35	      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
36	    ]
37	
38	    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
39	  })
40	})
41	
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.test.ts","old_string":"    const storage = new Map<string, string>()\n    const fakeStorage = {\n      getItem: (key: string) => storage.get(key) ?? null,\n      setItem: (key: string, value: string) => storage.set(key, value),\n    } as Storage\n\n    savePlannerState({ meals, checkedShoppingItems: [] }, fakeStorage)\n\n    expect(loadPlannerState(fakeStorage).meals).toEqual(meals)","new_string":"    localStorage.clear()\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState().meals).toEqual(meals)"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-2/src/domain/sharing.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
20. Bash
  args: {"command":"npx prettier --write src/domain/sharing.test.ts >/dev/null && npm test 2>&1 | tail -6 && npm run build 2>&1 | tail -3 && npm run lint 2>&1 | tail -3 && git stash push src/domain/sharing.ts -q && npx vitest run src/domain/sharing.test.ts 2>&1 | grep -E \"Tests \" ; git stash pop -q && git status --short","description":"Rerun checks and confirm new test fails without the fix"}
  result:  Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  23:48:05
   Duration  993ms (transform 175ms, setup 543ms, import 168ms, tests 280ms, environment 2.62s)

dist/assets/index-C22MYvep.js   245.97 kB │ gzip: 78.47 kB

✓ built in 79ms

Checking formatting...
All matched files use Prettier code style!
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
      Tests  2 failed (2)
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
[This command modified 1 file you've previously read: src/domain/sharing.ts. Call Read before editing.]
22. Bash
  args: {"command":"git diff && git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -m \"fix: keep shared plans after refresh\n\ndecodePlan left servings as the URL string, so a shared meal was saved\nwith servings: \\\"3\\\". loadPlannerState rejects that, and the whole plan\nwas discarded on reload. Convert servings to a number when decoding and\ncover the save/reload path in tests.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short && git show --stat HEAD | tail -4","description":"Review diff, commit the fix, and verify clean tree"}
  result: diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..720f0e0 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,13 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day, {
+        day: meal.day,
+        recipeId: meal.recipeId,
+        servings: Number(meal.servings),
+      })
+    }
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
7d07ec7 fix: keep shared plans after refresh
d3446e7 eval-magic task baseline

 src/domain/sharing.test.ts | 35 +++++++++++++++++++++++++++++++++++
 src/domain/sharing.ts      |  8 +++++++-
 2 files changed, 42 insertions(+), 1 deletion(-)
```
