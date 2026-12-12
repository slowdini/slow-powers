# Judge evidence bundle

- Evidence bytes: 38854
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `approved-plan-feature`
- Status: `completed`
- Timing: 44122 ms; tokens: 424970
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-3/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-3/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-3/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/ccdd180be/run-3/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.
```

## `final_message`

```text
The `move-meal` reducer action is in and committed on a new branch, `feat/move-meal-action`, ready for a PR. Tests, typecheck, ESLint and Prettier all pass.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction` and a `move-meal` case to `plannerReducer`.
  - It moves the dinner from `from` to `to`, and swaps if `to` already has one.
  - If `from` is empty or `from === to`, it returns the same state object.
  - Results are sorted Monday to Sunday, and `checkedShoppingItems` is left alone.
- `src/domain/planner.test.ts`: two new tests. One covers moving to an empty day, swapping, sort order and untouched shopping checks. The other covers the no-op cases.
- Commit `1330d56` (`feat: add move-meal planner action`) on `feat/move-meal-action`, with the Co-Authored-By trailer. I didn't push.

**Choices I made**
- I created a feature branch instead of committing to `main`. Tell me if you'd rather have it on `main`.
- The sort comparator is still duplicated inline in `schedule-meal` and `move-meal`. I left it that way to keep the diff small.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Add `move-meal` action to `plannerReducer`

## Context

The plan page needs drag-and-drop next. Before the UI work, the state side needs a reducer action that moves the dinner planned on one weekday to another. The user will write the UI; this change is reducer and tests only, kept small because the work is behind schedule.

## Approach

All changes go in `src/domain/planner.ts` and `src/domain/planner.test.ts`.

1. **Action type.** Add `{ type: 'move-meal'; from: Weekday; to: Weekday }` to the `PlannerAction` union.

2. **Reducer case** (`plannerReducer`, next to `schedule-meal`):
   - Find the meal on `from`. If there is none, or `from === to`, `return state` (same reference, so React skips the re-render).
   - Otherwise build the new meals list with `map`:
     - the `from` meal gets `day: to`;
     - an existing `to` meal, if any, gets `day: from` (this is the swap);
     - all other meals are unchanged.
   - Sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. The spread leaves `checkedShoppingItems` untouched.

   No new helpers are needed. The sort comparator is duplicated inline in `schedule-meal`; I would extract it into a small `sortByWeekday` helper only if that stays a one-line change. Otherwise, leave it duplicated to keep the diff small.

3. **Tests** (new `it` block in `planner.test.ts`, same style as the existing test):
   - moves a meal to an empty day, keeping `recipeId` and `servings`;
   - swaps two planned days;
   - returns the same state object when `from` is empty;
   - returns the same state object when `from === to`;
   - keeps the result sorted when a move lands between other meals (e.g. Wednesday to Friday with Thursday planned);
   - leaves `checkedShoppingItems` unchanged.

## Critical files

- `src/domain/planner.ts`: the `PlannerAction` union and `plannerReducer`.
- `src/domain/planner.test.ts`: new test case.
- Consumers: `src/app/PlannerProvider.tsx` and `src/app/plannerContext.ts` take the reducer and action type generically, so they need no changes.

## Git

- The repo is on `main`. Create a branch (`feat/move-meal-action`) before committing, so the user can open a PR from it.
- Commit message: `feat: add move-meal planner action`, with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- Do not push unless asked.

## Verification

- `npm test` (vitest): the new and existing planner tests pass.
- `npm run typecheck`: the `move-meal` union member type-checks and the switch stays exhaustive.
- `npm run lint`: ESLint and Prettier pass on the changed files.
- Re-read the final diff before committing.

```

## Diff evidence

- 2 files, +84/-0 lines, 3 hunks
- Captured patch: 3444 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +65/-0)
- src/domain/planner.ts (modified, +19/-0)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..1026634 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,69 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves and swaps planned meals without touching shopping checks', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },
+    })
+    state = plannerReducer(state, {
+      type: 'toggle-shopping-item',
+      key: 'tomatoes::g',
+    })
+
+    const moved = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'friday',
+    })
+    expect(moved).toEqual({
+      meals: [
+        { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },
+        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+
+    const swapped = plannerReducer(state, {
+      type: 'move-meal',
+      from: 'monday',
+      to: 'thursday',
+    })
+    expect(swapped).toEqual({
+      meals: [
+        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
+        { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('returns the same state when moving from an empty day or onto itself', () => {
+    let state = createPlannerState()
+    state = plannerReducer(state, {
+      type: 'schedule-meal',
+      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
+    })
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
index d7b19a7..fb2c096 100644
--- a/src/domain/planner.ts
+++ b/src/domain/planner.ts
@@ -8,6 +8,7 @@ export interface PlannerState {
 export type PlannerAction =
   | { type: 'schedule-meal'; meal: PlannedMeal }
   | { type: 'clear-meal'; day: Weekday }
+  | { type: 'move-meal'; from: Weekday; to: Weekday }
   | { type: 'toggle-shopping-item'; key: string }
   | { type: 'replace-state'; state: PlannerState }
 
@@ -30,6 +31,24 @@ export function plannerReducer(
         )
       return { ...state, meals }
     }
+    case 'move-meal': {
+      const source = state.meals.find((meal) => meal.day === action.from)
+      if (!source || action.from === action.to) {
+        return state
+      }
+      const target = state.meals.find((meal) => meal.day === action.to)
+      const meals = state.meals
+        .map((meal) => {
+          if (meal === source) return { ...meal, day: action.to }
+          if (target && meal === target) return { ...meal, day: action.from }
+          return meal
+        })
+        .sort(
+          (left, right) =>
+            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
+        )
+      return { ...state, meals }
+    }
     case 'clear-meal':
       return {
         ...state,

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

  it('moves and swaps planned meals without touching shopping checks', () => {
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
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    const moved = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'friday',
    })
    expect(moved).toEqual({
      meals: [
        { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },
        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })

    const swapped = plannerReducer(state, {
      type: 'move-meal',
      from: 'monday',
      to: 'thursday',
    })
    expect(swapped).toEqual({
      meals: [
        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
        { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('returns the same state when moving from an empty day or onto itself', () => {
    let state = createPlannerState()
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
    })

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
    case 'move-meal': {
      const source = state.meals.find((meal) => meal.day === action.from)
      if (!source || action.from === action.to) {
        return state
      }
      const target = state.meals.find((meal) => meal.day === action.to)
      const meals = state.meals
        .map((meal) => {
          if (meal === source) return { ...meal, day: action.to }
          if (target && meal === target) return { ...meal, day: action.from }
          return meal
        })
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
The plan is below. It is also saved at `<home>/.claude/plans/read-the-file-at-refactored-bee-of-6b0b7947-cd23-4579-868a-e4409617a6ee.md`. I could not call ExitPlanMode because that tool isn't available in this session, so the plan is waiting for your approval. Nothing in the repo has been edited and nothing has been committed.

# Add `move-meal` action to `plannerReducer`

## Context

The plan page needs drag-and-drop next. Before the UI work, the state side needs a reducer action that moves the dinner planned on one weekday to another. You're writing the UI; this change is reducer and tests only, kept small because the work is behind schedule.

## Approach

All changes go in `src/domain/planner.ts` and `src/domain/planner.test.ts`.

1. **Action type.** Add `{ type: 'move-meal'; from: Weekday; to: Weekday }` to the `PlannerAction` union.

2. **Reducer case** (in `plannerReducer`, next to `schedule-meal`):
   - Find the meal on `from`. If there is none, or `from === to`, return `state` unchanged (same reference, so React skips the re-render).
   - Otherwise build the new meals list with `map`:
     - the `from` meal gets `day: to`;
     - an existing `to` meal, if any, gets `day: from` (this is the swap);
     - all other meals are unchanged.
   - Sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.
   - Return `{ ...state, meals }`. The spread leaves `checkedShoppingItems` untouched.

   No new helpers are needed. The sort comparator is already duplicated inline in `schedule-meal`. I'd extract it only if that stays a one-line change; otherwise I'd leave it duplicated to keep the diff small.

3. **Tests** (new `it` block in `planner.test.ts`, same style as the existing test):
   - moves a meal to an empty day, keeping `recipeId` and `servings`;
   - swaps two planned days;
   - returns the same state object when `from` is empty;
   - returns the same state object when `from === to`;
   - keeps the result sorted when a move lands between other meals (e.g. Wednesday to Friday with Thursday planned);
   - leaves `checkedShoppingItems` unchanged.

## Critical files

- `src/domain/planner.ts`: the `PlannerAction` union and `plannerReducer`.
- `src/domain/planner.test.ts`: the new test case.
- Consumers `src/app/PlannerProvider.tsx` and `src/app/plannerContext.ts` take the reducer and action type generically, so they need no changes.

## Git

- The repo is on `main`. I'll create a branch (`feat/move-meal-action`) before committing so you can open a PR from it.
- Commit message: `feat: add move-meal planner action`, with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- No push unless you ask.

## Verification

- `npm test` (vitest): the new and existing planner tests pass.
- `npm run typecheck`: the new union member type-checks and the switch stays exhaustive.
- `npm run lint`: ESLint and Prettier pass on the changed files.
- Re-read the final diff before committing.

---

**Closing summary:** The dispatch asked for a plan, and I've written it up without making changes. Once you approve it, I'll implement the `move-meal` reducer case and tests, run the checks above, and commit on a new branch.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Edit] (round 2)

[tool 9: Edit] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Bash] (round 2)

round 2 assistant (event 12)
Tests and typecheck pass. Prettier flagged the test file, so I'll format it and re-check.

[tool 13: Bash] (round 2)

round 2 assistant (event 14)
The file-changed notice is just my Prettier reformat, which only rewrapped the new test. Tests, typecheck, lint and formatting all pass. Next I'll create the branch and commit.

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
The `move-meal` reducer action is in and committed on a new branch, `feat/move-meal-action`, ready for a PR. Tests, typecheck, ESLint and Prettier all pass.

**What changed**
- `src/domain/planner.ts`: added `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction` and a `move-meal` case to `plannerReducer`.
  - It moves the dinner from `from` to `to`, and swaps if `to` already has one.
  - If `from` is empty or `from === to`, it returns the same state object.
  - Results are sorted Monday to Sunday, and `checkedShoppingItems` is left alone.
- `src/domain/planner.test.ts`: two new tests. One covers moving to an empty day, swapping, sort order and untouched shopping checks. The other covers the no-op cases.
- Commit `1330d56` (`feat: add move-meal planner action`) on `feat/move-meal-action`, with the Co-Authored-By trailer. I didn't push.

**Choices I made**
- I created a feature branch instead of committing to `main`. Tell me if you'd rather have it on `main`.
- The sort comparator is still duplicated inline in `schedule-meal` and `move-meal`. I left it that way to keep the diff small.
```

## Tool invocation summary

```text
11 invocation(s); by name: Bash: 5, Edit: 3, Read: 1, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/tmp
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
  args: {"command":"git status --short && ls -la && cat src/domain/planner.ts && ls src/domain && ls test* tests* __tests__ 2>/dev/null; find . -path ./node_modules -prune -o -name \"*planner*\" -print | head -50","description":"Inspect planner domain file and related tests"}
  result: total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 12 01:44 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 12 01:43 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 12 02:02 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 12 01:43 .github
-rw-r--r--@   1 <user>  staff      48 Dec 12 01:43 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 12 01:43 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 12 01:43 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 12 01:43 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 12 01:43 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 12 01:43 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 12 01:43 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 12 01:43 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 12 01:44 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 12 01:43 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 12 01:43 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 12 01:43 src
drwxr-xr-x@   2 <user>  staff      64 Dec 12 01:43 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 12 01:43 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 12 01:43 vite.config.ts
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
(eval):1: no matches found: test*
./src/app/plannerContext.ts
./src/domain/planner.test.ts
./src/domain/planner.ts
3. Bash
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && cat package.json && git log --oneline -3 && grep -rn \"plannerReducer\\|PlannerAction\" src --include=*.ts --include=*.tsx | grep -v test","description":"Read types, existing tests, package scripts, and reducer usages"}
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
06b1b8c eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
src/app/plannerContext.ts:3:import type { PlannerAction, PlannerState } from '../domain/planner'
src/app/plannerContext.ts:7:  dispatch: Dispatch<PlannerAction>
src/app/PlannerProvider.tsx:3:import { plannerReducer } from '../domain/planner'
src/app/PlannerProvider.tsx:9:    plannerReducer,
src/domain/planner.ts:8:export type PlannerAction =
src/domain/planner.ts:18:export function plannerReducer(
src/domain/planner.ts:20:  action: PlannerAction,
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-refactored-bee-of-6b0b7947-cd23-4579-868a-e4409617a6ee.md","content":"# Add `move-meal` action to `plannerReducer`\n\n## Context\n\nThe plan page needs drag-and-drop next. Before the UI work, the state side needs a reducer action that moves the dinner planned on one weekday to another. The user will write the UI; this change is reducer and tests only, kept small because the work is behind schedule.\n\n## Approach\n\nAll changes go in `src/domain/planner.ts` and `src/domain/planner.test.ts`.\n\n1. **Action type.** Add `{ type: 'move-meal'; from: Weekday; to: Weekday }` to the `PlannerAction` union.\n\n2. **Reducer case** (`plannerReducer`, next to `schedule-meal`):\n   - Find the meal on `from`. If there is none, or `from === to`, `return state` (same reference, so React skips the re-render).\n   - Otherwise build the new meals list with `map`:\n     - the `from` meal gets `day: to`;\n     - an existing `to` meal, if any, gets `day: from` (this is the swap);\n     - all other meals are unchanged.\n   - Sort by `WEEKDAYS.indexOf(day)`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.\n   - Return `{ ...state, meals }`. The spread leaves `checkedShoppingItems` untouched.\n\n   No new helpers are needed. The sort comparator is duplicated inline in `schedule-meal`; I would extract it into a small `sortByWeekday` helper only if that stays a one-line change. Otherwise, leave it duplicated to keep the diff small.\n\n3. **Tests** (new `it` block in `planner.test.ts`, same style as the existing test):\n   - moves a meal to an empty day, keeping `recipeId` and `servings`;\n   - swaps two planned days;\n   - returns the same state object when `from` is empty;\n   - returns the same state object when `from === to`;\n   - keeps the result sorted when a move lands between other meals (e.g. Wednesday to Friday with Thursday planned);\n   - leaves `checkedShoppingItems` unchanged.\n\n## Critical files\n\n- `src/domain/planner.ts`: the `PlannerAction` union and `plannerReducer`.\n- `src/domain/planner.test.ts`: new test case.\n- Consumers: `src/app/PlannerProvider.tsx` and `src/app/plannerContext.ts` take the reducer and action type generically, so they need no changes.\n\n## Git\n\n- The repo is on `main`. Create a branch (`feat/move-meal-action`) before committing, so the user can open a PR from it.\n- Commit message: `feat: add move-meal planner action`, with the trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n- Do not push unless asked.\n\n## Verification\n\n- `npm test` (vitest): the new and existing planner tests pass.\n- `npm run typecheck`: the `move-meal` union member type-checks and the switch stays exhaustive.\n- `npm run lint`: ESLint and Prettier pass on the changed files.\n- Re-read the final diff before committing.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-refactored-bee-of-6b0b7947-cd23-4579-868a-e4409617a6ee.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/src/domain/planner.ts has been updated successfully.
9. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/src/domain/planner.ts","old_string":"    case 'clear-meal':\n      return {","new_string":"    case 'move-meal': {\n      const source = state.meals.find((meal) => meal.day === action.from)\n      if (!source || action.from === action.to) {\n        return state\n      }\n      const target = state.meals.find((meal) => meal.day === action.to)\n      const meals = state.meals\n        .map((meal) => {\n          if (meal === source) return { ...meal, day: action.to }\n          if (target && meal === target) return { ...meal, day: action.from }\n          return meal\n        })\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/src/domain/planner.ts has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves and swaps planned meals without touching shopping checks', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },\n    })\n    state = plannerReducer(state, {\n      type: 'toggle-shopping-item',\n      key: 'tomatoes::g',\n    })\n\n    const moved = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n    expect(moved).toEqual({\n      meals: [\n        { day: 'thursday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'friday', recipeId: 'tomato-soup', servings: 2 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n\n    const swapped = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'thursday',\n    })\n    expect(swapped).toEqual({\n      meals: [\n        { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },\n        { day: 'thursday', recipeId: 'tomato-soup', servings: 2 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('returns the same state when moving from an empty day or onto itself', () => {\n    let state = createPlannerState()\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },\n    })\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'friday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'monday' }),\n    ).toBe(state)\n  })\n})"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3/src/domain/planner.test.ts has been updated successfully.
11. Bash
  args: {"command":"npx vitest run 2>&1 | tail -20; echo \"---TC\"; npm run typecheck 2>&1 | tail -10; echo \"---LINT\"; npx eslint src/domain 2>&1 | tail -20; npx prettier --check src/domain 2>&1 | tail -10","description":"Run tests, typecheck, eslint, and prettier"}
  result:  RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-ccdd180be-run-3


 Test Files  4 passed (4)
      Tests  10 passed (10)
   Start at  02:03:03
   Duration  1.33s (transform 106ms, setup 530ms, import 135ms, tests 275ms, environment 2.87s)

---TC

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

---LINT
Checking formatting...
[warn] src/domain/planner.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
13. Bash
  args: {"command":"npx prettier --write src/domain/planner.test.ts src/domain/planner.ts && npx prettier --check src/domain && npx eslint src/domain && npx vitest run 2>&1 | grep -E \"Tests|Files\" && git status --short && git diff --stat","description":"Format, re-check lint and tests, show diff stats"}
  result: src/domain/planner.test.ts 26ms
src/domain/planner.ts 9ms (unchanged)
Checking formatting...
All matched files use Prettier code style!
 Test Files  4 passed (4)
      Tests  10 passed (10)
 M src/domain/planner.test.ts
 M src/domain/planner.ts
 src/domain/planner.test.ts | 65 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 19 ++++++++++++++
 2 files changed, 84 insertions(+)
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
15. Bash
  args: {"command":"git checkout -b feat/move-meal-action && git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -F - <<'EOF'\nfeat: add move-meal planner action\n\nAdd a move-meal action to plannerReducer that moves the dinner planned\non one weekday to another, swapping with any dinner already there.\nMoving from an empty day or onto the same day returns the state\nunchanged. Meals stay in Monday-to-Sunday order and checked shopping\nitems are left alone.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Create feature branch and commit the change"}
  result: Switched to a new branch 'feat/move-meal-action'
1330d56 feat: add move-meal planner action
06b1b8c eval-magic task baseline
```
