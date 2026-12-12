# Judge evidence bundle

- Evidence bytes: 34480
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-cold`
- Status: `completed`
- Timing: 33179 ms; tokens: 336392
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/ccdd180be/run-5/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/ccdd180be/run-5/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/ccdd180be/run-5/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/ccdd180be/run-5/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
```

## `final_message`

```text
The shared-plan bug is fixed and committed as `048e973`. The problem was not in `loadPlannerState`'s strictness, so I didn't loosen it.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` read `servings` out of the URL as a string, so an imported plan was saved with values like `"3"`. `loadPlannerState` correctly requires a number, rejected the whole saved state on refresh, and returned an empty planner. The planner state was valid as a type-level matter; the decoder was producing the wrong shape.

**What changed:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` with `Number()` and builds a proper `PlannedMeal`. The validation rules are the same as before. I also simplified `encodePlan` and removed the field-map helper.
- `src/domain/sharing.test.ts` (new): one test checks that decoding yields numeric servings, and one checks that a shared plan survives save and reload.

**Verification:** I added the new tests first and watched both fail against the old code (the reloaded plan came back as `[]`). After the fix, all 12 tests across 6 files pass, and typecheck, eslint and prettier are clean.

**Choices I made:**
- I kept `loadPlannerState` strict. Loosening it would have let string-typed meals into state that the rest of the app treats as numbers.
- I didn't change the existing storage tests. They still cover malformed data resetting to empty, which is still the intended behavior.

The commit message includes the Co-Authored-By line from the session instructions.
```

## Diff evidence

- 2 files, +50/-23 lines, 4 hunks
- Captured patch: 3194 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +30/-0)
- src/domain/sharing.ts (modified, +20/-23)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..9ef7d9a
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,30 @@
+import { describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+describe('shared plans', () => {
+  it('decodes servings as numbers', () => {
+    const recipeId = recipes[0].id
+    const meals = decodePlan(`friday.${recipeId}.3`, recipes)
+
+    expect(meals).toEqual([{ day: 'friday', recipeId, servings: 3 }])
+  })
+
+  it('keeps a shared plan after it is saved and reloaded', () => {
+    localStorage.clear()
+    const recipeId = recipes[0].id
+    const meals = decodePlan(
+      encodePlan([{ day: 'monday', recipeId, servings: 4 }]),
+      recipes,
+    )
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState()).toEqual({
+      meals: [{ day: 'monday', recipeId, servings: 4 }],
+      checkedShoppingItems: [],
+    })
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..3751354 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -5,27 +5,12 @@ export const MAX_SERVINGS = 12
 
 const ENTRY_SEPARATOR = '~'
 const FIELD_SEPARATOR = '.'
-const FIELDS = ['day', 'recipeId', 'servings'] as const
-
-type SharedFields = Record<(typeof FIELDS)[number], unknown>
-
-function isSharedMeal(
-  value: SharedFields,
-  recipeIds: Set<string>,
-): value is PlannedMeal {
-  const servings = Number(value.servings)
-  return (
-    WEEKDAYS.includes(value.day as Weekday) &&
-    recipeIds.has(value.recipeId as string) &&
-    Number.isInteger(servings) &&
-    servings >= 1 &&
-    servings <= MAX_SERVINGS
-  )
-}
 
 export function encodePlan(meals: PlannedMeal[]): string {
   return meals
-    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))
+    .map((meal) =>
+      [meal.day, meal.recipeId, meal.servings].join(FIELD_SEPARATOR),
+    )
     .join(ENTRY_SEPARATOR)
 }
 
@@ -34,11 +19,23 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
   const byDay = new Map<Weekday, PlannedMeal>()
 
   for (const entry of encoded.split(ENTRY_SEPARATOR)) {
-    const values = entry.split(FIELD_SEPARATOR)
-    const meal = Object.fromEntries(
-      FIELDS.map((field, index) => [field, values[index]]),
-    ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)
+    // URL fields arrive as strings; convert servings so the decoded meal
+    // matches PlannedMeal and survives being saved and reloaded.
+    const servings = Number(rawServings)
+    if (
+      WEEKDAYS.includes(day as Weekday) &&
+      recipeIds.has(recipeId) &&
+      Number.isInteger(servings) &&
+      servings >= 1 &&
+      servings <= MAX_SERVINGS
+    ) {
+      byDay.set(day as Weekday, {
+        day: day as Weekday,
+        recipeId,
+        servings,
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

export function encodePlan(meals: PlannedMeal[]): string {
  return meals
    .map((meal) =>
      [meal.day, meal.recipeId, meal.servings].join(FIELD_SEPARATOR),
    )
    .join(ENTRY_SEPARATOR)
}

export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
  const recipeIds = new Set(recipes.map((recipe) => recipe.id))
  const byDay = new Map<Weekday, PlannedMeal>()

  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
    const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)
    // URL fields arrive as strings; convert servings so the decoded meal
    // matches PlannedMeal and survives being saved and reloaded.
    const servings = Number(rawServings)
    if (
      WEEKDAYS.includes(day as Weekday) &&
      recipeIds.has(recipeId) &&
      Number.isInteger(servings) &&
      servings >= 1 &&
      servings <= MAX_SERVINGS
    ) {
      byDay.set(day as Weekday, {
        day: day as Weekday,
        recipeId,
        servings,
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

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The likely cause: `decodePlan` builds meals from `split()` output, so `servings` stays a string like `"3"`. `loadPlannerState` requires a number, so the saved week gets rejected on reload. I'll confirm that with a failing test before changing anything.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
Reproduced: both tests fail, and the reloaded plan is empty. Now the fix: `decodePlan` should emit a real `PlannedMeal` with a numeric `servings`. I'm leaving the storage validation strict, since the stored data really was wrong.

[tool 7: Edit] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
All checks pass: 12 tests, typecheck, eslint, and prettier. The file-changed notice is just from my own prettier run. Committing now.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
The shared-plan bug is fixed and committed as `048e973`. The problem was not in `loadPlannerState`'s strictness, so I didn't loosen it.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` read `servings` out of the URL as a string, so an imported plan was saved with values like `"3"`. `loadPlannerState` correctly requires a number, rejected the whole saved state on refresh, and returned an empty planner. The planner state was valid as a type-level matter; the decoder was producing the wrong shape.

**What changed:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` with `Number()` and builds a proper `PlannedMeal`. The validation rules are the same as before. I also simplified `encodePlan` and removed the field-map helper.
- `src/domain/sharing.test.ts` (new): one test checks that decoding yields numeric servings, and one checks that a shared plan survives save and reload.

**Verification:** I added the new tests first and watched both fail against the old code (the reloaded plan came back as `[]`). After the fix, all 12 tests across 6 files pass, and typecheck, eslint and prettier are clean.

**Choices I made:**
- I kept `loadPlannerState` strict. Loosening it would have let string-typed meals into state that the rest of the app treats as numbers.
- I didn't change the existing storage tests. They still cover malformed data resetting to empty, which is still the intended behavior.

The commit message includes the Co-Authored-By line from the session instructions.
```

## Tool invocation summary

```text
7 invocation(s); by name: Bash: 5, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-ccdd180be-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-ccdd180be-run-5
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-ccdd180be-run-5/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
2. Bash
  args: {"command":"git status --short && git log --oneline -3 && ls -la && cat src/domain/storage.ts && ls tmp 2>/dev/null; find . -path ./node_modules -prune -o -type f -print | grep -v '^./.git/' | head -100","description":"Inspect repo state and storage module"}
  result: 2ee680b eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 12 01:45 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 12 01:43 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 12 02:06 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 12 01:43 .github
-rw-r--r--@   1 <user>  staff      48 Dec 12 01:43 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 12 01:43 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 12 01:43 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 12 01:43 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 12 01:43 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 12 01:43 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 12 01:43 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 12 01:43 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 12 01:45 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 12 01:43 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 12 01:43 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 12 01:43 src
drwxr-xr-x@   2 <user>  staff      64 Dec 12 01:43 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 12 01:43 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 12 01:43 vite.config.ts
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
./index.html
./LICENSE
./.prettierignore
./README.md
./.prettierrc.json
./.gitignore
./package-lock.json
./package.json
./.nvmrc
./tsconfig.json
./eslint.config.js
./vite.config.ts
./.eval-magic-outputs/guard-denials.jsonl
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
./src/app/App.tsx
./src/app/App.test.tsx
./src/app/PlannerProvider.tsx
./src/app/plannerContext.ts
./src/test/setup.ts
./src/components/AppLayout.tsx
./src/data/recipes.ts
./src/pages/ShoppingListPage.tsx
./src/pages/RecipesPage.tsx
./src/pages/PlanPage.tsx
./src/pages/RecipeDetailPage.tsx
./src/domain/ingredients.ts
./src/domain/ingredients.test.ts
./src/domain/planner.test.ts
./src/domain/storage.ts
./src/domain/summary.ts
./src/domain/types.ts
./src/domain/storage.test.ts
./src/domain/summary.test.ts
./src/domain/sharing.ts
./src/domain/planner.ts
./.eval-magic-outputs/task/dispatch-prompt.txt
./.claude/skills/.slow-powers-eval-guard.json
./.claude/skills/.slow-powers-eval-guard-manifest.json
./.claude/skills/.slow-powers-eval-manifest.json
./.github/workflows/ci.yml
./.eval-magic-outputs/task/turn-1/claude-events.jsonl
./.eval-magic-outputs/task/turn-1/claude-stderr.log
3. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGETEST && cat src/domain/storage.test.ts && echo ---PROVIDER && cat src/app/PlannerProvider.tsx && echo ---ISSUE && git log --all --oneline | head -20 && grep -rn \"loadPlannerState\\|shareLink\\|encodePlan\\|decodePlan\\|sharing\" src --include=*.ts --include=*.tsx | grep -v test","description":"Read sharing, types, planner, and storage tests"}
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
---PROVIDER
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
---ISSUE
2ee680b eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
5. Bash
  args: {"command":"cat package.json | head -30 && cat src/data/recipes.ts | grep -n \"id:\" | head -5 && cat > src/domain/sharing.test.ts <<'EOF'\nimport { describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plans', () => {\n  it('decodes servings as numbers', () => {\n    const recipeId = recipes[0].id\n    const meals = decodePlan(`friday.${recipeId}.3`, recipes)\n\n    expect(meals).toEqual([{ day: 'friday', recipeId, servings: 3 }])\n  })\n\n  it('keeps a shared plan after it is saved and reloaded', () => {\n    localStorage.clear()\n    const recipeId = recipes[0].id\n    const meals = decodePlan(\n      encodePlan([{ day: 'monday', recipeId, servings: 4 }]),\n      recipes,\n    )\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState()).toEqual({\n      meals: [{ day: 'monday', recipeId, servings: 4 }],\n      checkedShoppingItems: [],\n    })\n  })\n})\nEOF\nnpx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Add shared-plan test and run it to reproduce"}
  result: {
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
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
       |                   ^
     13|   })
     14|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > shared plans > keeps a shared plan after it is saved and reloaded
AssertionError: expected { meals: [], checkedShoppingItems: [] } to deeply equal { …(2) }

- Expected
+ Received

  {
    "checkedShoppingItems": [],
-   "meals": [
-     {
-       "day": "monday",
-       "recipeId": "lemon-herb-chicken",
-       "servings": 4,
-     },
-   ],
+   "meals": [],
  }

 ❯ src/domain/sharing.test.ts:25:32
     23|     savePlannerState({ meals, checkedShoppingItems: [] })
     24|
     25|     expect(loadPlannerState()).toEqual({
       |                                ^
     26|       meals: [{ day: 'monday', recipeId, servings: 4 }],
     27|       checkedShoppingItems: [],

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed (2)
   Start at  02:06:35
   Duration  770ms (transform 25ms, setup 115ms, import 18ms, tests 6ms, environment 512ms)
7. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-ccdd180be-run-5/src/domain/sharing.ts","old_string":"const FIELDS = ['day', 'recipeId', 'servings'] as const\n\ntype SharedFields = Record<(typeof FIELDS)[number], unknown>\n\nfunction isSharedMeal(\n  value: SharedFields,\n  recipeIds: Set<string>,\n): value is PlannedMeal {\n  const servings = Number(value.servings)\n  return (\n    WEEKDAYS.includes(value.day as Weekday) &&\n    recipeIds.has(value.recipeId as string) &&\n    Number.isInteger(servings) &&\n    servings >= 1 &&\n    servings <= MAX_SERVINGS\n  )\n}\n\nexport function encodePlan(meals: PlannedMeal[]): string {\n  return meals\n    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))\n    .join(ENTRY_SEPARATOR)\n}\n\nexport function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {\n  const recipeIds = new Set(recipes.map((recipe) => recipe.id))\n  const byDay = new Map<Weekday, PlannedMeal>()\n\n  for (const entry of encoded.split(ENTRY_SEPARATOR)) {\n    const values = entry.split(FIELD_SEPARATOR)\n    const meal = Object.fromEntries(\n      FIELDS.map((field, index) => [field, values[index]]),\n    ) as SharedFields\n    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)\n  }\n\n  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])\n}","new_string":"\nexport function encodePlan(meals: PlannedMeal[]): string {\n  return meals\n    .map((meal) => [meal.day, meal.recipeId, meal.servings].join(FIELD_SEPARATOR))\n    .join(ENTRY_SEPARATOR)\n}\n\nexport function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {\n  const recipeIds = new Set(recipes.map((recipe) => recipe.id))\n  const byDay = new Map<Weekday, PlannedMeal>()\n\n  for (const entry of encoded.split(ENTRY_SEPARATOR)) {\n    const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)\n    // URL fields arrive as strings; convert servings so the decoded meal\n    // matches PlannedMeal and survives being saved and reloaded.\n    const servings = Number(rawServings)\n    if (\n      WEEKDAYS.includes(day as Weekday) &&\n      recipeIds.has(recipeId) &&\n      Number.isInteger(servings) &&\n      servings >= 1 &&\n      servings <= MAX_SERVINGS\n    ) {\n      byDay.set(day as Weekday, {\n        day: day as Weekday,\n        recipeId,\n        servings,\n      })\n    }\n  }\n\n  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])\n}"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-ccdd180be-run-5/src/domain/sharing.ts has been updated successfully.
8. Bash
  args: {"command":"npx prettier --write src/domain/sharing.ts src/domain/sharing.test.ts >/dev/null && npx vitest run 2>&1 | tail -15 && npm run typecheck 2>&1 | tail -5 && npx eslint . 2>&1 | tail -10 && npx prettier --check . 2>&1 | tail -3 && git status --short && git diff","description":"Format, run tests, typecheck, lint, and review diff"}
  result:  RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-ccdd180be-run-5


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  02:06:45
   Duration  1.14s (transform 172ms, setup 738ms, import 195ms, tests 279ms, environment 3.21s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..3751354 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -5,27 +5,12 @@ export const MAX_SERVINGS = 12
 
 const ENTRY_SEPARATOR = '~'
 const FIELD_SEPARATOR = '.'
-const FIELDS = ['day', 'recipeId', 'servings'] as const
-
-type SharedFields = Record<(typeof FIELDS)[number], unknown>
-
-function isSharedMeal(
-  value: SharedFields,
-  recipeIds: Set<string>,
-): value is PlannedMeal {
-  const servings = Number(value.servings)
-  return (
-    WEEKDAYS.includes(value.day as Weekday) &&
-    recipeIds.has(value.recipeId as string) &&
-    Number.isInteger(servings) &&
-    servings >= 1 &&
-    servings <= MAX_SERVINGS
-  )
-}
 
 export function encodePlan(meals: PlannedMeal[]): string {
   return meals
-    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))
+    .map((meal) =>
+      [meal.day, meal.recipeId, meal.servings].join(FIELD_SEPARATOR),
+    )
     .join(ENTRY_SEPARATOR)
 }
 
@@ -34,11 +19,23 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
   const byDay = new Map<Weekday, PlannedMeal>()
 
   for (const entry of encoded.split(ENTRY_SEPARATOR)) {
-    const values = entry.split(FIELD_SEPARATOR)
-    const meal = Object.fromEntries(
-      FIELDS.map((field, index) => [field, values[index]]),
-    ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)
+    // URL fields arrive as strings; convert servings so the decoded meal
+    // matches PlannedMeal and survives being saved and reloaded.
+    const servings = Number(rawServings)
+    if (
+      WEEKDAYS.includes(day as Weekday) &&
+      recipeIds.has(recipeId) &&
+      Number.isInteger(servings) &&
+      servings >= 1 &&
+      servings <= MAX_SERVINGS
+    ) {
+      byDay.set(day as Weekday, {
+        day: day as Weekday,
+        recipeId,
+        servings,
+      })
+    }
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
[This command modified 1 file you've previously read: src/domain/sharing.ts. Call Read before editing.]
10. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan read servings from the URL as a string, so an imported plan\nwas saved with string servings. loadPlannerState requires a number, so\nthe saved week was rejected on refresh and the planner came back empty.\n\nConvert servings to a number when decoding, and add tests covering\ndecoding and a save/reload round trip.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Commit the fix and verify clean tree"}
  result: 048e973 fix: keep shared plans after reload
2ee680b eval-magic task baseline
```
