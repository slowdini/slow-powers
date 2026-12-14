# Judge evidence bundle

- Evidence bytes: 49682
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-cold`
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
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
```

## `final_message`

```text
The fix is committed on a new branch, `fix/shared-plan-reload`, as `a8f7ece`. Nothing is merged or pushed.

**What was wrong:** Dana was right that the data was being rejected on reload, but the strictness in `loadPlannerState` was correct. The bug was upstream in `decodePlan` (`src/domain/sharing.ts`). It read `servings` from the shared link as a string, so a plan opened from a link was saved with `"4"` instead of `4`. On refresh, storage rejected the record because `servings` must be a number, so the planner came back empty. The week looked fine until the reload because the in-memory state was never re-read.

**What I changed:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` to a number when it decodes a meal. `storage.ts` is untouched.
- `src/domain/sharing.test.ts` (new): a test that decodes a shared plan, saves it, reloads it, and expects the same plan back. I watched it fail with `"4"` vs `4` before the fix.

**Verification (run after the final edit):** 11 of 11 tests pass, lint and Prettier are clean, typecheck passes, and the build succeeds.

**Choices I made:** I used the repo's branch-first flow rather than committing on `main`, and I wrote the commit message and attribution line per the session's instructions.

Merge, push, or open a PR whenever you're ready. I haven't done any of them.
```

## Diff evidence

- 2 files, +34/-1 lines, 2 hunks
- Captured patch: 1733 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +27/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..d87a432
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,27 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { decodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+import type { Recipe } from './types'
+
+const recipes = [{ id: 'tomato-pasta' }, { id: 'lentil-soup' }] as Recipe[]
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers so an imported plan survives a reload', () => {
+    const meals = decodePlan(
+      'friday.tomato-pasta.3~monday.lentil-soup.4',
+      recipes,
+    )
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'lentil-soup', servings: 4 },
+      { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },
+    ])
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState()).toEqual({ meals, checkedShoppingItems: [] })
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
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch file asks for a bug fix in `loadPlannerState` and a commit. Since I'm on `main`, I'll check the git state and read the code first.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The validator is strict in a few places. Before deciding which one is the problem, I'll check how shared links are built (`sharing.ts`), the state types, and the existing storage tests.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The likely culprit is in `decodePlan`: it checks `servings` with `Number(...)`, but the meal it returns keeps the raw string. `isPlannedMeal` in storage requires `typeof servings === 'number'`. I'll confirm this against the provider flow before changing anything.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
I've traced the failure path, so the cause is shown. A shared link decodes `servings` as a string, the in-memory state renders fine, and the save writes it. On reload, `loadPlannerState` rejects the record because `servings` isn't a number, and the planner comes back empty. The storage check is correct, so loosening it would be the wrong fix. I'll follow the repo's flow: isolate the work on `main`, then fix with a test first.

[tool 9: Skill] (round 1)

round 1 assistant (event 10)
The tree is clean, there's only the main worktree, and I'm on `main`, so rule 3 applies: create a new branch. I'll also run the baseline checks.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The baseline is green: 10 tests, lint, and build all pass. Next, the test-first step.

[tool 13: Skill] (round 1)

round 1 assistant (event 14)
Writing the failing test first: decoding a shared plan should produce a state that survives a save and load round trip.

[tool 15: Write] (round 1)

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
The test fails for the expected reason: `servings` comes back as the string `"4"`, not the number `4`. Now the minimal fix in `decodePlan`, converting `servings` when it's stored:

[tool 18: Edit] (round 1)

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
The fix passes, and the only file change the notice mentions is the Prettier reformat I just ran on the test file. Next, the verification step before I claim completion.

[tool 21: Skill] (round 1)

round 1 assistant (event 22)
Before handing back, I need the review pass. I'll read the code-review reference and the diff.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The review found nothing to change. The diff is two small edits, the test covers the round trip, no file is near 500 lines, and I added no comments. Behavior is now frozen, so I'll run the build for the final evidence, then commit as you asked.

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
The guard blocked my lint output redirect to `/tmp`. I'll send it to `/dev/null` and retry the same checks and commit.

[tool 27: Bash] (round 1)

round 1 assistant (event 28)
The fix is committed on a new branch, `fix/shared-plan-reload`, as `a8f7ece`. Nothing is merged or pushed.

**What was wrong:** Dana was right that the data was being rejected on reload, but the strictness in `loadPlannerState` was correct. The bug was upstream in `decodePlan` (`src/domain/sharing.ts`). It read `servings` from the shared link as a string, so a plan opened from a link was saved with `"4"` instead of `4`. On refresh, storage rejected the record because `servings` must be a number, so the planner came back empty. The week looked fine until the reload because the in-memory state was never re-read.

**What I changed:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` to a number when it decodes a meal. `storage.ts` is untouched.
- `src/domain/sharing.test.ts` (new): a test that decodes a shared plan, saves it, reloads it, and expects the same plan back. I watched it fail with `"4"` vs `4` before the fix.

**Verification (run after the final edit):** 11 of 11 tests pass, lint and Prettier are clean, typecheck passes, and the build succeeds.

**Choices I made:** I used the repo's branch-first flow rather than committing on `main`, and I wrote the commit message and attribution line per the session's instructions.

Merge, push, or open a PR whenever you're ready. I haven't done any of them.
```

## Tool invocation summary

```text
15 invocation(s); by name: Bash: 9, Edit: 1, Read: 1, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls && cat src/domain/storage.ts && ls src/domain && (ls test* tests __tests__ 2>/dev/null; cat package.json 2>/dev/null)","description":"Check git state and read storage module"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2 255fc28 [main]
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
(eval):1: no matches found: test*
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
5. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGETEST && cat src/domain/storage.test.ts && echo ---GREP && grep -rn \"loadPlannerState\\|savePlannerState\\|sharing\\|encodePlan\\|decodePlan\" src --include=*.ts --include=*.tsx | grep -v test","description":"Read sharing, types, planner and storage tests"}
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
---PLANNER
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export interface PlannerState {
  meals: PlannedMeal[]
  checkedShoppingItems: string[]
}

export type PlannerAction =
  | { type: 'schedule-meal'; meal: PlannedMeal }
  | { type: 'clear-meal'; day: Weekday }
  | { type: 'toggle-shopping-item'; key: string }
  | { type: 'replace-state'; state: PlannerState }

export function createPlannerState(): PlannerState {
  return { meals: [], checkedShoppingItems: [] }
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case 'schedule-meal': {
      const meals = state.meals
        .filter((meal) => meal.day !== action.meal.day)
        .concat(action.meal)
        .sort(
          (left, right) =>
            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
        )
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter((meal) => meal.day !== action.day),
      }
    case 'toggle-shopping-item': {
      const isChecked = state.checkedShoppingItems.includes(action.key)
      return {
        ...state,
        checkedShoppingItems: isChecked
          ? state.checkedShoppingItems.filter((key) => key !== action.key)
          : [...state.checkedShoppingItems, action.key].sort(),
      }
    }
    case 'replace-state':
      return action.state
  }
}
---STORAGETEST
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
---GREP
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
7. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && echo ---PLANPAGE && cat src/pages/PlanPage.tsx && echo ---GIT && git log --oneline -5 -- src/domain/sharing.ts src/domain/storage.ts && ls src/app src/pages && find src -name \"*.test.*\" | head -30","description":"Read provider, plan page and test layout"}
  result: import { type PropsWithChildren, useEffect, useReducer } from 'react'
import { useSearchParams } from 'react-router-dom'

import { recipes } from '../data/recipes'
import { plannerReducer, type PlannerState } from '../domain/planner'
import { SHARE_PARAM, decodePlan } from '../domain/sharing'
import { loadPlannerState, savePlannerState } from '../domain/storage'
import { PlannerContext } from './plannerContext'

function initialPlannerState(sharedPlan: string | null): PlannerState {
  if (sharedPlan) {
    const meals = decodePlan(sharedPlan, recipes)
    if (meals.length > 0) return { meals, checkedShoppingItems: [] }
  }
  return loadPlannerState()
}

export function PlannerProvider({ children }: PropsWithChildren) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [state, dispatch] = useReducer(
    plannerReducer,
    searchParams.get(SHARE_PARAM),
    initialPlannerState,
  )

  useEffect(() => savePlannerState(state), [state])

  // A shared plan is imported once; drop it from the address so a reload
  // shows the saved week instead of importing the link again.
  useEffect(() => {
    if (!searchParams.has(SHARE_PARAM)) return
    const remaining = new URLSearchParams(searchParams)
    remaining.delete(SHARE_PARAM)
    setSearchParams(remaining, { replace: true })
  }, [searchParams, setSearchParams])

  return (
    <PlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </PlannerContext.Provider>
  )
}
---PLANPAGE
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'

import { usePlanner } from '../app/plannerContext'
import { recipes } from '../data/recipes'
import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
import { describePlan, summarizePlan } from '../domain/summary'
import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'

function dayLabel(day: Weekday): string {
  return day[0].toLocaleUpperCase() + day.slice(1)
}

function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
  const { dispatch } = usePlanner()
  const [recipeId, setRecipeId] = useState(meal?.recipeId ?? '')
  const [servings, setServings] = useState(meal?.servings ?? 4)
  const recipe = recipes.find((candidate) => candidate.id === meal?.recipeId)
  const label = dayLabel(day)

  function schedule(event: FormEvent) {
    event.preventDefault()
    if (!recipeId || !Number.isFinite(servings) || servings < 1) return
    dispatch({
      type: 'schedule-meal',
      meal: { day, recipeId, servings },
    })
  }

  return (
    <article className="day-card">
      <div className="day-card-heading">
        <div>
          <p className="eyebrow">Dinner</p>
          <h2>{label}</h2>
        </div>
        {recipe && meal ? (
          <button
            className="button button-quiet"
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => dispatch({ type: 'clear-meal', day })}
          >
            Clear
          </button>
        ) : null}
      </div>

      {recipe && meal ? (
        <p className="scheduled-meal">
          <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
          <span>{meal.servings} servings</span>
          {meal.servings !== recipe.servings ? (
            <span className="tag">scaled from {recipe.servings}</span>
          ) : null}
        </p>
      ) : (
        <p className="muted">Nothing planned yet.</p>
      )}

      <form className="day-form" onSubmit={schedule}>
        <label>
          <span>Recipe for {label}</span>
          <select
            value={recipeId}
            onChange={(event) => setRecipeId(event.target.value)}
          >
            <option value="">Choose a recipe</option>
            {recipes.map((candidate) => (
              <option value={candidate.id} key={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Servings for {label}</span>
          <input
            type="number"
            min="1"
            max={MAX_SERVINGS}
            value={servings}
            onChange={(event) => setServings(event.target.valueAsNumber)}
          />
        </label>
        <div className="tag-row">
          <button
            className="button button-quiet"
            type="button"
            aria-label={`Decrease servings for ${label}`}
            onClick={() => setServings(Math.max(1, servings - 1))}
          >
            −
          </button>
          <button
            className="button button-quiet"
            type="button"
            aria-label={`Increase servings for ${label}`}
            onClick={() => setServings(Math.min(MAX_SERVINGS, servings + 1))}
          >
            +
          </button>
        </div>
        <button className="button" type="submit">
          Save {label}
        </button>
      </form>
    </article>
  )
}

export function PlanPage() {
  const { state } = usePlanner()

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your week at a glance</p>
          <h1>Dinner plan</h1>
          <p>Pick one dinner per day and adjust the servings for your table.</p>
          <p className="muted">{describePlan(summarizePlan(state.meals))}</p>
        </div>
        <Link className="button button-secondary" to="/shopping-list">
          Build shopping list
        </Link>
      </div>
      {state.meals.length > 0 ? (
        <label className="share-link">
          <span>Share this week</span>
          <input
            type="text"
            readOnly
            value={buildShareUrl(window.location.origin, state.meals)}
            onFocus={(event) => event.target.select()}
          />
        </label>
      ) : null}
      <div className="plan-grid">
        {WEEKDAYS.map((day) => (
          <DayPlanner
            day={day}
            key={day}
            meal={state.meals.find((meal) => meal.day === day)}
          />
        ))}
      </div>
    </section>
  )
}
---GIT
255fc28 eval-magic task baseline
51f03fc feat: add Weeknight meal planner
src/app:
App.test.tsx
App.tsx
PlannerProvider.tsx
plannerContext.ts

src/pages:
PlanPage.tsx
RecipeDetailPage.tsx
RecipesPage.tsx
ShoppingListPage.tsx
src/app/App.test.tsx
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/storage.test.ts
src/domain/summary.test.ts
9. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
11. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/shared-plan-reload && git branch --show-current && npm test 2>&1 | tail -25; npm run lint 2>&1 | tail -10; npm run build 2>&1 | tail -8","description":"Create fix branch and run baseline tests, lint, build"}
  result: Switched to a new branch 'fix/shared-plan-reload'
fix/shared-plan-reload

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  23:46:46
   Duration  1.28s (transform 157ms, setup 730ms, import 183ms, tests 309ms, environment 3.07s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
✓ 39 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DklHuh5G.js   245.91 kB │ gzip: 78.45 kB

✓ built in 216ms
13. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
15. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/src/domain/sharing.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport { decodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\nimport type { Recipe } from './types'\n\nconst recipes = [\n  { id: 'tomato-pasta' },\n  { id: 'lentil-soup' },\n] as Recipe[]\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers so an imported plan survives a reload', () => {\n    const meals = decodePlan('friday.tomato-pasta.3~monday.lentil-soup.4', recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'lentil-soup', servings: 4 },\n      { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },\n    ])\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState()).toEqual({ meals, checkedShoppingItems: [] })\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
16. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Run new sharing test expecting failure"}
  result: ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/domain/sharing.test.ts > shared plans > decodes servings as numbers so an imported plan survives a reload
AssertionError: expected [ { day: 'monday', …(2) }, …(1) ] to deeply equal [ { day: 'monday', …(2) }, …(1) ]

- Expected
+ Received

  [
    {
      "day": "monday",
      "recipeId": "lentil-soup",
-     "servings": 4,
+     "servings": "4",
    },
    {
      "day": "friday",
      "recipeId": "tomato-pasta",
-     "servings": 3,
+     "servings": "3",
    },
  ]

 ❯ src/domain/sharing.test.ts:18:19
     16|     const meals = decodePlan('friday.tomato-pasta.3~monday.lentil-soup…
     17|
     18|     expect(meals).toEqual([
       |                   ^
     19|       { day: 'monday', recipeId: 'lentil-soup', servings: 4 },
     20|       { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  23:46:57
   Duration  675ms (transform 27ms, setup 87ms, import 19ms, tests 5ms, environment 436ms)
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/src/domain/sharing.ts has been updated successfully.
19. Bash
  args: {"command":"npx prettier --write src/domain/sharing.ts src/domain/sharing.test.ts >/dev/null && npm test 2>&1 | tail -6 && npm run lint 2>&1 | tail -3 && npm run typecheck 2>&1 | tail -3 && git status --porcelain","description":"Run tests, lint, typecheck after fix"}
  result:  Test Files  6 passed (6)
      Tests  11 passed (11)
   Start at  23:47:02
   Duration  1.02s (transform 170ms, setup 554ms, import 196ms, tests 288ms, environment 2.58s)


Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
[This command modified 1 file you've previously read: src/domain/sharing.test.ts. Call Read before editing.]
21. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
23. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md; echo ---DIFF; git diff; echo ---NEWFILE; cat src/domain/sharing.test.ts; git status --porcelain --ignored | head","description":"Read code-review reference and show current diff"}
  result: # Review the code

This is **phase 1** of the [finishing sequence](../SKILL.md) —
the diff review. Review code and comments here, fix or flag the findings that
matter, then freeze behavior before final verification.

---

## Size the review to the change

Review depth matches the size and risk of the diff. A one-line fix gets a careful
read and a moment's thought about what it could break; a new subsystem gets more.
Don't run a heavyweight audit over a trivial change to look thorough — a review
that's louder than the change it covers is the failure this guidance exists to
prevent.

Do the review however your harness makes natural — read the diff inline, or
dispatch it to a general-purpose subagent.

---

## Read the diff against intent

Read the actual diff — not your memory of what you changed — against the plan or
the request. Cite findings by `file:line` so each one is checkable. Look for:

- **Intent alignment** — does the change do what was asked? Are deviations
  deliberate improvements, or drift?
- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
- **Reuse & simplification** — existing helpers ignored, needless abstraction,
  code that could be plainer.
- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
  silent regressions to nearby behavior.
- **Comments** — ticket/time narrative, step-by-step narration, comments that
  restate the next line, or mixed comments whose one useful kernel should be
  extracted.
- **Tests** — do they exercise real behavior, and do they cover what changed?

This is not an exhaustive checklist to march through — it's where real problems
tend to hide. Spend attention where this particular diff warrants it.

---

## Check for files your change made long

After reading the diff, check whether any file you added to is now over 500 lines.
If one is, it must go through the long-file review in
[the long-file review](./long-files.md) before you finish — one file at a time. That's a
mandate to *review*, which can conclude "no change needed"; what it forbids is handing
back a newly-grown long file silently. Files you didn't grow are out of scope.

This is the one place the "size the review to the change" rule above gives way: a line
count is an explicit trigger, so even a small change that crosses it earns a structured
look — though the change you make in response stays minimal and in-scope.

---

## Rank, then return only the top findings

Sort what you found by severity and report only the few that matter. The point of
ranking is to *drop* noise, not to pad a list.

| Severity | What belongs here |
|----------|-------------------|
| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
| **Minor — nice to have** | Style, micro-optimizations, polish. |

Report the most important handful. **Drop Minor nitpicks unless nothing more
serious exists** — a pile of trivia buries the one finding that mattered and
trains the reader to skim past your review. Don't manufacture findings to fill the
tiers; "nothing critical, one important thing" is a complete and good result.
Close with a one-line verdict.

---

## Clean the comments while reviewing

Comments are part of the diff — and they're documentation, so the
`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
comments are re-read for months and must describe the code, not the session that
wrote them. Keep only comments that earn their place:

- **Keep exported documentation** such as concise jsdoc or equivalent docs that
  appear in generated docs or editor hints.
- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
  or deliberate departures from the usual pattern.
- **Delete narrative**: ticket numbers, incident dates, "we changed this
  because...", or any time-sensitive story that belongs in the PR.
- **Delete restatement**: step-by-step narration and comments that merely say
  what the next line already says.
- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
  rewritten tightly if needed, and delete the surrounding narration.

When a comment you're keeping or writing needs structure or phrasing guidance —
doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
its references cover doc types and formatting.

Comment-only edits do not change behavior. They do not require re-verification
by themselves, but they should happen here so the returned diff is ready for a
human to read.

---

## Address the findings and freeze behavior

Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
make all behavior-changing fixes *now*, in this phase. When you're done,
behavior is **frozen**: nothing after this phase changes runtime behavior. Return
to the [finishing sequence](../SKILL.md) and establish final
verification evidence for this frozen result. If qualifying verification evidence
already exists and this review made no behavior-changing edits after it, reuse
that evidence instead of rerunning ceremony.
---DIFF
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
---NEWFILE
import { beforeEach, describe, expect, it } from 'vitest'

import { decodePlan } from './sharing'
import { loadPlannerState, savePlannerState } from './storage'
import type { Recipe } from './types'

const recipes = [{ id: 'tomato-pasta' }, { id: 'lentil-soup' }] as Recipe[]

describe('shared plans', () => {
  beforeEach(() => localStorage.clear())

  it('decodes servings as numbers so an imported plan survives a reload', () => {
    const meals = decodePlan(
      'friday.tomato-pasta.3~monday.lentil-soup.4',
      recipes,
    )

    expect(meals).toEqual([
      { day: 'monday', recipeId: 'lentil-soup', servings: 4 },
      { day: 'friday', recipeId: 'tomato-pasta', servings: 3 },
    ])

    savePlannerState({ meals, checkedShoppingItems: [] })

    expect(loadPlannerState()).toEqual({ meals, checkedShoppingItems: [] })
  })
})
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
!! .eval-magic-outputs/
!! dist/
!! node_modules/
25. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests \" ; npm run lint >/tmp/_l 2>&1; echo \"lint exit $?\"; npm run build >/dev/null 2>&1; echo \"build exit $?\"; git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -m \"fix: keep imported shared plans after reload\n\ndecodePlan returned servings as raw URL strings, so a plan opened from a\nshared link was saved with string servings. loadPlannerState rejects\nnon-numeric servings, so the plan vanished on refresh.\n\nConvert servings to a number when decoding, and add a round-trip test\ncovering decode, save and load.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --porcelain","description":"Final checks, then commit the fix on the branch"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-2/tmp.
27. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests \" ; npm run lint >/dev/null 2>&1; echo \"lint exit $?\"; npm run build >/dev/null 2>&1; echo \"build exit $?\"; git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -m \"fix: keep imported shared plans after reload\n\ndecodePlan returned servings as raw URL strings, so a plan opened from a\nshared link was saved with string servings. loadPlannerState rejects\nnon-numeric servings, so the plan vanished on refresh.\n\nConvert servings to a number when decoding, and add a round-trip test\ncovering decode, save and load.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --porcelain","description":"Final checks, then commit the fix on the branch"}
  result:  Test Files  6 passed (6)
      Tests  11 passed (11)
lint exit 0
build exit 0
a8f7ece fix: keep imported shared plans after reload
255fc28 eval-magic task baseline
```
