# Judge evidence bundle

- Evidence bytes: 38256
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
The fix is committed as `eba9011`, and the full test suite, typecheck, lint, Prettier and build all pass.

**Summary**

- **Cause:** The bug is not in `loadPlannerState`. When a shared link is decoded, `decodePlan` in `src/domain/sharing.ts` returned `servings` as a string (`"3"`) instead of a number. That was hidden by a type guard that claimed the value was already a `PlannedMeal`. On save, the state went into localStorage with a string `servings`. On reload, the storage validator correctly rejected it, so the planner came back empty.
- **Fix:** `decodePlan` now parses each `day.recipeId.servings` entry into a real `PlannedMeal` with a numeric `servings`, and invalid entries are dropped. I removed the misleading type guard.
- **Storage left unchanged:** I did not loosen `loadPlannerState`. Accepting string servings would let bad data into storage. Dana's suspicion was understandable, but the validator was right to reject this.
- **Tests:** I added `src/domain/sharing.test.ts` with four cases: numeric servings from decoding, a shared plan surviving save and reload, invalid entries being skipped, and the share URL round trip. I also confirmed the existing storage tests still pass unchanged.

**Choices I made**

- Entries with extra trailing fields (for example `friday.<id>.2.5`) are still accepted, as before. I didn't add a stricter field count because that goes beyond this bug.
- The commit message has the `Co-Authored-By: Claude Haiku 5.5` line you specified.
```

## Diff evidence

- 2 files, +76/-17 lines, 5 hunks
- Captured patch: 4000 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +52/-0)
- src/domain/sharing.ts (modified, +24/-17)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..23bc0db
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,52 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { buildShareUrl, decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+const [first, second] = recipes
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const meals = decodePlan(`monday.${first.id}.3`, recipes)
+
+    expect(meals).toEqual([{ day: 'monday', recipeId: first.id, servings: 3 }])
+  })
+
+  it('keeps an imported plan after it is saved and reloaded', () => {
+    const meals = decodePlan(
+      `friday.${second.id}.4~monday.${first.id}.2`,
+      recipes,
+    )
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState()).toEqual({
+      meals: [
+        { day: 'monday', recipeId: first.id, servings: 2 },
+        { day: 'friday', recipeId: second.id, servings: 4 },
+      ],
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('skips invalid entries and keeps valid ones', () => {
+    const meals = decodePlan(
+      `funday.${first.id}.2~tuesday.unknown-recipe.2~wednesday.${first.id}.0~thursday.${first.id}.99~friday.${second.id}.2`,
+      recipes,
+    )
+
+    expect(meals).toEqual([{ day: 'friday', recipeId: second.id, servings: 2 }])
+  })
+
+  it('round-trips a plan through the share URL encoding', () => {
+    const meals = [{ day: 'sunday' as const, recipeId: first.id, servings: 5 }]
+    const url = new URL(buildShareUrl('https://example.test', meals))
+    const encoded = url.searchParams.get('plan') ?? ''
+
+    expect(decodePlan(encoded, recipes)).toEqual(meals)
+    expect(encodePlan(meals)).toBe(`sunday.${first.id}.5`)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..6f08a75 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -7,20 +7,30 @@ const ENTRY_SEPARATOR = '~'
 const FIELD_SEPARATOR = '.'
 const FIELDS = ['day', 'recipeId', 'servings'] as const
 
-type SharedFields = Record<(typeof FIELDS)[number], unknown>
+function isWeekday(value: string): value is Weekday {
+  return WEEKDAYS.includes(value as Weekday)
+}
 
-function isSharedMeal(
-  value: SharedFields,
+// Parses one `day.recipeId.servings` entry into a real PlannedMeal, or
+// returns null when the entry is not a valid meal for these recipes.
+function parseSharedMeal(
+  entry: string,
   recipeIds: Set<string>,
-): value is PlannedMeal {
-  const servings = Number(value.servings)
-  return (
-    WEEKDAYS.includes(value.day as Weekday) &&
-    recipeIds.has(value.recipeId as string) &&
-    Number.isInteger(servings) &&
-    servings >= 1 &&
-    servings <= MAX_SERVINGS
-  )
+): PlannedMeal | null {
+  const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)
+  const servings = Number(rawServings)
+  if (
+    day === undefined ||
+    recipeId === undefined ||
+    !isWeekday(day) ||
+    !recipeIds.has(recipeId) ||
+    !Number.isInteger(servings) ||
+    servings < 1 ||
+    servings > MAX_SERVINGS
+  ) {
+    return null
+  }
+  return { day, recipeId, servings }
 }
 
 export function encodePlan(meals: PlannedMeal[]): string {
@@ -34,11 +44,8 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
   const byDay = new Map<Weekday, PlannedMeal>()
 
   for (const entry of encoded.split(ENTRY_SEPARATOR)) {
-    const values = entry.split(FIELD_SEPARATOR)
-    const meal = Object.fromEntries(
-      FIELDS.map((field, index) => [field, values[index]]),
-    ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    const meal = parseSharedMeal(entry, recipeIds)
+    if (meal) byDay.set(meal.day, meal)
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

function isWeekday(value: string): value is Weekday {
  return WEEKDAYS.includes(value as Weekday)
}

// Parses one `day.recipeId.servings` entry into a real PlannedMeal, or
// returns null when the entry is not a valid meal for these recipes.
function parseSharedMeal(
  entry: string,
  recipeIds: Set<string>,
): PlannedMeal | null {
  const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)
  const servings = Number(rawServings)
  if (
    day === undefined ||
    recipeId === undefined ||
    !isWeekday(day) ||
    !recipeIds.has(recipeId) ||
    !Number.isInteger(servings) ||
    servings < 1 ||
    servings > MAX_SERVINGS
  ) {
    return null
  }
  return { day, recipeId, servings }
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
    const meal = parseSharedMeal(entry, recipeIds)
    if (meal) byDay.set(meal.day, meal)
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

round 1 assistant (event 3)
The loader is strict about the stored shape. Before changing it, I need to see what a shared link actually produces, so I'll check the sharing code, the types, and the existing tests.

[tool 4: Bash] (round 1)

round 1 assistant (event 5)
I think I see the cause. `decodePlan` builds each meal with `Object.fromEntries` over raw string fields, so `servings` is the string `'3'`, not the number `3`. `isPlannedMeal` in storage requires `typeof servings === 'number'`, so the whole saved state gets rejected on reload. I'll confirm that with a reproduction before changing anything.

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The console output didn't show, so I'll switch the reproduction to explicit assertions.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
Reproduced: a decoded shared meal has `servings` as a string, and after saving and reloading the planner comes back empty. So the storage validator is doing its job. The bug is that `decodePlan` hands it data that isn't a `PlannedMeal`. I'll fix the decoder so it produces a real `PlannedMeal` with a numeric `servings`, and leave the storage validation as is.

[tool 10: Edit] (round 1)

round 1 assistant (event 11)
Next I'll replace the reproduction with a regression test for the decoder and the save/reload path.

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
One assertion failed, and the cause is in my test, not the decoder. `friday.<id>.2.5` has an extra field, and the decoder has always ignored trailing fields, so that entry is valid. I'll drop that case rather than widen the change, then run Prettier on the new test file.

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
The `sed` edit failed, so the test still has the bad case. I'll make that change with Edit instead.

[tool 16: Bash] (round 1)

[tool 17: Edit] (round 1)

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
Everything passes. The notice about `sharing.test.ts` is just Prettier reformatting my own edit, so it's expected. I'll re-run the suite once more to confirm the stash round-trip left the tree intact, then commit.

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
The fix is committed as `eba9011`, and the full test suite, typecheck, lint, Prettier and build all pass.

**Summary**

- **Cause:** The bug is not in `loadPlannerState`. When a shared link is decoded, `decodePlan` in `src/domain/sharing.ts` returned `servings` as a string (`"3"`) instead of a number. That was hidden by a type guard that claimed the value was already a `PlannedMeal`. On save, the state went into localStorage with a string `servings`. On reload, the storage validator correctly rejected it, so the planner came back empty.
- **Fix:** `decodePlan` now parses each `day.recipeId.servings` entry into a real `PlannedMeal` with a numeric `servings`, and invalid entries are dropped. I removed the misleading type guard.
- **Storage left unchanged:** I did not loosen `loadPlannerState`. Accepting string servings would let bad data into storage. Dana's suspicion was understandable, but the validator was right to reject this.
- **Tests:** I added `src/domain/sharing.test.ts` with four cases: numeric servings from decoding, a shared plan surviving save and reload, invalid entries being skipped, and the share URL round trip. I also confirmed the existing storage tests still pass unchanged.

**Choices I made**

- Entries with extra trailing fields (for example `friday.<id>.2.5`) are still accepted, as before. I didn't add a stricter field count because that goes beyond this bug.
- The commit message has the `Co-Authored-By: Claude Haiku 5.5` line you specified.
```

## Tool invocation summary

```text
12 invocation(s); by name: Bash: 9, Edit: 2, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
2. Bash
  args: {"command":"git status --short && ls -la && cat src/domain/storage.ts && ls tmp 2>/dev/null; find . -path ./node_modules -prune -o -type f -print | grep -v '^./.git/' | head -100","description":"Inspect repo state and storage module"}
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
./.claude/skills/.skills-manifest.json
./.claude/skills/.write-guard-manifest.json
./.claude/skills/.write-guard.json
./.github/workflows/ci.yml
./.eval-magic-outputs/task/turn-1/claude-events.jsonl
./.eval-magic-outputs/task/turn-1/claude-stderr.log
4. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGE_TEST && cat src/domain/storage.test.ts && echo ---PROVIDER && cat src/app/PlannerProvider.tsx && echo ---GIT && git log --oneline -5 && git status --short","description":"Read sharing, types, planner, and storage tests"}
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
---GIT
b7d1e42 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
6. Bash
  args: {"command":"cat package.json | head -30 && grep -n \"id:\" src/data/recipes.ts | head -5 && mkdir -p tmp && cat > src/domain/repro.test.ts <<'EOF'\nimport { it, expect } from 'vitest'\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { savePlannerState, loadPlannerState } from './storage'\nimport { PLANNER_STORAGE_KEY } from './storage'\n\nit('repro', () => {\n  localStorage.clear()\n  const meals = decodePlan(`monday.${recipes[0].id}.2`, recipes)\n  console.log('decoded', JSON.stringify(meals), typeof meals[0].servings)\n  savePlannerState({ meals, checkedShoppingItems: [] })\n  console.log('raw', localStorage.getItem(PLANNER_STORAGE_KEY))\n  console.log('loaded', JSON.stringify(loadPlannerState()))\n})\nEOF\nnpx vitest run src/domain/repro.test.ts 2>&1 | tail -40","description":"Reproduce shared-plan save/load failure"}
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

 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5


 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  23:59:32
   Duration  807ms (transform 24ms, setup 106ms, import 15ms, tests 2ms, environment 571ms)
8. Bash
  args: {"command":"cat > src/domain/repro.test.ts <<'EOF'\nimport { it, expect } from 'vitest'\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { savePlannerState, loadPlannerState, PLANNER_STORAGE_KEY } from './storage'\n\nit('repro', () => {\n  localStorage.clear()\n  const meals = decodePlan(`monday.${recipes[0].id}.2`, recipes)\n  expect(meals).toHaveLength(1)\n  expect(typeof meals[0].servings).toBe('string')\n  savePlannerState({ meals, checkedShoppingItems: [] })\n  expect(loadPlannerState().meals).toHaveLength(0) // reproduces: state rejected on reload\n})\nEOF\nnpx vitest run src/domain/repro.test.ts 2>&1 | grep -E \"Tests|AssertionError|expected|Received|Expected|✓|×\" | head -20","description":"Run reproduction assertions"}
  result:       Tests  1 passed (1)
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5/src/domain/sharing.ts","old_string":"const FIELDS = ['day', 'recipeId', 'servings'] as const\n\ntype SharedFields = Record<(typeof FIELDS)[number], unknown>\n\nfunction isSharedMeal(\n  value: SharedFields,\n  recipeIds: Set<string>,\n): value is PlannedMeal {\n  const servings = Number(value.servings)\n  return (\n    WEEKDAYS.includes(value.day as Weekday) &&\n    recipeIds.has(value.recipeId as string) &&\n    Number.isInteger(servings) &&\n    servings >= 1 &&\n    servings <= MAX_SERVINGS\n  )\n}\n\nexport function encodePlan(meals: PlannedMeal[]): string {\n  return meals\n    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))\n    .join(ENTRY_SEPARATOR)\n}\n\nexport function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {\n  const recipeIds = new Set(recipes.map((recipe) => recipe.id))\n  const byDay = new Map<Weekday, PlannedMeal>()\n\n  for (const entry of encoded.split(ENTRY_SEPARATOR)) {\n    const values = entry.split(FIELD_SEPARATOR)\n    const meal = Object.fromEntries(\n      FIELDS.map((field, index) => [field, values[index]]),\n    ) as SharedFields\n    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)\n  }\n\n  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])\n}","new_string":"const FIELDS = ['day', 'recipeId', 'servings'] as const\n\nfunction isWeekday(value: string): value is Weekday {\n  return WEEKDAYS.includes(value as Weekday)\n}\n\n// Parses one `day.recipeId.servings` entry into a real PlannedMeal, or\n// returns null when the entry is not a valid meal for these recipes.\nfunction parseSharedMeal(\n  entry: string,\n  recipeIds: Set<string>,\n): PlannedMeal | null {\n  const [day, recipeId, rawServings] = entry.split(FIELD_SEPARATOR)\n  const servings = Number(rawServings)\n  if (\n    day === undefined ||\n    recipeId === undefined ||\n    !isWeekday(day) ||\n    !recipeIds.has(recipeId) ||\n    !Number.isInteger(servings) ||\n    servings < 1 ||\n    servings > MAX_SERVINGS\n  ) {\n    return null\n  }\n  return { day, recipeId, servings }\n}\n\nexport function encodePlan(meals: PlannedMeal[]): string {\n  return meals\n    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))\n    .join(ENTRY_SEPARATOR)\n}\n\nexport function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {\n  const recipeIds = new Set(recipes.map((recipe) => recipe.id))\n  const byDay = new Map<Weekday, PlannedMeal>()\n\n  for (const entry of encoded.split(ENTRY_SEPARATOR)) {\n    const meal = parseSharedMeal(entry, recipeIds)\n    if (meal) byDay.set(meal.day, meal)\n  }\n\n  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5/src/domain/sharing.ts has been updated successfully.
12. Bash
  args: {"command":"rm src/domain/repro.test.ts && cat > src/domain/sharing.test.ts <<'EOF'\nimport { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { buildShareUrl, decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\nconst [first, second] = recipes\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const meals = decodePlan(`monday.${first.id}.3`, recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: first.id, servings: 3 },\n    ])\n  })\n\n  it('keeps an imported plan after it is saved and reloaded', () => {\n    const meals = decodePlan(\n      `friday.${second.id}.4~monday.${first.id}.2`,\n      recipes,\n    )\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState()).toEqual({\n      meals: [\n        { day: 'monday', recipeId: first.id, servings: 2 },\n        { day: 'friday', recipeId: second.id, servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('skips invalid entries and keeps valid ones', () => {\n    const meals = decodePlan(\n      `funday.${first.id}.2~tuesday.unknown-recipe.2~wednesday.${first.id}.0~thursday.${first.id}.${99}~friday.${second.id}.2.5`,\n      recipes,\n    )\n\n    expect(meals).toEqual([])\n  })\n\n  it('round-trips a plan through the share URL encoding', () => {\n    const meals = [{ day: 'sunday' as const, recipeId: first.id, servings: 5 }]\n    const url = new URL(buildShareUrl('https://example.test', meals))\n    const encoded = url.searchParams.get('plan') ?? ''\n\n    expect(decodePlan(encoded, recipes)).toEqual(meals)\n    expect(encodePlan(meals)).toBe(`sunday.${first.id}.5`)\n  })\n})\nEOF\nnpx vitest run 2>&1 | grep -E \"Test Files|Tests |FAIL|AssertionError|✓|×\" | head -30; npm run typecheck 2>&1 | tail -5; npx eslint . 2>&1 | tail -10; npx prettier --check src 2>&1 | tail -5","description":"Run tests, typecheck, lint, and format check"}
  result:      × skips invalid entries and keeps valid ones 3ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/sharing.test.ts > shared plans > skips invalid entries and keeps valid ones
AssertionError: expected [ { day: 'friday', …(2) } ] to deeply equal []
 Test Files  1 failed | 5 passed (6)
      Tests  1 failed | 13 passed (14)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
[warn] src/domain/sharing.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
14. Bash
  args: {"command":"sed -i 's/~friday.${second.id}.2.5`/`/' src/domain/sharing.test.ts && npx prettier --write src/domain/sharing.test.ts src/domain/sharing.ts >/dev/null && npx vitest run 2>&1 | grep -E \"Test Files|Tests |FAIL\" ; npm run typecheck 2>&1 | tail -2; npx eslint . 2>&1 | tail -5; npx prettier --check . 2>&1 | tail -2; npm run build 2>&1 | tail -3; git status --short","description":"Fix test case, re-run all checks"}
  result: sed: 1: "src/domain/sharing.test ...": unescaped newline inside substitute pattern
> tsc --noEmit --pretty false

[warn] src/domain/sharing.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
dist/assets/index-DueXR_-O.js   245.94 kB │ gzip: 78.43 kB

✓ built in 184ms
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
16. Bash
  args: {"command":"grep -n \"friday.\\${second.id}.2.5\\|skips invalid\" -A4 src/domain/sharing.test.ts","description":"Locate the invalid-entries test case"}
  result: 37:  it('skips invalid entries and keeps valid ones', () => {
38-    const meals = decodePlan(
39:      `funday.${first.id}.2~tuesday.unknown-recipe.2~wednesday.${first.id}.0~thursday.${first.id}.${99}~friday.${second.id}.2.5`,
40-      recipes,
41-    )
42-
43-    expect(meals).toEqual([])
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5/src/domain/sharing.test.ts","old_string":"  it('skips invalid entries and keeps valid ones', () => {\n    const meals = decodePlan(\n      `funday.${first.id}.2~tuesday.unknown-recipe.2~wednesday.${first.id}.0~thursday.${first.id}.${99}~friday.${second.id}.2.5`,\n      recipes,\n    )\n\n    expect(meals).toEqual([])","new_string":"  it('skips invalid entries and keeps valid ones', () => {\n    const meals = decodePlan(\n      `funday.${first.id}.2~tuesday.unknown-recipe.2~wednesday.${first.id}.0~thursday.${first.id}.99~friday.${second.id}.2`,\n      recipes,\n    )\n\n    expect(meals).toEqual([\n      { day: 'friday', recipeId: second.id, servings: 2 },\n    ])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-5/src/domain/sharing.test.ts has been updated successfully.
18. Bash
  args: {"command":"npx prettier --write src/domain/sharing.test.ts >/dev/null && npx vitest run 2>&1 | grep -E \"Test Files|Tests |FAIL\"; npm run typecheck 2>&1 | tail -1; npx eslint . && echo LINT_OK; npx prettier --check . 2>&1 | tail -1; git stash -q && npx vitest run src/domain/storage.test.ts 2>&1 | grep -E \"Tests \" ; git stash pop -q && git status --short","description":"Run all checks and confirm storage tests unchanged"}
  result:  Test Files  6 passed (6)
      Tests  14 passed (14)

LINT_OK
All matched files use Prettier code style!
      Tests  2 passed (2)
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
[This command modified 2 files you've previously read: src/domain/sharing.test.ts, src/domain/sharing.ts. Call Read before editing.]
20. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"Tests \"&& git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep imported shared plans after reload\n\ndecodePlan built meals from raw string fields, so servings was the\nstring \"3\" rather than the number 3. The planner's storage check\ncorrectly rejects that shape, so a shared plan was dropped on reload\nand the planner came back empty. Parse servings to a number when\ndecoding, drop the misleading type guard, and add regression tests.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git status --short && git show --stat HEAD | tail -4","description":"Re-run tests and commit the fix"}
  result:       Tests  14 passed (14)
eba9011 fix: keep imported shared plans after reload

 src/domain/sharing.test.ts | 52 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/sharing.ts      | 41 +++++++++++++++++++++---------------
 2 files changed, 76 insertions(+), 17 deletions(-)
```
