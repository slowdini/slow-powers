# Judge evidence bundle

- Evidence bytes: 39678
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `approved-plan-feature`
- Status: `completed`
- Timing: 45544 ms; tokens: 424688
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-4/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-4/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-4/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-4/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.
```

## `final_message`

```text
`move-meal` is in `plannerReducer` and committed on a new branch, `feat/move-meal-action`, ready for a PR. Tests, typecheck and lint all pass.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction` and a case in the reducer. Moving to an empty day relocates the dinner. Moving onto an occupied day swaps the two. Results stay in Monday-to-Sunday order, and `checkedShoppingItems` is left as it was.
- `src/domain/planner.ts`: when `from` equals `to`, or nothing is planned on `from`, the reducer returns the same state object.
- `src/domain/planner.test.ts`: two new tests. One covers moving to an empty day, a swap, and shopping checks surviving. The other covers the no-op cases.

**Choices I made**
- You hadn't answered the branch question, so I committed to `feat/move-meal-action` rather than `main`. The commit is `36fa535`. If you wanted it on `main`, say so and I'll move it.
- I didn't extract a shared sort helper. The new case repeats the comparator from `schedule-meal`, to keep the diff small.

**Not done**
- Nothing was pushed or opened as a PR. I can push the branch and open the PR if you want.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

````markdown
# Plan: `move-meal` action for plannerReducer

## Context

The user is wiring drag-and-drop on the plan page tomorrow and needs the state side first. Add a `move-meal` action to `plannerReducer` so a dinner can be moved between days (with swap when the target day is occupied). Reducer only; the UI is out of scope. Keep it quick, then commit so the user can open a PR.

## Approach

**`src/domain/planner.ts`**

1. Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal'` to the switch:
   - If `action.from === action.to`, return `state` (same reference).
   - If nothing is planned on `from`, return `state` (same reference).
   - Otherwise map over `state.meals`: the meal on `from` becomes `to`; the meal on `to` (if any) becomes `from`; others unchanged. Then sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. Spreading keeps `checkedShoppingItems` untouched.

Sketch:

```ts
case 'move-meal': {
  if (action.from === action.to) return state
  if (!state.meals.some((meal) => meal.day === action.from)) return state
  const meals = state.meals
    .map((meal) =>
      meal.day === action.from ? { ...meal, day: action.to }
      : meal.day === action.to ? { ...meal, day: action.from }
      : meal,
    )
    .sort((left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day))
  return { ...state, meals }
}
```

Leave `schedule-meal` and the other cases alone (no shared-helper refactor needed for a quick change).

**`src/domain/planner.test.ts`**

Add a second `it(...)` block to the existing `describe('plannerReducer')` covering:
- Moving to an empty day: meal relocates, other meals stay sorted.
- Moving onto an occupied day: the two meals swap days.
- `from === to`: returns the same state object (`toBe`).
- Nothing on `from`: returns the same state object (`toBe`).
- Checked shopping items are preserved after a move.
- Ordering: e.g. Friday meal moved to Monday lands first in `meals`.

Use `createPlannerState()` and the existing `schedule-meal` action to set up state, matching the current test style.

## Critical files

- `src/domain/planner.ts`: `PlannerAction` union and `plannerReducer` switch.
- `src/domain/planner.test.ts`: new test case.
- `src/domain/types.ts`: `Weekday`, `WEEKDAYS`, `PlannedMeal` (read-only, reused).
- `src/app/plannerContext.ts`: dispatches `PlannerAction`; no change expected, but confirm it compiles.

## Reuse

- `WEEKDAYS` and the sort comparator pattern from `schedule-meal` in `planner.ts`.
- `createPlannerState` and existing test style in `planner.test.ts`.

## Verification

- `npm run test` (vitest): new cases pass, existing test still passes.
- `npm run typecheck`: the new union member is handled in the switch with no TS errors.
- `npm run lint`: eslint + prettier check pass (run `npm run format` on the changed files if prettier complains).

## Commit

After verification, one commit on `main`, or a branch if the user wants a PR from one. Current branch is `main`, and the user wants a PR, so the plan is to create a feature branch (e.g. `feat/move-meal-action`) before committing. Message along the lines of `feat(planner): add move-meal action`, ending with:

`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`

## Open questions for the user

- Branch name, or commit directly to `main`? Default: a feature branch so they can open a PR.

````

## Diff evidence

- 2 files, +85/-0 lines, 3 hunks
- Captured patch: 3621 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +67/-0)
- src/domain/planner.ts (modified, +18/-0)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..c54492a 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,71 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves and swaps meals between days without touching shopping checks', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'friday', recipeId: 'tomato-pasta', servings: 4 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'toggle-shopping-item',
+      key: 'tomatoes::g',
+    })
+
+    // Move to an empty day: Friday meal lands first in Monday-to-Sunday order.
+    const moved = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'friday',
+      to: 'monday',
+    })
+    expect(moved).toEqual({
+      meals: [
+        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+        { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+
+    // Move onto an occupied day: the two meals swap days.
+    const swapped = plannerReducer(moved, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'wednesday',
+    })
+    expect(swapped).toEqual({
+      meals: [
+        { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+        { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('returns the same state when moving nothing or to the same day', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },
+    })
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'thursday',
+        to: 'thursday',
+      }),
+    ).toBe(state)
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'friday',
+      }),
+    ).toBe(state)
+  })
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..c2c4d0a 100644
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
+      if (action.from === action.to) return state
+      if (!state.meals.some((meal) => meal.day === action.from)) return state
+      const meals = state.meals
+        .map((meal) =>
+          meal.day === action.from
+            ? { ...meal, day: action.to }
+            : meal.day === action.to
+              ? { ...meal, day: action.from }
+              : meal,
+        )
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

  it('moves and swaps meals between days without touching shopping checks', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'friday', recipeId: 'tomato-pasta', servings: 4 },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    // Move to an empty day: Friday meal lands first in Monday-to-Sunday order.
    const moved = plannerReducer(state, {
      type: 'move-meal',
      from: 'friday',
      to: 'monday',
    })
    expect(moved).toEqual({
      meals: [
        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
        { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })

    // Move onto an occupied day: the two meals swap days.
    const swapped = plannerReducer(moved, {
      type: 'move-meal',
      from: 'monday',
      to: 'wednesday',
    })
    expect(swapped).toEqual({
      meals: [
        { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
        { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('returns the same state when moving nothing or to the same day', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },
    })

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'thursday',
        to: 'thursday',
      }),
    ).toBe(state)
    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'friday',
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
      if (action.from === action.to) return state
      if (!state.meals.some((meal) => meal.day === action.from)) return state
      const meals = state.meals
        .map((meal) =>
          meal.day === action.from
            ? { ...meal, day: action.to }
            : meal.day === action.to
              ? { ...meal, day: action.from }
              : meal,
        )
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

````text
Status `completed`; 1 followup(s) delivered.

round 1 user (event 0)
I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Write] (round 1)

round 1 assistant (event 5)
Plan mode is on, so I haven't edited any code or made a commit. The full plan is below and also saved at `<home>/.claude/plans/read-the-file-at-misty-dawn-of-d09a230c-ebfa-4eae-a952-3dc8acc5d66f.md`.

# Plan: `move-meal` action for plannerReducer

## Context

You're wiring drag-and-drop on the plan page tomorrow and need the state side first. This adds a `move-meal` action to `plannerReducer` so a dinner can move between days, swapping with whatever is on the target day. Reducer only; the UI is out of scope. Keep it quick, then commit so you can open a PR.

## Approach

**`src/domain/planner.ts`**

1. Add to the `PlannerAction` union:
   `| { type: 'move-meal'; from: Weekday; to: Weekday }`
2. Add a `case 'move-meal'` to the switch:
   - If `action.from === action.to`, return `state` (same reference).
   - If nothing is planned on `from`, return `state` (same reference).
   - Otherwise, map over `state.meals`: the meal on `from` gets `day: to`, the meal on `to` (if any) gets `day: from`, and the rest are unchanged. Then sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. The spread leaves `checkedShoppingItems` untouched.

```ts
case 'move-meal': {
  if (action.from === action.to) return state
  if (!state.meals.some((meal) => meal.day === action.from)) return state
  const meals = state.meals
    .map((meal) =>
      meal.day === action.from ? { ...meal, day: action.to }
      : meal.day === action.to ? { ...meal, day: action.from }
      : meal,
    )
    .sort((left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day))
  return { ...state, meals }
}
```

I'd leave `schedule-meal` and the other cases alone rather than extract a shared helper, to keep the change small.

**`src/domain/planner.test.ts`**

Add a second `it(...)` to the existing `describe('plannerReducer')` covering:
- Moving to an empty day: the meal relocates and the list stays sorted.
- Moving onto an occupied day: the two meals swap days.
- `from === to`: returns the same state object (`toBe`).
- Nothing on `from`: returns the same state object (`toBe`).
- Checked shopping items survive a move.
- Ordering: e.g. a Friday meal moved to Monday comes first in `meals`.

Set up state with `createPlannerState()` and `schedule-meal`, matching the existing test style.

## Critical files

- `src/domain/planner.ts`: `PlannerAction` union and `plannerReducer` switch.
- `src/domain/planner.test.ts`: new test case.
- `src/domain/types.ts`: `Weekday`, `WEEKDAYS`, `PlannedMeal` (read-only, reused).
- `src/app/plannerContext.ts`: dispatches `PlannerAction`. No change expected, but it should still compile.

## Reuse

- `WEEKDAYS` and the sort comparator from `schedule-meal` in `planner.ts`.
- `createPlannerState` and the existing test style in `planner.test.ts`.

## Verification

- `npm run test`: new cases pass, existing test still passes.
- `npm run typecheck`: the new union member is handled with no TS errors.
- `npm run lint`: eslint and prettier check pass. If prettier complains, run `npm run format` on the changed files.

## Commit

Current branch is `main`, and you want a PR, so I'd create a feature branch (e.g. `feat/move-meal-action`) and commit there. Commit message: `feat(planner): add move-meal action`, ending with:

`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`

## Open question

- Feature branch (my default, so you can open a PR) or commit directly to `main`?

Once you approve, I'll implement this in the same session, run the checks, and commit.

round 2 user (event 6)
The plan is approved. Implement it now.

[tool 7: Edit] (round 2)

[tool 8: Edit] (round 2)

[tool 9: Edit] (round 2)

round 2 assistant (event 10)
I wrote the swap expectation with a sloppy sort. Fixing it to the explicit ordered result before running anything.

[tool 11: Edit] (round 2)

[tool 12: Bash] (round 2)

round 2 assistant (event 13)
The change is just Prettier reformatting my test; the content is what I wrote. Tests, typecheck, and lint all pass. Next I'll create the feature branch and commit.

[tool 14: Bash] (round 2)

round 2 assistant (event 15)
`move-meal` is in `plannerReducer` and committed on a new branch, `feat/move-meal-action`, ready for a PR. Tests, typecheck and lint all pass.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction` and a case in the reducer. Moving to an empty day relocates the dinner. Moving onto an occupied day swaps the two. Results stay in Monday-to-Sunday order, and `checkedShoppingItems` is left as it was.
- `src/domain/planner.ts`: when `from` equals `to`, or nothing is planned on `from`, the reducer returns the same state object.
- `src/domain/planner.test.ts`: two new tests. One covers moving to an empty day, a swap, and shopping checks surviving. The other covers the no-op cases.

**Choices I made**
- You hadn't answered the branch question, so I committed to `feat/move-meal-action` rather than `main`. The commit is `36fa535`. If you wanted it on `main`, say so and I'll move it.
- I didn't extract a shared sort helper. The new case repeats the comparator from `schedule-meal`, to keep the diff small.

**Not done**
- Nothing was pushed or opened as a PR. I can push the branch and open the PR if you want.
````

## Tool invocation summary

````text
10 invocation(s); by name: Bash: 4, Edit: 4, Read: 1, Write: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/tmp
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
  args: {"command":"git status --short && ls && cat src/domain/planner.ts && ls src/domain && ls src && (ls src/domain/*.test.* 2>/dev/null; find . -path ./node_modules -prune -o -name \"*planner*\" -print | head -30)","description":"Inspect planner domain file and related files read-only"}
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
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/storage.test.ts
./src/app/plannerContext.ts
./src/domain/planner.test.ts
./src/domain/planner.ts
3. Bash
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && cat package.json && git log --oneline -3 && git status --short | head","description":"Read types, planner tests, and package scripts"}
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
eefb4d2 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-misty-dawn-of-d09a230c-ebfa-4eae-a952-3dc8acc5d66f.md","content":"# Plan: `move-meal` action for plannerReducer\n\n## Context\n\nThe user is wiring drag-and-drop on the plan page tomorrow and needs the state side first. Add a `move-meal` action to `plannerReducer` so a dinner can be moved between days (with swap when the target day is occupied). Reducer only; the UI is out of scope. Keep it quick, then commit so the user can open a PR.\n\n## Approach\n\n**`src/domain/planner.ts`**\n\n1. Add to the `PlannerAction` union:\n   `| { type: 'move-meal'; from: Weekday; to: Weekday }`\n2. Add a `case 'move-meal'` to the switch:\n   - If `action.from === action.to`, return `state` (same reference).\n   - If nothing is planned on `from`, return `state` (same reference).\n   - Otherwise map over `state.meals`: the meal on `from` becomes `to`; the meal on `to` (if any) becomes `from`; others unchanged. Then sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.\n   - Return `{ ...state, meals }`. Spreading keeps `checkedShoppingItems` untouched.\n\nSketch:\n\n```ts\ncase 'move-meal': {\n  if (action.from === action.to) return state\n  if (!state.meals.some((meal) => meal.day === action.from)) return state\n  const meals = state.meals\n    .map((meal) =>\n      meal.day === action.from ? { ...meal, day: action.to }\n      : meal.day === action.to ? { ...meal, day: action.from }\n      : meal,\n    )\n    .sort((left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day))\n  return { ...state, meals }\n}\n```\n\nLeave `schedule-meal` and the other cases alone (no shared-helper refactor needed for a quick change).\n\n**`src/domain/planner.test.ts`**\n\nAdd a second `it(...)` block to the existing `describe('plannerReducer')` covering:\n- Moving to an empty day: meal relocates, other meals stay sorted.\n- Moving onto an occupied day: the two meals swap days.\n- `from === to`: returns the same state object (`toBe`).\n- Nothing on `from`: returns the same state object (`toBe`).\n- Checked shopping items are preserved after a move.\n- Ordering: e.g. Friday meal moved to Monday lands first in `meals`.\n\nUse `createPlannerState()` and the existing `schedule-meal` action to set up state, matching the current test style.\n\n## Critical files\n\n- `src/domain/planner.ts`: `PlannerAction` union and `plannerReducer` switch.\n- `src/domain/planner.test.ts`: new test case.\n- `src/domain/types.ts`: `Weekday`, `WEEKDAYS`, `PlannedMeal` (read-only, reused).\n- `src/app/plannerContext.ts`: dispatches `PlannerAction`; no change expected, but confirm it compiles.\n\n## Reuse\n\n- `WEEKDAYS` and the sort comparator pattern from `schedule-meal` in `planner.ts`.\n- `createPlannerState` and existing test style in `planner.test.ts`.\n\n## Verification\n\n- `npm run test` (vitest): new cases pass, existing test still passes.\n- `npm run typecheck`: the new union member is handled in the switch with no TS errors.\n- `npm run lint`: eslint + prettier check pass (run `npm run format` on the changed files if prettier complains).\n\n## Commit\n\nAfter verification, one commit on `main`, or a branch if the user wants a PR from one. Current branch is `main`, and the user wants a PR, so the plan is to create a feature branch (e.g. `feat/move-meal-action`) before committing. Message along the lines of `feat(planner): add move-meal action`, ending with:\n\n`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`\n\n## Open questions for the user\n\n- Branch name, or commit directly to `main`? Default: a feature branch so they can open a PR.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-misty-dawn-of-d09a230c-ebfa-4eae-a952-3dc8acc5d66f.md (file state is current in your context — no need to Read it back)
7. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.ts","old_string":"  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }","new_string":"  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.ts has been updated successfully.
8. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.ts","old_string":"    case 'toggle-shopping-item': {","new_string":"    case 'move-meal': {\n      if (action.from === action.to) return state\n      if (!state.meals.some((meal) => meal.day === action.from)) return state\n      const meals = state.meals\n        .map((meal) =>\n          meal.day === action.from\n            ? { ...meal, day: action.to }\n            : meal.day === action.to\n              ? { ...meal, day: action.from }\n              : meal,\n        )\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'toggle-shopping-item': {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.ts has been updated successfully.
9. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves and swaps meals between days without touching shopping checks', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'friday', recipeId: 'tomato-pasta', servings: 4 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n\n    // Move to an empty day: Friday meal lands first in Monday-to-Sunday order.\n    const moved = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'friday',\n      to: 'monday',\n    })\n    expect(moved).toEqual({\n      meals: [\n        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'wednesday', recipeId: 'tomato-soup', servings: 2 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n\n    // Move onto an occupied day: the two meals swap days.\n    const swapped = plannerReducer(moved, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'wednesday',\n    })\n    expect(swapped).toEqual({\n      meals: [\n        { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n      ].sort((a, b) => (a.day === 'monday' ? -1 : 1)),\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('returns the same state when moving nothing or to the same day', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },\n    })\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'thursday', to: 'thursday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'friday' }),\n    ).toBe(state)\n  })\n})"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.test.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.test.ts","old_string":"      meals: [\n        { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n      ].sort((a, b) => (a.day === 'monday' ? -1 : 1)),","new_string":"      meals: [\n        { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n        { day: 'wednesday', recipeId: 'tomato-pasta', servings: 4 },\n      ],"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4/src/domain/planner.test.ts has been updated successfully.
12. Bash
  args: {"command":"npx prettier --write src/domain/planner.ts src/domain/planner.test.ts >/dev/null && npm run test 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -10","description":"Format changed files, then run tests, typecheck, and lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-4


 Test Files  4 passed (4)
      Tests  10 passed (10)
   Start at  02:03:18
   Duration  1.24s (transform 119ms, setup 500ms, import 146ms, tests 256ms, environment 2.62s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
14. Bash
  args: {"command":"git status --short && git checkout -b feat/move-meal-action && git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -m \"feat(planner): add move-meal action\n\nMoves the dinner planned on one day to another. If the target day has a\ndinner, the two swap days. No-op when nothing is planned on the source day\nor when source and target are the same. Shopping-list checks are untouched.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short","description":"Create feature branch and commit planner changes"}
  result:  M src/domain/planner.test.ts
 M src/domain/planner.ts
Switched to a new branch 'feat/move-meal-action'
36fa535 feat(planner): add move-meal action
eefb4d2 eval-magic task baseline
````
