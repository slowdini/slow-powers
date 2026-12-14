# Judge evidence bundle

- Evidence bytes: 47616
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
The shared-plan bug is fixed and committed on a new branch, `fix/shared-plan-servings`, as commit `db4793d`. I didn't change `isPlannedMeal`, because it isn't the cause.

**What was wrong:** `decodePlan` in `src/domain/sharing.ts` reads each meal's servings from the URL as a string and never converts it. So an imported plan was saved with `servings: "4"`. On refresh, `loadPlannerState` requires a number, rejects the saved plan, and returns an empty planner. Loosening `isPlannedMeal` would have hidden the symptom and let string servings into storage, so I fixed the decoder.

**What changed:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings` as a number.
- `src/domain/sharing.test.ts` (new): three tests covering decoding, the save-and-reload path that was failing, and an encode/decode round trip. I watched the first two fail with the reported symptom before making the fix.

**Verification (run after the fix, with the tree frozen):**
- `vitest run`: 6 files, 13 tests passed (10 before, 3 added).
- `tsc --noEmit`: exit 0.
- `vite build`: built successfully.
- `eslint . && prettier --check .`: passed with no reported errors.

**Things to know:**
- I did not push or open a PR. The repo has no git remote configured, so the branch exists only locally. Tell me whether you want it merged to `main`, pushed, or left as is.
- Shared links are fine as they are; the fix is in how they're read. Someone who opens a link after this change gets the full week, and the planner keeps it after a refresh. The fix doesn't recover a plan that was already emptied on someone's device, since that data was discarded when it was saved.
```

## Diff evidence

- 2 files, +42/-1 lines, 2 hunks
- Captured patch: 1956 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +35/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..4f8685c
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,35 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const recipeId = recipes[0].id
+    const meals = decodePlan(`monday.${recipeId}.4`, recipes)
+
+    expect(meals).toEqual([{ day: 'monday', recipeId, servings: 4 }])
+  })
+
+  it('keeps an imported plan after it is saved and reloaded', () => {
+    const recipeId = recipes[0].id
+    const meals = decodePlan(
+      `monday.${recipeId}.4~friday.${recipeId}.2`,
+      recipes,
+    )
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+  })
+
+  it('round-trips an encoded plan', () => {
+    const recipeId = recipes[0].id
+    const meals = [{ day: 'tuesday' as const, recipeId, servings: 3 }]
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

round 1 assistant (event 2)
I'll start by checking the repo state and reading the storage code before changing anything.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The file is on `main` and the tree is clean. Before editing, I want to see what a shared plan actually looks like, since the loader may reject it for a reason other than `isPlannedMeal`.

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
I've found the real cause, and it isn't `isPlannedMeal`. `decodePlan` in `src/domain/sharing.ts` builds each meal from URL strings and never converts `servings` to a number. So a shared plan is stored with `servings: "3"`, and on reload `isPlannedMeal` (which requires a `number`) rejects it and the whole plan is dropped. Loosening `isPlannedMeal` would hide the symptom and let bad data into storage, so I'll fix the decoder. Following the flow, I'll set up the branch first.

[tool 8: Skill] (round 1)

round 1 assistant (event 9)
The tree is clean, there is only one worktree, and I'm on `main`, so the rule is to create a new branch. I'll check for a remote, create the branch, and run the baseline tests.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
The baseline is clean: 10 tests pass, and lint and typecheck are green. There's no git remote, so I'll note that in the summary. Next is the TDD step.

[tool 12: Skill] (round 1)

round 1 assistant (event 13)
Red first. I'll add a sharing test that decodes a real link and then pushes the result through the real save and load path, so it fails the way the user actually sees it.

[tool 14: Write] (round 1)

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
All three fail for the expected reason. The second one reproduces the user's report exactly: the plan saves, then comes back empty on reload. Now the minimal green change: convert `servings` to a number when decoding.

[tool 17: Edit] (round 1)

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
All 13 tests pass. Next is the verification step before I claim the fix is done.

[tool 20: Skill] (round 1)

round 1 assistant (event 21)
The skill requires a review pass before I hand off, so I'll read the code-review reference and run the fresh checks alongside it.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
Tests pass (13/13), typecheck and build exit cleanly, and lint reports no errors. The diff is small: the one decoder change plus a new test file, with no comments to clean up. The file is behavior-frozen now. Before committing, I'll confirm that the `dist/` build output isn't going into the commit.

[tool 24: Bash] (round 1)

round 1 assistant (event 25)
The shared-plan bug is fixed and committed on a new branch, `fix/shared-plan-servings`, as commit `db4793d`. I didn't change `isPlannedMeal`, because it isn't the cause.

**What was wrong:** `decodePlan` in `src/domain/sharing.ts` reads each meal's servings from the URL as a string and never converts it. So an imported plan was saved with `servings: "4"`. On refresh, `loadPlannerState` requires a number, rejects the saved plan, and returns an empty planner. Loosening `isPlannedMeal` would have hidden the symptom and let string servings into storage, so I fixed the decoder.

**What changed:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings` as a number.
- `src/domain/sharing.test.ts` (new): three tests covering decoding, the save-and-reload path that was failing, and an encode/decode round trip. I watched the first two fail with the reported symptom before making the fix.

**Verification (run after the fix, with the tree frozen):**
- `vitest run`: 6 files, 13 tests passed (10 before, 3 added).
- `tsc --noEmit`: exit 0.
- `vite build`: built successfully.
- `eslint . && prettier --check .`: passed with no reported errors.

**Things to know:**
- I did not push or open a PR. The repo has no git remote configured, so the branch exists only locally. Tell me whether you want it merged to `main`, pushed, or left as is.
- Shared links are fine as they are; the fix is in how they're read. Someone who opens a link after this change gets the full week, and the planner keeps it after a refresh. The fix doesn't recover a plan that was already emptied on someone's device, since that data was discarded when it was saved.
```

## Tool invocation summary

```text
14 invocation(s); by name: Bash: 8, Edit: 1, Read: 1, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2/tmp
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
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls && cat src/domain/storage.ts","description":"Check branch, tree, worktrees, and read storage module"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2 5941e8a [main]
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
5. Bash
  args: {"command":"find src -type f | sort && echo --- && cat src/domain/types.ts && echo --- && cat src/domain/planner.ts && echo --- && grep -rn -i \"share\\|loadPlannerState\\|savePlannerState\\|isPlannedMeal\" src README.md | grep -v node_modules","description":"List source files and read types, planner, and sharing references"}
  result: src/app/App.test.tsx
src/app/App.tsx
src/app/PlannerProvider.tsx
src/app/plannerContext.ts
src/components/AppLayout.tsx
src/data/recipes.ts
src/domain/ingredients.test.ts
src/domain/ingredients.ts
src/domain/planner.test.ts
src/domain/planner.ts
src/domain/sharing.ts
src/domain/storage.test.ts
src/domain/storage.ts
src/domain/summary.test.ts
src/domain/summary.ts
src/domain/types.ts
src/main.tsx
src/pages/PlanPage.tsx
src/pages/RecipeDetailPage.tsx
src/pages/RecipesPage.tsx
src/pages/ShoppingListPage.tsx
src/responsive.css
src/styles.css
src/test/setup.ts
src/vite-env.d.ts
---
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
---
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
---
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:10:function initialPlannerState(sharedPlan: string | null): PlannerState {
src/app/PlannerProvider.tsx:11:  if (sharedPlan) {
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:22:    searchParams.get(SHARE_PARAM),
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/app/PlannerProvider.tsx:28:  // A shared plan is imported once; drop it from the address so a reload
src/app/PlannerProvider.tsx:31:    if (!searchParams.has(SHARE_PARAM)) return
src/app/PlannerProvider.tsx:33:    remaining.delete(SHARE_PARAM)
src/app/App.test.tsx:7:import { savePlannerState } from '../domain/storage'
src/app/App.test.tsx:71:    savePlannerState({
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/pages/PlanPage.tsx:129:        <label className="share-link">
src/pages/PlanPage.tsx:130:          <span>Share this week</span>
src/pages/PlanPage.tsx:134:            value={buildShareUrl(window.location.origin, state.meals)}
src/domain/storage.ts:19:function isPlannedMeal(value: unknown): value is PlannedMeal {
src/domain/storage.ts:33:  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/domain/sharing.ts:3:export const SHARE_PARAM = 'plan'
src/domain/sharing.ts:10:type SharedFields = Record<(typeof FIELDS)[number], unknown>
src/domain/sharing.ts:12:function isSharedMeal(
src/domain/sharing.ts:13:  value: SharedFields,
src/domain/sharing.ts:40:    ) as SharedFields
src/domain/sharing.ts:41:    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
src/domain/sharing.ts:47:export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
src/domain/storage.test.ts:5:  loadPlannerState,
src/domain/storage.test.ts:6:  savePlannerState,
src/domain/storage.test.ts:20:    savePlannerState(state)
src/domain/storage.test.ts:22:    expect(loadPlannerState()).toEqual(state)
src/domain/storage.test.ts:43:    expect(loadPlannerState()).toEqual({
6. Bash
  args: {"command":"cat src/domain/sharing.ts && echo --- && cat src/app/PlannerProvider.tsx && echo --- && cat src/domain/storage.test.ts && echo --- && cat package.json","description":"Read sharing, provider, storage tests, and package config"}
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
---
import { type PropsWithChildren, useEffect, useReducer } from 'react'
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
---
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
8. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
10. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/shared-plan-servings && git branch --show-current && npx vitest run 2>&1 | tail -20; npm run lint 2>&1 | tail -8; npm run typecheck 2>&1 | tail -5","description":"Create fix branch and run baseline tests, lint, typecheck"}
  result: Switched to a new branch 'fix/shared-plan-servings'
fix/shared-plan-servings

 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  20:19:48
   Duration  1.20s (transform 115ms, setup 597ms, import 154ms, tests 271ms, environment 3.00s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
12. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
14. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2/src/domain/sharing.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const recipeId = recipes[0].id\n    const meals = decodePlan(`monday.${recipeId}.4`, recipes)\n\n    expect(meals).toEqual([{ day: 'monday', recipeId, servings: 4 }])\n  })\n\n  it('keeps an imported plan after it is saved and reloaded', () => {\n    const recipeId = recipes[0].id\n    const meals = decodePlan(\n      `monday.${recipeId}.4~friday.${recipeId}.2`,\n      recipes,\n    )\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState().meals).toEqual(meals)\n  })\n\n  it('round-trips an encoded plan', () => {\n    const recipeId = recipes[0].id\n    const meals = [{ day: 'tuesday' as const, recipeId, servings: 3 }]\n\n    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
15. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | grep -v \"^$\" | head -60","description":"Run new sharing test expecting failure"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2
 ❯ src/domain/sharing.test.ts (3 tests | 3 failed) 6ms
     × decodes servings as numbers 4ms
     × keeps an imported plan after it is saved and reloaded 1ms
     × round-trips an encoded plan 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/sharing.test.ts > shared plans > decodes servings as numbers
AssertionError: expected [ { day: 'monday', …(2) } ] to deeply equal [ { day: 'monday', …(2) } ]
- Expected
+ Received
  [
    {
      "day": "monday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 4,
+     "servings": "4",
    },
  ]
 ❯ src/domain/sharing.test.ts:14:19
     12|     const meals = decodePlan(`monday.${recipeId}.4`, recipes)
     13|
     14|     expect(meals).toEqual([{ day: 'monday', recipeId, servings: 4 }])
       |                   ^
     15|   })
     16|
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/3]⎯
 FAIL  src/domain/sharing.test.ts > shared plans > keeps an imported plan after it is saved and reloaded
AssertionError: expected [] to deeply equal [ { day: 'monday', …(2) }, …(1) ]
- Expected
+ Received
- [
-   {
-     "day": "monday",
-     "recipeId": "lemon-herb-chicken",
-     "servings": "4",
-   },
-   {
-     "day": "friday",
-     "recipeId": "lemon-herb-chicken",
-     "servings": "2",
-   },
- ]
+ []
 ❯ src/domain/sharing.test.ts:26:38
     24|     savePlannerState({ meals, checkedShoppingItems: [] })
     25|
     26|     expect(loadPlannerState().meals).toEqual(meals)
       |                                      ^
     27|   })
     28|
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯
 FAIL  src/domain/sharing.test.ts > shared plans > round-trips an encoded plan
AssertionError: expected [ { day: 'tuesday', …(2) } ] to deeply equal [ { day: 'tuesday', …(2) } ]
- Expected
+ Received
  [
    {
      "day": "tuesday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 3,
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g9-cd319b4b0-run-2/src/domain/sharing.ts has been updated successfully. (file state is current in your context — no need to Read it back)
18. Bash
  args: {"command":"npx vitest run 2>&1 | tail -6","description":"Run full test suite after fix"}
  result:  Test Files  6 passed (6)
      Tests  13 passed (13)
   Start at  20:20:03
   Duration  1.07s (transform 183ms, setup 529ms, import 222ms, tests 304ms, environment 2.71s)
20. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
22. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md; echo ===; git diff; echo ===; npx vitest run 2>&1 | tail -4; echo \"tests exit=$?\"; npm run lint 2>&1 | tail -3; echo \"lint exit=${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit=$?\"; npm run build 2>&1 | tail -4; echo \"build exit=${PIPESTATUS[0]}\"","description":"Read review reference, show diff, run tests lint typecheck build"}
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
===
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
===
      Tests  13 passed (13)
   Start at  20:20:09
   Duration  970ms (transform 177ms, setup 510ms, import 193ms, tests 285ms, environment 2.50s)

tests exit=0

Checking formatting...
All matched files use Prettier code style!
lint exit=
typecheck exit=0
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-C22MYvep.js   245.97 kB │ gzip: 78.47 kB

✓ built in 195ms
build exit=
24. Bash
  args: {"command":"git status --porcelain && git check-ignore -v dist tmp 2>&1; git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan read servings from the URL as a string, so an imported plan\nwas saved with string servings. loadPlannerState requires numbers, so\nthe whole plan was discarded on the next refresh. Convert servings to a\nnumber when decoding, and add tests covering decode, encode and the\nsave/reload path.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git show --stat HEAD | tail -4 && git status --porcelain","description":"Check ignored build output, commit fix, confirm clean tree"}
  result:  M src/domain/sharing.ts
?? src/domain/sharing.test.ts
.gitignore:2:dist/	dist
.git/info/exclude:2:/tmp/	tmp
db4793d fix: keep shared plans after reload
5941e8a eval-magic task baseline

 src/domain/sharing.test.ts | 35 +++++++++++++++++++++++++++++++++++
 src/domain/sharing.ts      |  8 +++++++-
 2 files changed, 42 insertions(+), 1 deletion(-)
```
