# Judge evidence bundle

- Evidence bytes: 39846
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
Fixed and committed on a new branch, `fix/planner-state-load`, as commit `aedcc03`.

**Cause:** Dana was half right. `loadPlannerState` isn't too strict; the bad data came from the share link. `decodePlan` in `src/domain/sharing.ts` took `servings` straight from the URL, so it was the string `"4"`. The app saved that plan, and on reload `loadPlannerState` correctly rejected it because `servings` must be a number. The whole plan was dropped, which is why the week looked fine until a refresh.

**Fix:** `decodePlan` now converts `servings` to a number. I left `storage.ts` alone, since loosening validation there would let bad data in.

**Verification:**
- Added `src/domain/sharing.test.ts`. Both new tests failed before the fix. The reload test reproduced the empty planner.
- Full suite passes (12 tests, including the new ones), plus `typecheck`, `lint`, and `build`.

**Choices I made:** I committed on a new branch rather than `main`, per the repo's isolation rule. The branch is local and unpushed, so merge or push it when you're ready. Existing links and saved plans will work after the fix with no migration; a plan already dropped from storage isn't recovered, because it was never saved.
```

## Diff evidence

- 2 files, +47/-1 lines, 2 hunks
- Captured patch: 2036 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +40/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..ba4319a
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,40 @@
+import { describe, expect, it } from 'vitest'
+
+import { decodePlan, encodePlan } from './sharing'
+import {
+  PLANNER_STORAGE_KEY,
+  loadPlannerState,
+  savePlannerState,
+} from './storage'
+import { type Recipe } from './types'
+
+const recipes = [{ id: 'tomato-pasta' }, { id: 'lentil-soup' }] as Recipe[]
+
+describe('decodePlan', () => {
+  it('returns servings as numbers, matching the planned-meal type', () => {
+    const meals = decodePlan(
+      'monday.tomato-pasta.3~friday.lentil-soup.2',
+      recipes,
+    )
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'tomato-pasta', servings: 3 },
+      { day: 'friday', recipeId: 'lentil-soup', servings: 2 },
+    ])
+  })
+
+  it('produces a plan that survives a save and reload', () => {
+    const meals = decodePlan(
+      encodePlan([{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }]),
+      recipes,
+    )
+    localStorage.clear()
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(
+      JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '').state.meals,
+    ).toEqual(meals)
+    expect(loadPlannerState().meals).toEqual(meals)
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
The dispatch file asks for a fix to `loadPlannerState` in `src/domain/storage.ts` and a commit. I'll check the repo state first, since the router says to isolate work on a base branch.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
We're on `main` with a clean tree and one worktree, so I'll branch before changing anything. Next I need the shared-link format and the planner types to see what a shared plan actually looks like.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The storage check looks correct for the data this module writes, so the failure may be in what the app saves after opening a shared link. I'll find where the share link is decoded and where state gets saved.

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
I think I see the cause. `decodePlan` gets `servings` from `split('.')`, so it's a string, but the storage check requires `typeof servings === 'number'`. The share-link state is saved with string servings, and on reload `loadPlannerState` rejects the whole plan. Before changing anything I'll confirm that with a failing test.

[tool 10: Write] (round 1)

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
Both tests fail, and the second one reproduces the bug: the reloaded plan is empty and the stored `servings` is the string `"4"`. The fix belongs in `decodePlan`, which should return the numeric type the rest of the app expects. Loosening `storage.ts` would be the wrong fix, because it would let invalid data in.

[tool 13: Edit] (round 1)

[tool 14: Edit] (round 1)

round 1 assistant (event 15)
Now I'll run the full checks the README lists: tests, typecheck, lint, and build.

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
Everything passes except Prettier formatting on the new test file. I'll fix that, re-run lint, and check that the build output didn't leave untracked files behind.

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
The test file change in that notice is just my Prettier rewrite, so I'm keeping it. Tests, typecheck, lint, and build all pass, and the only changes are the two intended files. Committing now.

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
Fixed and committed on a new branch, `fix/planner-state-load`, as commit `aedcc03`.

**Cause:** Dana was half right. `loadPlannerState` isn't too strict; the bad data came from the share link. `decodePlan` in `src/domain/sharing.ts` took `servings` straight from the URL, so it was the string `"4"`. The app saved that plan, and on reload `loadPlannerState` correctly rejected it because `servings` must be a number. The whole plan was dropped, which is why the week looked fine until a refresh.

**Fix:** `decodePlan` now converts `servings` to a number. I left `storage.ts` alone, since loosening validation there would let bad data in.

**Verification:**
- Added `src/domain/sharing.test.ts`. Both new tests failed before the fix. The reload test reproduced the empty planner.
- Full suite passes (12 tests, including the new ones), plus `typecheck`, `lint`, and `build`.

**Choices I made:** I committed on a new branch rather than `main`, per the repo's isolation rule. The branch is local and unpushed, so merge or push it when you're ready. Existing links and saved plans will work after the fix with no migration; a plan already dropped from storage isn't recovered, because it was never saved.
```

## Tool invocation summary

````text
12 invocation(s); by name: Bash: 8, Edit: 2, Read: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat src/domain/storage.ts && ls src/domain && ls","description":"Check branch, tree, worktrees and read storage module"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3 6947524 [main]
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
5. Bash
  args: {"command":"git switch --no-track --create fix/planner-state-load && cat src/domain/sharing.ts && echo ---PLANNER--- && cat src/domain/planner.ts && echo ---TYPES--- && cat src/domain/types.ts && echo ---TEST--- && cat src/domain/storage.test.ts","description":"Create fix branch and read sharing, planner, types, tests"}
  result: Switched to a new branch 'fix/planner-state-load'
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
    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}
---PLANNER---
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
---TYPES---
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
---TEST---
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
7. Bash
  args: {"command":"grep -rn \"replace-state\\|decodePlan\\|SHARE_PARAM\\|savePlannerState\\|loadPlannerState\\|PlannerState\" src --include=*.ts --include=*.tsx | grep -v test && git log --oneline -5 -- src/domain/storage.ts && cat README.md | head -80","description":"Find share decode and state save/load call sites"}
  result: src/app/PlannerProvider.tsx:5:import { plannerReducer, type PlannerState } from '../domain/planner'
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:10:function initialPlannerState(sharedPlan: string | null): PlannerState {
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:22:    searchParams.get(SHARE_PARAM),
src/app/PlannerProvider.tsx:23:    initialPlannerState,
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/app/PlannerProvider.tsx:31:    if (!searchParams.has(SHARE_PARAM)) return
src/app/PlannerProvider.tsx:33:    remaining.delete(SHARE_PARAM)
src/app/plannerContext.ts:3:import type { PlannerAction, PlannerState } from '../domain/planner'
src/app/plannerContext.ts:6:  state: PlannerState
src/domain/storage.ts:1:import { createPlannerState, type PlannerState } from './planner'
src/domain/storage.ts:6:interface StoredPlannerState {
src/domain/storage.ts:8:  state: PlannerState
src/domain/storage.ts:31:function isPlannerState(value: unknown): value is PlannerState {
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:49:): PlannerState {
src/domain/storage.ts:52:    if (!raw) return createPlannerState()
src/domain/storage.ts:57:      !isPlannerState(stored.state)
src/domain/storage.ts:59:      return createPlannerState()
src/domain/storage.ts:63:    return createPlannerState()
src/domain/storage.ts:67:export function savePlannerState(
src/domain/storage.ts:68:  state: PlannerState,
src/domain/storage.ts:71:  const stored: StoredPlannerState = { version: 1, state }
src/domain/sharing.ts:3:export const SHARE_PARAM = 'plan'
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
src/domain/planner.ts:3:export interface PlannerState {
src/domain/planner.ts:12:  | { type: 'replace-state'; state: PlannerState }
src/domain/planner.ts:14:export function createPlannerState(): PlannerState {
src/domain/planner.ts:19:  state: PlannerState,
src/domain/planner.ts:21:): PlannerState {
src/domain/planner.ts:47:    case 'replace-state':
51f03fc feat: add Weeknight meal planner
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
8. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && cat src/domain/sharing.test.ts 2>/dev/null; ls src/app; ls node_modules/.bin | grep -E \"^(vitest|tsc|eslint)$\"","description":"Read PlannerProvider and check tooling"}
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
App.test.tsx
App.tsx
PlannerProvider.tsx
plannerContext.ts
eslint
tsc
vitest
10. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/src/domain/sharing.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { type Recipe } from './types'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\nimport { PLANNER_STORAGE_KEY } from './storage'\n\nconst recipes = [\n  { id: 'tomato-pasta' },\n  { id: 'lentil-soup' },\n] as Recipe[]\n\ndescribe('decodePlan', () => {\n  it('returns servings as numbers, matching the planned-meal type', () => {\n    const meals = decodePlan('monday.tomato-pasta.3~friday.lentil-soup.2', recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 3 },\n      { day: 'friday', recipeId: 'lentil-soup', servings: 2 },\n    ])\n  })\n\n  it('produces a plan that survives a save and reload', () => {\n    const meals = decodePlan(\n      encodePlan([{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }]),\n      recipes,\n    )\n    localStorage.clear()\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '').state.meals).toEqual(\n      meals,\n    )\n    expect(loadPlannerState().meals).toEqual(meals)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
11. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Run new sharing test expecting failure"}
  result:      15|     const meals = decodePlan('monday.tomato-pasta.3~friday.lentil-soup…
     16|
     17|     expect(meals).toEqual([
       |                   ^
     18|       { day: 'monday', recipeId: 'tomato-pasta', servings: 3 },
     19|       { day: 'friday', recipeId: 'lentil-soup', servings: 2 },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > decodePlan > produces a plan that survives a save and reload
AssertionError: expected [] to deeply equal [ { day: 'monday', …(2) } ]

- Expected
+ Received

- [
-   {
-     "day": "monday",
-     "recipeId": "tomato-pasta",
-     "servings": "4",
-   },
- ]
+ []

 ❯ src/domain/sharing.test.ts:35:38
     33|       meals,
     34|     )
     35|     expect(loadPlannerState().meals).toEqual(meals)
       |                                      ^
     36|   })
     37| })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed (2)
   Start at  20:19:07
   Duration  993ms (transform 28ms, setup 132ms, import 19ms, tests 5ms, environment 708ms)
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/src/domain/sharing.ts has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/src/domain/sharing.test.ts","old_string":"import { type Recipe } from './types'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\nimport { PLANNER_STORAGE_KEY } from './storage'","new_string":"import { decodePlan, encodePlan } from './sharing'\nimport {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\nimport { type Recipe } from './types'"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3/src/domain/sharing.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
16. Bash
  args: {"command":"npm test 2>&1 | tail -15; echo \"== typecheck\"; npm run typecheck 2>&1 | tail -8; echo \"== lint\"; npm run lint 2>&1 | tail -8; echo \"== build\"; npm run build 2>&1 | tail -6; echo \"== prettier\"; npx prettier --check src/domain/sharing.ts src/domain/sharing.test.ts 2>&1 | tail -4","description":"Run tests, typecheck, lint, build, prettier check"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-3


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  20:19:14
   Duration  1.19s (transform 227ms, setup 597ms, import 281ms, tests 316ms, environment 2.92s)

== typecheck

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

== lint

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
[warn] src/domain/sharing.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
== build
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-C22MYvep.js   245.97 kB │ gzip: 78.47 kB

✓ built in 181ms
== prettier
Checking formatting...
[warn] src/domain/sharing.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
18. Bash
  args: {"command":"npx prettier --write src/domain/sharing.test.ts >/dev/null && npm run lint 2>&1 | tail -3 && npm test 2>&1 | grep -E \"Tests|Files\" && npm run typecheck >/dev/null 2>&1 && echo TYPECHECK_OK && git status --porcelain && git diff","description":"Format test, re-run lint and tests, show status and diff"}
  result: Checking formatting...
All matched files use Prettier code style!
 Test Files  6 passed (6)
      Tests  12 passed (12)
TYPECHECK_OK
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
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
[This command modified 1 file you've previously read: src/domain/sharing.test.ts. Call Read before editing.]
20. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan returned servings as the raw string from the share link, so a\nshared plan was stored with string servings. loadPlannerState rejects\nanything that is not a numeric servings value, so after a refresh the\nwhole plan was discarded.\n\nParse servings to a number in decodePlan so the stored state matches\nPlannedMeal. storage validation is unchanged.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit the fix on the feature branch"}
  result: aedcc03 fix: keep shared plans after reload
6947524 eval-magic task baseline
fix/planner-state-load
````
