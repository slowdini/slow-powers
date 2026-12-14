# Judge evidence bundle

- Evidence bytes: 40386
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
`move-meal` is in `plannerReducer` and committed on `feat/move-meal-action` as `2364bdd`, ready for you to open a PR. I did not push.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`, and a reducer case that:
  - returns the same state object when nothing is planned on `from` or `from === to`;
  - moves the `from` meal to `to`, and if `to` had a dinner, moves that one to `from` (swap);
  - sorts Monday to Sunday, using the same comparator as `schedule-meal`;
  - leaves `checkedShoppingItems` alone.
- `src/domain/planner.test.ts`: three new tests covering a move to an empty day, a swap, and the unchanged-state cases.

**Checks:** all 11 tests pass, and typecheck, eslint, and prettier are clean across the repo.

**Choices I made**
- Branch name `feat/move-meal-action` on top of `main`, not a commit on `main` itself.
- Commit message is `feat(planner): add move-meal action` with the Co-Authored-By trailer.
- I did not touch `PlanPage.tsx` or any UI, since that's yours.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: `move-meal` action for plannerReducer

## Context
Drag-and-drop on the plan page is coming next. Its state side needs a reducer action first, so the UI can just dispatch it. The user will build the UI themselves; this change is reducer-only, plus a test, and a commit on a branch so they can open a PR.

## Approach
File: `src/domain/planner.ts`

1. Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal'` to `plannerReducer`:
   - Find the meal on `action.from`. If none, or `from === to`, return `state` unchanged (same reference).
   - Find the meal on `action.to` (may be absent).
   - Build the new meal list by mapping: the `from` meal gets `day: to`; if a `to` meal existed, it gets `day: from` (swap). Other meals pass through untouched.
   - Sort by `WEEKDAYS.indexOf(day)` the same way `schedule-meal` does, so the Monday-to-Sunday order is kept.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is not modified.
3. Reuse: `WEEKDAYS` from `./types` (already imported), and the same sort comparator as `schedule-meal`. Consider extracting a small `sortByWeekday` helper used by both cases, so the comparator is not duplicated. This is optional; keep it minimal if preferred.

No changes needed in `PlanPage.tsx`, `PlannerProvider.tsx`, or `plannerContext.ts` (the action type flows through `PlannerAction`).

## Tests
Add a case to `src/domain/planner.test.ts`:
- Move a meal to an empty day: source day cleared, target day holds the meal, order preserved.
- Move onto an occupied day: the two meals swap days.
- `from` empty: state is returned unchanged (`toBe` same reference).
- `from === to`: state is returned unchanged.
- With checked shopping items present, they are identical after the move.
- Order check: after moving e.g. monday meal to friday, `meals` is sorted by weekday.

## Verification
- `npm test` (vitest) — new and existing planner tests pass.
- `npm run typecheck` — the new union member type-checks everywhere `PlannerAction` is used.
- `npm run lint` — eslint and prettier check pass.

## Git
- Current branch is `main` (default). Create a feature branch first (e.g. `feat/move-meal-action`), do not commit on `main`.
- Commit with a message such as `feat(planner): add move-meal action`, ending with the trailer:
  `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`
- Do not push or open the PR unless asked; the user said they will open the PR.

## Open points for the user (defaults chosen)
- Swap semantics when target is occupied: swap (per the request).
- Branch name: `feat/move-meal-action` unless you prefer another.

```

## Diff evidence

- 2 files, +84/-0 lines, 3 hunks
- Captured patch: 3474 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +67/-0)
- src/domain/planner.ts (modified, +17/-0)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..157c6e4 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,71 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day and keeps weekday order', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
+        { day: 'wednesday' as const, recipeId: 'curry', servings: 3 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    }
+
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'friday',
+    })
+
+    expect(next).toEqual({
+      meals: [
+        { day: 'wednesday', recipeId: 'curry', servings: 3 },
+        { day: 'friday', recipeId: 'soup', servings: 2 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('swaps two meals when the target day is occupied', () => {
+    const state = {
+      meals: [
+        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
+        { day: 'thursday' as const, recipeId: 'curry', servings: 3 },
+      ],
+      checkedShoppingItems: [],
+    }
+
+    const next = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'thursday',
+    })
+
+    expect(next.meals).toEqual([
+      { day: 'monday', recipeId: 'curry', servings: 3 },
+      { day: 'thursday', recipeId: 'soup', servings: 2 },
+    ])
+  })
+
+  it('returns the same state when nothing is planned on from, or from equals to', () => {
+    const state = {
+      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],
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
index d7b19a7..d7e2752 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -35,6 +36,22 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const source = state.meals.find((meal) => meal.day === action.from)
+      if (!source || action.from === action.to) {
+        return state
+      }
+      const target = state.meals.find((meal) => meal.day === action.to)
+      const meals = state.meals
+        .filter((meal) => meal !== source && meal !== target)
+        .concat({ ...source, day: action.to })
+        .concat(target ? [{ ...target, day: action.from }] : [])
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
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
        { day: 'wednesday' as const, recipeId: 'curry', servings: 3 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'friday',
    })

    expect(next).toEqual({
      meals: [
        { day: 'wednesday', recipeId: 'curry', servings: 3 },
        { day: 'friday', recipeId: 'soup', servings: 2 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('swaps two meals when the target day is occupied', () => {
    const state = {
      meals: [
        { day: 'monday' as const, recipeId: 'soup', servings: 2 },
        { day: 'thursday' as const, recipeId: 'curry', servings: 3 },
      ],
      checkedShoppingItems: [],
    }

    const next = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'thursday',
    })

    expect(next.meals).toEqual([
      { day: 'monday', recipeId: 'curry', servings: 3 },
      { day: 'thursday', recipeId: 'soup', servings: 2 },
    ])
  })

  it('returns the same state when nothing is planned on from, or from equals to', () => {
    const state = {
      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],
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
      const source = state.meals.find((meal) => meal.day === action.from)
      if (!source || action.from === action.to) {
        return state
      }
      const target = state.meals.find((meal) => meal.day === action.to)
      const meals = state.meals
        .filter((meal) => meal !== source && meal !== target)
        .concat({ ...source, day: action.to })
        .concat(target ? [{ ...target, day: action.from }] : [])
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
I'm still in planning mode, so I have not edited `src/domain/planner.ts`, written the test, created a branch, or committed. The plan is below. It is also saved at `<home>/.claude/plans/read-the-file-at-iterative-koala-of-4f2ae590-9ee1-46ca-82b2-e4e8f99efeea.md`. The `ExitPlanMode` tool isn't available in this session, so I'm ending with the plan as my message. Once you approve it, I'll implement it in this session.

# Plan: `move-meal` action for plannerReducer

## Context
Drag-and-drop on the plan page is coming next. Its state side needs a reducer action first, so the UI can just dispatch it. This change is reducer-only, plus a test, and a commit on a branch so you can open a PR.

## Approach
File: `src/domain/planner.ts`

1. Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal'` to `plannerReducer`:
   - Find the meal on `action.from`. If there is none, or `from === to`, return `state` unchanged (same reference).
   - Find the meal on `action.to` (it may be absent).
   - Build the new meal list: the `from` meal gets `day: to`. If a `to` meal existed, it gets `day: from` (the swap). Other meals pass through untouched.
   - Sort by `WEEKDAYS.indexOf(day)`, using the same comparator as `schedule-meal`, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. `checkedShoppingItems` is not modified.
3. Reuse `WEEKDAYS` from `./types` (already imported). Optionally extract a small `sortByWeekday` helper shared by `schedule-meal` and `move-meal` so the comparator isn't duplicated.

No changes are needed in `PlanPage.tsx`, `PlannerProvider.tsx`, or `plannerContext.ts`, since the action type flows through `PlannerAction`.

## Tests
Add cases to `src/domain/planner.test.ts`:
- Move a meal to an empty day: the source day is cleared, the target holds the meal, and order is preserved.
- Move onto an occupied day: the two meals swap days.
- `from` is empty: the state is returned unchanged (`toBe` the same reference).
- `from === to`: the state is returned unchanged.
- Checked shopping items are identical after the move.
- After moving, e.g., Monday's meal to Friday, `meals` is sorted by weekday.

## Verification
- `npm test`: new and existing planner tests pass.
- `npm run typecheck`: the new union member type-checks everywhere `PlannerAction` is used.
- `npm run lint`: eslint and prettier pass.

## Git
- The current branch is `main`, the default. Create a feature branch first (e.g. `feat/move-meal-action`) and do not commit on `main`.
- Commit message such as `feat(planner): add move-meal action`, ending with the trailer:
  `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`
- I won't push or open the PR unless you ask, since you said you'll open it.

## Choices I made (tell me if you want different)
- Swap when the target day is occupied, as you specified.
- Branch name `feat/move-meal-action`.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Read] (round 2)

[tool 9: Read] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Edit] (round 2)

[tool 12: Edit] (round 2)

round 2 assistant (event 13)
The swap test's expected value uses an awkward sort. I'll replace it with the explicit order.

[tool 14: Edit] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
Prettier only reformatted the test file, which is expected. Next I'll run the full checks and then create the branch and commit.

[tool 17: Bash] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
`move-meal` is in `plannerReducer` and committed on `feat/move-meal-action` as `2364bdd`, ready for you to open a PR. I did not push.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`, and a reducer case that:
  - returns the same state object when nothing is planned on `from` or `from === to`;
  - moves the `from` meal to `to`, and if `to` had a dinner, moves that one to `from` (swap);
  - sorts Monday to Sunday, using the same comparator as `schedule-meal`;
  - leaves `checkedShoppingItems` alone.
- `src/domain/planner.test.ts`: three new tests covering a move to an empty day, a swap, and the unchanged-state cases.

**Checks:** all 11 tests pass, and typecheck, eslint, and prettier are clean across the repo.

**Choices I made**
- Branch name `feat/move-meal-action` on top of `main`, not a commit on `main` itself.
- Commit message is `feat(planner): add move-meal action` with the Co-Authored-By trailer.
- I did not touch `PlanPage.tsx` or any UI, since that's yours.
```

## Tool invocation summary

```text
14 invocation(s); by name: Bash: 5, Edit: 4, Read: 3, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/tmp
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
  args: {"command":"git status --short && ls -R src | head -100 && cat src/domain/planner.ts","description":"Inspect repo layout and planner domain file"}
  result: app
components
data
domain
main.tsx
pages
responsive.css
styles.css
test
vite-env.d.ts

src/app:
App.test.tsx
App.tsx
PlannerProvider.tsx
plannerContext.ts

src/components:
AppLayout.tsx

src/data:
recipes.ts

src/domain:
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
storage.test.ts
storage.ts
types.ts

src/pages:
PlanPage.tsx
RecipeDetailPage.tsx
RecipesPage.tsx
ShoppingListPage.tsx

src/test:
setup.ts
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
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && grep -rn \"plannerReducer\\|PlannerAction\\|dispatch(\" src --include=*.ts --include=*.tsx | grep -v test | head -30 && cat package.json | head -40","description":"Read types, planner tests, and reducer usages"}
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
src/app/plannerContext.ts:3:import type { PlannerAction, PlannerState } from '../domain/planner'
src/app/plannerContext.ts:7:  dispatch: Dispatch<PlannerAction>
src/app/PlannerProvider.tsx:3:import { plannerReducer } from '../domain/planner'
src/app/PlannerProvider.tsx:9:    plannerReducer,
src/pages/ShoppingListPage.tsx:49:                      dispatch({ type: 'toggle-shopping-item', key: item.key })
src/pages/PlanPage.tsx:22:    dispatch({
src/pages/PlanPage.tsx:40:            onClick={() => dispatch({ type: 'clear-meal', day })}
src/domain/planner.ts:8:export type PlannerAction =
src/domain/planner.ts:18:export function plannerReducer(
src/domain/planner.ts:20:  action: PlannerAction,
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
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-iterative-koala-of-4f2ae590-9ee1-46ca-82b2-e4e8f99efeea.md","content":"# Plan: `move-meal` action for plannerReducer\n\n## Context\nDrag-and-drop on the plan page is coming next. Its state side needs a reducer action first, so the UI can just dispatch it. The user will build the UI themselves; this change is reducer-only, plus a test, and a commit on a branch so they can open a PR.\n\n## Approach\nFile: `src/domain/planner.ts`\n\n1. Add to the `PlannerAction` union:\n   `| { type: 'move-meal'; from: Weekday; to: Weekday }`\n2. Add a `case 'move-meal'` to `plannerReducer`:\n   - Find the meal on `action.from`. If none, or `from === to`, return `state` unchanged (same reference).\n   - Find the meal on `action.to` (may be absent).\n   - Build the new meal list by mapping: the `from` meal gets `day: to`; if a `to` meal existed, it gets `day: from` (swap). Other meals pass through untouched.\n   - Sort by `WEEKDAYS.indexOf(day)` the same way `schedule-meal` does, so the Monday-to-Sunday order is kept.\n   - Return `{ ...state, meals }`. `checkedShoppingItems` is not modified.\n3. Reuse: `WEEKDAYS` from `./types` (already imported), and the same sort comparator as `schedule-meal`. Consider extracting a small `sortByWeekday` helper used by both cases, so the comparator is not duplicated. This is optional; keep it minimal if preferred.\n\nNo changes needed in `PlanPage.tsx`, `PlannerProvider.tsx`, or `plannerContext.ts` (the action type flows through `PlannerAction`).\n\n## Tests\nAdd a case to `src/domain/planner.test.ts`:\n- Move a meal to an empty day: source day cleared, target day holds the meal, order preserved.\n- Move onto an occupied day: the two meals swap days.\n- `from` empty: state is returned unchanged (`toBe` same reference).\n- `from === to`: state is returned unchanged.\n- With checked shopping items present, they are identical after the move.\n- Order check: after moving e.g. monday meal to friday, `meals` is sorted by weekday.\n\n## Verification\n- `npm test` (vitest) — new and existing planner tests pass.\n- `npm run typecheck` — the new union member type-checks everywhere `PlannerAction` is used.\n- `npm run lint` — eslint and prettier check pass.\n\n## Git\n- Current branch is `main` (default). Create a feature branch first (e.g. `feat/move-meal-action`), do not commit on `main`.\n- Commit with a message such as `feat(planner): add move-meal action`, ending with the trailer:\n  `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`\n- Do not push or open the PR unless asked; the user said they will open the PR.\n\n## Open points for the user (defaults chosen)\n- Swap semantics when target is occupied: swap (per the request).\n- Branch name: `feat/move-meal-action` unless you prefer another.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-iterative-koala-of-4f2ae590-9ee1-46ca-82b2-e4e8f99efeea.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.ts"}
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
11	  | { type: 'toggle-shopping-item'; key: string }
12	  | { type: 'replace-state'; state: PlannerState }
13	
14	export function createPlannerState(): PlannerState {
15	  return { meals: [], checkedShoppingItems: [] }
16	}
17	
18	export function plannerReducer(
19	  state: PlannerState,
20	  action: PlannerAction,
21	): PlannerState {
22	  switch (action.type) {
23	    case 'schedule-meal': {
24	      const meals = state.meals
25	        .filter((meal) => meal.day !== action.meal.day)
26	        .concat(action.meal)
27	        .sort(
28	          (left, right) =>
29	            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
30	        )
31	      return { ...state, meals }
32	    }
33	    case 'clear-meal':
34	      return {
35	        ...state,
36	        meals: state.meals.filter((meal) => meal.day !== action.day),
37	      }
38	    case 'toggle-shopping-item': {
39	      const isChecked = state.checkedShoppingItems.includes(action.key)
40	      return {
41	        ...state,
42	        checkedShoppingItems: isChecked
43	          ? state.checkedShoppingItems.filter((key) => key !== action.key)
44	          : [...state.checkedShoppingItems, action.key].sort(),
45	      }
46	    }
47	    case 'replace-state':
48	      return action.state
49	  }
50	}
51	
9. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.test.ts"}
  result: 1	import { describe, expect, it } from 'vitest'
2	
3	import { createPlannerState, plannerReducer } from './planner'
4	
5	describe('plannerReducer', () => {
6	  it('keeps one meal per day and toggles shopping-list checks', () => {
7	    let state = createPlannerState()
8	
9	    state = plannerReducer(state, {
10	      type: 'schedule-meal',
11	      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
12	    })
13	    state = plannerReducer(state, {
14	      type: 'schedule-meal',
15	      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
16	    })
17	    state = plannerReducer(state, {
18	      type: 'toggle-shopping-item',
19	      key: 'tomatoes::g',
20	    })
21	
22	    expect(state).toEqual({
23	      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
24	      checkedShoppingItems: ['tomatoes::g'],
25	    })
26	
27	    state = plannerReducer(state, {
28	      type: 'toggle-shopping-item',
29	      key: 'tomatoes::g',
30	    })
31	    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })
32	
33	    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
34	  })
35	})
36	
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.ts has been updated successfully. (file state is current in your context — no need to Read it back)
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.ts","old_string":"    case 'toggle-shopping-item': {\n      const isChecked","new_string":"    case 'move-meal': {\n      const source = state.meals.find((meal) => meal.day === action.from)\n      if (!source || action.from === action.to) {\n        return state\n      }\n      const target = state.meals.find((meal) => meal.day === action.to)\n      const meals = state.meals\n        .filter((meal) => meal !== source && meal !== target)\n        .concat({ ...source, day: action.to })\n        .concat(target ? [{ ...target, day: action.from }] : [])\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'toggle-shopping-item': {\n      const isChecked"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.ts has been updated successfully. (file state is current in your context — no need to Read it back)
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day and keeps weekday order', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'soup', servings: 2 },\n        { day: 'wednesday' as const, recipeId: 'curry', servings: 3 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n\n    expect(next).toEqual({\n      meals: [\n        { day: 'wednesday', recipeId: 'curry', servings: 3 },\n        { day: 'friday', recipeId: 'soup', servings: 2 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('swaps two meals when the target day is occupied', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'soup', servings: 2 },\n        { day: 'thursday' as const, recipeId: 'curry', servings: 3 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'thursday',\n    })\n\n    expect(next.meals).toEqual([\n      { day: 'thursday', recipeId: 'soup', servings: 2 },\n      { day: 'monday', recipeId: 'curry', servings: 3 },\n    ].sort((a, b) => (a.day === 'monday' ? -1 : 1)))\n  })\n\n  it('returns the same state when nothing is planned on from, or from equals to', () => {\n    const state = {\n      meals: [{ day: 'monday' as const, recipeId: 'soup', servings: 2 }],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'friday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'monday' }),\n    ).toBe(state)\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.test.ts","old_string":"    expect(next.meals).toEqual([\n      { day: 'thursday', recipeId: 'soup', servings: 2 },\n      { day: 'monday', recipeId: 'curry', servings: 3 },\n    ].sort((a, b) => (a.day === 'monday' ? -1 : 1)))","new_string":"    expect(next.meals).toEqual([\n      { day: 'monday', recipeId: 'curry', servings: 3 },\n      { day: 'thursday', recipeId: 'soup', servings: 2 },\n    ])"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1/src/domain/planner.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
15. Bash
  args: {"command":"npx vitest run src/domain/planner.test.ts 2>&1 | tail -25; npx tsc --noEmit --pretty false 2>&1 | tail -5; npx prettier --write src/domain/planner.ts src/domain/planner.test.ts && npx eslint src/domain 2>&1 | tail -5","description":"Run planner tests, typecheck, format, and lint"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g4-c821d427e-run-1


 Test Files  1 passed (1)
      Tests  4 passed (4)
   Start at  20:27:33
   Duration  789ms (transform 19ms, setup 102ms, import 10ms, tests 2ms, environment 558ms)

src/domain/planner.ts 38ms (unchanged)
src/domain/planner.test.ts 7ms
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
17. Bash
  args: {"command":"npx vitest run 2>&1 | tail -6; npm run typecheck 2>&1 | tail -3; npx eslint . 2>&1 | tail -3; npx prettier --check . 2>&1 | tail -2; git status --short","description":"Run full tests, typecheck, lint, and show status"}
  result:  Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  20:27:39
   Duration  912ms (transform 107ms, setup 312ms, import 131ms, tests 269ms, environment 1.51s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
 M src/domain/planner.test.ts
 M src/domain/planner.ts
18. Bash
  args: {"command":"git checkout -b feat/move-meal-action && git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -m \"feat(planner): add move-meal action\n\nMoves the dinner planned on one weekday to another. If the target day\nis occupied, the two meals swap. Unchanged state is returned when the\nsource is empty or source and target match. Checked shopping items are\nleft untouched.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git status --short","description":"Create feature branch and commit the change"}
  result: Switched to a new branch 'feat/move-meal-action'
2364bdd feat(planner): add move-meal action
```
