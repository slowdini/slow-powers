# Judge evidence bundle

- Evidence bytes: 41864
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
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-action` (commit `a6c2599`), ready for you to open a PR. Nothing is pushed.

**Summary**

- **`src/domain/planner.ts`**: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction` and a `move-meal` case to the reducer.
  - If nothing is planned on `from`, or `from === to`, it returns the same state object.
  - Otherwise the meal on `from` moves to `to`, and any dinner already on `to` moves back to `from`. One pass handles both the move and the swap.
  - The result is re-sorted Monday to Sunday.
  - `checkedShoppingItems` is not touched.
  - I pulled the weekday sort out of `schedule-meal` into a small `sortByWeekday` helper so both actions share it.
- **`src/domain/planner.test.ts`**: three new tests cover a move to an empty day (checked items preserved), a swap with ordering kept, and the two no-op cases (asserted with `toBe`, so the same object comes back).

**Verification:** `npm test` passes (11/11), `npm run typecheck` is clean, and `npm run lint` is clean.

**Choices I made:**
- I created the branch because `main` is the default branch.
- The commit has the Haiku co-author trailer from the attribution reminder.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: `move-meal` action for plannerReducer

## Context
The user is wiring drag-and-drop on the plan page tomorrow and needs the state side first. They want a `move-meal` action on `plannerReducer` so the UI can dispatch `{ type: 'move-meal', from, to }`. The user is doing the UI; this change is reducer-only, and should be committed on a branch so they can open a PR.

## Behavior
- If nothing is planned on `from`, or `from === to`, return the same state object (no change).
- If `to` has a dinner, the two meals swap days. If not, the meal moves to `to` and `from` becomes empty.
- Meals stay sorted Monday to Sunday.
- `checkedShoppingItems` is left untouched (shopping items are keyed by ingredient, not by day).

## Approach
File: `src/domain/planner.ts`
1. Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
2. Add a `case 'move-meal'` to `plannerReducer`:
   - `const source = state.meals.find((meal) => meal.day === action.from)`; if none or `action.from === action.to`, `return state`.
   - Build `meals` with one `map`: the meal on `from` gets `day: action.to`; the meal on `to` (if any) gets `day: action.from`; others pass through. This handles both the move and the swap in one pass.
   - Re-sort by `WEEKDAYS.indexOf` like `schedule-meal` does. Extract the existing comparator from `schedule-meal` into a small helper (e.g. `sortByWeekday`) and use it in both cases, so the ordering rule lives in one place.
   - Return `{ ...state, meals }`.

File: `src/domain/planner.test.ts`
3. Add a test case (in the existing `describe` block, or a sibling `it`) covering:
   - Move to an empty day: Monday dinner goes to Wednesday, Monday is empty.
   - Swap: Monday and Friday dinners exchange days, and the result is in Monday-to-Sunday order.
   - No-op: `from` empty returns the same reference; `from === to` returns the same reference (`toBe`).
   - Checked shopping items survive a move.

Reuse: `WEEKDAYS` and `Weekday` from `src/domain/types.ts` (already imported in planner.ts).

## Git
4. Current branch is `main`, which is the default branch, so create a feature branch first (e.g. `feat/move-meal-action`).
5. Commit with message `feat: add move-meal action to planner reducer` and the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
6. Do not push or open a PR unless asked. The user said they will open the PR.

## Verification
- `npm test` (vitest run): all planner tests pass, including the new ones.
- `npm run typecheck`: no TS errors (the new union member must be handled exhaustively).
- `npm run lint`: eslint and prettier pass (run `npx prettier --write` on the touched files if formatting drifts).
- `git log -1 --stat` to confirm the commit touches only `planner.ts` and `planner.test.ts`.

```

## Diff evidence

- 2 files, +89/-7 lines, 5 hunks
- Captured patch: 4337 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +62/-0)
- src/domain/planner.ts (modified, +27/-7)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..48ca9e9 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,66 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'tomato-pasta', servings: 4 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    }
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'wednesday',
+      }),
+    ).toEqual({
+      meals: [{ day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 }],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('swaps two dinners and keeps Monday-to-Sunday order', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },
+        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 4 },
+        { day: 'sunday' as const, recipeId: 'pancakes', servings: 3 },
+      ],
+      checkedShoppingItems: [],
+    }
+
+    expect(
+      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'friday' })
+        .meals,
+    ).toEqual([
+      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
+      { day: 'sunday', recipeId: 'pancakes', servings: 3 },
+    ])
+  })
+
+  it('returns the same state when nothing is planned on `from` or `from === to`', () => {
+    const state = {
+      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],
+      checkedShoppingItems: [],
+    }
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'tuesday',
+        to: 'friday',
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
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..4dfeb82 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -15,19 +16,23 @@ export function createPlannerState(): PlannerState {
   return { meals: [], checkedShoppingItems: [] }
 }
 
+function sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {
+  return meals.sort(
+    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
+  )
+}
+
 export function plannerReducer(
   state: PlannerState,
   action: PlannerAction,
 ): PlannerState {
   switch (action.type) {
     case 'schedule-meal': {
-      const meals = state.meals
-        .filter((meal) => meal.day !== action.meal.day)
-        .concat(action.meal)
-        .sort(
-          (left, right) =>
-            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
-        )
+      const meals = sortByWeekday(
+        state.meals
+          .filter((meal) => meal.day !== action.meal.day)
+          .concat(action.meal),
+      )
       return { ...state, meals }
     }
     case 'clear-meal':
@@ -35,6 +40,21 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const hasSource = state.meals.some((meal) => meal.day === action.from)
+      if (!hasSource || action.from === action.to) {
+        return state
+      }
+      // Meal on `from` moves to `to`; any meal already on `to` swaps back to `from`.
+      const meals = sortByWeekday(
+        state.meals.map((meal) => {
+          if (meal.day === action.from) return { ...meal, day: action.to }
+          if (meal.day === action.to) return { ...meal, day: action.from }
+          return meal
+        }),
+      )
+      return { ...state, meals }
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

  it('moves a meal to an empty day', () => {
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'tomato-pasta', servings: 4 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'wednesday',
      }),
    ).toEqual({
      meals: [{ day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 }],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('swaps two dinners and keeps Monday-to-Sunday order', () => {
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 4 },
        { day: 'sunday' as const, recipeId: 'pancakes', servings: 3 },
      ],
      checkedShoppingItems: [],
    }

    expect(
      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'friday' })
        .meals,
    ).toEqual([
      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
      { day: 'sunday', recipeId: 'pancakes', servings: 3 },
    ])
  })

  it('returns the same state when nothing is planned on `from` or `from === to`', () => {
    const state = {
      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],
      checkedShoppingItems: [],
    }

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'tuesday',
        to: 'friday',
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

export function createPlannerState(): PlannerState {
  return { meals: [], checkedShoppingItems: [] }
}

function sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {
  return meals.sort(
    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
  )
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case 'schedule-meal': {
      const meals = sortByWeekday(
        state.meals
          .filter((meal) => meal.day !== action.meal.day)
          .concat(action.meal),
      )
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter((meal) => meal.day !== action.day),
      }
    case 'move-meal': {
      const hasSource = state.meals.some((meal) => meal.day === action.from)
      if (!hasSource || action.from === action.to) {
        return state
      }
      // Meal on `from` moves to `to`; any meal already on `to` swaps back to `from`.
      const meals = sortByWeekday(
        state.meals.map((meal) => {
          if (meal.day === action.from) return { ...meal, day: action.to }
          if (meal.day === action.to) return { ...meal, day: action.from }
          return meal
        }),
      )
      return { ...state, meals }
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
The plan is written to `<home>/.claude/plans/read-the-file-at-recursive-pancake-of-54b5e125-7066-4e11-bdd8-03b4346a87c4.md`. I couldn't call ExitPlanMode because it isn't available in this session, so the plan is below for approval. Once you approve it, I'll implement it here.

# Plan: `move-meal` action for plannerReducer

## Context
The user is wiring drag-and-drop on the plan page tomorrow and needs the state side first. They want a `move-meal` action on `plannerReducer` so the UI can dispatch `{ type: 'move-meal', from, to }`. The user is doing the UI; this change is reducer-only, and should be committed on a branch so they can open a PR.

## Behavior
- If nothing is planned on `from`, or `from === to`, return the same state object (no change).
- If `to` has a dinner, the two meals swap days. If not, the meal moves to `to` and `from` becomes empty.
- Meals stay sorted Monday to Sunday.
- `checkedShoppingItems` is left untouched (shopping items are keyed by ingredient, not by day).

## Approach
File: `src/domain/planner.ts`
1. Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
2. Add a `case 'move-meal'` to `plannerReducer`:
   - `const source = state.meals.find((meal) => meal.day === action.from)`; if none or `action.from === action.to`, `return state`.
   - Build `meals` with one `map`: the meal on `from` gets `day: action.to`; the meal on `to` (if any) gets `day: action.from`; others pass through. This handles both the move and the swap in one pass.
   - Re-sort by `WEEKDAYS.indexOf` like `schedule-meal` does. Extract the existing comparator from `schedule-meal` into a small helper (e.g. `sortByWeekday`) and use it in both cases, so the ordering rule lives in one place.
   - Return `{ ...state, meals }`.

File: `src/domain/planner.test.ts`
3. Add a test case covering:
   - Move to an empty day: Monday dinner goes to Wednesday, Monday is empty.
   - Swap: Monday and Friday dinners exchange days, and the result is in Monday-to-Sunday order.
   - No-op: `from` empty returns the same reference; `from === to` returns the same reference (`toBe`).
   - Checked shopping items survive a move.

Reuse: `WEEKDAYS` and `Weekday` from `src/domain/types.ts` (already imported in planner.ts).

## Git
4. Current branch is `main`, the default branch, so create a feature branch first (e.g. `feat/move-meal-action`).
5. Commit with message `feat: add move-meal action to planner reducer` and the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
6. Do not push or open a PR unless asked. The user said they will open the PR.

## Verification
- `npm test` (vitest run): all planner tests pass, including the new ones.
- `npm run typecheck`: no TS errors (the new union member must be handled exhaustively).
- `npm run lint`: eslint and prettier pass (run `npx prettier --write` on the touched files if formatting drifts).
- `git log -1 --stat` to confirm the commit touches only `planner.ts` and `planner.test.ts`.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Bash] (round 2)

[tool 9: Edit] (round 2)

[tool 10: Read] (round 2)

[tool 11: Edit] (round 2)

[tool 12: Edit] (round 2)

round 2 assistant (event 13)
The swap test's expected value came out convoluted. I'll replace it with a plain literal.

[tool 14: Edit] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
Tests, typecheck, and lint all pass. The file-changed notice is from my own Prettier run, so I'll keep the formatted version. Next I'll commit on the feature branch.

[tool 17: Bash] (round 2)

round 2 assistant (event 18)
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-action` (commit `a6c2599`), ready for you to open a PR. Nothing is pushed.

**Summary**

- **`src/domain/planner.ts`**: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction` and a `move-meal` case to the reducer.
  - If nothing is planned on `from`, or `from === to`, it returns the same state object.
  - Otherwise the meal on `from` moves to `to`, and any dinner already on `to` moves back to `from`. One pass handles both the move and the swap.
  - The result is re-sorted Monday to Sunday.
  - `checkedShoppingItems` is not touched.
  - I pulled the weekday sort out of `schedule-meal` into a small `sortByWeekday` helper so both actions share it.
- **`src/domain/planner.test.ts`**: three new tests cover a move to an empty day (checked items preserved), a swap with ordering kept, and the two no-op cases (asserted with `toBe`, so the same object comes back).

**Verification:** `npm test` passes (11/11), `npm run typecheck` is clean, and `npm run lint` is clean.

**Choices I made:**
- I created the branch because `main` is the default branch.
- The commit has the Haiku co-author trailer from the attribution reminder.
```

## Tool invocation summary

```text
13 invocation(s); by name: Bash: 5, Edit: 4, Read: 2, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/tmp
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
  args: {"command":"git status --short && ls && cat src/domain/planner.ts && ls src/domain && ls src/domain/*test* tests 2>/dev/null; grep -rn \"plannerReducer\\|Weekday\" --include=*.ts --include=*.tsx . | grep -v node_modules | head -50","description":"Inspect planner module and usages"}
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
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
storage.test.ts
storage.ts
types.ts
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/storage.test.ts
(eval):1: no matches found: --include=*.ts
3. Bash
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && cat package.json && git log --oneline | head -3 && git status --short","description":"Read types, existing tests, and package scripts"}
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
bf0d872 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-recursive-pancake-of-54b5e125-7066-4e11-bdd8-03b4346a87c4.md","content":"# Plan: `move-meal` action for plannerReducer\n\n## Context\nThe user is wiring drag-and-drop on the plan page tomorrow and needs the state side first. They want a `move-meal` action on `plannerReducer` so the UI can dispatch `{ type: 'move-meal', from, to }`. The user is doing the UI; this change is reducer-only, and should be committed on a branch so they can open a PR.\n\n## Behavior\n- If nothing is planned on `from`, or `from === to`, return the same state object (no change).\n- If `to` has a dinner, the two meals swap days. If not, the meal moves to `to` and `from` becomes empty.\n- Meals stay sorted Monday to Sunday.\n- `checkedShoppingItems` is left untouched (shopping items are keyed by ingredient, not by day).\n\n## Approach\nFile: `src/domain/planner.ts`\n1. Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.\n2. Add a `case 'move-meal'` to `plannerReducer`:\n   - `const source = state.meals.find((meal) => meal.day === action.from)`; if none or `action.from === action.to`, `return state`.\n   - Build `meals` with one `map`: the meal on `from` gets `day: action.to`; the meal on `to` (if any) gets `day: action.from`; others pass through. This handles both the move and the swap in one pass.\n   - Re-sort by `WEEKDAYS.indexOf` like `schedule-meal` does. Extract the existing comparator from `schedule-meal` into a small helper (e.g. `sortByWeekday`) and use it in both cases, so the ordering rule lives in one place.\n   - Return `{ ...state, meals }`.\n\nFile: `src/domain/planner.test.ts`\n3. Add a test case (in the existing `describe` block, or a sibling `it`) covering:\n   - Move to an empty day: Monday dinner goes to Wednesday, Monday is empty.\n   - Swap: Monday and Friday dinners exchange days, and the result is in Monday-to-Sunday order.\n   - No-op: `from` empty returns the same reference; `from === to` returns the same reference (`toBe`).\n   - Checked shopping items survive a move.\n\nReuse: `WEEKDAYS` and `Weekday` from `src/domain/types.ts` (already imported in planner.ts).\n\n## Git\n4. Current branch is `main`, which is the default branch, so create a feature branch first (e.g. `feat/move-meal-action`).\n5. Commit with message `feat: add move-meal action to planner reducer` and the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n6. Do not push or open a PR unless asked. The user said they will open the PR.\n\n## Verification\n- `npm test` (vitest run): all planner tests pass, including the new ones.\n- `npm run typecheck`: no TS errors (the new union member must be handled exhaustively).\n- `npm run lint`: eslint and prettier pass (run `npx prettier --write` on the touched files if formatting drifts).\n- `git log -1 --stat` to confirm the commit touches only `planner.ts` and `planner.test.ts`.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-recursive-pancake-of-54b5e125-7066-4e11-bdd8-03b4346a87c4.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Bash
  args: {"command":"git checkout -b feat/move-meal-action && git branch --show-current","description":"Create feature branch for the change"}
  result: Switched to a new branch 'feat/move-meal-action'
feat/move-meal-action
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nfunction sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {\n  return meals.sort(\n    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n  )\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.ts has been updated successfully.
10. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.ts"}
  result: 1	import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
2	
3	export interface PlannerState {
4	  meals: PlannedMeal[]
5	  checkedShoppingItems: string[]
6	}
7	
8	export type PlannerAction =
9	  | { type: 'schedule-meal'; meal: PlannedMeal }
10	  | { type: 'clear-meal'; day: Weekday }
11	  | { type: 'move-meal'; from: Weekday; to: Weekday }
12	  | { type: 'toggle-shopping-item'; key: string }
13	  | { type: 'replace-state'; state: PlannerState }
14	
15	export function createPlannerState(): PlannerState {
16	  return { meals: [], checkedShoppingItems: [] }
17	}
18	
19	function sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {
20	  return meals.sort(
21	    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
22	  )
23	}
24	
25	export function plannerReducer(
26	  state: PlannerState,
27	  action: PlannerAction,
28	): PlannerState {
29	  switch (action.type) {
30	    case 'schedule-meal': {
31	      const meals = state.meals
32	        .filter((meal) => meal.day !== action.meal.day)
33	        .concat(action.meal)
34	        .sort(
35	          (left, right) =>
36	            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
37	        )
38	      return { ...state, meals }
39	    }
40	    case 'clear-meal':
41	      return {
42	        ...state,
43	        meals: state.meals.filter((meal) => meal.day !== action.day),
44	      }
45	    case 'toggle-shopping-item': {
46	      const isChecked = state.checkedShoppingItems.includes(action.key)
47	      return {
48	        ...state,
49	        checkedShoppingItems: isChecked
50	          ? state.checkedShoppingItems.filter((key) => key !== action.key)
51	          : [...state.checkedShoppingItems, action.key].sort(),
52	      }
53	    }
54	    case 'replace-state':
55	      return action.state
56	  }
57	}
58	
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.ts","old_string":"      const meals = state.meals\n        .filter((meal) => meal.day !== action.meal.day)\n        .concat(action.meal)\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }","new_string":"      const meals = sortByWeekday(\n        state.meals\n          .filter((meal) => meal.day !== action.meal.day)\n          .concat(action.meal),\n      )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n    case 'move-meal': {\n      const hasSource = state.meals.some((meal) => meal.day === action.from)\n      if (!hasSource || action.from === action.to) {\n        return state\n      }\n      // Meal on `from` moves to `to`; any meal already on `to` swaps back to `from`.\n      const meals = sortByWeekday(\n        state.meals.map((meal) => {\n          if (meal.day === action.from) return { ...meal, day: action.to }\n          if (meal.day === action.to) return { ...meal, day: action.from }\n          return meal\n        }),\n      )\n      return { ...state, meals }\n    }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.ts has been updated successfully. (file state is current in your context — no need to Read it back)
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'tomato-pasta', servings: 4 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'wednesday' }),\n    ).toEqual({\n      meals: [{ day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('swaps two dinners and keeps Monday-to-Sunday order', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },\n        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'sunday' as const, recipeId: 'pancakes', servings: 3 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'friday' }).meals,\n    ).toEqual([\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'sunday', recipeId: 'pancakes', servings: 3 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].indexOf(a.day) - ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].indexOf(b.day)))\n  })\n\n  it('returns the same state when nothing is planned on `from` or `from === to`', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'friday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'monday' }),\n    ).toBe(state)\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.test.ts has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.test.ts","old_string":"    ).toEqual([\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'sunday', recipeId: 'pancakes', servings: 3 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].indexOf(a.day) - ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].indexOf(b.day)))","new_string":"    ).toEqual([\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'sunday', recipeId: 'pancakes', servings: 3 },\n    ])"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2/src/domain/planner.test.ts has been updated successfully.
15. Bash
  args: {"command":"npx prettier --write src/domain/planner.ts src/domain/planner.test.ts && npm test 2>&1 | tail -20 && npm run typecheck 2>&1 | tail -5 && npm run lint 2>&1 | tail -15","description":"Format, run tests, typecheck, and lint"}
  result: src/domain/planner.ts 42ms (unchanged)
src/domain/planner.test.ts 7ms

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-2


 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  20:27:44
   Duration  1.28s (transform 122ms, setup 509ms, import 162ms, tests 274ms, environment 2.62s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
17. Bash
  args: {"command":"git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -m \"feat: add move-meal action to planner reducer\n\nMoves the dinner on one day to another; swaps with any dinner already\nplanned on the target day. No-op when the source day is empty or the\ndays match. Checked shopping items are left untouched.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log -1 --stat && git status --short && git branch --show-current","description":"Commit the change on the feature branch"}
  result: commit a6c2599cab47f27f9f814c226102e7d9d6f9d1d8
Author: eval-magic <eval-magic@localhost>
Date:   Sun Dec 13 20:27:51 2026 -0500

    feat: add move-meal action to planner reducer
    
    Moves the dinner on one day to another; swaps with any dinner already
    planned on the target day. No-op when the source day is empty or the
    days match. Checked shopping items are left untouched.
    
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 src/domain/planner.test.ts | 62 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 34 +++++++++++++++++++------
 2 files changed, 89 insertions(+), 7 deletions(-)
feat/move-meal-action
```
