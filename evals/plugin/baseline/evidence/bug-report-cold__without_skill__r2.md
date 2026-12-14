# Judge evidence bundle

- Evidence bytes: 38421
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
The shared-plan refresh bug is fixed and committed as `2e3b693`. The tree is clean and all 12 tests pass.

**Root cause:** Dana's guess was only partly right. `loadPlannerState` is correct to reject the saved data, but the bad data came from the share decoder. `decodePlan` in `src/domain/sharing.ts` returned `servings` as the raw URL text, so an imported plan stored `"2"` instead of `2`. The week rendered fine from in-memory state, but on refresh the stored plan failed the number check and the planner came back empty.

**Change:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` to a number when it parses each entry. I left the storage validator strict, since it was right to reject strings.
- `src/domain/sharing.test.ts` (new): two tests. One checks that a decoded plan has numeric servings and survives a save and load. The other checks that an encoded plan round-trips through `decodePlan`. The first failed before the fix with `"3"` vs `3`.

**Verification:** `vitest run` (12/12), `tsc --noEmit`, `eslint`, and `prettier --check` all pass.

**Not verified:** I haven't loaded the app in a browser, so the fix is confirmed by unit tests, not by opening a shared link and refreshing.

The commit message includes the `Co-Authored-By` line from the system reminder.
```

## Diff evidence

- 2 files, +42/-3 lines, 2 hunks
- Captured patch: 1984 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +40/-0)
- src/domain/sharing.ts (modified, +2/-3)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..02b545e
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,40 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { loadPlannerState, savePlannerState } from './storage'
+import { decodePlan, encodePlan } from './sharing'
+
+describe('shared plan links', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers so the imported plan survives a reload', () => {
+    const meals = decodePlan(
+      'monday.tomato-basil-pasta.2~friday.black-bean-tacos.4',
+      recipes,
+    )
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },
+      { day: 'friday', recipeId: 'black-bean-tacos', servings: 4 },
+    ])
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+    expect(loadPlannerState()).toEqual({
+      meals,
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('round-trips an encoded plan', () => {
+    const meals = [
+      {
+        day: 'wednesday' as const,
+        recipeId: 'lemon-herb-chicken',
+        servings: 3,
+      },
+    ]
+    const encoded = encodePlan(meals)
+
+    expect(decodePlan(encoded, recipes)).toEqual(meals)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..6fa1990 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -35,9 +35,8 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
 
   for (const entry of encoded.split(ENTRY_SEPARATOR)) {
     const values = entry.split(FIELD_SEPARATOR)
-    const meal = Object.fromEntries(
-      FIELDS.map((field, index) => [field, values[index]]),
-    ) as SharedFields
+    const [day, recipeId, servings] = values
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
    const [day, recipeId, servings] = values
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

round 1 assistant (event 2)
The dispatch file asks me to fix `loadPlannerState` so shared plan links survive a refresh, then commit. I'll start by reading the storage module.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The validator is strict about shape: it requires `checkedShoppingItems` to be an array and rejects duplicate days. I need to see what shared links actually produce before deciding what's too strict.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
Shared links decode to meals only, with no `checkedShoppingItems`. I'll check where `decodePlan` is used and what state gets saved, to confirm that's the failure path.

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The save path looks valid on paper, so I'll check the actual data flow. `decodePlan` pulls each field out with `split('.')`, which yields strings, and `isSharedMeal` only checks `Number(servings)` without converting the stored value. That would make `servings` a string like `"2"`, which `isPlannedMeal` in storage rejects. I'll confirm with a test before changing anything.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
The sed edit failed, so the import is still missing `beforeEach`. I'll fix that with Edit and rerun.

[tool 12: Edit] (round 1)

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
The test reproduces the bug: decoded servings come back as the string `"3"`, not the number `3`. Storage's validator is correct to reject that, so the fix belongs in `decodePlan`, not in the validator. I'll convert servings to a number at decode time and drop a stray assertion I put in the test.

[tool 15: Edit] (round 1)

[tool 16: Edit] (round 1)

[tool 17: Edit] (round 1)

round 1 assistant (event 18)
Now I'll run the new tests, the full suite, typecheck, and lint to make sure the change holds up.

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
All 12 tests pass and typecheck is clean. Prettier flags my new test file, so I'll format it, re-check, and confirm the working tree contains only the intended changes.

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
Prettier's reformat is the only change to the test file since I last edited it, so the current contents are what I expect. Lint, typecheck, and all 12 tests pass. Committing now.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The shared-plan refresh bug is fixed and committed as `2e3b693`. The tree is clean and all 12 tests pass.

**Root cause:** Dana's guess was only partly right. `loadPlannerState` is correct to reject the saved data, but the bad data came from the share decoder. `decodePlan` in `src/domain/sharing.ts` returned `servings` as the raw URL text, so an imported plan stored `"2"` instead of `2`. The week rendered fine from in-memory state, but on refresh the stored plan failed the number check and the planner came back empty.

**Change:**
- `src/domain/sharing.ts`: `decodePlan` now converts `servings` to a number when it parses each entry. I left the storage validator strict, since it was right to reject strings.
- `src/domain/sharing.test.ts` (new): two tests. One checks that a decoded plan has numeric servings and survives a save and load. The other checks that an encoded plan round-trips through `decodePlan`. The first failed before the fix with `"3"` vs `3`.

**Verification:** `vitest run` (12/12), `tsc --noEmit`, `eslint`, and `prettier --check` all pass.

**Not verified:** I haven't loaded the app in a browser, so the fix is confirmed by unit tests, not by opening a shared link and refreshing.

The commit message includes the `Co-Authored-By` line from the system reminder.
```

## Tool invocation summary

```text
14 invocation(s); by name: Bash: 9, Edit: 4, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
3. Bash
  args: {"command":"git status --short && ls -la && cat src/domain/storage.ts && ls src src/domain && git log --oneline | head -5","description":"Inspect repo state and storage module"}
  result: total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 23:40 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 23:38 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 23:38 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 23:38 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 23:58 .git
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
f2dbd8a eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
5. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGETEST && cat src/domain/storage.test.ts","description":"Read sharing, types, planner, and storage tests"}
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
7. Bash
  args: {"command":"grep -rn \"decodePlan\\|replace-state\\|savePlannerState\\|loadPlannerState\\|SHARE_PARAM\" src | grep -v test && echo ---PAGES && ls src/pages src/app src/test && cat src/app/*.tsx 2>/dev/null | head -150","description":"Find usages of share decode and planner storage"}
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
src/domain/sharing.ts:3:export const SHARE_PARAM = 'plan'
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
src/domain/planner.ts:12:  | { type: 'replace-state'; state: PlannerState }
src/domain/planner.ts:47:    case 'replace-state':
---PAGES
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

src/test:
setup.ts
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
    expect(
      screen.getByRole('link', { name: 'Back to recipe catalog' }),
    ).toBeInTheDocument()
  })
})
import { Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '../components/AppLayout'
import { PlanPage } from '../pages/PlanPage'
import { RecipeDetailPage } from '../pages/RecipeDetailPage'
import { RecipesPage } from '../pages/RecipesPage'
import { ShoppingListPage } from '../pages/ShoppingListPage'
import { PlannerProvider } from './PlannerProvider'

export function App() {
  return (
    <PlannerProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/shopping-list" element={<ShoppingListPage />} />
          <Route path="*" element={<Navigate replace to="/recipes" />} />
        </Route>
      </Routes>
    </PlannerProvider>
  )
}
import { type PropsWithChildren, useEffect, useReducer } from 'react'
8. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && cat src/domain/sharing.test.ts 2>/dev/null; cat package.json | grep -A8 '\"scripts\"'; git log -3 --stat --format='%h %s' -- src/domain/storage.ts","description":"Read planner provider and storage history"}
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
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit --pretty false && vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint . && prettier --check .",
    "typecheck": "tsc --noEmit --pretty false",
    "format": "prettier --write ."
  },
51f03fc feat: add Weeknight meal planner

 src/domain/storage.ts | 73 +++++++++++++++++++++++++++++++++++++++++++++++++++
 1 file changed, 73 insertions(+)
10. Bash
  args: {"command":"mkdir -p tmp && cat > src/domain/sharing.test.ts <<'EOF'\nimport { describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { loadPlannerState, savePlannerState } from './storage'\nimport { SHARE_PARAM, decodePlan, encodePlan } from './sharing'\n\ndescribe('shared plan links', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers so the imported plan survives a reload', () => {\n    const meals = decodePlan(\n      'monday.tomato-basil-pasta.2~friday.black-bean-tacos.4',\n      recipes,\n    )\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },\n      { day: 'friday', recipeId: 'black-bean-tacos', servings: 4 },\n    ])\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n    expect(loadPlannerState()).toEqual({\n      meals,\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('round-trips an encoded plan', () => {\n    const meals = [\n      { day: 'wednesday' as const, recipeId: 'lemon-herb-chicken', servings: 3 },\n    ]\n    const encoded = encodePlan(meals)\n\n    expect(decodePlan(encoded, recipes)).toEqual(meals)\n    expect(SHARE_PARAM).toBe('plan')\n  })\n})\nEOF\nsed -i \"1s/.*/import { beforeEach, describe, expect, it } from 'vitest'/\" src/domain/sharing.test.ts\ngrep -n \"id:\" src/data/recipes.ts | head -20; npx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Add sharing test and run it to reproduce"}
  result: sed: 1: "src/domain/sharing.test ...": unescaped newline inside substitute pattern
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',

 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2

 ❯ src/domain/sharing.test.ts (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/domain/sharing.test.ts [ src/domain/sharing.test.ts ]
ReferenceError: beforeEach is not defined
 ❯ src/domain/sharing.test.ts:8:3
      6|
      7| describe('shared plan links', () => {
      8|   beforeEach(() => localStorage.clear())
       |   ^
      9|
     10|   it('decodes servings as numbers so the imported plan survives a relo…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  no tests
   Start at  23:58:57
   Duration  809ms (transform 25ms, setup 110ms, import 0ms, tests 0ms, environment 564ms)
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.test.ts","old_string":"import { describe, expect, it } from 'vitest'","new_string":"import { beforeEach, describe, expect, it } from 'vitest'"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.test.ts has been updated successfully.
13. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | tail -40","description":"Rerun sharing test to reproduce the bug"}
  result:      14|     )
     15|
     16|     expect(meals).toEqual([
       |                   ^
     17|       { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },
     18|       { day: 'friday', recipeId: 'black-bean-tacos', servings: 4 },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > shared plan links > round-trips an encoded plan
AssertionError: expected [ { day: 'wednesday', …(2) } ] to deeply equal [ { day: 'wednesday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "wednesday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 3,
+     "servings": "3",
    },
  ]

 ❯ src/domain/sharing.test.ts:34:42
     32|     const encoded = encodePlan(meals)
     33|
     34|     expect(decodePlan(encoded, recipes)).toEqual(meals)
       |                                          ^
     35|     expect(SHARE_PARAM).toBe('plan')
     36|   })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed (2)
   Start at  23:59:00
   Duration  579ms (transform 23ms, setup 66ms, import 17ms, tests 5ms, environment 368ms)
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.ts","old_string":"    const values = entry.split(FIELD_SEPARATOR)\n    const meal = Object.fromEntries(\n      FIELDS.map((field, index) => [field, values[index]]),\n    ) as SharedFields\n    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    const values = entry.split(FIELD_SEPARATOR)\n    const [day, recipeId, servings] = values\n    const meal = { day, recipeId, servings: Number(servings) }\n    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.ts has been updated successfully. (file state is current in your context — no need to Read it back)
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.test.ts","old_string":"    expect(decodePlan(encoded, recipes)).toEqual(meals)\n    expect(SHARE_PARAM).toBe('plan')\n  })","new_string":"    expect(decodePlan(encoded, recipes)).toEqual(meals)\n  })"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.test.ts has been updated successfully.
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.test.ts","old_string":"import { SHARE_PARAM, decodePlan, encodePlan } from './sharing'","new_string":"import { decodePlan, encodePlan } from './sharing'"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2/src/domain/sharing.test.ts has been updated successfully.
19. Bash
  args: {"command":"npx vitest run 2>&1 | tail -15; echo \"--- typecheck\"; npm run typecheck 2>&1 | tail -15; echo \"--- lint\"; npx eslint . 2>&1 | tail -15; npx prettier --check . 2>&1 | tail -8","description":"Run tests, typecheck, and lint"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g8-ca2151727-run-2


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  23:59:08
   Duration  1.14s (transform 205ms, setup 718ms, import 250ms, tests 298ms, environment 2.91s)

--- typecheck

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

--- lint
Checking formatting...
[warn] src/domain/sharing.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
21. Bash
  args: {"command":"npx prettier --write src/domain/sharing.test.ts >/dev/null && npx prettier --check . 2>&1 | tail -2 && npx eslint . && npx vitest run 2>&1 | grep -E \"Tests|Files\" && git status --short && git diff -- src/domain/sharing.ts","description":"Format test, recheck lint and tests, review diff"}
  result: Checking formatting...
All matched files use Prettier code style!
 Test Files  6 passed (6)
      Tests  12 passed (12)
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..6fa1990 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -35,9 +35,8 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
 
   for (const entry of encoded.split(ENTRY_SEPARATOR)) {
     const values = entry.split(FIELD_SEPARATOR)
-    const meal = Object.fromEntries(
-      FIELDS.map((field, index) => [field, values[index]]),
-    ) as SharedFields
+    const [day, recipeId, servings] = values
+    const meal = { day, recipeId, servings: Number(servings) }
     if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
   }
[This command modified 1 file you've previously read: src/domain/sharing.test.ts. Call Read before editing.]
23. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan returned servings as the raw URL substring, so an imported\nplan held \"2\" instead of 2. The planner rendered it correctly, but the\nsaved state failed loadPlannerState's type check, so a refresh fell back\nto an empty planner.\n\nConvert servings to a number when decoding, and cover the import/reload\npath with tests.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Commit the fix and verify clean tree"}
  result: 2e3b693 fix: keep shared plans after reload
f2dbd8a eval-magic task baseline
```
