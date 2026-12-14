# Judge evidence bundle

- Evidence bytes: 30326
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
The fix is committed as `de7d62b` on `main`. Shared plans now survive a refresh.

**Cause:** Dana's guess was close, but the strictness is not the problem. `decodePlan` in `src/domain/sharing.ts` builds each meal from the raw URL fields, so `servings` stayed a string (`"3"`). The app saved that state, and `loadPlannerState` correctly rejected it because `servings` must be a number. It then fell back to an empty planner. The week looked fine until the reload because the in-memory state was never validated.

**Change:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings` as a number.
- `src/domain/sharing.test.ts` (new): three tests covering decoding, reload persistence, and a share-link round trip. All three failed before the fix.

I left `loadPlannerState` unchanged. Its strict checks are what keep malformed stored data out, and the existing storage test depends on them.

**Verification:** all 13 tests pass across 6 files, and typecheck, lint and Prettier are clean.
```

## Diff evidence

- 2 files, +51/-1 lines, 2 hunks
- Captured patch: 2297 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +44/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..b886284
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,44 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import {
+  PLANNER_STORAGE_KEY,
+  loadPlannerState,
+  savePlannerState,
+} from './storage'
+import { buildShareUrl, decodePlan, encodePlan } from './sharing'
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const [recipe] = recipes
+    const meals = decodePlan(`friday.${recipe.id}.3`, recipes)
+
+    expect(meals).toEqual([{ day: 'friday', recipeId: recipe.id, servings: 3 }])
+  })
+
+  it('keeps an imported plan after a reload', () => {
+    const [recipe] = recipes
+    const meals = decodePlan(`friday.${recipe.id}.3`, recipes)
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState()).toEqual({
+      meals: [{ day: 'friday', recipeId: recipe.id, servings: 3 }],
+      checkedShoppingItems: [],
+    })
+    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).not.toBeNull()
+  })
+
+  it('round-trips a built share link', () => {
+    const [recipe] = recipes
+    const meals = [{ day: 'monday' as const, recipeId: recipe.id, servings: 2 }]
+    const encoded = new URL(buildShareUrl('http://x', meals)).searchParams.get(
+      'plan',
+    )
+
+    expect(encoded).toBe(encodePlan(meals))
+    expect(decodePlan(encoded ?? '', recipes)).toEqual(meals)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..1a8f2c9 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,13 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day as Weekday, {
+        day: meal.day as Weekday,
+        recipeId: meal.recipeId as string,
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
      byDay.set(meal.day as Weekday, {
        day: meal.day as Weekday,
        recipeId: meal.recipeId as string,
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

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The likely cause: `decodePlan` builds each meal from raw URL strings, so `servings` stays a string like `"3"`. `loadPlannerState` requires a number and rejects the whole saved state. I'll confirm that with a failing test before changing anything.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Reproduced: all three tests fail, and the decoded `servings` is the string `"2"`. Now the fix, in `decodePlan`, where the shared values get turned into a meal:

[tool 9: Edit] (round 1)

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
All 13 tests pass, typecheck, lint and format are clean. Committing just the two source files:

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
The fix is committed as `de7d62b` on `main`. Shared plans now survive a refresh.

**Cause:** Dana's guess was close, but the strictness is not the problem. `decodePlan` in `src/domain/sharing.ts` builds each meal from the raw URL fields, so `servings` stayed a string (`"3"`). The app saved that state, and `loadPlannerState` correctly rejected it because `servings` must be a number. It then fell back to an empty planner. The week looked fine until the reload because the in-memory state was never validated.

**Change:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings` as a number.
- `src/domain/sharing.test.ts` (new): three tests covering decoding, reload persistence, and a share-link round trip. All three failed before the fix.

I left `loadPlannerState` unchanged. Its strict checks are what keep malformed stored data out, and the existing storage test depends on them.

**Verification:** all 13 tests pass across 6 files, and typecheck, lint and Prettier are clean.
```

## Tool invocation summary

````text
9 invocation(s); by name: Bash: 7, Edit: 1, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-4
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-4/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
2. Bash
  args: {"command":"git status --short && ls -la && cat src/domain/storage.ts && ls src/domain && git log --oneline -5","description":"Inspect repo state and storage module"}
  result: total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 23:40 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 23:38 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 23:38 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 23:38 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 23:59 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 13 23:37 .github
-rw-r--r--@   1 <user>  staff      48 Dec 13 23:37 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 13 23:37 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 13 23:38 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 13 23:37 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 13 23:37 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 13 23:37 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 13 23:37 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 13 23:37 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 13 23:40 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 13 23:37 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 13 23:37 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 13 23:37 src
drwxr-xr-x@   2 <user>  staff      64 Dec 13 23:37 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 13 23:37 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 13 23:37 vite.config.ts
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
19e2548 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
3. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGE_TEST && cat src/domain/storage.test.ts && echo ---PKG && cat package.json","description":"Read sharing, types, planner, and storage tests"}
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
---STORAGE_TEST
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
---PKG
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
4. Bash
  args: {"command":"grep -rn \"decodePlan\\|replace-state\\|savePlannerState\\|loadPlannerState\\|buildShareUrl\" src | grep -v \"test.ts\" ; ls src src/*; cat .eval-magic-outputs/task/* 2>/dev/null | head -0; git -C . log -1 --format=%B 4a203c2 | head -20","description":"Find usages of share and storage functions"}
  result: src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/pages/PlanPage.tsx:134:            value={buildShareUrl(window.location.origin, state.meals)}
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/domain/planner.ts:12:  | { type: 'replace-state'; state: PlannerState }
src/domain/planner.ts:47:    case 'replace-state':
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:47:export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
src/main.tsx
src/responsive.css
src/styles.css
src/vite-env.d.ts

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

src/app:
App.test.tsx
App.tsx
PlannerProvider.tsx
plannerContext.ts

src/components:
AppLayout.tsx

src/data:
recipes.ts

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

src/pages:
PlanPage.tsx
RecipeDetailPage.tsx
RecipesPage.tsx
ShoppingListPage.tsx

src/test:
setup.ts
head: illegal line count -- 0
docs: document the eval fixture
5. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && cat src/domain/sharing.test.ts 2>/dev/null; cat README.md | head -60","description":"Read planner provider and README"}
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
7. Bash
  args: {"command":"mkdir -p tmp && cat > src/domain/sharing.test.ts <<'EOF'\nimport { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { PLANNER_STORAGE_KEY, loadPlannerState, savePlannerState } from './storage'\nimport { buildShareUrl, decodePlan, encodePlan } from './sharing'\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const [recipe] = recipes\n    const meals = decodePlan(`friday.${recipe.id}.3`, recipes)\n\n    expect(meals).toEqual([{ day: 'friday', recipeId: recipe.id, servings: 3 }])\n  })\n\n  it('keeps an imported plan after a reload', () => {\n    const [recipe] = recipes\n    const meals = decodePlan(`friday.${recipe.id}.3`, recipes)\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState()).toEqual({\n      meals: [{ day: 'friday', recipeId: recipe.id, servings: 3 }],\n      checkedShoppingItems: [],\n    })\n    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).not.toBeNull()\n  })\n\n  it('round-trips a built share link', () => {\n    const [recipe] = recipes\n    const meals = [{ day: 'monday' as const, recipeId: recipe.id, servings: 2 }]\n    const encoded = new URL(buildShareUrl('http://x', meals)).searchParams.get('plan')\n\n    expect(encoded).toBe(encodePlan(meals))\n    expect(decodePlan(encoded ?? '', recipes)).toEqual(meals)\n  })\n})\nEOF\nnpx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Add sharing tests and run to reproduce failure"}
  result:      21|     savePlannerState({ meals, checkedShoppingItems: [] })
     22|
     23|     expect(loadPlannerState()).toEqual({
       |                                ^
     24|       meals: [{ day: 'friday', recipeId: recipe.id, servings: 3 }],
     25|       checkedShoppingItems: [],

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯

 FAIL  src/domain/sharing.test.ts > shared plans > round-trips a built share link
AssertionError: expected [ { day: 'monday', …(2) } ] to deeply equal [ { day: 'monday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "monday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 2,
+     "servings": "2",
    },
  ]

 ❯ src/domain/sharing.test.ts:36:48
     34|
     35|     expect(encoded).toBe(encodePlan(meals))
     36|     expect(decodePlan(encoded ?? '', recipes)).toEqual(meals)
       |                                                ^
     37|   })
     38| })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯


 Test Files  1 failed (1)
      Tests  3 failed (3)
   Start at  23:59:32
   Duration  824ms (transform 24ms, setup 108ms, import 16ms, tests 6ms, environment 577ms)
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-4/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day as Weekday, {\n        day: meal.day as Weekday,\n        recipeId: meal.recipeId as string,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-4/src/domain/sharing.ts has been updated successfully. (file state is current in your context — no need to Read it back)
10. Bash
  args: {"command":"npx vitest run 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5; npx eslint src/domain 2>&1 | tail -10; npx prettier --write src/domain/sharing.ts src/domain/sharing.test.ts >/dev/null && npx prettier --check . 2>&1 | tail -3","description":"Run tests, typecheck, lint, and format"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-4


 Test Files  6 passed (6)
      Tests  13 passed (13)
   Start at  23:59:37
   Duration  1.04s (transform 186ms, setup 522ms, import 206ms, tests 279ms, environment 2.80s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
12. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan built meals from raw URL strings, so servings were stored as\nstrings like \"3\". Saving that state wrote an invalid planner state, and\nloadPlannerState rejected it on the next load, dropping the whole plan.\n\nConvert servings to a number when decoding and add tests covering decode,\nreload, and a share-link round trip.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git status --short","description":"Commit the fix and verify clean status"}
  result: de7d62b fix: keep shared plans after reload
````
