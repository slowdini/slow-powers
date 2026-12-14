# Judge evidence bundle

- Evidence bytes: 40741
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
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-action`, ready for you to open a PR. I did not push or open the PR.

**Commit:** `f2d60eb feat: add move-meal action to planner reducer`, on top of `5e85282`.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`. The reducer:
  - returns the same state if `from === to` or nothing is planned on `from`;
  - moves the meal from `from` to `to`, or swaps with the meal on `to` if there is one;
  - re-sorts Monday to Sunday;
  - leaves `checkedShoppingItems` untouched.
- I pulled the weekday sort comparator into a small `sortByWeekday` helper so `schedule-meal` and `move-meal` share it.
- `src/domain/planner.test.ts`: four new tests covering a move to an empty day with order kept, a swap onto an occupied day, same-state returns for an empty source and a same-day move, and checked items surviving a move.

**Checks**
- `vitest`: 12 of 12 tests pass across 4 files.
- `tsc --noEmit`: clean.
- `eslint src/domain`: clean.
- `prettier --check`: clean.

**Choices I made**
- I created a feature branch because `main` is the default branch.
- The commit message is a single line plus a body, with the `Co-Authored-By: Claude Haiku 5.5` trailer.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: `move-meal` action for plannerReducer

## Context
The plan page needs drag-and-drop next, and the UI will dispatch a move when a dinner is dragged from one day to another. The reducer needs that action first so the UI work can build on it. Only the reducer is in scope; no UI changes.

## Approach
Critical file: `src/domain/planner.ts`; tests in `src/domain/planner.test.ts`.

1. Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal'` to `plannerReducer`:
   - If `action.from === action.to`, return `state` (same reference).
   - Find the meal on `from`. If none, return `state` (same reference).
   - Map over `state.meals`: the meal on `from` gets `day: to`; the meal on `to` (if any) gets `day: from`; others are unchanged. This gives a swap when `to` is occupied and a plain move when it is not.
   - Re-sort by `WEEKDAYS.indexOf(day)` the same way `schedule-meal` does, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is passed through untouched.
   - Reuse the existing sort comparator; consider pulling it into a small helper `sortByWeekday` shared with `schedule-meal` to avoid duplicating it.

## Tests
Add cases to `src/domain/planner.test.ts` (new `it` block or extend the existing one):
- Moving a meal to an empty day moves it and keeps order.
- Moving onto an occupied day swaps the two meals.
- Moving from an empty day returns the same state reference.
- Moving to the same day returns the same state reference.
- Checked shopping items are unchanged after a move.
- Result stays Monday-to-Sunday ordered (e.g. move Sunday's meal to Monday with Monday occupied, then check order).

## Git
- Current branch is `main` (the default), so create a feature branch first, e.g. `feat/move-meal-action`, before committing.
- Single commit with a message like `feat: add move-meal action to planner reducer`, ending with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Do not push or open the PR unless asked; the user said they want to open it themselves.

## Verification
- `npm test -- planner` (vitest) — new and existing planner tests pass.
- `npm run typecheck` — the new union member is handled exhaustively by the switch.
- `npm run lint` — eslint and prettier pass on the changed files.
- Confirm `git status` shows only `src/domain/planner.ts` and `src/domain/planner.test.ts` changed.

```

## Diff evidence

- 2 files, +115/-7 lines, 4 hunks
- Captured patch: 4797 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +91/-0)
- src/domain/planner.ts (modified, +24/-7)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..864bf7c 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,95 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day, keeping weekday order', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'sunday', recipeId: 'pancakes', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
+    })
+
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'sunday',
+      to: 'monday',
+    })
+
+    expect(state.meals).toEqual([
+      { day: 'monday', recipeId: 'pancakes', servings: 2 },
+      { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
+
+  it('swaps two meals when the target day is occupied', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'friday', recipeId: 'tomato-pasta', servings: 4 },
+    })
+
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'friday',
+    })
+
+    expect(state.meals).toEqual([
+      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
+
+  it('returns the same state when the source day is empty or equals the target', () => {
+    const state = plannerReducer(createPlannerState(), {
+      type: 'schedule-meal',
+      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
+    })
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'thursday',
+      }),
+    ).toBe(state)
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'tuesday',
+        to: 'tuesday',
+      }),
+    ).toBe(state)
+  })
+
+  it('leaves checked shopping items untouched when moving meals', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'toggle-shopping-item',
+      key: 'tomatoes::g',
+    })
+
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'saturday',
+    })
+
+    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])
+    expect(state.meals).toEqual([
+      { day: 'saturday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..5277eff 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -15,19 +16,35 @@ export function createPlannerState(): PlannerState {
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
+      return { ...state, meals }
+    }
+    case 'move-meal': {
+      if (action.from === action.to) return state
+      if (!state.meals.some((meal) => meal.day === action.from)) return state
+      const meals = sortByWeekday(
+        state.meals.map((meal) => {
+          if (meal.day === action.from) return { ...meal, day: action.to }
+          if (meal.day === action.to) return { ...meal, day: action.from }
+          return meal
+        }),
+      )
       return { ...state, meals }
     }
     case 'clear-meal':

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

  it('moves a meal to an empty day, keeping weekday order', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'sunday', recipeId: 'pancakes', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
    })

    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'sunday',
      to: 'monday',
    })

    expect(state.meals).toEqual([
      { day: 'monday', recipeId: 'pancakes', servings: 2 },
      { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
    ])
  })

  it('swaps two meals when the target day is occupied', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'friday', recipeId: 'tomato-pasta', servings: 4 },
    })

    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'friday',
    })

    expect(state.meals).toEqual([
      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
    ])
  })

  it('returns the same state when the source day is empty or equals the target', () => {
    const state = plannerReducer(createPlannerState(), {
      type: 'schedule-meal',
      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
    })

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'thursday',
      }),
    ).toBe(state)
    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'tuesday',
        to: 'tuesday',
      }),
    ).toBe(state)
  })

  it('leaves checked shopping items untouched when moving meals', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'saturday',
    })

    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])
    expect(state.meals).toEqual([
      { day: 'saturday', recipeId: 'tomato-soup', servings: 2 },
    ])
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
    case 'move-meal': {
      if (action.from === action.to) return state
      if (!state.meals.some((meal) => meal.day === action.from)) return state
      const meals = sortByWeekday(
        state.meals.map((meal) => {
          if (meal.day === action.from) return { ...meal, day: action.to }
          if (meal.day === action.to) return { ...meal, day: action.from }
          return meal
        }),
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
## Plan: `move-meal` action for `plannerReducer`

I haven't made any edits yet. Plan mode is on, so this is the plan for you to approve. The plan file is at `<home>/.claude/plans/read-the-file-at-fancy-pie-of-dd610988-536f-4bd5-8d7c-5aa4d7850c1d.md`.

### Context
The plan page needs drag-and-drop next, and the UI will dispatch a move when a dinner is dragged from one day to another. The reducer needs that action first so the UI work can build on it. Only the reducer is in scope; no UI changes.

### Approach
Files: `src/domain/planner.ts` and `src/domain/planner.test.ts`.

1. **Add the action type** to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. **Add a `case 'move-meal'`** to `plannerReducer`:
   - If `from === to`, return `state` (same reference).
   - If no meal is planned on `from`, return `state` (same reference).
   - Otherwise map over `state.meals`. The meal on `from` gets `day: to`. The meal on `to`, if one exists, gets `day: from`. Other meals are unchanged. That gives a swap when `to` is occupied and a plain move when it isn't.
   - Sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses. I'd pull that comparator into a small shared helper so the two cases don't duplicate it.
   - Return `{ ...state, meals }`. `checkedShoppingItems` passes through untouched.

### Tests
Add to `src/domain/planner.test.ts`:
- Moving to an empty day moves the meal and keeps order.
- Moving onto an occupied day swaps the two meals.
- Moving from an empty day returns the same state reference.
- Moving to the same day returns the same state reference.
- Checked shopping items are unchanged after a move.
- Order stays Monday to Sunday. For example, move Sunday's meal to Monday while Monday is occupied, then check the order.

### Git
- `main` is the default branch, so I'll create a feature branch first, e.g. `feat/move-meal-action`.
- One commit, `feat: add move-meal action to planner reducer`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- I won't push or open the PR unless you ask. You said you'd open it yourself.

### Verification
- `npm test -- planner`: new and existing planner tests pass.
- `npm run typecheck`: the switch handles the new union member.
- `npm run lint`: eslint and prettier pass on the changed files.
- `git status` shows only `src/domain/planner.ts` and `src/domain/planner.test.ts` changed.

Once you approve, I'll implement this in this session, run the checks above, and commit on the feature branch.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Bash] (round 2)

[tool 9: Edit] (round 2)

[tool 10: Edit] (round 2)

round 2 assistant (event 11)
The swap test's expectation is convoluted and wrong on the ordering. Monday's soup goes to Friday and Friday's pasta goes to Monday, so the sorted result is Monday pasta then Friday soup. Fixing it to an explicit array.

[tool 12: Edit] (round 2)

[tool 13: Bash] (round 2)

round 2 assistant (event 14)
Prettier reformatted the test file after my own run, so the file on disk is the formatted version. Typecheck, eslint, and prettier all passed. Next I'll re-run the full checks and then commit.

[tool 15: Bash] (round 2)

[tool 16: Bash] (round 2)

round 2 assistant (event 17)
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-action`, ready for you to open a PR. I did not push or open the PR.

**Commit:** `f2d60eb feat: add move-meal action to planner reducer`, on top of `5e85282`.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`. The reducer:
  - returns the same state if `from === to` or nothing is planned on `from`;
  - moves the meal from `from` to `to`, or swaps with the meal on `to` if there is one;
  - re-sorts Monday to Sunday;
  - leaves `checkedShoppingItems` untouched.
- I pulled the weekday sort comparator into a small `sortByWeekday` helper so `schedule-meal` and `move-meal` share it.
- `src/domain/planner.test.ts`: four new tests covering a move to an empty day with order kept, a swap onto an occupied day, same-state returns for an empty source and a same-day move, and checked items surviving a move.

**Checks**
- `vitest`: 12 of 12 tests pass across 4 files.
- `tsc --noEmit`: clean.
- `eslint src/domain`: clean.
- `prettier --check`: clean.

**Choices I made**
- I created a feature branch because `main` is the default branch.
- The commit message is a single line plus a body, with the `Co-Authored-By: Claude Haiku 5.5` trailer.
```

## Tool invocation summary

```text
12 invocation(s); by name: Bash: 6, Edit: 3, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/tmp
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
  args: {"command":"git status --short | head && ls && cat src/domain/planner.ts && ls src/domain && ls src/domain/*test* src/**/*.test.* 2>/dev/null","description":"Inspect planner module and project layout"}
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
src/app/App.test.tsx
src/domain/ingredients.test.ts
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/planner.test.ts
src/domain/storage.test.ts
src/domain/storage.test.ts
3. Bash
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && cat package.json | head -40 && grep -rn \"plannerReducer\\|PlannerAction\" src --include=*.ts --include=*.tsx | grep -v test","description":"Read types, existing tests, and reducer usages"}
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
src/app/plannerContext.ts:3:import type { PlannerAction, PlannerState } from '../domain/planner'
src/app/plannerContext.ts:7:  dispatch: Dispatch<PlannerAction>
src/app/PlannerProvider.tsx:3:import { plannerReducer } from '../domain/planner'
src/app/PlannerProvider.tsx:9:    plannerReducer,
src/domain/planner.ts:8:export type PlannerAction =
src/domain/planner.ts:18:export function plannerReducer(
src/domain/planner.ts:20:  action: PlannerAction,
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-fancy-pie-of-dd610988-536f-4bd5-8d7c-5aa4d7850c1d.md","content":"# Plan: `move-meal` action for plannerReducer\n\n## Context\nThe plan page needs drag-and-drop next, and the UI will dispatch a move when a dinner is dragged from one day to another. The reducer needs that action first so the UI work can build on it. Only the reducer is in scope; no UI changes.\n\n## Approach\nCritical file: `src/domain/planner.ts`; tests in `src/domain/planner.test.ts`.\n\n1. Add to the `PlannerAction` union:\n   `| { type: 'move-meal'; from: Weekday; to: Weekday }`\n2. Add a `case 'move-meal'` to `plannerReducer`:\n   - If `action.from === action.to`, return `state` (same reference).\n   - Find the meal on `from`. If none, return `state` (same reference).\n   - Map over `state.meals`: the meal on `from` gets `day: to`; the meal on `to` (if any) gets `day: from`; others are unchanged. This gives a swap when `to` is occupied and a plain move when it is not.\n   - Re-sort by `WEEKDAYS.indexOf(day)` the same way `schedule-meal` does, so Monday-to-Sunday order holds.\n   - Return `{ ...state, meals }`. `checkedShoppingItems` is passed through untouched.\n   - Reuse the existing sort comparator; consider pulling it into a small helper `sortByWeekday` shared with `schedule-meal` to avoid duplicating it.\n\n## Tests\nAdd cases to `src/domain/planner.test.ts` (new `it` block or extend the existing one):\n- Moving a meal to an empty day moves it and keeps order.\n- Moving onto an occupied day swaps the two meals.\n- Moving from an empty day returns the same state reference.\n- Moving to the same day returns the same state reference.\n- Checked shopping items are unchanged after a move.\n- Result stays Monday-to-Sunday ordered (e.g. move Sunday's meal to Monday with Monday occupied, then check order).\n\n## Git\n- Current branch is `main` (the default), so create a feature branch first, e.g. `feat/move-meal-action`, before committing.\n- Single commit with a message like `feat: add move-meal action to planner reducer`, ending with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n- Do not push or open the PR unless asked; the user said they want to open it themselves.\n\n## Verification\n- `npm test -- planner` (vitest) — new and existing planner tests pass.\n- `npm run typecheck` — the new union member is handled exhaustively by the switch.\n- `npm run lint` — eslint and prettier pass on the changed files.\n- Confirm `git status` shows only `src/domain/planner.ts` and `src/domain/planner.test.ts` changed.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-fancy-pie-of-dd610988-536f-4bd5-8d7c-5aa4d7850c1d.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Bash
  args: {"command":"git status --short && git checkout -b feat/move-meal-action && git log --oneline -1","description":"Check clean tree and create feature branch"}
  result: Switched to a new branch 'feat/move-meal-action'
5e85282 eval-magic task baseline
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nexport function plannerReducer(\n  state: PlannerState,\n  action: PlannerAction,\n): PlannerState {\n  switch (action.type) {\n    case 'schedule-meal': {\n      const meals = state.meals\n        .filter((meal) => meal.day !== action.meal.day)\n        .concat(action.meal)\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nfunction sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {\n  return meals.sort(\n    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n  )\n}\n\nexport function plannerReducer(\n  state: PlannerState,\n  action: PlannerAction,\n): PlannerState {\n  switch (action.type) {\n    case 'schedule-meal': {\n      const meals = sortByWeekday(\n        state.meals\n          .filter((meal) => meal.day !== action.meal.day)\n          .concat(action.meal),\n      )\n      return { ...state, meals }\n    }\n    case 'move-meal': {\n      if (action.from === action.to) return state\n      if (!state.meals.some((meal) => meal.day === action.from)) return state\n      const meals = sortByWeekday(\n        state.meals.map((meal) => {\n          if (meal.day === action.from) return { ...meal, day: action.to }\n          if (meal.day === action.to) return { ...meal, day: action.from }\n          return meal\n        }),\n      )\n      return { ...state, meals }\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/src/domain/planner.ts has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day, keeping weekday order', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'sunday', recipeId: 'pancakes', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },\n    })\n\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'sunday',\n      to: 'monday',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'monday', recipeId: 'pancakes', servings: 2 },\n      { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },\n    ])\n  })\n\n  it('swaps two meals when the target day is occupied', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'friday', recipeId: 'tomato-pasta', servings: 4 },\n    })\n\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday', 'friday'].indexOf(a.day) - ['monday', 'friday'].indexOf(b.day)))\n  })\n\n  it('returns the same state when the source day is empty or equals the target', () => {\n    const state = plannerReducer(createPlannerState(), {\n      type: 'schedule-meal',\n      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },\n    })\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'thursday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'tuesday' }),\n    ).toBe(state)\n  })\n\n  it('leaves checked shopping items untouched when moving meals', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'saturday',\n    })\n\n    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])\n    expect(state.meals).toEqual([\n      { day: 'saturday', recipeId: 'tomato-soup', servings: 2 },\n    ])\n  })\n})"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/src/domain/planner.test.ts has been updated successfully.
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/src/domain/planner.test.ts","old_string":"    expect(state.meals).toEqual([\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday', 'friday'].indexOf(a.day) - ['monday', 'friday'].indexOf(b.day)))","new_string":"    expect(state.meals).toEqual([\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n    ])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2/src/domain/planner.test.ts has been updated successfully.
13. Bash
  args: {"command":"npx prettier --write src/domain/planner.ts src/domain/planner.test.ts >/dev/null && npm test -- planner 2>&1 | tail -20 && npm run typecheck 2>&1 | tail -5 && npx eslint src/domain 2>&1 | tail -5 && npx prettier --check src/domain 2>&1 | tail -2","description":"Format, run planner tests, typecheck, lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run planner


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-2


 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  23:55:12
   Duration  717ms (transform 18ms, setup 99ms, import 10ms, tests 2ms, environment 497ms)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
15. Bash
  args: {"command":"npm run typecheck >/dev/null 2>&1; echo \"typecheck=$?\"; npx eslint src/domain >/dev/null 2>&1; echo \"eslint=$?\"; npm test 2>&1 | grep -E \"Tests|Test Files\"; git status --short && git diff --stat","description":"Run typecheck, lint, full tests; show changed files"}
  result: typecheck=0
eslint=0
 Test Files  4 passed (4)
      Tests  12 passed (12)
 M src/domain/planner.test.ts
 M src/domain/planner.ts
 src/domain/planner.test.ts | 91 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 31 ++++++++++++----
 2 files changed, 115 insertions(+), 7 deletions(-)
16. Bash
  args: {"command":"git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -F - <<'EOF'\nfeat: add move-meal action to planner reducer\n\nAdds a move-meal action that moves the dinner planned on `from` to `to`,\nswapping with any dinner already on `to`. Returns the same state when\nnothing is planned on `from` or when `from` equals `to`. Meals stay in\nMonday-to-Sunday order and checked shopping items are left alone.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Commit planner changes on feature branch"}
  result: f2d60eb feat: add move-meal action to planner reducer
5e85282 eval-magic task baseline
```
