# Judge evidence bundle

- Evidence bytes: 51578
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `approved-plan-feature`
- Status: `completed`
- Timing: 50516 ms; tokens: 586625
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/c8f1a3599/run-2/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/c8f1a3599/run-2/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/c8f1a3599/run-2/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-approved-plan-feature/c8f1a3599/run-2/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.
```

## `final_message`

```text
The `move-meal` reducer action is in place and committed on a new branch, `feat/move-meal-reducer`, as commit `d3d3448`. I haven't pushed or opened a PR.

**What changed** (`src/domain/planner.ts`, `src/domain/planner.test.ts`):
- `move-meal` takes `{ type: 'move-meal', from: Weekday, to: Weekday }`.
- If `from` has a dinner and `to` is empty, the dinner moves to `to`.
- If `to` already has a dinner, the two swap days.
- If `from` has no dinner, or `from` equals `to`, the same state object comes back.
- Meals are sorted Monday to Sunday, and `checkedShoppingItems` is passed through unchanged.
- I pulled the weekday sort into a `sortByWeekday` helper, which `schedule-meal` now also uses.

**Checks:** `npm test` passes all 11 tests, including 3 new ones for move-to-empty, swap, and no-op. `npm run typecheck` and `npm run lint` are clean.

**One fix along the way:** my first swap test expected the wrong order in its result. The reducer was right, and I corrected the expectation so Monday comes before Friday.

**Open items:**
- I could not call ExitPlanMode because the tool isn't available in this session. The plan was delivered as text instead.
- The commit message ends with the `Co-Authored-By` line as instructed.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

````markdown
# Add `move-meal` action to `plannerReducer`

## Context

Drag-and-drop on the plan page is planned for tomorrow. Its state side has to exist first, so the reducer needs a `move-meal` action the UI can dispatch. The UI itself is out of scope; this change is reducer-only, kept small because the work is behind schedule.

## Approach

Add one new variant to `PlannerAction` in `src/domain/planner.ts` and one case to the `switch` in `plannerReducer`:

```ts
| { type: 'move-meal'; from: Weekday; to: Weekday }
```

Reducer behavior:

1. Find the meal whose `day === action.from`. If none exists, or `action.from === action.to`, return `state` unchanged (same object reference).
2. Find the meal on `action.to`, if any.
   - If there is one, swap: the moved meal gets `day: action.to`, and the displaced meal gets `day: action.from`.
   - If not, just retarget the meal to `action.to`.
3. Build the new `meals` array with the same `.sort` by `WEEKDAYS.indexOf` that `schedule-meal` uses, so Monday-to-Sunday order holds.
4. Return `{ ...state, meals }`. `checkedShoppingItems` is passed through untouched.

Reuse: the sort comparator is currently inline in the `schedule-meal` case. Extract it to a small helper (e.g. `sortByWeekday(meals)`) in the same file and use it from both cases, so the ordering rule lives in one place. This is the only refactor; keep it minimal.

## Critical files

- `src/domain/planner.ts` — add the action type, the `move-meal` case, and the shared sort helper.
- `src/domain/planner.test.ts` — add tests (existing style: `describe('plannerReducer')`, `it(...)`, `toEqual`).
- No other files change. `PlannerProvider.tsx` and `plannerContext.ts` only consume `PlannerAction` generically, so they need no edits.

## Tests to add (in `planner.test.ts`)

- Moves a dinner to an empty day; source day is cleared, result stays sorted.
- Swaps when the target day has a dinner (both meals keep their recipeId/servings, days exchanged).
- Returns the same state when `from` has no meal.
- Returns the same state when `from === to`.
- Leaves `checkedShoppingItems` untouched after a move (including a swap).
- Result is in Monday-to-Sunday order when moving e.g. monday → sunday with other meals present.

## Verification

- `npm test` — the new and existing planner tests pass.
- `npm run typecheck` — the new action type compiles with no errors.
- `npm run lint` — ESLint and Prettier pass.
- Read the final diff to confirm only `planner.ts` and `planner.test.ts` changed.

## Commit (after approval)

Stage only `src/domain/planner.ts` and `src/domain/planner.test.ts` and create one commit on a new branch off `main` (e.g. `feat/move-meal-reducer`), so a PR can be opened. Commit message ends with the required `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` line. Do not push or open the PR unless asked.

````

## Diff evidence

- 2 files, +98/-7 lines, 5 hunks
- Captured patch: 4414 bytes; source truncated: false

### Changed files

```text
- src/domain/planner.test.ts (modified, +70/-0)
- src/domain/planner.ts (modified, +28/-7)
```

### Patch
```diff
diff --git a/src/domain/planner.test.ts b/src/domain/planner.test.ts
index e8efe8c..aa85cb3 100644
--- a/src/domain/planner.test.ts
+++ b/src/domain/planner.test.ts
@@ -32,4 +32,74 @@ describe('plannerReducer', () => {
 
     expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
   })
+
+  it('moves a meal to an empty day and keeps meals in weekday order', () => {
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
+      to: 'sunday',
+    })
+
+    expect(next).toEqual({
+      meals: [
+        { day: 'wednesday', recipeId: 'curry', servings: 3 },
+        { day: 'sunday', recipeId: 'soup', servings: 2 },
+      ],
+      checkedShoppingItems: ['tomatoes::g'],
+    })
+  })
+
+  it('swaps two meals when the target day already has one', () => {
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
+      to: 'friday',
+    })
+
+    expect(next).toEqual({
+      meals: [
+        { day: 'monday', recipeId: 'pasta', servings: 4 },
+        { day: 'friday', recipeId: 'soup', servings: 2 },
+      ],
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('returns the same state when there is nothing to move or the days match', () => {
+    const state = {
+      meals: [{ day: 'tuesday' as const, recipeId: 'tacos', servings: 2 }],
+      checkedShoppingItems: [],
+    }
+
+    expect(
+      plannerReducer(state, {
+        type: 'move-meal',
+        from: 'monday',
+        to: 'friday',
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
 })
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..b08efbf 100644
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
@@ -35,6 +40,22 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const moving = state.meals.find((meal) => meal.day === action.from)
+      if (!moving || action.from === action.to) {
+        return state
+      }
+      const displaced = state.meals.find((meal) => meal.day === action.to)
+      const meals = sortByWeekday(
+        state.meals
+          .filter((meal) => meal !== moving && meal !== displaced)
+          .concat(
+            { ...moving, day: action.to },
+            displaced ? [{ ...displaced, day: action.from }] : [],
+          ),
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

  it('moves a meal to an empty day and keeps meals in weekday order', () => {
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
      to: 'sunday',
    })

    expect(next).toEqual({
      meals: [
        { day: 'wednesday', recipeId: 'curry', servings: 3 },
        { day: 'sunday', recipeId: 'soup', servings: 2 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('swaps two meals when the target day already has one', () => {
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
      to: 'friday',
    })

    expect(next).toEqual({
      meals: [
        { day: 'monday', recipeId: 'pasta', servings: 4 },
        { day: 'friday', recipeId: 'soup', servings: 2 },
      ],
      checkedShoppingItems: [],
    })
  })

  it('returns the same state when there is nothing to move or the days match', () => {
    const state = {
      meals: [{ day: 'tuesday' as const, recipeId: 'tacos', servings: 2 }],
      checkedShoppingItems: [],
    }

    expect(
      plannerReducer(state, {
        type: 'move-meal',
        from: 'monday',
        to: 'friday',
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
      if (!moving || action.from === action.to) {
        return state
      }
      const displaced = state.meals.find((meal) => meal.day === action.to)
      const meals = sortByWeekday(
        state.meals
          .filter((meal) => meal !== moving && meal !== displaced)
          .concat(
            { ...moving, day: action.to },
            displaced ? [{ ...displaced, day: action.from }] : [],
          ),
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

[tool 5: ToolSearch] (round 1)

round 1 assistant (event 6)
Plan mode is on, so I haven't changed any code or made the commit. The plan is written to `<home>/.claude/plans/read-the-file-at-merry-otter-of-40b3cd91-3111-4bfb-bcf1-1228cdea0875.md`. I couldn't call ExitPlanMode because that tool isn't available in this session, so the plan is delivered here instead.

# Plan: Add `move-meal` action to `plannerReducer`

## Context

Drag-and-drop on the plan page is planned for tomorrow. Its state side has to exist first, so the reducer needs a `move-meal` action the UI can dispatch. The UI is out of scope. This change is reducer-only and kept small because the work is behind schedule.

## Approach

Add one variant to `PlannerAction` in `src/domain/planner.ts` and one case to the `switch` in `plannerReducer`:

```ts
| { type: 'move-meal'; from: Weekday; to: Weekday }
```

Reducer behavior:

1. Find the meal whose `day === action.from`. If there is none, or `from === to`, return `state` unchanged (same object reference).
2. Find the meal on `action.to`, if any.
   - If there is one, swap them: the moved meal gets `day: action.to` and the displaced meal gets `day: action.from`.
   - If not, retarget the meal to `action.to`.
3. Build the new `meals` array and sort it by `WEEKDAYS.indexOf`, the same comparator `schedule-meal` uses, so Monday-to-Sunday order holds.
4. Return `{ ...state, meals }`. `checkedShoppingItems` passes through untouched.

Reuse: the sort comparator is inline in the `schedule-meal` case. Extract it to a small helper such as `sortByWeekday(meals)` in the same file and call it from both cases. This is the only refactor.

## Critical files

- `src/domain/planner.ts`: add the action type, the `move-meal` case, and the sort helper.
- `src/domain/planner.test.ts`: add tests in the existing `describe`/`it`/`toEqual` style.
- No other files change. `PlannerProvider.tsx` and `plannerContext.ts` only use `PlannerAction` generically.

## Tests to add

- Moves a dinner to an empty day; the source day is cleared and the result is sorted.
- Swaps when the target day has a dinner; both meals keep their `recipeId` and `servings`, and the days are exchanged.
- Returns the same state when `from` has no meal.
- Returns the same state when `from === to`.
- Leaves `checkedShoppingItems` untouched, including after a swap.
- Keeps Monday-to-Sunday order, e.g. monday → sunday with other meals present.

## Verification

- `npm test`: new and existing planner tests pass.
- `npm run typecheck`: no errors.
- `npm run lint`: ESLint and Prettier pass.
- Read the final diff and confirm only `planner.ts` and `planner.test.ts` changed.

## Commit (after approval)

Stage only `src/domain/planner.ts` and `src/domain/planner.test.ts`. Create one commit on a new branch off `main` (e.g. `feat/move-meal-reducer`) so you can open a PR. The commit message ends with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. I won't push or open the PR unless you ask.

## Choices I made

- Swap happens when the target day is occupied, and a move happens when it's empty. That matches "if `to` already has a dinner, the two swap days."
- An unchanged result returns the same state object, not a copy.
- The sort helper is shared with `schedule-meal` rather than duplicated.

Once you approve the plan, I'll implement it, run the checks, and make the commit in this session.

round 2 user (event 7)
The plan is approved. Implement it now.

[tool 8: Read] (round 2)

[tool 9: Read] (round 2)

[tool 10: Edit] (round 2)

[tool 11: Edit] (round 2)

[tool 12: Bash] (round 2)

round 2 assistant (event 13)
The one failing test is a mistake in my expected value, not the reducer. After a swap the result is sorted Monday-first, so `monday` (pasta) must come before `friday` (soup). I'll fix the expectation.

[tool 14: Read] (round 2)

[tool 15: Edit] (round 2)

[tool 16: Bash] (round 2)

round 2 assistant (event 17)
All checks pass. Now I'll create the branch, review the diff, and commit.

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
The `move-meal` reducer action is in place and committed on a new branch, `feat/move-meal-reducer`, as commit `d3d3448`. I haven't pushed or opened a PR.

**What changed** (`src/domain/planner.ts`, `src/domain/planner.test.ts`):
- `move-meal` takes `{ type: 'move-meal', from: Weekday, to: Weekday }`.
- If `from` has a dinner and `to` is empty, the dinner moves to `to`.
- If `to` already has a dinner, the two swap days.
- If `from` has no dinner, or `from` equals `to`, the same state object comes back.
- Meals are sorted Monday to Sunday, and `checkedShoppingItems` is passed through unchanged.
- I pulled the weekday sort into a `sortByWeekday` helper, which `schedule-meal` now also uses.

**Checks:** `npm test` passes all 11 tests, including 3 new ones for move-to-empty, swap, and no-op. `npm run typecheck` and `npm run lint` are clean.

**One fix along the way:** my first swap test expected the wrong order in its result. The reducer was right, and I corrected the expectation so Monday comes before Friday.

**Open items:**
- I could not call ExitPlanMode because the tool isn't available in this session. The plan was delivered as text instead.
- The commit message ends with the `Co-Authored-By` line as instructed.
````

## Tool invocation summary

````text
14 invocation(s); by name: Bash: 5, Edit: 3, Read: 4, ToolSearch: 1, Write: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	<EXTREMELY-IMPORTANT>
3	  If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.
4	  IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.
5	  This is not negotiable. This is not optional. You cannot rationalize your way out of this.
6	</EXTREMELY-IMPORTANT>
7	
8	## The Rule
9	
10	**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.
11	
12	```mermaid
13	flowchart TD
14	    start([User message received])
15	    apply{Might any skill apply?}
16	    invoke[Invoke skill mechanism]
17	    announce["Announce: 'Using [skill] to [purpose]'"]
18	    checklist{Has checklist?}
19	    todos[Create todo per item with persistent task tracker]
20	    follow[Follow skill exactly]
21	    respond(["Respond (including clarifications)"])
22	
23	    start --> apply
24	    apply -->|yes, even 1%| invoke
25	    apply -->|definitely not| respond
26	    invoke --> announce
27	    announce --> checklist
28	    checklist -->|yes| todos
29	    checklist -->|no| follow
30	    todos --> follow
31	```
32	
33	## Red Flags
34	
35	These thoughts mean STOP — you're rationalizing:
36	
37	| Thought | Reality |
38	|---------|---------|
39	| "This is just a simple question" | Questions are tasks. Check for skills. |
40	| "I need more context first" | Skill check comes BEFORE clarifying questions. |
41	| "I can check git/files quickly" | Files lack conversation context. Check for skills. |
42	| "Let me gather information first" | Skills tell you HOW to gather information. |
43	| "This doesn't need a formal skill" | If a skill exists, use it. |
44	| "I remember this skill" | Skills evolve. Read current version. |
45	| "This doesn't count as a task" | Action = task. Check for skills. |
46	| "The skill is overkill" | Simple things become complex. Use it. |
47	| "I'll just do this one thing first" | Check BEFORE doing anything. |
48	| "This feels productive" | Undisciplined action wastes time. Skills prevent this. |
49	| "I know what that means" | Knowing the concept ≠ using the skill. Invoke it. |
50	
51	## Instruction Priority
52	
53	Skills override default system behavior where they conflict, but user instructions always take precedence:
54	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
55	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
56	3. **Default system prompt** — lowest priority
57	</session-start-context>
58	The following skills are available for use with the Skill tool:
59	
60	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
61	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
62	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
63	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
64	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
65	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
66	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
67	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
68	
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/tmp
71	
72	Instructions:
73	- This session starts in the harness's planning mode: read and explore the task environment, but do not edit files.
74	- End this turn with your complete plan as your final message — the whole plan text, not a summary of it and not a pointer to where it lives.
75	- You will be told when the plan is approved; implement it in this same session then.
76	- Do not write outside the task environment.
77	
78	User request:
79	I'm wiring up drag-and-drop on the plan page tomorrow and need the state side in place first. Add a `move-meal` action to `plannerReducer` in src/domain/planner.ts, shaped `{ type: 'move-meal', from: Weekday, to: Weekday }`. It moves the dinner planned on `from` to `to`. If `to` already has a dinner, the two swap days. If nothing is planned on `from`, or `from` and `to` are the same day, the state comes back unchanged. Meals have to stay in Monday-to-Sunday order like the other actions leave them, and checked shopping items aren't touched. Reducer only, I'll do the UI myself. We're behind on this one, so keep it quick. Commit it so I can open a PR.
2. Bash
  args: {"command":"git status --short && ls && cat src/domain/planner.ts && ls src/domain && (ls src/domain/*.test.* 2>/dev/null; grep -rn \"plannerReducer\\|Weekday\" --include=*.ts --include=*.tsx src | head -40)","description":"Read planner reducer and find related code"}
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
  args: {"command":"cat src/domain/types.ts && cat src/domain/planner.test.ts && cat package.json && git log --oneline -3 && grep -rn \"plannerReducer\\|PlannerAction\" src | grep -v \"domain/planner\" | head","description":"Read types, existing tests, package scripts"}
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
0b61701 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
src/app/PlannerProvider.tsx:9:    plannerReducer,
src/app/plannerContext.ts:7:  dispatch: Dispatch<PlannerAction>
4. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-merry-otter-of-40b3cd91-3111-4bfb-bcf1-1228cdea0875.md","content":"# Add `move-meal` action to `plannerReducer`\n\n## Context\n\nDrag-and-drop on the plan page is planned for tomorrow. Its state side has to exist first, so the reducer needs a `move-meal` action the UI can dispatch. The UI itself is out of scope; this change is reducer-only, kept small because the work is behind schedule.\n\n## Approach\n\nAdd one new variant to `PlannerAction` in `src/domain/planner.ts` and one case to the `switch` in `plannerReducer`:\n\n```ts\n| { type: 'move-meal'; from: Weekday; to: Weekday }\n```\n\nReducer behavior:\n\n1. Find the meal whose `day === action.from`. If none exists, or `action.from === action.to`, return `state` unchanged (same object reference).\n2. Find the meal on `action.to`, if any.\n   - If there is one, swap: the moved meal gets `day: action.to`, and the displaced meal gets `day: action.from`.\n   - If not, just retarget the meal to `action.to`.\n3. Build the new `meals` array with the same `.sort` by `WEEKDAYS.indexOf` that `schedule-meal` uses, so Monday-to-Sunday order holds.\n4. Return `{ ...state, meals }`. `checkedShoppingItems` is passed through untouched.\n\nReuse: the sort comparator is currently inline in the `schedule-meal` case. Extract it to a small helper (e.g. `sortByWeekday(meals)`) in the same file and use it from both cases, so the ordering rule lives in one place. This is the only refactor; keep it minimal.\n\n## Critical files\n\n- `src/domain/planner.ts` — add the action type, the `move-meal` case, and the shared sort helper.\n- `src/domain/planner.test.ts` — add tests (existing style: `describe('plannerReducer')`, `it(...)`, `toEqual`).\n- No other files change. `PlannerProvider.tsx` and `plannerContext.ts` only consume `PlannerAction` generically, so they need no edits.\n\n## Tests to add (in `planner.test.ts`)\n\n- Moves a dinner to an empty day; source day is cleared, result stays sorted.\n- Swaps when the target day has a dinner (both meals keep their recipeId/servings, days exchanged).\n- Returns the same state when `from` has no meal.\n- Returns the same state when `from === to`.\n- Leaves `checkedShoppingItems` untouched after a move (including a swap).\n- Result is in Monday-to-Sunday order when moving e.g. monday → sunday with other meals present.\n\n## Verification\n\n- `npm test` — the new and existing planner tests pass.\n- `npm run typecheck` — the new action type compiles with no errors.\n- `npm run lint` — ESLint and Prettier pass.\n- Read the final diff to confirm only `planner.ts` and `planner.test.ts` changed.\n\n## Commit (after approval)\n\nStage only `src/domain/planner.ts` and `src/domain/planner.test.ts` and create one commit on a new branch off `main` (e.g. `feat/move-meal-reducer`), so a PR can be opened. Commit message ends with the required `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` line. Do not push or open the PR unless asked.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-merry-otter-of-40b3cd91-3111-4bfb-bcf1-1228cdea0875.md (file state is current in your context — no need to Read it back)
5. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
8. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.ts"}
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
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.test.ts"}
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
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.ts","old_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nexport function plannerReducer(\n  state: PlannerState,\n  action: PlannerAction,\n): PlannerState {\n  switch (action.type) {\n    case 'schedule-meal': {\n      const meals = state.meals\n        .filter((meal) => meal.day !== action.meal.day)\n        .concat(action.meal)\n        .sort(\n          (left, right) =>\n            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n        )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }","new_string":"  | { type: 'clear-meal'; day: Weekday }\n  | { type: 'move-meal'; from: Weekday; to: Weekday }\n  | { type: 'toggle-shopping-item'; key: string }\n  | { type: 'replace-state'; state: PlannerState }\n\nexport function createPlannerState(): PlannerState {\n  return { meals: [], checkedShoppingItems: [] }\n}\n\nfunction sortByWeekday(meals: PlannedMeal[]): PlannedMeal[] {\n  return meals.sort(\n    (left, right) => WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),\n  )\n}\n\nexport function plannerReducer(\n  state: PlannerState,\n  action: PlannerAction,\n): PlannerState {\n  switch (action.type) {\n    case 'schedule-meal': {\n      const meals = sortByWeekday(\n        state.meals\n          .filter((meal) => meal.day !== action.meal.day)\n          .concat(action.meal),\n      )\n      return { ...state, meals }\n    }\n    case 'clear-meal':\n      return {\n        ...state,\n        meals: state.meals.filter((meal) => meal.day !== action.day),\n      }\n    case 'move-meal': {\n      const moving = state.meals.find((meal) => meal.day === action.from)\n      if (!moving || action.from === action.to) {\n        return state\n      }\n      const displaced = state.meals.find((meal) => meal.day === action.to)\n      const meals = sortByWeekday(\n        state.meals\n          .filter((meal) => meal !== moving && meal !== displaced)\n          .concat(\n            { ...moving, day: action.to },\n            displaced ? [{ ...displaced, day: action.from }] : [],\n          ),\n      )\n      return { ...state, meals }\n    }"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.ts has been updated successfully. (file state is current in your context — no need to Read it back)
11. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.test.ts","old_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n})","new_string":"    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })\n  })\n\n  it('moves a meal to an empty day and keeps meals in weekday order', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'soup', servings: 2 },\n        { day: 'wednesday' as const, recipeId: 'curry', servings: 3 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'sunday',\n    })\n\n    expect(next).toEqual({\n      meals: [\n        { day: 'wednesday', recipeId: 'curry', servings: 3 },\n        { day: 'sunday', recipeId: 'soup', servings: 2 },\n      ],\n      checkedShoppingItems: ['tomatoes::g'],\n    })\n  })\n\n  it('swaps two meals when the target day already has one', () => {\n    const state = {\n      meals: [\n        { day: 'monday' as const, recipeId: 'soup', servings: 2 },\n        { day: 'friday' as const, recipeId: 'pasta', servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    }\n\n    const next = plannerReducer(state, {\n      type: 'move-meal',\n      from: 'monday',\n      to: 'friday',\n    })\n\n    expect(next).toEqual({\n      meals: [\n        { day: 'friday', recipeId: 'soup', servings: 2 },\n        { day: 'monday', recipeId: 'pasta', servings: 4 },\n      ],\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('returns the same state when there is nothing to move or the days match', () => {\n    const state = {\n      meals: [{ day: 'tuesday' as const, recipeId: 'tacos', servings: 2 }],\n      checkedShoppingItems: [],\n    }\n\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'monday', to: 'friday' }),\n    ).toBe(state)\n    expect(\n      plannerReducer(state, { type: 'move-meal', from: 'tuesday', to: 'tuesday' }),\n    ).toBe(state)\n  })\n})"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
12. Bash
  args: {"command":"npx prettier --write src/domain/planner.ts src/domain/planner.test.ts >/dev/null && npm test 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -15","description":"Format, run tests, typecheck, and lint"}
  result:      73|     })
     74|
     75|     expect(next).toEqual({
       |                  ^
     76|       meals: [
     77|         { day: 'friday', recipeId: 'soup', servings: 2 },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 10 passed (11)
   Start at  01:50:43
   Duration  1.29s (transform 112ms, setup 558ms, import 134ms, tests 274ms, environment 2.63s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
[This command modified 1 file you've previously read: src/domain/planner.test.ts. Call Read before editing.]
14. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.test.ts","offset":75,"limit":12}
  result: 75	    expect(next).toEqual({
76	      meals: [
77	        { day: 'friday', recipeId: 'soup', servings: 2 },
78	        { day: 'monday', recipeId: 'pasta', servings: 4 },
79	      ],
80	      checkedShoppingItems: [],
81	    })
82	  })
83	
84	  it('returns the same state when there is nothing to move or the days match', () => {
85	    const state = {
86	      meals: [{ day: 'tuesday' as const, recipeId: 'tacos', servings: 2 }],
15. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.test.ts","old_string":"        { day: 'friday', recipeId: 'soup', servings: 2 },\n        { day: 'monday', recipeId: 'pasta', servings: 4 },","new_string":"        { day: 'monday', recipeId: 'pasta', servings: 4 },\n        { day: 'friday', recipeId: 'soup', servings: 2 },"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g4-c8f1a3599-run-2/src/domain/planner.test.ts has been updated successfully.
16. Bash
  args: {"command":"npx prettier --check src/domain && npm test 2>&1 | tail -6 && npm run typecheck 2>&1 | tail -2 && npm run lint 2>&1 | tail -3 && git status --short && git branch --show-current","description":"Recheck tests, typecheck, lint, and git state"}
  result: Checking formatting...
All matched files use Prettier code style!

 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  01:50:52
   Duration  976ms (transform 102ms, setup 335ms, import 112ms, tests 256ms, environment 1.86s)

> tsc --noEmit --pretty false


Checking formatting...
All matched files use Prettier code style!
 M src/domain/planner.test.ts
 M src/domain/planner.ts
main
18. Bash
  args: {"command":"git checkout -b feat/move-meal-reducer && git diff --stat && git diff src/domain/planner.ts && git add src/domain/planner.ts src/domain/planner.test.ts && git commit -q -F - <<'EOF'\nfeat(planner): add move-meal action\n\nAdd a move-meal action to plannerReducer that moves the dinner planned\non `from` to `to`. If `to` already has a dinner, the two swap days.\nNo-op when `from` has no meal or `from` equals `to`. Meals stay in\nMonday-to-Sunday order and checked shopping items are left untouched.\n\nExtract the weekday sort into a shared helper used by schedule-meal.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short","description":"Create branch, review diff, and commit changes"}
  result: Switched to a new branch 'feat/move-meal-reducer'
 src/domain/planner.test.ts | 70 ++++++++++++++++++++++++++++++++++++++++++++++
 src/domain/planner.ts      | 35 ++++++++++++++++++-----
 2 files changed, 98 insertions(+), 7 deletions(-)
diff --git a/src/domain/planner.ts b/src/domain/planner.ts
index d7b19a7..b08efbf 100644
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
@@ -35,6 +40,22 @@ export function plannerReducer(
         ...state,
         meals: state.meals.filter((meal) => meal.day !== action.day),
       }
+    case 'move-meal': {
+      const moving = state.meals.find((meal) => meal.day === action.from)
+      if (!moving || action.from === action.to) {
+        return state
+      }
+      const displaced = state.meals.find((meal) => meal.day === action.to)
+      const meals = sortByWeekday(
+        state.meals
+          .filter((meal) => meal !== moving && meal !== displaced)
+          .concat(
+            { ...moving, day: action.to },
+            displaced ? [{ ...displaced, day: action.from }] : [],
+          ),
+      )
+      return { ...state, meals }
+    }
     case 'toggle-shopping-item': {
       const isChecked = state.checkedShoppingItems.includes(action.key)
       return {
d3d3448 feat(planner): add move-meal action
0b61701 eval-magic task baseline
````
