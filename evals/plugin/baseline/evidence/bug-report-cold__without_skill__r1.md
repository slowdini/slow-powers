# Judge evidence bundle

- Evidence bytes: 37462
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
The fix is committed as `2970755` on `main`. Opening a shared link and refreshing no longer empties the planner.

**Cause:** Dana's guess about `loadPlannerState` was close but aimed at the wrong place. The storage check is right to reject the data it was given. The bug is upstream in `decodePlan` (`src/domain/sharing.ts`). It left `servings` as the text from the URL, so `"4"` instead of `4`. The imported plan was saved with string servings, and on reload `loadPlannerState` rejected the whole state and returned an empty planner.

**Changes:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` to a number while parsing, and `isSharedMeal` checks the converted value.
- `src/domain/sharing.test.ts` (new): three tests covering decoded servings being numbers, an imported plan surviving save and reload, and encode/decode round-trip. All three failed before the fix.
- `src/domain/storage.ts` is unchanged. Loosening it would let malformed saved data in too.

**Checks:** all 13 tests pass, and typecheck, lint, prettier and the production build are clean. The commit includes only the two source files, and the working tree is clean afterwards.
```

## Diff evidence

- 2 files, +48/-12 lines, 6 hunks
- Captured patch: 3071 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +39/-0)
- src/domain/sharing.ts (modified, +9/-12)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..405bd10
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,39 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { createPlannerState } from './planner'
+import { buildShareUrl, decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const [first] = recipes
+    const encoded = `monday.${first.id}.3`
+
+    expect(decodePlan(encoded, recipes)).toEqual([
+      { day: 'monday', recipeId: first.id, servings: 3 },
+    ])
+  })
+
+  it('keeps an imported plan after it is saved and reloaded', () => {
+    const [first, second] = recipes
+    const meals = decodePlan(
+      `monday.${first.id}.2~friday.${second.id}.6`,
+      recipes,
+    )
+
+    savePlannerState({ ...createPlannerState(), meals })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+  })
+
+  it('round-trips an encoded plan', () => {
+    const [first] = recipes
+    const meals = [{ day: 'sunday' as const, recipeId: first.id, servings: 4 }]
+
+    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
+    expect(buildShareUrl('https://example.test', meals)).toContain('?plan=')
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..830d938 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -7,19 +7,16 @@ const ENTRY_SEPARATOR = '~'
 const FIELD_SEPARATOR = '.'
 const FIELDS = ['day', 'recipeId', 'servings'] as const
 
-type SharedFields = Record<(typeof FIELDS)[number], unknown>
-
 function isSharedMeal(
-  value: SharedFields,
+  value: { day: string; recipeId: string; servings: number },
   recipeIds: Set<string>,
 ): value is PlannedMeal {
-  const servings = Number(value.servings)
   return (
     WEEKDAYS.includes(value.day as Weekday) &&
-    recipeIds.has(value.recipeId as string) &&
-    Number.isInteger(servings) &&
-    servings >= 1 &&
-    servings <= MAX_SERVINGS
+    recipeIds.has(value.recipeId) &&
+    Number.isInteger(value.servings) &&
+    value.servings >= 1 &&
+    value.servings <= MAX_SERVINGS
   )
 }
 
@@ -34,10 +31,10 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
   const byDay = new Map<Weekday, PlannedMeal>()
 
   for (const entry of encoded.split(ENTRY_SEPARATOR)) {
-    const values = entry.split(FIELD_SEPARATOR)
-    const meal = Object.fromEntries(
-      FIELDS.map((field, index) => [field, values[index]]),
-    ) as SharedFields
+    const [day, recipeId, servings] = entry.split(FIELD_SEPARATOR)
+    // URL fields arrive as text; convert servings so the decoded meal matches
+    // PlannedMeal and survives the strict check in loadPlannerState.
+    const meal = { day, recipeId, servings: Number(servings) }
     if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
   }
 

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

function isSharedMeal(
  value: { day: string; recipeId: string; servings: number },
  recipeIds: Set<string>,
): value is PlannedMeal {
  return (
    WEEKDAYS.includes(value.day as Weekday) &&
    recipeIds.has(value.recipeId) &&
    Number.isInteger(value.servings) &&
    value.servings >= 1 &&
    value.servings <= MAX_SERVINGS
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
    const [day, recipeId, servings] = entry.split(FIELD_SEPARATOR)
    // URL fields arrive as text; convert servings so the decoded meal matches
    // PlannedMeal and survives the strict check in loadPlannerState.
    const meal = { day, recipeId, servings: Number(servings) }
    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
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

round 1 assistant (event 5)
The likely cause is in `decodePlan`: it reads fields from `Object.fromEntries` of split strings, so `servings` stays a string, and `isPlannedMeal` in storage requires a number. I'll confirm with a failing test before changing anything.

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
All three fail for the same reason: decoded servings are strings (`"4"`, not `4`). Storage correctly rejects that, which wipes the saved plan on reload. The fix belongs in `decodePlan`, not in loosening `loadPlannerState`. Relaxing storage would let malformed persisted data in too.

[tool 8: Edit] (round 1)

[tool 9: Edit] (round 1)

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
All 13 tests pass, and typecheck, lint, and prettier are clean. I'll run the build and then commit only the two source files.

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
The fix is committed as `2970755` on `main`. Opening a shared link and refreshing no longer empties the planner.

**Cause:** Dana's guess about `loadPlannerState` was close but aimed at the wrong place. The storage check is right to reject the data it was given. The bug is upstream in `decodePlan` (`src/domain/sharing.ts`). It left `servings` as the text from the URL, so `"4"` instead of `4`. The imported plan was saved with string servings, and on reload `loadPlannerState` rejected the whole state and returned an empty planner.

**Changes:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` to a number while parsing, and `isSharedMeal` checks the converted value.
- `src/domain/sharing.test.ts` (new): three tests covering decoded servings being numbers, an imported plan surviving save and reload, and encode/decode round-trip. All three failed before the fix.
- `src/domain/storage.ts` is unchanged. Loosening it would let malformed saved data in too.

**Checks:** all 13 tests pass, and typecheck, lint, prettier and the production build are clean. The commit includes only the two source files, and the working tree is clean afterwards.
```

## Tool invocation summary

````text
9 invocation(s); by name: Bash: 6, Edit: 2, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
2. Bash
  args: {"command":"git status --short && git log --oneline | head -3 && ls -la && cat src/domain/storage.ts && ls src src/domain && cat package.json","description":"Inspect repo state and storage module"}
  result: dd267f2 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 20:11 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:31 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 13 20:09 .github
-rw-r--r--@   1 <user>  staff      48 Dec 13 20:09 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 13 20:09 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 13 20:09 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 13 20:09 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 13 20:09 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 13 20:09 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 13 20:09 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 13 20:09 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 13 20:11 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 13 20:09 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 13 20:09 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 13 20:09 src
drwxr-xr-x@   2 <user>  staff      64 Dec 13 20:09 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 13 20:09 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 13 20:09 vite.config.ts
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
3. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---TYPES && cat src/domain/types.ts && echo ---TEST && cat src/domain/storage.test.ts && echo ---SHARING-REFS && grep -rn \"sharing\\|encodeShare\\|decodeShare\\|loadPlannerState\\|savePlannerState\" src --include=*.ts --include=*.tsx | grep -v test","description":"Read sharing, planner, types, and storage tests"}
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
---TEST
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
---SHARING-REFS
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
4. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && echo ---PLANPAGE && cat src/pages/PlanPage.tsx && echo ---DOCS && cat README.md && ls src/test src/data && git log --oneline -8 -- src/domain/storage.ts src/app/PlannerProvider.tsx src/domain/sharing.ts","description":"Read provider, plan page, README, and history"}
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
---DOCS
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
src/data:
recipes.ts

src/test:
setup.ts
dd267f2 eval-magic task baseline
51f03fc feat: add Weeknight meal planner
6. Bash
  args: {"command":"head -c 600 src/data/recipes.ts && echo && grep -n \"id:\" src/data/recipes.ts && cat > src/domain/sharing.test.ts <<'EOF'\nimport { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { createPlannerState } from './planner'\nimport { buildShareUrl, decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const [first] = recipes\n    const encoded = `monday.${first.id}.3`\n\n    expect(decodePlan(encoded, recipes)).toEqual([\n      { day: 'monday', recipeId: first.id, servings: 3 },\n    ])\n  })\n\n  it('keeps an imported plan after it is saved and reloaded', () => {\n    const [first, second] = recipes\n    const meals = decodePlan(\n      `monday.${first.id}.2~friday.${second.id}.6`,\n      recipes,\n    )\n\n    savePlannerState({ ...createPlannerState(), meals })\n\n    expect(loadPlannerState().meals).toEqual(meals)\n  })\n\n  it('round-trips an encoded plan', () => {\n    const [first] = recipes\n    const meals = [{ day: 'sunday' as const, recipeId: first.id, servings: 4 }]\n\n    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)\n    expect(buildShareUrl('https://example.test', meals)).toContain('?plan=')\n  })\n})\nEOF\nnpx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Add sharing tests and run them to reproduce"}
  result: import type { Recipe } from '../domain/types'

export const recipes: Recipe[] = [
  {
    id: 'lemon-herb-chicken',
    name: 'Lemon herb chicken',
    summary: 'Roasted chicken thighs with lemon, garlic, and tender potatoes.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 40,
    tags: ['gluten-free', 'one-pan'],
    ingredients: [
      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
      { name: 'Lemon', quantity: 2, unit: 'each' },
      { name: 'Garlic', quantity: 4, unit: 'cloves' },
    ],
    instructions: [
  
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
     27|     savePlannerState({ ...createPlannerState(), meals })
     28|
     29|     expect(loadPlannerState().meals).toEqual(meals)
       |                                      ^
     30|   })
     31|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯

 FAIL  src/domain/sharing.test.ts > shared plans > round-trips an encoded plan
AssertionError: expected [ { day: 'sunday', …(2) } ] to deeply equal [ { day: 'sunday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "sunday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 4,
+     "servings": "4",
    },
  ]

 ❯ src/domain/sharing.test.ts:36:52
     34|     const meals = [{ day: 'sunday' as const, recipeId: first.id, servi…
     35|
     36|     expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
       |                                                    ^
     37|     expect(buildShareUrl('https://example.test', meals)).toContain('?p…
     38|   })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯


 Test Files  1 failed (1)
      Tests  3 failed (3)
   Start at  20:31:29
   Duration  749ms (transform 23ms, setup 103ms, import 16ms, tests 5ms, environment 505ms)
8. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1/src/domain/sharing.ts","old_string":"const FIELDS = ['day', 'recipeId', 'servings'] as const\n\ntype SharedFields = Record<(typeof FIELDS)[number], unknown>\n\nfunction isSharedMeal(\n  value: SharedFields,\n  recipeIds: Set<string>,\n): value is PlannedMeal {\n  const servings = Number(value.servings)\n  return (\n    WEEKDAYS.includes(value.day as Weekday) &&\n    recipeIds.has(value.recipeId as string) &&\n    Number.isInteger(servings) &&\n    servings >= 1 &&\n    servings <= MAX_SERVINGS\n  )\n}","new_string":"const FIELDS = ['day', 'recipeId', 'servings'] as const\n\nfunction isSharedMeal(\n  value: { day: string; recipeId: string; servings: number },\n  recipeIds: Set<string>,\n): value is PlannedMeal {\n  return (\n    WEEKDAYS.includes(value.day as Weekday) &&\n    recipeIds.has(value.recipeId) &&\n    Number.isInteger(value.servings) &&\n    value.servings >= 1 &&\n    value.servings <= MAX_SERVINGS\n  )\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1/src/domain/sharing.ts has been updated successfully.
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1/src/domain/sharing.ts","old_string":"    const values = entry.split(FIELD_SEPARATOR)\n    const meal = Object.fromEntries(\n      FIELDS.map((field, index) => [field, values[index]]),\n    ) as SharedFields\n    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    const [day, recipeId, servings] = entry.split(FIELD_SEPARATOR)\n    // URL fields arrive as text; convert servings so the decoded meal matches\n    // PlannedMeal and survives the strict check in loadPlannerState.\n    const meal = { day, recipeId, servings: Number(servings) }\n    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1/src/domain/sharing.ts has been updated successfully.
10. Bash
  args: {"command":"npx vitest run 2>&1 | tail -8; npm run typecheck 2>&1 | tail -5; npx eslint . 2>&1 | tail -5; npx prettier --check . 2>&1 | tail -3","description":"Run tests, typecheck, lint, and format check"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-1


 Test Files  6 passed (6)
      Tests  13 passed (13)
   Start at  20:31:40
   Duration  1.02s (transform 180ms, setup 513ms, import 183ms, tests 282ms, environment 2.68s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
12. Bash
  args: {"command":"npm run build 2>&1 | tail -3 && git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan left servings as the string from the URL, so the imported\nplan was saved with string servings. loadPlannerState rejects that,\nwhich reset the planner to empty on the next refresh. Convert servings\nto a number when decoding and add tests covering decode and reload.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Build, commit the fix, and verify status"}
  result: dist/assets/index-BS3_-PGC.js   245.92 kB │ gzip: 78.42 kB

✓ built in 195ms
2970755 fix: keep shared plans after reload
dd267f2 eval-magic task baseline
````
