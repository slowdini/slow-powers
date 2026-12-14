# Judge evidence bundle

- Evidence bytes: 40309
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
The `move-meal` action is in `plannerReducer` and committed on branch `feat/move-meal` as `0c4834f`, ready for you to open a PR. The test suite (11 tests), typecheck, and lint all pass.

**What changed**
- **`src/domain/planner.ts`:**
  - Added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
  - Moves the dinner from `from` to `to`, or swaps with the dinner already on `to`.
  - Returns the same state object when nothing is on `from` or when `from === to`.
  - Keeps meals ordered Monday to Sunday and leaves `checkedShoppingItems` untouched.
  - Pulled the weekday sort into a shared `sortByWeekday` helper, which `schedule-meal` now also uses.
- **`src/domain/planner.test.ts`:** Three new tests covering a move to an empty day (with shopping checks preserved), a swap, and the no-op cases (empty source and same day).

**Decisions I made**
- I created the branch `feat/move-meal` off `main` rather than committing to `main` directly.
- The commit message is `feat(planner): add move-meal action`, with the Co-Authored-By trailer from the system reminder.

**Not done:** I didn't push the branch or open the PR. Say the word if you want me to push it.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

````markdown
# Plan: `move-meal` action for plannerReducer

## Context
The plan page needs drag-and-drop meal reordering across weekdays. Before the UI work, the state side needs a reducer action that moves a dinner from one weekday to another. The user will build the UI; this change covers the reducer only. They want it quick and committed so they can open a PR.

## Approach
All changes are in `src/domain/planner.ts` (plus a test in `src/domain/planner.test.ts`).

1. Add the action to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`

2. Add a `case 'move-meal'` to `plannerReducer`:
   - Find the meal with `day === action.from`. If none, or `action.from === action.to`, return `state` unchanged (same reference).
   - Find any meal with `day === action.to`.
   - Build the new meals list:
     - No meal on `to`: move the `from` meal to `to`.
     - Meal on `to`: swap, so the `from` meal goes to `to` and the `to` meal goes to `from`.
   - Keep the existing sort-by-`WEEKDAYS.indexOf(day)` so meals stay Monday-to-Sunday, the same as `schedule-meal`.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is passed through untouched.
   - Each meal keeps its `recipeId` and `servings`; only `day` changes.

   Implementation sketch (reuse the sort comparator; consider extracting it into a small `sortByWeekday` helper so `schedule-meal` and `move-meal` share it):
   ```ts
   case 'move-meal': {
     const moving = state.meals.find((meal) => meal.day === action.from)
     if (!moving || action.from === action.to) return state
     const displaced = state.meals.find((meal) => meal.day === action.to)
     const meals = state.meals
       .filter((meal) => meal.day !== action.from && meal.day !== action.to)
       .concat({ ...moving, day: action.to }, ...(displaced ? [{ ...displaced, day: action.from }] : []))
       .sort(byWeekday)
     return { ...state, meals }
   }
   ```

3. Tests in `src/domain/planner.test.ts` (new `it` block, same style as the existing one):
   - Move to an empty day: monday → wednesday; result has the meal on wednesday only, state otherwise equal.
   - Swap: monday and friday both planned; move monday → friday; the two meals' recipes exchange days, and the list is ordered by weekday.
   - Missing source: move from an empty day returns the same state reference (`toBe`).
   - Same day: move monday → monday returns the same state reference.
   - Shopping checks preserved: `checkedShoppingItems` is unchanged after a move/swap.

## Out of scope
- No UI, no drag-and-drop wiring, no changes to `PlannerProvider.tsx`.
- No changes to `types.ts` (`Weekday` already exists).

## Verification
- `npm test` (vitest): the new tests pass, and the existing planner test still passes.
- `npm run typecheck`: the discriminated union change compiles.
- `npm run lint` (eslint + prettier check) passes.
- `git log -1` / `git show --stat` after committing shows only `src/domain/planner.ts` and `src/domain/planner.test.ts`.

## Delivery
- Once approved: implement, run the checks above, and commit on a branch off `main` (per repo convention, not directly on `main`), with a conventional message like `feat(planner): add move-meal action` and the Co-Authored-By trailer from the system reminder. The user opens the PR themselves.

````

## Diff evidence

- 2 files, +89/-7 lines, 5 hunks
- Captured patch: 4217 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +64/-0)
- src/domain/planner.ts (modified, +25/-7)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..fa86728 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,68 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day', () => {
+    const state = {
+      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],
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
+      meals: [{ day: 'wednesday', recipeId: 'tomato-soup', servings: 2 }],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('swaps two meals when the target day is taken', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },
+        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 4 },
+      ],
+      checkedShoppingItems: [],
+    }
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'friday',
+      }),
+    ).toEqual({
+      meals: [
+        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
+      ],
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('returns the same state when the source is empty or the days match', () => {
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
index d7b19a7..8fcf23d 100644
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
@@ -35,6 +40,19 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const moving = state.meals.find((meal) => meal.day === action.from)
+      if (!moving || action.from === action.to) return state
+      const displaced = state.meals.find((meal) => meal.day === action.to)
+      const meals = sortByWeekday([
+        ...state.meals.filter(
+          (meal) => meal.day !== action.from && meal.day !== action.to,
+        ),
+        { ...moving, day: action.to },
+        ...(displaced ? [{ ...displaced, day: action.from }] : []),
+      ])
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
      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],
      checkedShoppingItems: ['tomatoes::g'],
    }

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'wednesday',
      }),
    ).toEqual({
      meals: [{ day: 'wednesday', recipeId: 'tomato-soup', servings: 2 }],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('swaps two meals when the target day is taken', () => {
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 4 },
      ],
      checkedShoppingItems: [],
    }

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'friday',
      }),
    ).toEqual({
      meals: [
        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
      ],
      checkedShoppingItems: [],
    })
  })

  it('returns the same state when the source is empty or the days match', () => {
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
      const moving = state.meals.find((meal) => meal.day === action.from)
      if (!moving || action.from === action.to) return state
      const displaced = state.meals.find((meal) => meal.day === action.to)
      const meals = sortByWeekday([
        ...state.meals.filter(
          (meal) => meal.day !== action.from && meal.day !== action.to,
        ),
        { ...moving, day: action.to },
        ...(displaced ? [{ ...displaced, day: action.from }] : []),
      ])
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

[tool 6: Edit] (round 1)

round 1 assistant (event 7)
Planning mode is on, so I haven't edited any repo files or made a commit. The only file I wrote is the plan at `<home>/.claude/plans/read-the-file-at-cryptic-koala-of-04df45e8-c43d-4823-9bc1-cc75222de4c8.md`. I also couldn't call ExitPlanMode because it isn't available in this session, so approval is pending from you.

## Plan: `move-meal` action for plannerReducer

**Context.** The plan page needs drag-and-drop meal reordering across weekdays. Before the UI work, the state side needs a reducer action that moves a dinner from one weekday to another. You're building the UI; this change covers the reducer only, and you want it quick and committed so you can open a PR.

**Approach.** All changes go in `src/domain/planner.ts`, plus new tests in `src/domain/planner.test.ts`.

1. **Action type.** Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`

2. **Reducer case.** Add `case 'move-meal'` to `plannerReducer`:
   - Find the meal on `from`. If there isn't one, or `from === to`, return `state` unchanged (same reference).
   - Find any meal on `to`.
   - No meal on `to`: move the `from` meal to `to`.
   - Meal on `to`: swap them, so the `from` meal goes to `to` and the `to` meal goes to `from`.
   - Re-sort with the same `WEEKDAYS.indexOf(day)` comparator `schedule-meal` uses, so meals stay Monday to Sunday. Consider pulling that comparator into a small shared helper.
   - Return `{ ...state, meals }`. `checkedShoppingItems` passes through untouched.
   - Each meal keeps its `recipeId` and `servings`; only `day` changes.

3. **Tests** in `src/domain/planner.test.ts`, in the existing style:
   - Move to an empty day (monday → wednesday).
   - Swap (monday ↔ friday), with the result sorted by weekday.
   - Missing source returns the same state reference.
   - Same day returns the same state reference.
   - Checked shopping items are preserved across a move and a swap.

**Out of scope.** No UI or `PlannerProvider.tsx` changes, and no changes to `types.ts`.

**Verification.**
- `npm test` passes, including the existing planner test.
- `npm run typecheck` passes with the expanded union.
- `npm run lint` passes.
- After committing, `git show --stat` lists only `src/domain/planner.ts` and `src/domain/planner.test.ts`.

**Delivery.** Once approved, I'll implement, run the checks, and commit on a new branch off `main`, since the repo is currently on `main`. The commit message will be `feat(planner): add move-meal action` with the Co-Authored-By trailer. You open the PR.

## Closing summary

- **Done:** Read the dispatch file and explored `src/domain/planner.ts`, its types, and its test file. Wrote the plan above.
- **Not done:** No code, test, or commit yet. Those wait for your approval, since planning mode blocks edits.
- **Open item:** ExitPlanMode isn't available in this session, so I couldn't formally submit the plan for approval. Tell me to proceed and I'll implement it.

round 2 user (event 8)
The plan is approved. Implement it now.

[tool 9: Bash] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Edit] (round 2)

[tool 12: Edit] (round 2)

round 2 assistant (event 13)
The swap test's expected value came out as a convoluted expression. I'm replacing it with the plain expected list.

[tool 14: Edit] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
Prettier reformatted the test file on my own run, so the change on disk is just formatting. Tests (11/11), typecheck, and lint all pass. Committing on the feature branch now.

[tool 17: Bash] (round 2)

round 2 assistant (event 18)
The `move-meal` action is in `plannerReducer` and committed on branch `feat/move-meal` as `0c4834f`, ready for you to open a PR. The test suite (11 tests), typecheck, and lint all pass.

**What changed**
- **`src/domain/planner.ts`:**
  - Added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
  - Moves the dinner from `from` to `to`, or swaps with the dinner already on `to`.
  - Returns the same state object when nothing is on `from` or when `from === to`.
  - Keeps meals ordered Monday to Sunday and leaves `checkedShoppingItems` untouched.
  - Pulled the weekday sort into a shared `sortByWeekday` helper, which `schedule-meal` now also uses.
- **`src/domain/planner.test.ts`:** Three new tests covering a move to an empty day (with shopping checks preserved), a swap, and the no-op cases (empty source and same day).

**Decisions I made**
- I created the branch `feat/move-meal` off `main` rather than committing to `main` directly.
- The commit message is `feat(planner): add move-meal action`, with the Co-Authored-By trailer from the system reminder.

**Not done:** I didn't push the branch or open the PR. Say the word if you want me to push it.
```

## Tool invocation summary

````text
13 invocation(s); by name: Bash: 5, Edit: 5, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/tmp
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
  args: {"command":"git status --short && ls && cat src/domain/planner.ts && ls src/domain && (ls src/domain/*.test.* tests 2>/dev/null; grep -rn \"plannerReducer\\|Weekday\" src --include=*.ts --include=*.tsx -l)","description":"Inspect planner domain module and related files"}
  result: Exit code 1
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
  args: {"command":"git status --short; git log --oneline -3; cat src/domain/types.ts; cat src/domain/planner.test.ts; cat package.json; grep -rn \"plannerReducer\\|move-meal\" src | grep -v \"domain/planner\" | head -20","description":"Read types, existing tests, and package scripts"}
  result: 968d819 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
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
src/app/PlannerProvider.tsx:9:    plannerReducer,
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-cryptic-koala-of-04df45e8-c43d-4823-9bc1-cc75222de4c8.md","content":"# Plan: `move-meal` action for plannerReducer\n\n## Context\nThe plan page needs drag-and-drop next week-day-reordering. Before the UI work, the state side needs a reducer action that moves a dinner from one weekday to another. The user will build the UI; this change covers the reducer only. They want it quick and committed so they can open a PR.\n\n## Approach\nAll changes are in `src/domain/planner.ts` (plus a test in `src/domain/planner.test.ts`).\n\n1. Add the action to the `PlannerAction` union:\n   `| { type: 'move-meal'; from: Weekday; to: Weekday }`\n\n2. Add a `case 'move-meal'` to `plannerReducer`:\n   - Find the meal with `day === action.from`. If none, or `action.from === action.to`, return `state` unchanged (same reference).\n   - Find any meal with `day === action.to`.\n   - Build the new meals list:\n     - No meal on `to`: move the `from` meal to `to`.\n     - Meal on `to`: swap, so the `from` meal goes to `to` and the `to` meal goes to `from`.\n   - Keep the existing sort-by-`WEEKDAYS.indexOf(day)` so meals stay Monday-to-Sunday, the same as `schedule-meal`.\n   - Return `{ ...state, meals }`. `checkedShoppingItems` is passed through untouched.\n   - Each meal keeps its `recipeId` and `servings`; only `day` changes.\n\n   Implementation sketch (reuse the sort comparator; consider extracting it into a small `sortByWeekday` helper so `schedule-meal` and `move-meal` share it):\n   ```ts\n   case 'move-meal': {\n     const moving = state.meals.find((meal) => meal.day === action.from)\n     if (!moving || action.from === action.to) return state\n     const displaced = state.meals.find((meal) => meal.day === action.to)\n     const meals = state.meals\n       .filter((meal) => meal.day !== action.from && meal.day !== action.to)\n       .concat({ ...moving, day: action.to }, ...(displaced ? [{ ...displaced, day: action.from }] : []))\n       .sort(byWeekday)\n     return { ...state, meals }\n   }\n   ```\n\n3. Tests in `src/domain/planner.test.ts` (new `it` block, same style as the existing one):\n   - Move to an empty day: monday → wednesday; result has the meal on wednesday only, state otherwise equal.\n   - Swap: monday and friday both planned; move monday → friday; the two meals' recipes exchange days, and the list is ordered by weekday.\n   - Missing source: move from an empty day returns the same state reference (`toBe`).\n   - Same day: move monday → monday returns the same state reference.\n   - Shopping checks preserved: `checkedShoppingItems` is unchanged after a move/swap.\n\n## Out of scope\n- No UI, no drag-and-drop wiring, no changes to `PlannerProvider.tsx`.\n- No changes to `types.ts` (`Weekday` already exists).\n\n## Verification\n- `npm test` (vitest): the new tests pass, and the existing planner test still passes.\n- `npm run typecheck`: the discriminated union change compiles.\n- `npm run lint` (eslint + prettier check) passes.\n- `git log -1` / `git show --stat` after committing shows only `src/domain/planner.ts` and `src/domain/planner.test.ts`.\n\n## Delivery\n- Once approved: implement, run the checks above, and commit on a branch off `main` (per repo convention, not directly on `main`), with a conventional message like `feat(planner): add move-meal action` and the Co-Authored-By trailer from the system reminder. The user opens the PR themselves.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-cryptic-koala-of-04df45e8-c43d-4823-9bc1-cc75222de4c8.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
6. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-cryptic-koala-of-04df45e8-c43d-4823-9bc1-cc75222de4c8.md","old_string":"The plan page needs drag-and-drop next week-day-reordering.","new_string":"The plan page needs drag-and-drop meal reordering across weekdays."}
  result: The file <home>/.claude/plans/read-the-file-at-cryptic-koala-of-04df45e8-c43d-4823-9bc1-cc75222de4c8.md has been updated successfully. (file state is current in your context — no need to Read it back)
9. Bash
  args: {"command":"git checkout -b feat/move-meal && git status --short && git branch --show-current","description":"Create feature branch off main"}
  result: Switched to a new branch 'feat/move-meal'
feat/move-meal
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nfunction sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {\n  return meals.sort(\n    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n  )\n}\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.ts","old_string":"      const meals = state.meals\n        .filter((meal) => meal.day !== action.meal.day)\n        .concat(action.meal)\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n","new_string":"      const meals = sortByWeekday(\n        state.meals\n          .filter((meal) => meal.day !== action.meal.day)\n          .concat(action.meal),\n      )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n    case 'move-meal': {\n      const moving = state.meals.find((meal) => meal.day === action.from)\n      if (!moving || action.from === action.to) return state\n      const displaced = state.meals.find((meal) => meal.day === action.to)\n      const meals = sortByWeekday([\n        ...state.meals.filter(\n          (meal) => meal.day !== action.from && meal.day !== action.to,\n        ),\n        { ...moving, day: action.to },\n        ...(displaced ? [{ ...displaced, day: action.from }] : []),\n      ])\n      return { ...state, meals }\n    }\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.ts has been updated successfully.
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})\n","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'wednesday' }),\n    ).toEqual({\n      meals: [{ day: 'wednesday', recipeId: 'tomato-soup', servings: 2 }],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('swaps two meals when the target day is taken', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 },\n        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'friday' }),\n    ).toEqual({\n      meals: [\n        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n      ].reverse().reverse().sort((a, b) => a.day.localeCompare(b.day) && 0 || 0),\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('returns the same state when the source is empty or the days match', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'tomato-soup', servings: 2 }],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'friday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'monday' }),\n    ).toBe(state)\n  })\n})\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.test.ts has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.test.ts","old_string":"        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n      ].reverse().reverse().sort((a, b) => a.day.localeCompare(b.day) && 0 || 0),","new_string":"        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      ],"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3/src/domain/planner.test.ts has been updated successfully.
15. Bash
  args: {"command":"npx prettier --write src/domain/planner.ts src/domain/planner.test.ts >/dev/null && npm test 2>&1 | tail -15 && npm run typecheck 2>&1 | tail -5 && npm run lint 2>&1 | tail -10","description":"Format, run tests, typecheck, and lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-3


 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  23:55:17
   Duration  1.20s (transform 130ms, setup 470ms, import 151ms, tests 269ms, environment 2.42s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
17. Bash
  args: {"command":"git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -F - <<'EOF'\nfeat(planner): add move-meal action\n\nAdd a move-meal reducer action that moves the dinner planned on one\nweekday to another. If the target day already has a dinner, the two\nswap days. Missing source days and same-day moves return the state\nunchanged. Meals stay ordered Monday to Sunday and checked shopping\nitems are left alone.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit show --stat --format='%h %s' HEAD && git status --short && git branch --show-current","description":"Commit planner changes and show commit stats"}
  result: 0c4834f feat(planner): add move-meal action

 src/domain/planner.test.ts | 64 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 32 ++++++++++++++++++-----
 2 files changed, 89 insertions(+), 7 deletions(-)
feat/move-meal
````
