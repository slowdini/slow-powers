# Judge evidence bundle

- Evidence bytes: 42404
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
The `move-meal` reducer action is in place and committed on a new branch, `move-meal-reducer`. I haven't pushed or opened a PR.

**Commit:** `d3aafc5` — `feat: add move-meal action to planner reducer`, touching only `src/domain/planner.ts` and `src/domain/planner.test.ts`.

**What it does**
- `{ type: 'move-meal', from: Weekday, to: Weekday }` moves the dinner on `from` to `to`.
- If `to` already has a dinner, the two swap days.
- If `from` is empty, or `from` and `to` are the same day, the same state object is returned.
- Meals stay sorted Monday to Sunday, and `checkedShoppingItems` is passed through untouched.
- I pulled the weekday sort into a small `byWeekday` helper so `schedule-meal` and `move-meal` share it. That is the one change beyond the new action.

**Verification**
- `npm run test`: 11 of 11 pass, including 3 new move-meal tests (move to empty day, swap with ordering, no-op cases).
- `npm run typecheck`: clean.
- `npm run lint`: clean (eslint and Prettier).

**Choices you can redirect:** the branch name `move-meal-reducer`, and the `byWeekday` extraction.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: `move-meal` action for plannerReducer

## Context

The plan page needs drag-and-drop later, and the state side has to exist first. Add a reducer action that moves a planned dinner from one weekday to another. The UI is out of scope; the user is building it themselves. The change should be committed on its own branch so it can go into a PR.

Current state (from reading the code):
- `src/domain/planner.ts` has `plannerReducer` with actions `schedule-meal`, `clear-meal`, `toggle-shopping-item`, `replace-state`. `schedule-meal` keeps meals sorted Monday to Sunday with `WEEKDAYS.indexOf`.
- `src/domain/storage.ts` (`isPlannerState`) rejects stored state with two meals on the same day, so the one-meal-per-day invariant must hold after every action.
- `src/domain/planner.test.ts` has one `describe`/`it` block using vitest and `toEqual`.
- `PlanPage.tsx` only dispatches `schedule-meal`, so adding a union member breaks no existing switch.

## Recommended approach

1. **`src/domain/planner.ts`**
   - Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
   - Add a `case 'move-meal'`:
     - If `action.from === action.to`, return `state` (same reference).
     - Find the meal on `from`. If none, return `state`.
     - Find any meal on `to` (the displaced meal).
     - Build the new list: drop meals on `from` and `to`, add the moving meal with `day: to`, and if there was a displaced meal add it with `day: from`.
     - Sort by `WEEKDAYS.indexOf` and return `{ ...state, meals }`. `checkedShoppingItems` is carried through by the spread and not touched.
   - Move the weekday comparator used by `schedule-meal` into a small helper (for example `byWeekday`) and use it in both cases, so the sort logic is written once. This is a small, behavior-neutral refactor.
   - Do not change `PlannerState`, `createPlannerState`, or any other action.

2. **`src/domain/planner.test.ts`**: add cases to the existing file, in the same style:
   - Moving to an empty day keeps `recipeId` and `servings`, and leaves `checkedShoppingItems` as they were.
   - Moving onto an occupied day swaps the two meals, and the result is in Monday-to-Sunday order (for example, Sunday moved to Monday with a Monday meal present).
   - `from` empty returns the same state (`toBe(state)`).
   - `from === to` returns the same state (`toBe(state)`).

No changes to UI, storage, types, or other pages.

## Critical files

- `src/domain/planner.ts` (reducer and union type; helper for weekday sort)
- `src/domain/planner.test.ts` (new test cases)

Reused as-is: `WEEKDAYS` and `Weekday`/`PlannedMeal` from `src/domain/types.ts`.

## Git

- The repo is on `main`, so create a branch first, for example `move-meal-reducer`.
- Stage only `src/domain/planner.ts` and `src/domain/planner.test.ts`.
- Commit message: `feat: add move-meal action to planner reducer`, with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Do not push or open a PR. The user asked for a commit they can open a PR from.

## Verification

- `npm run test` (vitest): the new and existing planner tests pass.
- `npm run typecheck`: the new union member type-checks, and `plannerReducer` has no missing-case error.
- `npm run lint`: eslint and prettier check pass on the changed files.
- `git show --stat HEAD` shows only the two intended files, and `git status` is clean afterwards.

## Open points

None blocking. Choices I made that the user can redirect: the branch name, and extracting the weekday sort helper (small refactor of `schedule-meal`).

```

## Diff evidence

- 2 files, +86/-4 lines, 5 hunks
- Captured patch: 4085 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +66/-0)
- src/domain/planner.ts (modified, +20/-4)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..75d5970 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,70 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day and keeps checked items', () => {
+    const start = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'tomato-pasta', servings: 4 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    }
+
+    const state = plannerReducer(start, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'friday',
+    })
+
+    expect(state).toEqual({
+      meals: [{ day: 'friday', recipeId: 'tomato-pasta', servings: 4 }],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('swaps two planned days and keeps Monday-to-Sunday order', () => {
+    const start = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },
+        { day: 'sunday' as const, recipeId: 'tomato-pasta', servings: 4 },
+      ],
+      checkedShoppingItems: [],
+    }
+
+    const state = plannerReducer(start, {
+      type: 'move-meal',
+      from: 'sunday',
+      to: 'monday',
+    })
+
+    expect(state).toEqual({
+      meals: [
+        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+        { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },
+      ],
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('returns the same state when nothing moves', () => {
+    const start = {
+      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],
+      checkedShoppingItems: [],
+    }
+
+    expect(
+      plannerReducer(start, {
+        type: 'move-meal',
+        from: 'tuesday',
+        to: 'friday',
+      }),
+    ).toBe(start)
+    expect(
+      plannerReducer(start, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'monday',
+      }),
+    ).toBe(start)
+  })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..42eb6fd 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -15,6 +16,10 @@ export function createPlannerState(): PlannerState {
   return { meals: [], checkedShoppingItems: [] }
 }
 
+function byWeekday(left: PlannedMeal, right: PlannedMeal): number {
+  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)
+}
+
 export function plannerReducer(
   state: PlannerState,
   action: PlannerAction,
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
+      if (action.from === action.to) return state
+      const moving = state.meals.find((meal) => meal.day === action.from)
+      if (!moving) return state
+      const displaced = state.meals.find((meal) => meal.day === action.to)
+      const meals = state.meals
+        .filter((meal) => meal.day !== action.from && meal.day !== action.to)
+        .concat(
+          { ...moving, day: action.to },
+          displaced ? [{ ...displaced, day: action.from }] : [],
+        )
+        .sort(byWeekday)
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

  it('moves a meal to an empty day and keeps checked items', () => {
    const start = {
      meals: [
        { day: 'monday' as const, recipeId: 'tomato-pasta', servings: 4 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    const state = plannerReducer(start, {
      type: 'move-meal',
      from: 'monday',
      to: 'friday',
    })

    expect(state).toEqual({
      meals: [{ day: 'friday', recipeId: 'tomato-pasta', servings: 4 }],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('swaps two planned days and keeps Monday-to-Sunday order', () => {
    const start = {
      meals: [
        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },
        { day: 'sunday' as const, recipeId: 'tomato-pasta', servings: 4 },
      ],
      checkedShoppingItems: [],
    }

    const state = plannerReducer(start, {
      type: 'move-meal',
      from: 'sunday',
      to: 'monday',
    })

    expect(state).toEqual({
      meals: [
        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
        { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },
      ],
      checkedShoppingItems: [],
    })
  })

  it('returns the same state when nothing moves', () => {
    const start = {
      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],
      checkedShoppingItems: [],
    }

    expect(
      plannerReducer(start, {
        type: 'move-meal',
        from: 'tuesday',
        to: 'friday',
      }),
    ).toBe(start)
    expect(
      plannerReducer(start, {
        type: 'move-meal',
        from: 'monday',
        to: 'monday',
      }),
    ).toBe(start)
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

function byWeekday(left: PlannedMeal, right: PlannedMeal): number {
  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)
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
      if (action.from === action.to) return state
      const moving = state.meals.find((meal) => meal.day === action.from)
      if (!moving) return state
      const displaced = state.meals.find((meal) => meal.day === action.to)
      const meals = state.meals
        .filter((meal) => meal.day !== action.from && meal.day !== action.to)
        .concat(
          { ...moving, day: action.to },
          displaced ? [{ ...displaced, day: action.from }] : [],
        )
        .sort(byWeekday)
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

[tool 4: Bash] (round 1)

[tool 5: Write] (round 1)

[tool 6: ToolSearch] (round 1)

round 1 assistant (event 7)
I've written the plan and read the code it touches. `ExitPlanMode` isn't available in this session, so I can't formally submit the plan for approval. The full plan is below, and it's also saved at `<home>/.claude/plans/read-the-file-at-resilient-sonnet-of-72697dd8-157f-4c61-8b47-e3895cf58220.md`. Nothing has been edited or committed yet. Once you approve, I'll implement it in this session.

# Plan: `move-meal` action for plannerReducer

## Context

The plan page needs drag-and-drop later, and the state side has to exist first. Add a reducer action that moves a planned dinner from one weekday to another. The UI is out of scope; you're building it yourself. The change should be committed on its own branch so it can go into a PR.

Current state (from reading the code):
- `src/domain/planner.ts` has `plannerReducer` with actions `schedule-meal`, `clear-meal`, `toggle-shopping-item`, `replace-state`. `schedule-meal` keeps meals sorted Monday to Sunday with `WEEKDAYS.indexOf`.
- `src/domain/storage.ts` (`isPlannerState`) rejects stored state with two meals on the same day, so the one-meal-per-day invariant must hold after every action.
- `src/domain/planner.test.ts` has one `describe`/`it` block using vitest and `toEqual`.
- `PlanPage.tsx` only dispatches `schedule-meal`, so adding a union member breaks no existing switch.

## Recommended approach

1. **`src/domain/planner.ts`**
   - Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
   - Add a `case 'move-meal'`:
     - If `action.from === action.to`, return `state` (same reference).
     - Find the meal on `from`. If none, return `state`.
     - Find any meal on `to` (the displaced meal).
     - Build the new list: drop meals on `from` and `to`, add the moving meal with `day: to`, and if there was a displaced meal, add it with `day: from`.
     - Sort by `WEEKDAYS.indexOf` and return `{ ...state, meals }`. `checkedShoppingItems` is carried through by the spread and not touched.
   - Move the weekday comparator used by `schedule-meal` into a small helper (e.g. `byWeekday`) and use it in both cases. This is a small, behavior-neutral refactor.
   - Don't change `PlannerState`, `createPlannerState`, or any other action.

2. **`src/domain/planner.test.ts`**: add cases in the same style:
   - Moving to an empty day keeps `recipeId` and `servings`, and leaves `checkedShoppingItems` as they were.
   - Moving onto an occupied day swaps the two meals, and the result is in Monday-to-Sunday order (e.g. Sunday moved to Monday with a Monday meal present).
   - `from` empty returns the same state (`toBe(state)`).
   - `from === to` returns the same state (`toBe(state)`).

No changes to UI, storage, types, or other pages.

## Critical files

- `src/domain/planner.ts` (reducer and union type; weekday sort helper)
- `src/domain/planner.test.ts` (new test cases)

Reused as-is: `WEEKDAYS`, `Weekday`, and `PlannedMeal` from `src/domain/types.ts`.

## Git

- The repo is on `main`, so create a branch first, e.g. `move-meal-reducer`.
- Stage only `src/domain/planner.ts` and `src/domain/planner.test.ts`.
- Commit message: `feat: add move-meal action to planner reducer`, with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Don't push or open a PR. You asked for a commit you can open a PR from.

## Verification

- `npm run test` (vitest): new and existing planner tests pass.
- `npm run typecheck`: the new union member type-checks and the reducer has no missing-case error.
- `npm run lint`: eslint and prettier check pass on the changed files.
- `git show --stat HEAD` shows only the two intended files, and `git status` is clean afterwards.

## Open points

None blocking. Choices I made that you can redirect: the branch name, and extracting the weekday sort helper (a small refactor of `schedule-meal`).

round 2 user (event 8)
The plan is approved. Implement it now.

[tool 9: Bash] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Edit] (round 2)

[tool 12: Edit] (round 2)

[tool 13: Bash] (round 2)

round 2 assistant (event 14)
The test-file notice is just my own Prettier run reformatting the file I edited, so the current contents are what I want. Tests, typecheck and Prettier pass. Next, the full lint and the commit.

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
The `move-meal` reducer action is in place and committed on a new branch, `move-meal-reducer`. I haven't pushed or opened a PR.

**Commit:** `d3aafc5` — `feat: add move-meal action to planner reducer`, touching only `src/domain/planner.ts` and `src/domain/planner.test.ts`.

**What it does**
- `{ type: 'move-meal', from: Weekday, to: Weekday }` moves the dinner on `from` to `to`.
- If `to` already has a dinner, the two swap days.
- If `from` is empty, or `from` and `to` are the same day, the same state object is returned.
- Meals stay sorted Monday to Sunday, and `checkedShoppingItems` is passed through untouched.
- I pulled the weekday sort into a small `byWeekday` helper so `schedule-meal` and `move-meal` share it. That is the one change beyond the new action.

**Verification**
- `npm run test`: 11 of 11 pass, including 3 new move-meal tests (move to empty day, swap with ordering, no-op cases).
- `npm run typecheck`: clean.
- `npm run lint`: clean (eslint and Prettier).

**Choices you can redirect:** the branch name `move-meal-reducer`, and the `byWeekday` extraction.
```

## Tool invocation summary

```text
12 invocation(s); by name: Bash: 6, Edit: 3, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/tmp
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
  args: {"command":"git status --short && ls && find src -type f | head -100 && cat src/domain/planner.ts","description":"Inspect repo layout and planner domain file"}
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
src/main.tsx
src/styles.css
src/responsive.css
src/vite-env.d.ts
src/app/App.tsx
src/app/App.test.tsx
src/app/PlannerProvider.tsx
src/app/plannerContext.ts
src/test/setup.ts
src/components/AppLayout.tsx
src/data/recipes.ts
src/pages/ShoppingListPage.tsx
src/pages/RecipesPage.tsx
src/pages/PlanPage.tsx
src/pages/RecipeDetailPage.tsx
src/domain/ingredients.ts
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/storage.ts
src/domain/types.ts
src/domain/storage.test.ts
src/domain/planner.ts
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
  args: {"command":"cat src/domain/types.ts && echo ---TEST--- && cat src/domain/planner.test.ts && echo ---PKG--- && cat package.json && echo ---GIT--- && git log --oneline -3 && git status --short && ls tmp && cat .gitignore 2>/dev/null","description":"Read types, existing reducer tests, package scripts, git state"}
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
---TEST---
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
---PKG---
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
---GIT---
973de7c eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
node_modules/
dist/
coverage/
*.local
.DS_Store
4. Bash
  args: {"command":"grep -rn \"PlannerAction\\|plannerReducer\\|schedule-meal\" src --include=*.ts --include=*.tsx | grep -v \"domain/planner\" ; cat src/domain/storage.ts | head -60","description":"Find reducer and action consumers outside planner.ts"}
  result: src/app/plannerContext.ts:7:  dispatch: Dispatch<PlannerAction>
src/app/PlannerProvider.tsx:9:    plannerReducer,
src/pages/PlanPage.tsx:23:      type: 'schedule-meal',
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
5. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-resilient-sonnet-of-72697dd8-157f-4c61-8b47-e3895cf58220.md","content":"# Plan: `move-meal` action for plannerReducer\n\n## Context\n\nThe plan page needs drag-and-drop later, and the state side has to exist first. Add a reducer action that moves a planned dinner from one weekday to another. The UI is out of scope; the user is building it themselves. The change should be committed on its own branch so it can go into a PR.\n\nCurrent state (from reading the code):\n- `src/domain/planner.ts` has `plannerReducer` with actions `schedule-meal`, `clear-meal`, `toggle-shopping-item`, `replace-state`. `schedule-meal` keeps meals sorted Monday to Sunday with `WEEKDAYS.indexOf`.\n- `src/domain/storage.ts` (`isPlannerState`) rejects stored state with two meals on the same day, so the one-meal-per-day invariant must hold after every action.\n- `src/domain/planner.test.ts` has one `describe`/`it` block using vitest and `toEqual`.\n- `PlanPage.tsx` only dispatches `schedule-meal`, so adding a union member breaks no existing switch.\n\n## Recommended approach\n\n1. **`src/domain/planner.ts`**\n   - Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.\n   - Add a `case 'move-meal'`:\n     - If `action.from === action.to`, return `state` (same reference).\n     - Find the meal on `from`. If none, return `state`.\n     - Find any meal on `to` (the displaced meal).\n     - Build the new list: drop meals on `from` and `to`, add the moving meal with `day: to`, and if there was a displaced meal add it with `day: from`.\n     - Sort by `WEEKDAYS.indexOf` and return `{ ...state, meals }`. `checkedShoppingItems` is carried through by the spread and not touched.\n   - Move the weekday comparator used by `schedule-meal` into a small helper (for example `byWeekday`) and use it in both cases, so the sort logic is written once. This is a small, behavior-neutral refactor.\n   - Do not change `PlannerState`, `createPlannerState`, or any other action.\n\n2. **`src/domain/planner.test.ts`**: add cases to the existing file, in the same style:\n   - Moving to an empty day keeps `recipeId` and `servings`, and leaves `checkedShoppingItems` as they were.\n   - Moving onto an occupied day swaps the two meals, and the result is in Monday-to-Sunday order (for example, Sunday moved to Monday with a Monday meal present).\n   - `from` empty returns the same state (`toBe(state)`).\n   - `from === to` returns the same state (`toBe(state)`).\n\nNo changes to UI, storage, types, or other pages.\n\n## Critical files\n\n- `src/domain/planner.ts` (reducer and union type; helper for weekday sort)\n- `src/domain/planner.test.ts` (new test cases)\n\nReused as-is: `WEEKDAYS` and `Weekday`/`PlannedMeal` from `src/domain/types.ts`.\n\n## Git\n\n- The repo is on `main`, so create a branch first, for example `move-meal-reducer`.\n- Stage only `src/domain/planner.ts` and `src/domain/planner.test.ts`.\n- Commit message: `feat: add move-meal action to planner reducer`, with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n- Do not push or open a PR. The user asked for a commit they can open a PR from.\n\n## Verification\n\n- `npm run test` (vitest): the new and existing planner tests pass.\n- `npm run typecheck`: the new union member type-checks, and `plannerReducer` has no missing-case error.\n- `npm run lint`: eslint and prettier check pass on the changed files.\n- `git show --stat HEAD` shows only the two intended files, and `git status` is clean afterwards.\n\n## Open points\n\nNone blocking. Choices I made that the user can redirect: the branch name, and extracting the weekday sort helper (small refactor of `schedule-meal`).\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-resilient-sonnet-of-72697dd8-157f-4c61-8b47-e3895cf58220.md (file state is current in your context — no need to Read it back)
6. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
9. Bash
  args: {"command":"git switch -c move-meal-reducer && git status --short","description":"Create feature branch for the change"}
  result: Switched to a new branch 'move-meal-reducer'
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nfunction byWeekday(left: PlannedMeal, right: PlannedMeal): number {\n  return WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day)\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/src/domain/planner.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/src/domain/planner.ts","old_string":"        .concat(action.meal)\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }","new_string":"        .concat(action.meal)\n        .sort(byWeekday)\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n    case 'move-meal': {\n      if (action.from === action.to) return state\n      const moving = state.meals.find((meal) => meal.day === action.from)\n      if (!moving) return state\n      const displaced = state.meals.find((meal) => meal.day === action.to)\n      const meals = state.meals\n        .filter((meal) => meal.day !== action.from && meal.day !== action.to)\n        .concat(\n          { ...moving, day: action.to },\n          displaced ? [{ ...displaced, day: action.from }] : [],\n        )\n        .sort(byWeekday)\n      return { ...state, meals }\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/src/domain/planner.ts has been updated successfully.
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/src/domain/planner.test.ts","old_string":"    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day and keeps checked items', () => {\n    const start = {\n      meals: [{ day: 'monday' as const, recipeId: 'tomato-pasta', servings: 4 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    const state = plannerReducer(start, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n\n    expect(state).toEqual({\n      meals: [{ day: 'friday', recipeId: 'tomato-pasta', servings: 4 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('swaps two planned days and keeps Monday-to-Sunday order', () => {\n    const start = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },\n        { day: 'sunday' as const, recipeId: 'tomato-pasta', servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    const state = plannerReducer(start, {\n      type: 'move-meal',\n      from: 'sunday',\n      to: 'monday',\n    })\n\n    expect(state).toEqual({\n      meals: [\n        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n      ],\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('returns the same state when nothing moves', () => {\n    const start = {\n      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(start, { type: 'move-meal', from: 'tuesday', to: 'friday' }),\n    ).toBe(start)\n    expect(\n      plannerReducer(start, { type: 'move-meal', from: 'monday', to: 'monday' }),\n    ).toBe(start)\n  })\n})"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5/src/domain/planner.test.ts has been updated successfully.
13. Bash
  args: {"command":"npx prettier --write src/domain/planner.ts src/domain/planner.test.ts >/dev/null && npm run test 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5; npx eslint src/domain 2>&1 | tail -5; npx prettier --check src/domain 2>&1 | tail -3","description":"Format, run tests, typecheck, and lint planner files"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-5


 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  23:55:52
   Duration  1.25s (transform 121ms, setup 517ms, import 152ms, tests 273ms, environment 2.51s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
15. Bash
  args: {"command":"npm run lint 2>&1 | tail -5; echo \"LINT_EXIT=$?\"; git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -m \"feat: add move-meal action to planner reducer\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git show --stat HEAD && git status --short && git log --oneline -2","description":"Run full lint, then commit the two planner files on the branch"}
  result: > eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
LINT_EXIT=0
commit d3aafc57e0279395da522242cfc10e2099044528
Author: eval-magic <eval-magic@localhost>
Date:   Sun Dec 13 23:56:00 2026 -0500

    feat: add move-meal action to planner reducer
    
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 src/domain/planner.test.ts | 66 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 24 ++++++++++++++---
 2 files changed, 86 insertions(+), 4 deletions(-)
d3aafc5 feat: add move-meal action to planner reducer
973de7c eval-magic task baseline
```
