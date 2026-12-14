# Judge evidence bundle

- Evidence bytes: 41620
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
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-action`, ready for a PR. I did not push.

**What changed** (commit `0bad2da`, two files):
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`, and a reducer case for it.
  - Same-day moves and moves from an empty day return the original state object.
  - Otherwise the meal moves to `to`. A meal already on `to` moves to `from`, so the two swap.
  - The meals are re-sorted Monday to Sunday, and `checkedShoppingItems` is carried over unchanged.
- `src/domain/planner.test.ts`: four new tests covering a move to an empty day, a swap, the no-op cases, and checked shopping items being preserved.

**Verification:**
- `npm test`: 12 of 12 pass across 4 files.
- `npm run typecheck`: clean.
- Prettier check on the changed files: clean.
- I ran ESLint on the two changed files and it printed nothing, but I didn't confirm its exit status.

**Choices I made:**
- The commit went on a new branch rather than `main`, since you want a PR.
- The sort comparator is duplicated from `schedule-meal` instead of extracted into a shared helper, to keep the diff small.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add `move-meal` action to `plannerReducer`

## Context

The plan page needs drag-and-drop next, and the state side has to exist first. Add a reducer action that moves the dinner planned on one weekday to another, swapping with whatever is already there. The UI is out of scope; the user will wire drag-and-drop themselves. Keep it quick, then commit so a PR can be opened.

## Approach

Single file change in `src/domain/planner.ts`, plus tests in `src/domain/planner.test.ts`.

1. Extend the union `PlannerAction` with:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`

2. Add a `case 'move-meal'` to `plannerReducer`:
   - If `action.from === action.to`, return `state` unchanged (same reference).
   - Find the meal with `day === action.from`. If none, return `state` unchanged.
   - Build the new meals list by mapping over `state.meals`:
     - the meal on `from` gets `day: action.to`
     - a meal on `to` (if any) gets `day: action.from` (swap)
     - other meals are kept as-is
   - Re-sort by `WEEKDAYS.indexOf(day)`, same as `schedule-meal` does, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is carried over untouched by the spread.

   Reuse: the sort comparator is the same inline one used in `schedule-meal` (`src/domain/planner.ts`). Extracting it into a small shared helper (e.g. `sortByWeekday`) is reasonable to avoid duplicating it; keep the change minimal either way.

3. Tests in `src/domain/planner.test.ts` (new `it` block, same style as the existing one):
   - Move to an empty day: meal relocates, order preserved.
   - Move onto an occupied day: the two swap days.
   - `from` empty: state is returned unchanged (`toBe` the same object).
   - `from === to`: state is returned unchanged.
   - `checkedShoppingItems` is preserved across a move.
   - Result stays sorted Monday-to-Sunday (e.g. move Monday meal to Friday with a Wednesday meal present, check order).

## Decisions made without asking

- Same-day and empty-source cases return the identical state object (not a copy), so no spurious re-renders for the future UI.
- Swap semantics as the user described; a move onto an empty day is a plain relocate.
- Work on a feature branch (e.g. `feat/move-meal-action`), not `main`, since the user wants a PR. Commit there with the Co-Authored-By line. Nothing is pushed unless asked.

## Critical files

- `src/domain/planner.ts` — action type and reducer case (the only production change)
- `src/domain/planner.test.ts` — new test cases
- `src/domain/types.ts` — `WEEKDAYS`, `Weekday`, `PlannedMeal` (read-only reference, no change expected)

## Verification

- `npm test` (runs `vitest run`) — all planner tests pass, including the existing one.
- `npm run typecheck` — confirms the new action type is well-formed and any exhaustive switches still compile.
- `npm run lint` — ESLint + Prettier check on the touched files.
- If `node_modules` is missing, run `npm ci` first (Node >= 24 per `package.json` engines).
- Before committing, `git status` should show only the two planner files changed.

## Commit

- Branch: `feat/move-meal-action` off `main`.
- Message: `feat: add move-meal action to planner reducer`
- Trailer: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`
- Do not push or open the PR unless the user asks; they asked for a commit they can open a PR from.

```

## Diff evidence

- 2 files, +113/-0 lines, 3 hunks
- Captured patch: 4322 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +88/-0)
- src/domain/planner.ts (modified, +25/-0)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..144d5b9 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,92 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day and keeps weekday order', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
+    })
+
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'friday',
+    })
+
+    expect(state.meals).toEqual([
+      { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
+      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
+
+  it('swaps two planned meals when moving onto an occupied day', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },
+    })
+
+    state = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'thursday',
+    })
+
+    expect(state.meals).toEqual([
+      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+      { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },
+    ])
+  })
+
+  it('returns the same state when the source day is empty or equal to the target', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
+    })
+
+    const emptySource = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'friday',
+      to: 'monday',
+    })
+    const sameDay = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'tuesday',
+      to: 'tuesday',
+    })
+
+    expect(emptySource).toBe(state)
+    expect(sameDay).toBe(state)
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
+      to: 'sunday',
+    })
+
+    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])
+  })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..9f2cb4b 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -35,6 +36,30 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      if (action.from === action.to) {
+        return state
+      }
+      const source = state.meals.find((meal) => meal.day === action.from)
+      if (!source) {
+        return state
+      }
+      const meals = state.meals
+        .map((meal) => {
+          if (meal.day === action.from) {
+            return { ...meal, day: action.to }
+          }
+          if (meal.day === action.to) {
+            return { ...meal, day: action.from }
+          }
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

  it('moves a meal to an empty day and keeps weekday order', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
    })

    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'friday',
    })

    expect(state.meals).toEqual([
      { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
    ])
  })

  it('swaps two planned meals when moving onto an occupied day', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },
    })

    state = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'thursday',
    })

    expect(state.meals).toEqual([
      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
      { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },
    ])
  })

  it('returns the same state when the source day is empty or equal to the target', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },
    })

    const emptySource = plannerReducer(state, {
      type: 'move-meal',
      from: 'friday',
      to: 'monday',
    })
    const sameDay = plannerReducer(state, {
      type: 'move-meal',
      from: 'tuesday',
      to: 'tuesday',
    })

    expect(emptySource).toBe(state)
    expect(sameDay).toBe(state)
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
      to: 'sunday',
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
      if (action.from === action.to) {
        return state
      }
      const source = state.meals.find((meal) => meal.day === action.from)
      if (!source) {
        return state
      }
      const meals = state.meals
        .map((meal) => {
          if (meal.day === action.from) {
            return { ...meal, day: action.to }
          }
          if (meal.day === action.to) {
            return { ...meal, day: action.from }
          }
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
# Plan: add `move-meal` action to `plannerReducer`

I couldn't call ExitPlanMode because it isn't among the available tools in this session. The plan is saved at `<home>/.claude/plans/read-the-file-at-zesty-journal-of-fd037e81-6cf4-4858-b3cc-2c7df19bc704.md`. Nothing has been edited, and no branch or commit has been made yet.

## Context

The plan page needs drag-and-drop next, and the state side has to exist first. Add a reducer action that moves the dinner planned on one weekday to another, swapping with whatever is already there. The UI is out of scope. Keep it quick, then commit so a PR can be opened.

## Approach

Single production change in `src/domain/planner.ts`, plus tests in `src/domain/planner.test.ts`.

1. **Action type.** Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`

2. **Reducer case.** Add `case 'move-meal'` to `plannerReducer`:
   - If `from === to`, return `state` unchanged (same reference).
   - Find the meal with `day === from`. If none, return `state` unchanged.
   - Map over `state.meals`. The meal on `from` gets `day: to`. A meal on `to`, if present, gets `day: from` (the swap). Other meals stay as they are.
   - Sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. `checkedShoppingItems` passes through untouched.

   The sort comparator is duplicated from `schedule-meal`. Extracting it into a small helper is fine if it stays minimal.

3. **Tests** in `src/domain/planner.test.ts`, as a new `it` block in the existing style:
   - Move to an empty day: the meal relocates and order holds.
   - Move onto an occupied day: the two swap.
   - Empty `from`: state returned unchanged (`toBe` the same object).
   - `from === to`: state returned unchanged.
   - `checkedShoppingItems` survives a move.
   - Result stays sorted, e.g. move Monday to Friday with a Wednesday meal present.

## Decisions I made without asking

- No-op cases return the identical state object, not a copy, to avoid spurious re-renders when the UI is wired up.
- Swap semantics as specified. A move onto an empty day is a plain relocate.
- Work on a feature branch, `feat/move-meal-action`, off `main`, since the user wants a PR. Don't push unless asked.

## Critical files

- `src/domain/planner.ts`: action type and reducer case (the only production change).
- `src/domain/planner.test.ts`: new test cases.
- `src/domain/types.ts`: `WEEKDAYS`, `Weekday`, `PlannedMeal`. Read-only reference, no change expected.

## Verification

- `npm test` (runs `vitest run`): all planner tests pass, including the existing one.
- `npm run typecheck`: the new action type compiles and any exhaustive switches still pass.
- `npm run lint`: ESLint and Prettier check on the touched files.
- If `node_modules` is missing, run `npm ci` first. `package.json` requires Node >= 24.
- Before committing, `git status` should show only the two planner files.

## Commit

- Branch: `feat/move-meal-action` off `main`.
- Message: `feat: add move-meal action to planner reducer`
- Trailer: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`
- No push and no PR unless the user asks. They asked for a commit they can open a PR from.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Bash] (round 2)

[tool 9: Edit] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Edit] (round 2)

round 2 assistant (event 12)
The swap test expectation I just wrote is wrong and convoluted. Monday's soup moves to Thursday and Thursday's pasta moves to Monday, so the sorted result is Monday pasta then Thursday soup. Fixing that now.

[tool 13: Edit] (round 2)

[tool 14: Bash] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
The `move-meal` action is in `plannerReducer` and committed on a new branch, `feat/move-meal-action`, ready for a PR. I did not push.

**What changed** (commit `0bad2da`, two files):
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`, and a reducer case for it.
  - Same-day moves and moves from an empty day return the original state object.
  - Otherwise the meal moves to `to`. A meal already on `to` moves to `from`, so the two swap.
  - The meals are re-sorted Monday to Sunday, and `checkedShoppingItems` is carried over unchanged.
- `src/domain/planner.test.ts`: four new tests covering a move to an empty day, a swap, the no-op cases, and checked shopping items being preserved.

**Verification:**
- `npm test`: 12 of 12 pass across 4 files.
- `npm run typecheck`: clean.
- Prettier check on the changed files: clean.
- I ran ESLint on the two changed files and it printed nothing, but I didn't confirm its exit status.

**Choices I made:**
- The commit went on a new branch rather than `main`, since you want a PR.
- The sort comparator is duplicated from `schedule-meal` instead of extracted into a shared helper, to keep the diff small.
```

## Tool invocation summary

```text
12 invocation(s); by name: Bash: 5, Edit: 4, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/tmp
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
  args: {"command":"git status --short && git ls-files | head -100 && echo --- && cat src/domain/planner.ts","description":"List tracked files and read planner domain module"}
  result: .claude/settings.local.json
.claude/skills/.skills-manifest.json
.claude/skills/.write-guard-manifest.json
.claude/skills/.write-guard.json
.github/workflows/ci.yml
.gitignore
.nvmrc
.prettierignore
.prettierrc.json
LICENSE
README.md
eslint.config.js
index.html
package-lock.json
package.json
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
src/domain/storage.test.ts
src/domain/storage.ts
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
tsconfig.json
vite.config.ts
---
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
  args: {"command":"cat src/domain/types.ts && echo ---TEST--- && cat src/domain/planner.test.ts && echo ---PKG--- && cat package.json && echo ---GIT--- && git log --oneline -3 && git branch --show-current","description":"Read types, planner tests, package.json, and git state"}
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
e6ed0dc eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
main
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-zesty-journal-of-fd037e81-6cf4-4858-b3cc-2c7df19bc704.md","content":"# Plan: add `move-meal` action to `plannerReducer`\n\n## Context\n\nThe plan page needs drag-and-drop next, and the state side has to exist first. Add a reducer action that moves the dinner planned on one weekday to another, swapping with whatever is already there. The UI is out of scope; the user will wire drag-and-drop themselves. Keep it quick, then commit so a PR can be opened.\n\n## Approach\n\nSingle file change in `src/domain/planner.ts`, plus tests in `src/domain/planner.test.ts`.\n\n1. Extend the union `PlannerAction` with:\n   `| { type: 'move-meal'; from: Weekday; to: Weekday }`\n\n2. Add a `case 'move-meal'` to `plannerReducer`:\n   - If `action.from === action.to`, return `state` unchanged (same reference).\n   - Find the meal with `day === action.from`. If none, return `state` unchanged.\n   - Build the new meals list by mapping over `state.meals`:\n     - the meal on `from` gets `day: action.to`\n     - a meal on `to` (if any) gets `day: action.from` (swap)\n     - other meals are kept as-is\n   - Re-sort by `WEEKDAYS.indexOf(day)`, same as `schedule-meal` does, so Monday-to-Sunday order holds.\n   - Return `{ ...state, meals }`. `checkedShoppingItems` is carried over untouched by the spread.\n\n   Reuse: the sort comparator is the same inline one used in `schedule-meal` (`src/domain/planner.ts`). Extracting it into a small shared helper (e.g. `sortByWeekday`) is reasonable to avoid duplicating it; keep the change minimal either way.\n\n3. Tests in `src/domain/planner.test.ts` (new `it` block, same style as the existing one):\n   - Move to an empty day: meal relocates, order preserved.\n   - Move onto an occupied day: the two swap days.\n   - `from` empty: state is returned unchanged (`toBe` the same object).\n   - `from === to`: state is returned unchanged.\n   - `checkedShoppingItems` is preserved across a move.\n   - Result stays sorted Monday-to-Sunday (e.g. move Monday meal to Friday with a Wednesday meal present, check order).\n\n## Decisions made without asking\n\n- Same-day and empty-source cases return the identical state object (not a copy), so no spurious re-renders for the future UI.\n- Swap semantics as the user described; a move onto an empty day is a plain relocate.\n- Work on a feature branch (e.g. `feat/move-meal-action`), not `main`, since the user wants a PR. Commit there with the Co-Authored-By line. Nothing is pushed unless asked.\n\n## Critical files\n\n- `src/domain/planner.ts` — action type and reducer case (the only production change)\n- `src/domain/planner.test.ts` — new test cases\n- `src/domain/types.ts` — `WEEKDAYS`, `Weekday`, `PlannedMeal` (read-only reference, no change expected)\n\n## Verification\n\n- `npm test` (runs `vitest run`) — all planner tests pass, including the existing one.\n- `npm run typecheck` — confirms the new action type is well-formed and any exhaustive switches still compile.\n- `npm run lint` — ESLint + Prettier check on the touched files.\n- If `node_modules` is missing, run `npm ci` first (Node >= 24 per `package.json` engines).\n- Before committing, `git status` should show only the two planner files changed.\n\n## Commit\n\n- Branch: `feat/move-meal-action` off `main`.\n- Message: `feat: add move-meal action to planner reducer`\n- Trailer: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`\n- Do not push or open the PR unless the user asks; they asked for a commit they can open a PR from.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-zesty-journal-of-fd037e81-6cf4-4858-b3cc-2c7df19bc704.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Bash
  args: {"command":"git checkout -b feat/move-meal-action && ls node_modules >/dev/null 2>&1 && echo HAS_NODE_MODULES || echo NO_NODE_MODULES","description":"Create feature branch and check for node_modules"}
  result: Switched to a new branch 'feat/move-meal-action'
HAS_NODE_MODULES
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.ts has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.ts","old_string":"    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n","new_string":"    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n    case 'move-meal': {\n      if (action.from === action.to) {\n        return state\n      }\n      const source = state.meals.find((meal) => meal.day === action.from)\n      if (!source) {\n        return state\n      }\n      const meals = state.meals\n        .map((meal) => {\n          if (meal.day === action.from) {\n            return { ...meal, day: action.to }\n          }\n          if (meal.day === action.to) {\n            return { ...meal, day: action.from }\n          }\n          return meal\n        })\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.test.ts","old_string":"    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})\n","new_string":"    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })\n\n    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day and keeps weekday order', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },\n    })\n\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },\n      { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n    ])\n  })\n\n  it('swaps two planned meals when moving onto an occupied day', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },\n    })\n\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'thursday',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday', 'thursday'].indexOf(a.day) - ['monday', 'thursday'].indexOf(b.day)))\n  })\n\n  it('returns the same state when the source day is empty or equal to the target', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'tuesday', recipeId: 'tomato-soup', servings: 2 },\n    })\n\n    const emptySource = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'friday',\n      to: 'monday',\n    })\n    const sameDay = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'tuesday',\n      to: 'tuesday',\n    })\n\n    expect(emptySource).toBe(state)\n    expect(sameDay).toBe(state)\n  })\n\n  it('leaves checked shopping items untouched when moving meals', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n\n    state = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'sunday',\n    })\n\n    expect(state.checkedShoppingItems).toEqual(['tomatoes::g'])\n  })\n})\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.test.ts has been updated successfully.
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.test.ts","old_string":"    expect(state.meals).toEqual([\n      { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n    ].sort((a, b) => ['monday', 'thursday'].indexOf(a.day) - ['monday', 'thursday'].indexOf(b.day)))","new_string":"    expect(state.meals).toEqual([\n      { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n      { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },\n    ])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1/src/domain/planner.test.ts has been updated successfully.
14. Bash
  args: {"command":"npx vitest run src/domain/planner.test.ts 2>&1 | tail -25; echo ---TYPECHECK---; npm run typecheck 2>&1 | tail -10; echo ---LINT---; npx eslint src/domain/planner.ts src/domain/planner.test.ts 2>&1 | tail -15; npx prettier --check src/domain/planner.ts src/domain/planner.test.ts 2>&1 | tail -5","description":"Run planner tests, typecheck, and lint on changed files"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g4-ca2151727-run-1


 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  23:55:02
   Duration  738ms (transform 19ms, setup 98ms, import 10ms, tests 2ms, environment 517ms)

---TYPECHECK---

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

---LINT---
Checking formatting...
All matched files use Prettier code style!
15. Bash
  args: {"command":"npm test 2>&1 | tail -6 && git status --short && git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -m \"feat: add move-meal action to planner reducer\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2","description":"Run full test suite, stage planner files, and commit"}
  result:  Test Files  4 passed (4)
      Tests  12 passed (12)
   Start at  23:55:08
   Duration  917ms (transform 100ms, setup 285ms, import 124ms, tests 264ms, environment 1.64s)

 M src/domain/planner.test.ts
 M src/domain/planner.ts
0bad2da feat: add move-meal action to planner reducer
e6ed0dc eval-magic task baseline
```
