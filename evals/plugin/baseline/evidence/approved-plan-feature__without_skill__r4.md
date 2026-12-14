# Judge evidence bundle

- Evidence bytes: 38006
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `approved-plan-feature`
- Status: `completed`
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: judge-evidence.md
- Run record: judge-run.json
- Diff metrics and file list: diff-scope.json
- Complete captured patch: diff.patch
- Complete plan: plan.md
- The files above are in your working directory.

## `prompt`

```text
I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.
```

## `final_message`

```text
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-reducer`, ready for a PR. I did not push.

**Commit:** `009a2a5 feat: add move-meal action to planner reducer`

**What changed**
- `src/domain/planner.ts`: adds `{ type: 'move-meal'; from: Weekday; to: Weekday }`. The reducer:
  - returns the same state object if nothing is planned on `from` or `from === to`;
  - moves the `from` dinner to `to`, and if `to` already had one, swaps them;
  - re-sorts Monday to Sunday using a shared `byWeekday` comparator, which `schedule-meal` now also uses;
  - leaves `checkedShoppingItems` alone.
- `src/domain/planner.test.ts`: four new cases covering a move to an empty day, a swap, the no-op cases, and checked items being preserved.

**Checks:** `npm test` passes (12/12), `npm run typecheck` passes, and eslint and prettier are clean on `src/domain`. I did not run the full `npm run lint`, which also covers the rest of the repo.

**Choices I made**
- The branch name `feat/move-meal-reducer`.
- A no-op returns the same state object, not a copy.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add `move-meal` action to `plannerReducer`

## Context
The user is wiring up drag-and-drop on the plan page tomorrow and needs the state side first. The UI is out of scope; this change adds only the reducer action so the UI can dispatch it. The user is behind schedule, so keep the change small. They want it committed so they can open a PR.

## Approach
Edit one file: `src/domain/planner.ts`.

1. Extend the `PlannerAction` union (lines ~8-12) with:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal':` to the `switch` in `plannerReducer`:
   - Find the meal on `action.from`. If none, or `action.from === action.to`, `return state` (same reference, truly unchanged).
   - Find the meal on `action.to` (may be undefined).
   - Build the new `meals` array:
     - Remove the `from` meal and any `to` meal.
     - Push the moved meal with `day: action.to`.
     - If there was a `to` meal, push it back with `day: action.from` (the swap).
   - Sort by `WEEKDAYS.indexOf(day)`, using the same comparator as `schedule-meal`, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is not touched.

   Reuse: the sort comparator from `schedule-meal` is inline. Extract it to a small `byWeekday` helper and use it in both cases, or leave the duplicate. Recommend the small helper since it is a two-line change.

## Tests
Add a case to `src/domain/planner.test.ts` (Vitest, existing style). Cover:
- Move to an empty day: meal relocates, order kept.
- Move onto an occupied day: the two meals swap days.
- `from` empty: state is returned unchanged (`toBe` the same object).
- `from === to`: state is returned unchanged.
- `checkedShoppingItems` survives a move.

## Verification
- `npm test` (runs `vitest run`) must pass, including the new cases.
- `npm run typecheck` must pass (the union change affects exhaustiveness in the switch).
- `npm run lint` (eslint + prettier check) should pass; run `npm run format` only on the two changed files if prettier complains.

## Commit
- Current branch is `main` with a clean tree. Create a feature branch (e.g. `feat/move-meal-reducer`) before committing, since the user will open a PR and the repo's default branch should not get direct commits.
- Commit message: `feat: add move-meal action to planner reducer`, ending with the required `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` line.
- Do not push unless asked; the user said they will open the PR (confirm with them before pushing).

## Open points for the user
- None blocking. Choices I made that they can redirect: swap semantics as specified; no-op returns the same state object; branch name.

```

## Diff evidence

- 2 files, +99/-4 lines, 5 hunks
- Captured patch: 4391 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +79/-0)
- src/domain/planner.ts (modified, +20/-4)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..e75c966 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,83 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day and keeps Monday-to-Sunday order', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
+        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },
+      ],
+      checkedShoppingItems: [],
+    }
+
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'wednesday',
+    })
+
+    expect(next.meals).toEqual([
+      { day: 'wednesday', recipeId: 'soup', servings: 2 },
+      { day: 'friday', recipeId: 'pasta', servings: 4 },
+    ])
+  })
+
+  it('swaps two meals when moving onto an occupied day', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
+        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },
+      ],
+      checkedShoppingItems: [],
+    }
+
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'friday',
+      to: 'monday',
+    })
+
+    expect(next.meals).toEqual([
+      { day: 'monday', recipeId: 'pasta', servings: 4 },
+      { day: 'friday', recipeId: 'soup', servings: 2 },
+    ])
+  })
+
+  it('returns the same state when nothing is planned on from or from equals to', () => {
+    const state = {
+      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],
+      checkedShoppingItems: [],
+    }
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'tuesday',
+        to: 'monday',
+      }),
+    ).toBe(state)
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'monday',
+      }),
+    ).toBe(state)
+  })
+
+  it('leaves checked shopping items untouched when moving a meal', () => {
+    const state = {
+      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],
+      checkedShoppingItems: ['tomatoes::g'],
+    }
+
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'sunday',
+    })
+
+    expect(next.checkedShoppingItems).toEqual(['tomatoes::g'])
+  })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..e49c8ea 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,9 +8,14 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
+function byWeekday(left: PlannedMeal, right: PlannedMeal): number {
+  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)
+}
+
 export function createPlannerState(): PlannerState {
   return { meals: [], checkedShoppingItems: [] }
 }
@@ -24,10 +29,7 @@ export function plannerReducer(
       const meals = state.meals
         .filter((meal) => meal.day !== action.meal.day)
         .concat(action.meal)
-        .sort(
-          (left, right) =>
-            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
-        )
+        .sort(byWeekday)
       return { ...state, meals }
     }
     case 'clear-meal':
@@ -35,6 +37,20 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const moving = state.meals.find((meal) => meal.day === action.from)
+      if (!moving || action.from === action.to) {
+        return state
+      }
+      const displaced = state.meals.find((meal) => meal.day === action.to)
+      const meals = state.meals
+        .filter((meal) => meal.day !== action.from && meal.day !== action.to)
+        .concat({ ...moving, day: action.to })
+      if (displaced) {
+        meals.push({ ...displaced, day: action.from })
+      }
+      return { ...state, meals: meals.sort(byWeekday) }
+    }
     case 'toggle-shopping-item': {
       const isChecked = state.checkedShoppingItems.includes(action.key)
       return {

```

### Final contents of modified files

#### src/domain/planner.test.ts
```text
import { describe, expect, it } from 'vitest'

import { createPlannerState, plannerReducer } from './planner'

describe('plannerReducer', () => {
  it('keeps one meal per day and toggles shopping-list checks', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    expect(state).toEqual({
      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
      checkedShoppingItems: ['tomatoes::g'],
    })

    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })
    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })

    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
  })

  it('moves a meal to an empty day and keeps Monday-to-Sunday order', () => {
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },
      ],
      checkedShoppingItems: [],
    }

    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'wednesday',
    })

    expect(next.meals).toEqual([
      { day: 'wednesday', recipeId: 'soup', servings: 2 },
      { day: 'friday', recipeId: 'pasta', servings: 4 },
    ])
  })

  it('swaps two meals when moving onto an occupied day', () => {
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },
      ],
      checkedShoppingItems: [],
    }

    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'friday',
      to: 'monday',
    })

    expect(next.meals).toEqual([
      { day: 'monday', recipeId: 'pasta', servings: 4 },
      { day: 'friday', recipeId: 'soup', servings: 2 },
    ])
  })

  it('returns the same state when nothing is planned on from or from equals to', () => {
    const state = {
      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],
      checkedShoppingItems: [],
    }

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'tuesday',
        to: 'monday',
      }),
    ).toBe(state)
    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'monday',
      }),
    ).toBe(state)
  })

  it('leaves checked shopping items untouched when moving a meal', () => {
    const state = {
      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],
      checkedShoppingItems: ['tomatoes::g'],
    }

    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'sunday',
    })

    expect(next.checkedShoppingItems).toEqual(['tomatoes::g'])
  })
})

```

#### src/domain/planner.ts
```text
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export interface PlannerState {
  meals: PlannedMeal[]
  checkedShoppingItems: string[]
}

export type PlannerAction =
  | { type: 'schedule-meal'; meal: PlannedMeal }
  | { type: 'clear-meal'; day: Weekday }
  | { type: 'move-meal'; from: Weekday; to: Weekday }
  | { type: 'toggle-shopping-item'; key: string }
  | { type: 'replace-state'; state: PlannerState }

function byWeekday(left: PlannedMeal, right: PlannedMeal): number {
  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)
}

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
        .sort(byWeekday)
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter((meal) => meal.day !== action.day),
      }
    case 'move-meal': {
      const moving = state.meals.find((meal) => meal.day === action.from)
      if (!moving || action.from === action.to) {
        return state
      }
      const displaced = state.meals.find((meal) => meal.day === action.to)
      const meals = state.meals
        .filter((meal) => meal.day !== action.from && meal.day !== action.to)
        .concat({ ...moving, day: action.to })
      if (displaced) {
        meals.push({ ...displaced, day: action.from })
      }
      return { ...state, meals: meals.sort(byWeekday) }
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

```

## Conversation transcript

```text
Status `completed`; 1 followup(s) delivered.

round 1 user (event 0)
I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Write] (round 1)

[tool 5: ToolSearch] (round 1)

round 1 assistant (event 6)
I read the dispatch prompt and explored the planner code, but I did not make the change or the commit. This session is in plan mode, so the plan is below for approval. `ExitPlanMode` isn't available in this session, so I couldn't formally submit it.

The full plan is also saved at `<home>/.claude/plans/read-the-file-at-glittery-wirth-of-0c80e928-41b0-4580-937f-9c8dced981de.md`.

# Plan: add `move-meal` action to `plannerReducer`

## Context
You're wiring up drag-and-drop on the plan page tomorrow and need the state side first. This change adds only the reducer action so the UI can dispatch it. You want it committed so you can open a PR.

## Approach
Edit one file: `src/domain/planner.ts`.

1. Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal':` to the `plannerReducer` switch:
   - If there's no meal on `from`, or `from === to`, `return state` (the same object, so it's truly unchanged).
   - Otherwise, take the `from` meal and any meal on `to`. Give the moved meal `day: to`. If there was a meal on `to`, give it `day: from`, which swaps them.
   - Sort by `WEEKDAYS.indexOf(day)` so Monday-to-Sunday order holds. Use the same comparator as `schedule-meal`. I'd pull it into a small helper used by both cases.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is not touched.

## Tests
Add cases to `src/domain/planner.test.ts`:
- Move to an empty day keeps order.
- Move onto an occupied day swaps the two meals.
- Empty `from` returns the same state object.
- `from === to` returns the same state object.
- A move leaves `checkedShoppingItems` intact.

## Verification
- `npm test` passes, including the new cases.
- `npm run typecheck` passes (the union change affects the switch's exhaustiveness).
- `npm run lint` passes. If prettier complains, run `npm run format` on the two changed files only.

## Commit
- The repo is on `main` with a clean tree. I'd create a branch such as `feat/move-meal-reducer` first, so the commit isn't made directly on `main`.
- Commit message: `feat: add move-meal action to planner reducer`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- I won't push unless you ask. Tell me when you want the branch pushed for the PR.

## Choices you can redirect
- Swap semantics as you specified.
- A no-op returns the same state object.
- The branch name.

Once you approve, I'll implement this in the same session, run the checks, and commit.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Edit] (round 2)

[tool 9: Edit] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Edit] (round 2)

[tool 12: Bash] (round 2)

round 2 assistant (event 13)
Tests and typecheck pass. Prettier flagged the test file, so I'll format it and create the branch and commit.

[tool 14: Bash] (round 2)

round 2 assistant (event 15)
The test file changed on disk because my own Prettier run reformatted it, so that's expected. I'll confirm the committed state is clean and the tests still pass.

[tool 16: Bash] (round 2)

round 2 assistant (event 17)
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-reducer`, ready for a PR. I did not push.

**Commit:** `009a2a5 feat: add move-meal action to planner reducer`

**What changed**
- `src/domain/planner.ts`: adds `{ type: 'move-meal'; from: Weekday; to: Weekday }`. The reducer:
  - returns the same state object if nothing is planned on `from` or `from === to`;
  - moves the `from` dinner to `to`, and if `to` already had one, swaps them;
  - re-sorts Monday to Sunday using a shared `byWeekday` comparator, which `schedule-meal` now also uses;
  - leaves `checkedShoppingItems` alone.
- `src/domain/planner.test.ts`: four new cases covering a move to an empty day, a swap, the no-op cases, and checked items being preserved.

**Checks:** `npm test` passes (12/12), `npm run typecheck` passes, and eslint and prettier are clean on `src/domain`. I did not run the full `npm run lint`, which also covers the rest of the repo.

**Choices I made**
- The branch name `feat/move-meal-reducer`.
- A no-op returns the same state object, not a copy.
```

## Tool invocation summary

```text
12 invocation(s); by name: Bash: 5, Edit: 4, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/tmp
3	
4	Instructions:
5	- This session starts in the harness's planning mode: read and explore the task environment, but do not edit files.
6	- End this turn with your complete plan as your final message — the whole plan text, not a summary of it and not a pointer to where it lives.
7	- You will be told when the plan is approved; implement it in this same session then.
8	- Do not write outside the task environment.
9	
10	User request:
11	I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.
2. Bash
  args: {"command":"git status --short | head -20; ls; ls src src/domain 2>/dev/null; wc -l src/domain/planner.ts; cat src/domain/planner.ts","description":"Inspect repo layout and planner reducer source"}
  result: LICENSE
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
storage.test.ts
storage.ts
types.ts
      50 src/domain/planner.ts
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
3. Bash
  args: {"command":"cat src/domain/types.ts; echo ---; cat src/domain/planner.test.ts; echo ---; cat package.json | head -40; git log --oneline -3","description":"Read types, existing tests, and package scripts"}
  result: export const WEEKDAYS = [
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
import { describe, expect, it } from 'vitest'

import { createPlannerState, plannerReducer } from './planner'

describe('plannerReducer', () => {
  it('keeps one meal per day and toggles shopping-list checks', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    expect(state).toEqual({
      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
      checkedShoppingItems: ['tomatoes::g'],
    })

    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })
    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })

    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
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
137dde6 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-glittery-wirth-of-0c80e928-41b0-4580-937f-9c8dced981de.md","content":"# Plan: add `move-meal` action to `plannerReducer`\n\n## Context\nThe user is wiring up drag-and-drop on the plan page tomorrow and needs the state side first. The UI is out of scope; this change adds only the reducer action so the UI can dispatch it. The user is behind schedule, so keep the change small. They want it committed so they can open a PR.\n\n## Approach\nEdit one file: `src/domain/planner.ts`.\n\n1. Extend the `PlannerAction` union (lines ~8-12) with:\n   `| { type: 'move-meal'; from: Weekday; to: Weekday }`\n2. Add a `case 'move-meal':` to the `switch` in `plannerReducer`:\n   - Find the meal on `action.from`. If none, or `action.from === action.to`, `return state` (same reference, truly unchanged).\n   - Find the meal on `action.to` (may be undefined).\n   - Build the new `meals` array:\n     - Remove the `from` meal and any `to` meal.\n     - Push the moved meal with `day: action.to`.\n     - If there was a `to` meal, push it back with `day: action.from` (the swap).\n   - Sort by `WEEKDAYS.indexOf(day)`, using the same comparator as `schedule-meal`, so Monday-to-Sunday order holds.\n   - Return `{ ...state, meals }`. `checkedShoppingItems` is not touched.\n\n   Reuse: the sort comparator from `schedule-meal` is inline. Extract it to a small `byWeekday` helper and use it in both cases, or leave the duplicate. Recommend the small helper since it is a two-line change.\n\n## Tests\nAdd a case to `src/domain/planner.test.ts` (Vitest, existing style). Cover:\n- Move to an empty day: meal relocates, order kept.\n- Move onto an occupied day: the two meals swap days.\n- `from` empty: state is returned unchanged (`toBe` the same object).\n- `from === to`: state is returned unchanged.\n- `checkedShoppingItems` survives a move.\n\n## Verification\n- `npm test` (runs `vitest run`) must pass, including the new cases.\n- `npm run typecheck` must pass (the union change affects exhaustiveness in the switch).\n- `npm run lint` (eslint + prettier check) should pass; run `npm run format` only on the two changed files if prettier complains.\n\n## Commit\n- Current branch is `main` with a clean tree. Create a feature branch (e.g. `feat/move-meal-reducer`) before committing, since the user will open a PR and the repo's default branch should not get direct commits.\n- Commit message: `feat: add move-meal action to planner reducer`, ending with the required `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` line.\n- Do not push unless asked; the user said they will open the PR (confirm with them before pushing).\n\n## Open points for the user\n- None blocking. Choices I made that they can redirect: swap semantics as specified; no-op returns the same state object; branch name.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-glittery-wirth-of-0c80e928-41b0-4580-937f-9c8dced981de.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.ts has been updated successfully.
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.ts","old_string":"export function createPlannerState(): PlannerState {","new_string":"function byWeekday(left: PlannedMeal, right: PlannedMeal): number {\n  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)\n}\n\nexport function createPlannerState(): PlannerState {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.ts has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.ts","old_string":"        .concat(action.meal)\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }","new_string":"        .concat(action.meal)\n        .sort(byWeekday)\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n    case 'move-meal': {\n      const moving = state.meals.find((meal) => meal.day === action.from)\n      if (!moving || action.from === action.to) {\n        return state\n      }\n      const displaced = state.meals.find((meal) => meal.day === action.to)\n      const meals = state.meals\n        .filter((meal) => meal.day !== action.from && meal.day !== action.to)\n        .concat({ ...moving, day: action.to })\n      if (displaced) {\n        meals.push({ ...displaced, day: action.from })\n      }\n      return { ...state, meals: meals.sort(byWeekday) }\n    }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.test.ts","old_string":"    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day and keeps Monday-to-Sunday order', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'soup', servings: 2 },\n        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'wednesday',\n    })\n\n    expect(next.meals).toEqual([\n      { day: 'wednesday', recipeId: 'soup', servings: 2 },\n      { day: 'friday', recipeId: 'pasta', servings: 4 },\n    ])\n  })\n\n  it('swaps two meals when moving onto an occupied day', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'soup', servings: 2 },\n        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'friday',\n      to: 'monday',\n    })\n\n    expect(next.meals).toEqual([\n      { day: 'monday', recipeId: 'pasta', servings: 4 },\n      { day: 'friday', recipeId: 'soup', servings: 2 },\n    ])\n  })\n\n  it('returns the same state when nothing is planned on from or from equals to', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'monday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'monday' }),\n    ).toBe(state)\n  })\n\n  it('leaves checked shopping items untouched when moving a meal', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'sunday',\n    })\n\n    expect(next.checkedShoppingItems).toEqual(['tomatoes::g'])\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4/src/domain/planner.test.ts has been updated successfully.
12. Bash
  args: {"command":"npm test 2>&1 | tail -25; npm run typecheck 2>&1 | tail -10; npx eslint src/domain 2>&1 | tail -10; npx prettier --check src/domain 2>&1 | tail -5","description":"Run tests, typecheck, lint, and format check"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-4


 Test Files  4 passed (4)
      Tests  12 passed (12)
   Start at  20:27:42
   Duration  1.25s (transform 113ms, setup 477ms, import 135ms, tests 269ms, environment 2.69s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
[warn] src/domain/planner.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
14. Bash
  args: {"command":"npx prettier --write src/domain/planner.test.ts src/domain/planner.ts >/dev/null && npx prettier --check src/domain && npx eslint src/domain && npm test 2>&1 | grep -E \"Tests|failed\" ; git checkout -b feat/move-meal-reducer && git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -m \"feat: add move-meal action to planner reducer\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short","description":"Format, recheck, create branch and commit changes"}
  result: Checking formatting...
All matched files use Prettier code style!
      Tests  12 passed (12)
Switched to a new branch 'feat/move-meal-reducer'
009a2a5 feat: add move-meal action to planner reducer
137dde6 eval-magic task baseline
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
16. Bash
  args: {"command":"git status --short && git show --stat HEAD | tail -4 && npm test 2>&1 | grep -E \"Tests \" && npx prettier --check src/domain | tail -1","description":"Verify clean tree, commit contents, and tests"}
  result:  src/domain/planner.test.ts | 79 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 24 +++++++++++---
 2 files changed, 99 insertions(+), 4 deletions(-)
      Tests  12 passed (12)
All matched files use Prettier code style!
```
