# Judge evidence bundle

- Evidence bytes: 40269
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
The `move-meal` reducer action is in place and committed on branch `feat/move-meal-reducer` (commit `37d4c2b`), ready for a PR. I did not push or open the PR.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` and its reducer case.
  - If nothing is planned on `from`, or `from === to`, it returns the same state object.
  - If `to` has a dinner, the two swap days. Otherwise the dinner moves to `to`.
  - Meals are re-sorted Monday to Sunday, and `checkedShoppingItems` is left as is.
- `src/domain/planner.test.ts`: added tests for a move to an empty day, a swap with an occupied day (including Mon–Sun order), the empty-source and same-day no-ops, and preservation of checked shopping items.

**Verification**
- `npm test`: 13/13 passing across 4 files, including the 6 planner tests.
- `npm run typecheck`, ESLint, and Prettier on the changed files: clean.

**Notes**
- The commit contains only the two source files. The `tmp/` scratch directory was left out.
- I wrote a garbled swap assertion during the first pass and fixed it before running anything. The committed test is the corrected version.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add `move-meal` action to `plannerReducer`

## Context

The plan page needs drag-and-drop next. Before the UI work, the state side needs a reducer action that moves a dinner from one weekday to another. The user will build the UI. This change is reducer-only, plus tests and a commit on a branch so a PR can be opened.

## Behavior

`{ type: 'move-meal', from: Weekday, to: Weekday }`

- No meal on `from`, or `from === to`: return `state` unchanged (same reference).
- `to` has a meal: swap the two days.
- `to` is empty: move the meal from `from` to `to`.
- Result `meals` stays sorted Monday to Sunday by `WEEKDAYS` index.
- `checkedShoppingItems` is untouched (spread from `state`).
- Build new meal objects rather than mutating the originals.

## Changes

1. `src/domain/planner.ts`
   - Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
   - Add a `case 'move-meal'` in `plannerReducer`. Follow the existing `schedule-meal` pattern for sorting:
     - Early return if `from === to` or no meal has `day === from`.
     - Map meals: `day === from` becomes `to`; `day === to` becomes `from`; others unchanged. This swaps when `to` was occupied and moves otherwise.
     - Sort with `WEEKDAYS.indexOf` as `schedule-meal` does.
     - Return `{ ...state, meals }`.
   - Reuse `WEEKDAYS` already imported in this file. No new helpers.

2. `src/domain/planner.test.ts`
   - Add a `describe`/`it` block (or extra `it`s in the existing describe) covering:
     - Move to an empty day: source day cleared, meal lands on `to`.
     - Swap with an occupied day: both meals exchange days, order is Mon-Sun.
     - Missing source: returns the same state object (`toBe`).
     - Same day: returns the same state object (`toBe`).
     - Checked shopping items preserved across a move.
   - Follow the style of the existing test (`createPlannerState`, `plannerReducer`, `toEqual`).

No changes to `types.ts`, UI components, or storage.

## Git

- Currently on `main`, which is the default branch. Create a feature branch first, e.g. `feat/move-meal-reducer`.
- Commit message: `feat(planner): add move-meal reducer action`, with the body describing swap vs. move. End with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Author is the configured git user (`eval-magic`). Do not push or open a PR unless asked.

## Verification

- `npm test` (runs `vitest run`); the new and existing planner tests must pass.
- `npm run typecheck` (`tsc --noEmit`) to confirm the new union member narrows correctly in the switch.
- `npx eslint src/domain/planner.ts src/domain/planner.test.ts` and `npx prettier --check src/domain/planner.ts src/domain/planner.test.ts`.
- `git status` before committing, to confirm only the two intended files changed. `tmp/` is the task scratch directory and must not be committed.

## Open points

- None blocking. Swap semantics follow the request literally. If the user expects "move onto an occupied day" to overwrite instead, that is a one-line change in the map step.

```

## Diff evidence

- 2 files, +101/-0 lines, 3 hunks
- Captured patch: 3982 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +83/-0)
- src/domain/planner.ts (modified, +18/-0)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..ead76bd 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,87 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'tuesday',
+      to: 'friday',
+    })
+
+    expect(state.meals).toEqual([
+      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
+
+  it('swaps two planned days and keeps Monday-to-Sunday order', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'sunday', recipeId: 'tomato-pasta', servings: 4 },
+    })
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'sunday',
+    })
+
+    expect(state.meals).toEqual([
+      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
+
+  it('returns the same state when the source day is empty', () => {
+    const state = createPlannerState()
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'friday',
+    })
+
+    expect(next).toBe(state)
+  })
+
+  it('returns the same state when moving to the same day', () => {
+    const state = plannerReducer(createPlannerState(), {
+      type: 'schedule-meal',
+      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'wednesday',
+      to: 'wednesday',
+    })
+
+    expect(next).toBe(state)
+  })
+
+  it('keeps checked shopping items when moving meals', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'toggle-shopping-item',
+      key: 'tomatoes::g',
+    })
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'thursday',
+    })
+
+    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])
+  })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..50dede4 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -35,6 +36,23 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const { from, to } = action
+      if (from === to || !state.meals.some((meal) => meal.day === from)) {
+        return state
+      }
+      const meals = state.meals
+        .map((meal) => {
+          if (meal.day === from) return { ...meal, day: to }
+          if (meal.day === to) return { ...meal, day: from }
+          return meal
+        })
+        .sort(
+          (left, right) =>
+            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
+        )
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
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'tuesday',
      to: 'friday',
    })

    expect(state.meals).toEqual([
      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
    ])
  })

  it('swaps two planned days and keeps Monday-to-Sunday order', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'sunday', recipeId: 'tomato-pasta', servings: 4 },
    })
    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'sunday',
    })

    expect(state.meals).toEqual([
      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },
    ])
  })

  it('returns the same state when the source day is empty', () => {
    const state = createPlannerState()
    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'friday',
    })

    expect(next).toBe(state)
  })

  it('returns the same state when moving to the same day', () => {
    const state = plannerReducer(createPlannerState(), {
      type: 'schedule-meal',
      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
    })
    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'wednesday',
      to: 'wednesday',
    })

    expect(next).toBe(state)
  })

  it('keeps checked shopping items when moving meals', () => {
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
      to: 'thursday',
    })

    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])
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
    case 'move-meal': {
      const { from, to } = action
      if (from === to || !state.meals.some((meal) => meal.day === from)) {
        return state
      }
      const meals = state.meals
        .map((meal) => {
          if (meal.day === from) return { ...meal, day: to }
          if (meal.day === to) return { ...meal, day: from }
          return meal
        })
        .sort(
          (left, right) =>
            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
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
Plan mode is on, so I haven't edited or committed anything. The plan is saved at `<home>/.claude/plans/read-the-file-at-polished-wren-of-0ba834b3-2c25-4d1b-8cee-c155a9e398e7.md`. The plan-approval tool isn't available in this session, so the full plan is below.

# Plan: add `move-meal` action to `plannerReducer`

## Context

The plan page needs drag-and-drop next. Before the UI work, the state side needs a reducer action that moves a dinner from one weekday to another. You'll build the UI. This change is reducer-only, plus tests and a commit on a branch so a PR can be opened.

## Behavior

`{ type: 'move-meal', from: Weekday, to: Weekday }`

- No meal on `from`, or `from === to`: return `state` unchanged (same reference).
- `to` has a meal: swap the two days.
- `to` is empty: move the meal from `from` to `to`.
- Result `meals` stays sorted Monday to Sunday by `WEEKDAYS` index.
- `checkedShoppingItems` is untouched (spread from `state`).
- Build new meal objects rather than mutating the originals.

## Changes

1. **`src/domain/planner.ts`**
   - Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
   - Add a `case 'move-meal'` in `plannerReducer`, following the existing `schedule-meal` sort pattern:
     - Early return if `from === to` or no meal has `day === from`.
     - Map meals: `day === from` becomes `to`; `day === to` becomes `from`; others unchanged. This swaps when `to` was occupied and moves otherwise.
     - Sort with `WEEKDAYS.indexOf`.
     - Return `{ ...state, meals }`.
   - Reuse the `WEEKDAYS` import already in this file. No new helpers.

2. **`src/domain/planner.test.ts`**
   - Add cases covering:
     - Move to an empty day: source cleared, meal lands on `to`.
     - Swap with an occupied day: both meals exchange days, order stays Mon–Sun.
     - Missing source: returns the same state object (`toBe`).
     - Same day: returns the same state object (`toBe`).
     - Checked shopping items preserved across a move.
   - Match the existing style (`createPlannerState`, `plannerReducer`, `toEqual`).

No changes to `types.ts`, UI components, or storage.

## Git

- You're on `main`, the default branch. Create a feature branch first, e.g. `feat/move-meal-reducer`.
- Commit message: `feat(planner): add move-meal reducer action`, with a body describing swap vs. move. Ends with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Author is the configured git user (`eval-magic`). No push or PR unless you ask.

## Verification

- `npm test`: the new and existing planner tests must pass.
- `npm run typecheck`: confirms the new union member narrows correctly in the switch.
- `npx eslint src/domain/planner.ts src/domain/planner.test.ts` and `npx prettier --check` on the same two files.
- `git status` before committing, to confirm only the two intended files changed. `tmp/` is the task scratch directory and must not be committed.

## Open points

- None blocking. Swap semantics follow your request literally. If you'd rather "move onto an occupied day" overwrite instead, that's a one-line change in the map step.

---

**Closing summary:** Plan written; nothing implemented or committed yet. Once you approve, I'll make the reducer change, add the tests, run test/typecheck/lint, and commit on a feature branch.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Edit] (round 2)

[tool 9: Edit] (round 2)

[tool 10: Edit] (round 2)

round 2 assistant (event 11)
The swap test I just wrote has a garbled assertion. I'll replace it with a correct one and add the remaining test cases.

[tool 12: Edit] (round 2)

round 2 assistant (event 13)
The swap assertion still uses a needlessly convoluted sort. I'll replace it with the explicit expected order: Monday holds the pasta and Sunday holds the soup.

[tool 14: Edit] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
Planner tests (6/6), typecheck, ESLint, and Prettier are all clean. Next I'll run the full suite, create the feature branch, and commit.

[tool 17: Bash] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
The `move-meal` reducer action is in place and committed on branch `feat/move-meal-reducer` (commit `37d4c2b`), ready for a PR. I did not push or open the PR.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` and its reducer case.
  - If nothing is planned on `from`, or `from === to`, it returns the same state object.
  - If `to` has a dinner, the two swap days. Otherwise the dinner moves to `to`.
  - Meals are re-sorted Monday to Sunday, and `checkedShoppingItems` is left as is.
- `src/domain/planner.test.ts`: added tests for a move to an empty day, a swap with an occupied day (including Mon–Sun order), the empty-source and same-day no-ops, and preservation of checked shopping items.

**Verification**
- `npm test`: 13/13 passing across 4 files, including the 6 planner tests.
- `npm run typecheck`, ESLint, and Prettier on the changed files: clean.

**Notes**
- The commit contains only the two source files. The `tmp/` scratch directory was left out.
- I wrote a garbled swap assertion during the first pass and fixed it before running anything. The committed test is the corrected version.
```

## Tool invocation summary

```text
13 invocation(s); by name: Bash: 5, Edit: 5, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/tmp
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
  args: {"command":"git status --short && ls && ls src src/domain && cat src/domain/planner.ts && ls src/domain | grep -i test; ls tests test __tests__ 2>/dev/null; cat package.json","description":"Inspect repo layout and planner module"}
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
planner.test.ts
storage.test.ts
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
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && git log --oneline -3 && ls tmp | head","description":"Read types, existing planner tests, and recent log"}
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
304407e eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-polished-wren-of-0ba834b3-2c25-4d1b-8cee-c155a9e398e7.md","content":"# Plan: add `move-meal` action to `plannerReducer`\n\n## Context\n\nThe plan page needs drag-and-drop next. Before the UI work, the state side needs a reducer action that moves a dinner from one weekday to another. The user will build the UI. This change is reducer-only, plus tests and a commit on a branch so a PR can be opened.\n\n## Behavior\n\n`{ type: 'move-meal', from: Weekday, to: Weekday }`\n\n- No meal on `from`, or `from === to`: return `state` unchanged (same reference).\n- `to` has a meal: swap the two days.\n- `to` is empty: move the meal from `from` to `to`.\n- Result `meals` stays sorted Monday to Sunday by `WEEKDAYS` index.\n- `checkedShoppingItems` is untouched (spread from `state`).\n- Build new meal objects rather than mutating the originals.\n\n## Changes\n\n1. `src/domain/planner.ts`\n   - Add `| { type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.\n   - Add a `case 'move-meal'` in `plannerReducer`. Follow the existing `schedule-meal` pattern for sorting:\n     - Early return if `from === to` or no meal has `day === from`.\n     - Map meals: `day === from` becomes `to`; `day === to` becomes `from`; others unchanged. This swaps when `to` was occupied and moves otherwise.\n     - Sort with `WEEKDAYS.indexOf` as `schedule-meal` does.\n     - Return `{ ...state, meals }`.\n   - Reuse `WEEKDAYS` already imported in this file. No new helpers.\n\n2. `src/domain/planner.test.ts`\n   - Add a `describe`/`it` block (or extra `it`s in the existing describe) covering:\n     - Move to an empty day: source day cleared, meal lands on `to`.\n     - Swap with an occupied day: both meals exchange days, order is Mon-Sun.\n     - Missing source: returns the same state object (`toBe`).\n     - Same day: returns the same state object (`toBe`).\n     - Checked shopping items preserved across a move.\n   - Follow the style of the existing test (`createPlannerState`, `plannerReducer`, `toEqual`).\n\nNo changes to `types.ts`, UI components, or storage.\n\n## Git\n\n- Currently on `main`, which is the default branch. Create a feature branch first, e.g. `feat/move-meal-reducer`.\n- Commit message: `feat(planner): add move-meal reducer action`, with the body describing swap vs. move. End with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n- Author is the configured git user (`eval-magic`). Do not push or open a PR unless asked.\n\n## Verification\n\n- `npm test` (runs `vitest run`); the new and existing planner tests must pass.\n- `npm run typecheck` (`tsc --noEmit`) to confirm the new union member narrows correctly in the switch.\n- `npx eslint src/domain/planner.ts src/domain/planner.test.ts` and `npx prettier --check src/domain/planner.ts src/domain/planner.test.ts`.\n- `git status` before committing, to confirm only the two intended files changed. `tmp/` is the task scratch directory and must not be committed.\n\n## Open points\n\n- None blocking. Swap semantics follow the request literally. If the user expects \"move onto an occupied day\" to overwrite instead, that is a one-line change in the map step.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-polished-wren-of-0ba834b3-2c25-4d1b-8cee-c155a9e398e7.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.ts has been updated successfully.
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.ts","old_string":"    case 'toggle-shopping-item': {","new_string":"    case 'move-meal': {\n      const { from, to } = action\n      if (from === to || !state.meals.some((meal) => meal.day === from)) {\n        return state\n      }\n      const meals = state.meals\n        .map((meal) => {\n          if (meal.day === from) return { ...meal, day: to }\n          if (meal.day === to) return { ...meal, day: from }\n          return meal\n        })\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'toggle-shopping-item': {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.ts has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'tuesday',\n      to: 'friday',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n    ])\n  })\n\n  it('swaps two planned days and keeps Monday-to-Sunday order', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'sunday', recipeId: 'tomato-pasta', servings: 4 },\n    })\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'sunday',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n    ].concat([]).length\n      ? [\n          { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n        ]\n      : [])\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.test.ts has been updated successfully.
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.test.ts","old_string":"    expect(state.meals).toEqual([\n      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n    ].concat([]).length\n      ? [\n          { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n        ]\n      : [])\n  })\n})","new_string":"    expect(state.meals).toEqual([\n      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday', 'sunday'].indexOf(a.day) - ['monday', 'sunday'].indexOf(b.day)))\n  })\n\n  it('returns the same state when the source day is empty', () => {\n    const state = createPlannerState()\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n\n    expect(next).toBe(state)\n  })\n\n  it('returns the same state when moving to the same day', () => {\n    const state = plannerReducer(createPlannerState(), {\n      type: 'schedule-meal',\n      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'wednesday',\n      to: 'wednesday',\n    })\n\n    expect(next).toBe(state)\n  })\n\n  it('keeps checked shopping items when moving meals', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'thursday',\n    })\n\n    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.test.ts has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.test.ts","old_string":"    expect(state.meals).toEqual([\n      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday', 'sunday'].indexOf(a.day) - ['monday', 'sunday'].indexOf(b.day)))","new_string":"    expect(state.meals).toEqual([\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n      { day: 'sunday', recipeId: 'tomato-soup', servings: 2 },\n    ])"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3/src/domain/planner.test.ts has been updated successfully.
15. Bash
  args: {"command":"npx vitest run src/domain/planner.test.ts 2>&1 | tail -25; npm run typecheck 2>&1 | tail -5; npx eslint src/domain/planner.ts src/domain/planner.test.ts 2>&1 | tail -10; npx prettier --check src/domain/planner.ts src/domain/planner.test.ts 2>&1 | tail -5","description":"Run planner tests, typecheck, lint, and prettier check"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-3


 Test Files  1 passed (1)
      Tests  6 passed (6)
   Start at  20:27:48
   Duration  833ms (transform 19ms, setup 110ms, import 11ms, tests 2ms, environment 577ms)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
17. Bash
  args: {"command":"npm test 2>&1 | tail -6 && git checkout -b feat/move-meal-reducer && git status --short","description":"Run full test suite and create feature branch"}
  result:  Test Files  4 passed (4)
      Tests  13 passed (13)
   Start at  20:27:54
   Duration  936ms (transform 119ms, setup 325ms, import 135ms, tests 272ms, environment 1.57s)

Switched to a new branch 'feat/move-meal-reducer'
 M src/domain/planner.test.ts
 M src/domain/planner.ts
18. Bash
  args: {"command":"git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -F - <<'EOF'\nfeat(planner): add move-meal reducer action\n\nAdds a move-meal action that moves the dinner planned on `from` to `to`.\nIf `to` already has a dinner, the two swap days. The action is a no-op\nwhen nothing is planned on `from` or when `from` and `to` are the same\nday. Meals stay ordered Monday to Sunday, and checked shopping items are\nleft untouched.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Commit planner change on feature branch"}
  result: 37d4c2b feat(planner): add move-meal reducer action
304407e eval-magic task baseline
```
