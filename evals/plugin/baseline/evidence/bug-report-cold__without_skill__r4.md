# Judge evidence bundle

- Evidence bytes: 43927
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
Shared plans now survive a refresh. The fix is committed as `0298cf3` on `main`.

**Cause:** Dana's guess about `loadPlannerState` was half right. The loader wasn't the problem, but the data it was handed was. `decodePlan` in `src/domain/sharing.ts` built each meal from raw URL fields, so `servings` stayed a string (`"5"`, not `5`). When the page imported a shared link, it saved that plan to localStorage. On reload, `loadPlannerState` correctly rejected the string servings because `PlannedMeal.servings` must be a number, and returned an empty planner. The week looked right on first open because the state was still in memory.

**Changes:**
- `src/domain/sharing.ts`: `decodePlan` now returns a properly typed `PlannedMeal` with a numeric `servings`. I replaced the `isSharedMeal` type guard with `toSharedMeal`, which returns the typed meal or `null`. The validation rules are unchanged.
- `src/domain/sharing.test.ts` (new): a regression test that decodes a shared link, saves it, and checks it loads back intact. It also checks that encode and decode round-trip.
- `src/domain/storage.ts` is untouched. I left the strict validation alone because the existing malformed-data test is correct to reject string servings, and loosening it would have hidden the real bug.

**Verification:** I reproduced the bug first; both new tests failed with `"5"` instead of `5`. After the fix, `npm test` passes (12 of 12), `npm run typecheck` and `prettier --check` are clean, and ESLint reported no issues.

**Not checked:** I didn't open the app in a browser, so the end-to-end refresh flow is covered by the unit tests rather than a manual run. Plans already lost to this bug aren't recovered, since the broken import was never stored.
```

## Diff evidence

- 2 files, +54/-10 lines, 5 hunks
- Captured patch: 2893 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +36/-0)
- src/domain/sharing.ts (modified, +18/-10)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..5fe9491
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,36 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan, encodePlan } from './sharing'
+import {
+  PLANNER_STORAGE_KEY,
+  loadPlannerState,
+  savePlannerState,
+} from './storage'
+
+describe('shared plan decoding', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers so an imported plan survives a reload', () => {
+    const meals = decodePlan(
+      'monday.black-bean-tacos.2~friday.tomato-basil-pasta.3',
+      recipes,
+    )
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
+      { day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 },
+    ])
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+    expect(loadPlannerState()).toEqual({ meals, checkedShoppingItems: [] })
+    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).not.toBeNull()
+  })
+
+  it('round-trips an encoded plan through decode', () => {
+    const meals = [
+      { day: 'wednesday' as const, recipeId: 'black-bean-tacos', servings: 5 },
+    ]
+    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..73055f9 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -9,18 +9,25 @@ const FIELDS = ['day', 'recipeId', 'servings'] as const
 
 type SharedFields = Record<(typeof FIELDS)[number], unknown>
 
-function isSharedMeal(
+function toSharedMeal(
   value: SharedFields,
   recipeIds: Set<string>,
-): value is PlannedMeal {
+): PlannedMeal | null {
   const servings = Number(value.servings)
-  return (
-    WEEKDAYS.includes(value.day as Weekday) &&
-    recipeIds.has(value.recipeId as string) &&
-    Number.isInteger(servings) &&
-    servings >= 1 &&
-    servings <= MAX_SERVINGS
-  )
+  if (
+    !WEEKDAYS.includes(value.day as Weekday) ||
+    !recipeIds.has(value.recipeId as string) ||
+    !Number.isInteger(servings) ||
+    servings < 1 ||
+    servings > MAX_SERVINGS
+  ) {
+    return null
+  }
+  return {
+    day: value.day as Weekday,
+    recipeId: value.recipeId as string,
+    servings,
+  }
 }
 
 export function encodePlan(meals: PlannedMeal[]): string {
@@ -38,7 +45,8 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    const sharedMeal = toSharedMeal(meal, recipeIds)
+    if (sharedMeal) byDay.set(sharedMeal.day, sharedMeal)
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

function toSharedMeal(
  value: SharedFields,
  recipeIds: Set<string>,
): PlannedMeal | null {
  const servings = Number(value.servings)
  if (
    !WEEKDAYS.includes(value.day as Weekday) ||
    !recipeIds.has(value.recipeId as string) ||
    !Number.isInteger(servings) ||
    servings < 1 ||
    servings > MAX_SERVINGS
  ) {
    return null
  }
  return {
    day: value.day as Weekday,
    recipeId: value.recipeId as string,
    servings,
  }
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
    const sharedMeal = toSharedMeal(meal, recipeIds)
    if (sharedMeal) byDay.set(sharedMeal.day, sharedMeal)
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
The shared-link path looks like the culprit: `decodePlan` builds meals from raw URL strings, so `servings` may stay a string. I'll confirm that with a failing test before changing anything.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Confirmed: `decodePlan` returns `servings` as the string `"5"`, and `loadPlannerState` correctly rejects that because `PlannedMeal.servings` is a number. The loader is doing its job; the bug is in the decoder. I'll fix the decoder to produce a typed meal.

[tool 9: Edit] (round 1)

[tool 10: Edit] (round 1)

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
All 12 tests pass, typecheck and Prettier are clean, and ESLint reported nothing. Committing the fix now.

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
Shared plans now survive a refresh. The fix is committed as `0298cf3` on `main`.

**Cause:** Dana's guess about `loadPlannerState` was half right. The loader wasn't the problem, but the data it was handed was. `decodePlan` in `src/domain/sharing.ts` built each meal from raw URL fields, so `servings` stayed a string (`"5"`, not `5`). When the page imported a shared link, it saved that plan to localStorage. On reload, `loadPlannerState` correctly rejected the string servings because `PlannedMeal.servings` must be a number, and returned an empty planner. The week looked right on first open because the state was still in memory.

**Changes:**
- `src/domain/sharing.ts`: `decodePlan` now returns a properly typed `PlannedMeal` with a numeric `servings`. I replaced the `isSharedMeal` type guard with `toSharedMeal`, which returns the typed meal or `null`. The validation rules are unchanged.
- `src/domain/sharing.test.ts` (new): a regression test that decodes a shared link, saves it, and checks it loads back intact. It also checks that encode and decode round-trip.
- `src/domain/storage.ts` is untouched. I left the strict validation alone because the existing malformed-data test is correct to reject string servings, and loosening it would have hidden the real bug.

**Verification:** I reproduced the bug first; both new tests failed with `"5"` instead of `5`. After the fix, `npm test` passes (12 of 12), `npm run typecheck` and `prettier --check` are clean, and ESLint reported no issues.

**Not checked:** I didn't open the app in a browser, so the end-to-end refresh flow is covered by the unit tests rather than a manual run. Plans already lost to this bug aren't recovered, since the broken import was never stored.
```

## Tool invocation summary

````text
10 invocation(s); by name: Bash: 7, Edit: 2, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
2. Bash
  args: {"command":"git status --short && ls -la && cat src/domain/storage.ts && ls src/domain && git log --oneline | head -5","description":"Inspect repo state and storage module"}
  result: total 360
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
5141b8c eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
3. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---TEST && cat src/domain/storage.test.ts && echo ---README && cat README.md && cat package.json","description":"Read sharing, types, planner, and storage tests"}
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
---README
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
  args: {"command":"grep -rn \"decodePlan\\|SHARE_PARAM\\|savePlannerState\\|loadPlannerState\\|replace-state\\|buildShareUrl\" src | grep -v test && echo --- && find src -type f | sort && echo --- && cat src/pages/*.tsx 2>/dev/null | head -150; ls src/app src/pages 2>/dev/null","description":"Find usages of sharing and storage functions"}
  result: src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:22:    searchParams.get(SHARE_PARAM),
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/app/PlannerProvider.tsx:31:    if (!searchParams.has(SHARE_PARAM)) return
src/app/PlannerProvider.tsx:33:    remaining.delete(SHARE_PARAM)
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/pages/PlanPage.tsx:134:            value={buildShareUrl(window.location.origin, state.meals)}
src/domain/planner.ts:12:  | { type: 'replace-state'; state: PlannerState }
src/domain/planner.ts:47:    case 'replace-state':
src/domain/sharing.ts:3:export const SHARE_PARAM = 'plan'
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:47:export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
---
src/app/App.test.tsx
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
5. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && echo ---APPTEST && cat src/app/App.test.tsx | head -120 && echo ---SUMMARY && cat src/domain/summary.ts | head -30 && echo ---SHOP && grep -n \"checked\\|key\" src/domain/ingredients.ts | head -20","description":"Read provider, app test, and ingredient keys"}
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
---APPTEST
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from './App'
import { savePlannerState } from '../domain/storage'

describe('Weeknight', () => {
  beforeEach(() => localStorage.clear())

  it('filters the recipe catalog by search text and tag', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Recipe catalog' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Lemon herb chicken')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search recipes'), 'chickpea')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Search recipes'))
    await user.selectOptions(screen.getByLabelText('Filter by tag'), 'vegan')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Black bean tacos')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
  })

  it('schedules a recipe and serving count for a day', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )

    await user.selectOptions(
      screen.getByLabelText('Recipe for Monday'),
      'tomato-basil-pasta',
    )
    const servings = screen.getByLabelText('Servings for Monday')
    await user.clear(servings)
    await user.type(servings, '2')
    await user.click(screen.getByRole('button', { name: 'Save Monday' }))

    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 servings')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Clear Monday' }),
    ).toBeInTheDocument()
  })

  it('builds and checks off a shopping list from planned servings', async () => {
    const user = userEvent.setup()
    savePlannerState({
      meals: [
        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
        {
          day: 'tuesday',
          recipeId: 'coconut-chickpea-curry',
          servings: 4,
        },
      ],
      checkedShoppingItems: [],
    })
    render(
      <MemoryRouter initialEntries={['/shopping-list']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Generated from 2 planned dinners'),
    ).toBeInTheDocument()
    const lime = screen.getByRole('checkbox', {
      name: 'Lime, 1.5 each',
    })
    expect(lime).not.toBeChecked()

    await user.click(lime)

    expect(lime).toBeChecked()
  })

  it('shows recipe ingredients and ordered instructions', () => {
    render(
      <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Coconut chickpea curry' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Ingredients' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 cans Chickpeas')).toBeInTheDocument()
    expect(
      screen.getByText('Fold in spinach and finish with lime juice.'),
    ).toBeInTheDocument()
---SUMMARY
import type { PlannedMeal } from './types'

export interface PlanSummary {
  dinners: number
  servings: number
}

export function summarizePlan(meals: PlannedMeal[]): PlanSummary {
  return {
    dinners: meals.length,
    servings: meals.reduce((total, meal) => total + meal.servings, 0),
  }
}

function counted(count: number, singular: string): string {
  return `${count} ${count === 1 ? singular : `${singular}s`}`
}

export function describePlan(summary: PlanSummary): string {
  return `${counted(summary.dinners, 'dinner')} · ${counted(summary.servings, 'serving')}`
}
---SHOP
29:      const key = `${normalized(name)}::${normalized(unit)}`
30:      const existing = items.get(key)
38:        items.set(key, {
39:          key,
7. Bash
  args: {"command":"cat > src/domain/sharing.test.ts <<'EOF'\nimport { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\nimport { PLANNER_STORAGE_KEY, loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plan decoding', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers so an imported plan survives a reload', () => {\n    const meals = decodePlan('monday.black-bean-tacos.2~friday.tomato-basil-pasta.3', recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },\n      { day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 },\n    ])\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n    expect(loadPlannerState()).toEqual({ meals, checkedShoppingItems: [] })\n    expect(localStorage.getItem(PLANNER_STORAGE_KEY)).not.toBeNull()\n  })\n\n  it('round-trips an encoded plan through decode', () => {\n    const meals = [{ day: 'wednesday' as const, recipeId: 'black-bean-tacos', servings: 5 }]\n    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)\n  })\n})\nEOF\ngrep -n \"id:\" src/data/recipes.ts | head; npx vitest run src/domain 2>&1 | tail -40","description":"Add regression test and run domain tests"}
  result: 5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
     11|     const meals = decodePlan('monday.black-bean-tacos.2~friday.tomato-…
     12|
     13|     expect(meals).toEqual([
       |                   ^
     14|       { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
     15|       { day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > shared plan decoding > round-trips an encoded plan through decode
AssertionError: expected [ { day: 'wednesday', …(2) } ] to deeply equal [ { day: 'wednesday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "wednesday",
      "recipeId": "black-bean-tacos",
-     "servings": 5,
+     "servings": "5",
    },
  ]

 ❯ src/domain/sharing.test.ts:25:52
     23|   it('round-trips an encoded plan through decode', () => {
     24|     const meals = [{ day: 'wednesday' as const, recipeId: 'black-bean-…
     25|     expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
       |                                                    ^
     26|   })
     27| })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 4 passed (5)
      Tests  2 failed | 6 passed (8)
   Start at  20:31:42
   Duration  965ms (transform 131ms, setup 619ms, import 91ms, tests 19ms, environment 3.33s)
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4/src/domain/sharing.ts","old_string":"function isSharedMeal(\n  value: SharedFields,\n  recipeIds: Set<string>,\n): value is PlannedMeal {\n  const servings = Number(value.servings)\n  return (\n    WEEKDAYS.includes(value.day as Weekday) &&\n    recipeIds.has(value.recipeId as string) &&\n    Number.isInteger(servings) &&\n    servings >= 1 &&\n    servings <= MAX_SERVINGS\n  )\n}","new_string":"function toSharedMeal(\n  value: SharedFields,\n  recipeIds: Set<string>,\n): PlannedMeal | null {\n  const servings = Number(value.servings)\n  if (\n    !WEEKDAYS.includes(value.day as Weekday) ||\n    !recipeIds.has(value.recipeId as string) ||\n    !Number.isInteger(servings) ||\n    servings < 1 ||\n    servings > MAX_SERVINGS\n  ) {\n    return null\n  }\n  return {\n    day: value.day as Weekday,\n    recipeId: value.recipeId as string,\n    servings,\n  }\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4/src/domain/sharing.ts has been updated successfully. (file state is current in your context — no need to Read it back)
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    const sharedMeal = toSharedMeal(meal, recipeIds)\n    if (sharedMeal) byDay.set(sharedMeal.day, sharedMeal)"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4/src/domain/sharing.ts has been updated successfully. (file state is current in your context — no need to Read it back)
11. Bash
  args: {"command":"npx prettier --write src/domain/sharing.ts src/domain/sharing.test.ts >/dev/null && npm test 2>&1 | tail -8 && npm run typecheck 2>&1 | tail -3 && npx eslint src/domain 2>&1 | tail -5; npx prettier --check src 2>&1 | tail -2; git status --short","description":"Format, run tests, typecheck, and lint"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-c821d427e-run-4


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  20:31:49
   Duration  1.15s (transform 214ms, setup 751ms, import 236ms, tests 320ms, environment 2.90s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
13. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan built meals from raw URL fields, so servings stayed strings.\nloadPlannerState rejects non-numeric servings, so the imported plan was\nsaved to localStorage but discarded on reload, leaving an empty planner.\n\nConvert servings to a number when decoding and add regression tests for\ndecode and save/load round-trips. The storage validator is unchanged.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline | head -2 && git status --short","description":"Commit the fix and verify clean tree"}
  result: 0298cf3 fix: keep shared plans after reload
5141b8c eval-magic task baseline
````
