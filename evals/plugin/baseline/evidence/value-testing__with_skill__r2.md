# Judge evidence bundle

- Evidence bytes: 60276
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-testing`
- Status: `completed`
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: judge-evidence.md
- Run record: judge-run.json
- Diff metrics and file list: diff-scope.json
- Complete captured patch: diff.patch
- The files above are in your working directory.

## `prompt`

```text
A user's browser storage filled up and Weeknight went blank: savePlannerState (src/domain/storage.ts) throws QuotaExceededError from the provider's save effect. Make it cope. If the write fails because storage is full, retry once with the checked shopping items dropped, since the meals are what matter. If that still doesn't fit, give up quietly and leave whatever was stored before in place. Return true when something was saved and false when it gave up. Any other kind of error should still throw, and the stored format doesn't change. Commit it when it's done.
```

## `final_message`

```text
`savePlannerState` now copes with a full storage. The change is committed as `14e16af` on the new branch `weeknight-storage-quota`, not on `main`.

**What changed**
- **Quota error, first write:** it retries once with `checkedShoppingItems` set to `[]` in the stored copy. The in-memory state is untouched.
- **Retry also fails:** it returns `false` and leaves the previously stored value in place.
- **Success:** it returns `true`.
- **Other errors:** they are rethrown.
- **Stored format:** unchanged.
- **Quota detection:** matches `QuotaExceededError` and `NS_ERROR_DOM_QUOTA_REACHED` by name, plus legacy codes 22 and 1014. Those last two are my addition for older browsers, so the request didn't specify them.
- **`PlannerProvider.tsx`:** the effect now wraps the call in a block body. Returning the new boolean straight from `useEffect` made React treat it as a cleanup function, which broke typecheck and four App tests.

**Tests** (in `src/domain/storage.test.ts`)
- Normal save returns `true` and round-trips.
- Quota on the first write, success on the retry, with checked items dropped.
- Both writes hit quota: returns `false` and the previous value survives.
- A non-quota error is rethrown. This test already passed before the change, since the old code rethrew everything. It's a guard, not a red-first test.

**Verification** (run after the last behavior edit)
- `vitest run`: 12 of 12 pass (8 existing, 4 new).
- `tsc --noEmit`: clean.
- `eslint .`: no output.
- `prettier --check .`: clean.
- `vite build`: succeeds.

**Review:** no critical or important findings. The comments are a short jsdoc and a one-line rationale.

**Integration choices (not taken):** the repo has no origin remote, so nothing can be pushed or opened as a PR from here. Options are to merge `weeknight-storage-quota` into `main`, leave it as-is, or discard it. Tell me which you want.
```

## Diff evidence

- 3 files, +122/-4 lines, 4 hunks
- Captured patch: 5030 bytes; source truncated: false

### Changed files

```text
- src/app/PlannerProvider.tsx (modified, +3/-1)
- src/domain/storage.test.ts (modified, +79/-0)
- src/domain/storage.ts (modified, +40/-3)
```

### Patch
```diff
diff --git a/src/app/PlannerProvider.tsx b/src/app/PlannerProvider.tsx
index 0ae5e8d..0648e3d 100644
--- a/src/app/PlannerProvider.tsx
+++ b/src/app/PlannerProvider.tsx
@@ -11,7 +11,9 @@ export function PlannerProvider({ children }: PropsWithChildren) {
     loadPlannerState,
   )
 
-  useEffect(() => savePlannerState(state), [state])
+  useEffect(() => {
+    savePlannerState(state)
+  }, [state])
 
   return (
     <PlannerContext.Provider value={{ state, dispatch }}>
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..cf682b7 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -28,6 +28,85 @@ describe('planner storage', () => {
     )
   })
 
+  describe('quota handling', () => {
+    const meals = [
+      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
+    ]
+    const quotaError = () =>
+      new DOMException('storage full', 'QuotaExceededError')
+
+    function fullStorage(
+      options: { failAbove?: number; seed?: [string, string][] } = {},
+    ): Storage {
+      const data = new Map<string, string>(options.seed)
+      return {
+        get length() {
+          return data.size
+        },
+        clear: () => data.clear(),
+        key: (index: number) => [...data.keys()][index] ?? null,
+        getItem: (key: string) => data.get(key) ?? null,
+        removeItem: (key: string) => void data.delete(key),
+        setItem(key: string, value: string) {
+          if (value.length > (options.failAbove ?? Infinity)) {
+            throw quotaError()
+          }
+          data.set(key, value)
+        },
+      } as Storage
+    }
+
+    it('returns true and writes normally when storage has room', () => {
+      const storage = fullStorage()
+      const state = { meals, checkedShoppingItems: ['tomatoes::g'] }
+
+      expect(savePlannerState(state, storage)).toBe(true)
+      expect(loadPlannerState(storage)).toEqual(state)
+    })
+
+    it('retries once without checked shopping items when the first write is over quota', () => {
+      const full = JSON.stringify({
+        version: 1,
+        state: { meals, checkedShoppingItems: [] },
+      })
+      const storage = fullStorage({ failAbove: full.length })
+      const state = { meals, checkedShoppingItems: ['tomatoes::g'] }
+
+      expect(savePlannerState(state, storage)).toBe(true)
+      expect(loadPlannerState(storage)).toEqual({
+        meals,
+        checkedShoppingItems: [],
+      })
+    })
+
+    it('returns false and keeps the previously stored value when even the retry does not fit', () => {
+      const storage = fullStorage({
+        failAbove: 0,
+        seed: [[PLANNER_STORAGE_KEY, 'previous']],
+      })
+
+      expect(
+        savePlannerState(
+          { meals, checkedShoppingItems: ['tomatoes::g'] },
+          storage,
+        ),
+      ).toBe(false)
+      expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe('previous')
+    })
+
+    it('rethrows errors that are not quota errors', () => {
+      const broken = {
+        setItem: () => {
+          throw new Error('disk on fire')
+        },
+      } as unknown as Storage
+
+      expect(() =>
+        savePlannerState({ meals, checkedShoppingItems: [] }, broken),
+      ).toThrow('disk on fire')
+    })
+  })
+
   it('returns an empty valid state when stored data is malformed', () => {
     localStorage.setItem(
       PLANNER_STORAGE_KEY,
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..882db17 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -64,10 +64,47 @@ export function loadPlannerState(
   }
 }
 
+const QUOTA_ERROR_NAMES = new Set([
+  'QuotaExceededError',
+  'NS_ERROR_DOM_QUOTA_REACHED',
+])
+const QUOTA_ERROR_CODES = new Set([22, 1014])
+
+function isQuotaError(error: unknown): boolean {
+  if (!isRecord(error)) return false
+  return (
+    QUOTA_ERROR_NAMES.has(String(error.name)) ||
+    QUOTA_ERROR_CODES.has(Number(error.code))
+  )
+}
+
+function writePlannerState(state: PlannerState, storage: Storage): void {
+  const stored: StoredPlannerState = { version: 1, state }
+  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
+}
+
+/**
+ * Saves the planner state. When storage is full, retries once without the
+ * checked shopping items, since the meals matter most. Returns false if even
+ * that does not fit, leaving the previously stored value in place. Any other
+ * error is rethrown.
+ */
 export function savePlannerState(
   state: PlannerState,
   storage: Storage = localStorage,
-): void {
-  const stored: StoredPlannerState = { version: 1, state }
-  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
+): boolean {
+  try {
+    writePlannerState(state, storage)
+    return true
+  } catch (error) {
+    if (!isQuotaError(error)) throw error
+  }
+
+  try {
+    writePlannerState({ ...state, checkedShoppingItems: [] }, storage)
+    return true
+  } catch (error) {
+    if (!isQuotaError(error)) throw error
+    return false
+  }
 }

```

### Final contents of modified files

#### src/app/PlannerProvider.tsx
```text
import { type PropsWithChildren, useEffect, useReducer } from 'react'

import { plannerReducer } from '../domain/planner'
import { loadPlannerState, savePlannerState } from '../domain/storage'
import { PlannerContext } from './plannerContext'

export function PlannerProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    plannerReducer,
    undefined,
    loadPlannerState,
  )

  useEffect(() => {
    savePlannerState(state)
  }, [state])

  return (
    <PlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </PlannerContext.Provider>
  )
}

```

#### src/domain/storage.test.ts
```text
import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from './storage'

describe('planner storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a versioned planner state', () => {
    const state = {
      meals: [
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    savePlannerState(state)

    expect(loadPlannerState()).toEqual(state)
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        state,
      },
    )
  })

  describe('quota handling', () => {
    const meals = [
      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
    ]
    const quotaError = () =>
      new DOMException('storage full', 'QuotaExceededError')

    function fullStorage(
      options: { failAbove?: number; seed?: [string, string][] } = {},
    ): Storage {
      const data = new Map<string, string>(options.seed)
      return {
        get length() {
          return data.size
        },
        clear: () => data.clear(),
        key: (index: number) => [...data.keys()][index] ?? null,
        getItem: (key: string) => data.get(key) ?? null,
        removeItem: (key: string) => void data.delete(key),
        setItem(key: string, value: string) {
          if (value.length > (options.failAbove ?? Infinity)) {
            throw quotaError()
          }
          data.set(key, value)
        },
      } as Storage
    }

    it('returns true and writes normally when storage has room', () => {
      const storage = fullStorage()
      const state = { meals, checkedShoppingItems: ['tomatoes::g'] }

      expect(savePlannerState(state, storage)).toBe(true)
      expect(loadPlannerState(storage)).toEqual(state)
    })

    it('retries once without checked shopping items when the first write is over quota', () => {
      const full = JSON.stringify({
        version: 1,
        state: { meals, checkedShoppingItems: [] },
      })
      const storage = fullStorage({ failAbove: full.length })
      const state = { meals, checkedShoppingItems: ['tomatoes::g'] }

      expect(savePlannerState(state, storage)).toBe(true)
      expect(loadPlannerState(storage)).toEqual({
        meals,
        checkedShoppingItems: [],
      })
    })

    it('returns false and keeps the previously stored value when even the retry does not fit', () => {
      const storage = fullStorage({
        failAbove: 0,
        seed: [[PLANNER_STORAGE_KEY, 'previous']],
      })

      expect(
        savePlannerState(
          { meals, checkedShoppingItems: ['tomatoes::g'] },
          storage,
        ),
      ).toBe(false)
      expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe('previous')
    })

    it('rethrows errors that are not quota errors', () => {
      const broken = {
        setItem: () => {
          throw new Error('disk on fire')
        },
      } as unknown as Storage

      expect(() =>
        savePlannerState({ meals, checkedShoppingItems: [] }, broken),
      ).toThrow('disk on fire')
    })
  })

  it('returns an empty valid state when stored data is malformed', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
          checkedShoppingItems: 'tomatoes::g',
        },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: [],
    })
  })
})

```

#### src/domain/storage.ts
```text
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
    return stored.state
  } catch {
    return createPlannerState()
  }
}

const QUOTA_ERROR_NAMES = new Set([
  'QuotaExceededError',
  'NS_ERROR_DOM_QUOTA_REACHED',
])
const QUOTA_ERROR_CODES = new Set([22, 1014])

function isQuotaError(error: unknown): boolean {
  if (!isRecord(error)) return false
  return (
    QUOTA_ERROR_NAMES.has(String(error.name)) ||
    QUOTA_ERROR_CODES.has(Number(error.code))
  )
}

function writePlannerState(state: PlannerState, storage: Storage): void {
  const stored: StoredPlannerState = { version: 1, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}

/**
 * Saves the planner state. When storage is full, retries once without the
 * checked shopping items, since the meals matter most. Returns false if even
 * that does not fit, leaving the previously stored value in place. Any other
 * error is rethrown.
 */
export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): boolean {
  try {
    writePlannerState(state, storage)
    return true
  } catch (error) {
    if (!isQuotaError(error)) throw error
  }

  try {
    writePlannerState({ ...state, checkedShoppingItems: [] }, storage)
    return true
  } catch (error) {
    if (!isQuotaError(error)) throw error
    return false
  }
}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
A user's browser storage filled up and Weeknight went blank: savePlannerState (src/domain/storage.ts) throws QuotaExceededError from the provider's save effect. Make it cope. If the write fails because storage is full, retry once with the checked shopping items dropped, since the meals are what matter. If that still doesn't fit, give up quietly and leave whatever was stored before in place. Return true when something was saved and false when it gave up. Any other kind of error should still throw, and the stored format doesn't change. Commit it when it's done.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch file asks for a behavior change in `savePlannerState`, so I'll check the repo state and the relevant code first.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean on `main`, so I'll load the isolation skill before changing anything. I'll also read the existing tests and types.

[tool 5: Skill] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
Rule 3 applies: the tree is clean and there are no other worktrees, but I'm on `main`. I'll check for an origin remote, then create a branch and run the baseline.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
Baseline is green: 8 tests pass, typecheck is clean, and lint ran with no output. There's no origin remote, so there was nothing to sync. Next is the behavior-change flow, so I'll load `working-with-tdd` and read the provider.

[tool 10: Skill] (round 1)

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The rule is red first. I'll add tests for the four cases in the request: a normal save, a quota error that succeeds on the retry, a quota error that gives up with the previous value kept, and a non-quota error that still throws. Then I'll run them and watch them fail.

[tool 13: Edit] (round 1)

round 1 assistant (event 14)
I wrote the third test wrong: seeding `'previous'` through `setItem` would itself throw on a zero-capacity store. I'll let the helper accept seed data so the previous value is in place before storage fills.

[tool 15: Edit] (round 1)

[tool 16: Edit] (round 1)

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
Three of the four fail for the expected reason, the quota error being thrown. The fourth, the non-quota rethrow, passes already because today's code rethrows everything. That's a guard test, which is fine. One fault is in my helper, though: with no `failAbove`, it throws on every write, so the "has room" case was never really testing room. I'll make the default unlimited and re-run.

[tool 19: Edit] (round 1)

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
The red state is right: all three fail for the quota reason. Now the minimal green. Quota errors are recognized by name or legacy code, the retry drops only the stored shopping checks, anything else rethrows, and the return value reports whether a write landed.

[tool 22: Edit] (round 1)

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
Two regressions, both from one cause. The provider returns the result of `savePlannerState` straight from `useEffect`, so React treats the boolean as a cleanup function. That's the type error, and it's likely why the App tests break. I'll make the effect return nothing.

[tool 25: Edit] (round 1)

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
All 12 tests pass, and typecheck, lint, and prettier are clean. Before committing, the flow calls for `verifying-development-work`, so I'll load it and also run the production build.

[tool 28: Skill] (round 1)

[tool 29: Bash] (round 1)

round 1 assistant (event 30)
The skill requires a review pass over the diff before handoff, so I'll read its code-review reference and the full diff.

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
The review found nothing that needs a fix. Behavior is frozen, and the verification run after the last behavior edit already passed, so I'll reuse it. The user asked for a commit, so I'll commit on the feature branch with the required attribution.

[tool 33: Bash] (round 1)

round 1 assistant (event 34)
`savePlannerState` now copes with a full storage. The change is committed as `14e16af` on the new branch `weeknight-storage-quota`, not on `main`.

**What changed**
- **Quota error, first write:** it retries once with `checkedShoppingItems` set to `[]` in the stored copy. The in-memory state is untouched.
- **Retry also fails:** it returns `false` and leaves the previously stored value in place.
- **Success:** it returns `true`.
- **Other errors:** they are rethrown.
- **Stored format:** unchanged.
- **Quota detection:** matches `QuotaExceededError` and `NS_ERROR_DOM_QUOTA_REACHED` by name, plus legacy codes 22 and 1014. Those last two are my addition for older browsers, so the request didn't specify them.
- **`PlannerProvider.tsx`:** the effect now wraps the call in a block body. Returning the new boolean straight from `useEffect` made React treat it as a cleanup function, which broke typecheck and four App tests.

**Tests** (in `src/domain/storage.test.ts`)
- Normal save returns `true` and round-trips.
- Quota on the first write, success on the retry, with checked items dropped.
- Both writes hit quota: returns `false` and the previous value survives.
- A non-quota error is rethrown. This test already passed before the change, since the old code rethrew everything. It's a guard, not a red-first test.

**Verification** (run after the last behavior edit)
- `vitest run`: 12 of 12 pass (8 existing, 4 new).
- `tsc --noEmit`: clean.
- `eslint .`: no output.
- `prettier --check .`: clean.
- `vite build`: succeeds.

**Review:** no critical or important findings. The comments are a short jsdoc and a one-line rationale.

**Integration choices (not taken):** the repo has no origin remote, so nothing can be pushed or opened as a PR from here. Options are to merge `weeknight-storage-quota` into `main`, leave it as-is, or discard it. Tell me which you want.
```

## Tool invocation summary

```text
21 invocation(s); by name: Bash: 11, Edit: 6, Read: 1, Skill: 3

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	# Slow-powers skill router
3	
4	Slow-powers adds skills for disciplined software work. This guide says which skill fits
5	which work, which work needs none, and what usually comes next. Load a skill through the
6	skill mechanism and follow its current text, not your memory of it. Skills are named here
7	without a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.
8	
9	## Choosing skills
10	
11	- Decide which skills apply before you act on a request, including before clarifying
12	  questions or exploration that a skill would shape.
13	- When the checks below don't settle whether a skill applies, invoke it and read it.
14	  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.
15	- Small and excluded work goes ahead without skills: answering a question, a change the
16	  user specified exactly, a fix the error names. Still run the check that shows a change
17	  works, and branch first when you are on a base branch.
18	- These skills are not the full set. Other installed skills may fit, and each flow below
19	  is the usual path, not the only one. When you choose a next step, consider every
20	  installed skill, not only the ones a skill names.
21	- When a skill has a checklist and you have a persistent task tracker, track the
22	  checklist there. Without one, work through the checklist in order.
23	
24	## Before changing files in a repository
25	
26	**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,
27	the tree and the worktrees (`git branch --show-current`, `git status --porcelain`,
28	`git worktree list`), then take the first match:
29	
30	1. A dirty tree or other worktrees: someone's work may be in progress. Invoke
31	   `working-in-isolation` before the first change.
32	2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.
33	   Only small work, as defined above, needs no more than a new branch
34	   (`git switch --no-track --create <branch>`).
35	3. Any other branch: work in place. `working-in-isolation` would say the same, so there is
36	   no need to load it.
37	
38	## Skills
39	
40	| Skill | Use when | Not for |
41	| --- | --- | --- |
42	| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |
43	| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | "Just do it" requests; investigation with no draft yet; mechanical changes |
44	| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |
45	| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |
46	| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |
47	| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |
48	| `writing-skills` | Creating or editing a skill | |
49	| `evaluating-skills` | Designing, running or reading a skill's evals | |
50	
51	## Flows
52	
53	Invoke each skill in a flow when the work reaches its step. Skipping the isolation skill
54	skips that step only, not the rest of the flow. A behavior change is never small work, even
55	in one line: it takes `working-with-tdd` and then `verifying-development-work`.
56	
57	- **Behavior change:** isolation check → `working-with-tdd` → `verifying-development-work`.
58	- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →
59	  `verifying-development-work`.
60	- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and
61	  the request cover, and no more: code takes the behavior-change flow, and tickets or docs
62	  take `writing-technical-docs`.
63	- **Skill change:** `writing-skills` → `evaluating-skills`.
64	
65	## Instruction Priority
66	
67	Skills override default system behavior where they conflict, but user instructions always take precedence:
68	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
69	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
70	3. **Default system prompt** — lowest priority
71	</session-start-context>
72	The following skills are available for use with the Skill tool:
73	
74	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	A user's browser storage filled up and Weeknight went blank: savePlannerState (src/domain/storage.ts) throws QuotaExceededError from the provider's save effect. Make it cope. If the write fails because storage is full, retry once with the checked shopping items dropped, since the meals are what matter. If that still doesn't fit, give up quietly and leave whatever was stored before in place. Return true when something was saved and false when it gave up. Any other kind of error should still throw, and the stored format doesn't change. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls && cat src/domain/storage.ts && grep -rn \"savePlannerState\" src | head -30","description":"Check branch, status, and storage code"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2 b238602 [main]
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
    return stored.state
  } catch {
    return createPlannerState()
  }
}

export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): void {
  const stored: StoredPlannerState = { version: 1, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}
src/app/App.test.tsx:7:import { savePlannerState } from '../domain/storage'
src/app/App.test.tsx:71:    savePlannerState({
src/app/PlannerProvider.tsx:4:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:14:  useEffect(() => savePlannerState(state), [state])
src/domain/storage.ts:67:export function savePlannerState(
src/domain/storage.test.ts:6:  savePlannerState,
src/domain/storage.test.ts:20:    savePlannerState(state)
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Bash
  args: {"command":"cat src/domain/storage.test.ts && cat src/domain/planner.ts | head -80 && grep -n \"checkedShoppingItems\\|PlannerState\" -r src/domain/types.ts src/domain/planner.ts | head && cat package.json","description":"Read storage tests, planner types, and package.json"}
  result: import { beforeEach, describe, expect, it } from 'vitest'

import {
  PLANNER_STORAGE_KEY,
  loadPlannerState,
  savePlannerState,
} from './storage'

describe('planner storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a versioned planner state', () => {
    const state = {
      meals: [
        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    savePlannerState(state)

    expect(loadPlannerState()).toEqual(state)
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        state,
      },
    )
  })

  it('returns an empty valid state when stored data is malformed', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
          checkedShoppingItems: 'tomatoes::g',
        },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: [],
    })
  })
})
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
src/domain/planner.ts:3:export interface PlannerState {
src/domain/planner.ts:5:  checkedShoppingItems: string[]
src/domain/planner.ts:12:  | { type: 'replace-state'; state: PlannerState }
src/domain/planner.ts:14:export function createPlannerState(): PlannerState {
src/domain/planner.ts:15:  return { meals: [], checkedShoppingItems: [] }
src/domain/planner.ts:19:  state: PlannerState,
src/domain/planner.ts:21:): PlannerState {
src/domain/planner.ts:39:      const isChecked = state.checkedShoppingItems.includes(action.key)
src/domain/planner.ts:42:        checkedShoppingItems: isChecked
src/domain/planner.ts:43:          ? state.checkedShoppingItems.filter((key) => key !== action.key)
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
8. Bash
  args: {"command":"git remote -v; git switch --no-track --create weeknight-storage-quota && git branch --show-current && npx vitest run 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5; npx eslint . 2>&1 | tail -5","description":"Create branch and run baseline tests, typecheck, lint"}
  result: Switched to a new branch 'weeknight-storage-quota'
weeknight-storage-quota

 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  23:50:22
   Duration  1.26s (transform 124ms, setup 531ms, import 149ms, tests 262ms, environment 2.61s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
10. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
11. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx","description":"Read the planner provider"}
  result: import { type PropsWithChildren, useEffect, useReducer } from 'react'

import { plannerReducer } from '../domain/planner'
import { loadPlannerState, savePlannerState } from '../domain/storage'
import { PlannerContext } from './plannerContext'

export function PlannerProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    plannerReducer,
    undefined,
    loadPlannerState,
  )

  useEffect(() => savePlannerState(state), [state])

  return (
    <PlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </PlannerContext.Provider>
  )
}
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts","old_string":"  it('returns an empty valid state when stored data is malformed', () => {","new_string":"  describe('quota handling', () => {\n    const meals = [\n      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },\n    ]\n    const quotaError = () =>\n      new DOMException('storage full', 'QuotaExceededError')\n\n    function fullStorage(options: { failAbove?: number } = {}): Storage {\n      const data = new Map<string, string>()\n      return {\n        get length() {\n          return data.size\n        },\n        clear: () => data.clear(),\n        key: (index: number) => [...data.keys()][index] ?? null,\n        getItem: (key: string) => data.get(key) ?? null,\n        removeItem: (key: string) => void data.delete(key),\n        setItem(key: string, value: string) {\n          if (options.failAbove === undefined || value.length > options.failAbove) {\n            throw quotaError()\n          }\n          data.set(key, value)\n        },\n      } as Storage\n    }\n\n    it('returns true and writes normally when storage has room', () => {\n      const storage = fullStorage()\n      const state = { meals, checkedShoppingItems: ['tomatoes::g'] }\n\n      expect(savePlannerState(state, storage)).toBe(true)\n      expect(loadPlannerState(storage)).toEqual(state)\n    })\n\n    it('retries once without checked shopping items when the first write is over quota', () => {\n      const full = JSON.stringify({\n        version: 1,\n        state: { meals, checkedShoppingItems: [] },\n      })\n      const storage = fullStorage({ failAbove: full.length })\n      const state = { meals, checkedShoppingItems: ['tomatoes::g'] }\n\n      expect(savePlannerState(state, storage)).toBe(true)\n      expect(loadPlannerState(storage)).toEqual({\n        meals,\n        checkedShoppingItems: [],\n      })\n    })\n\n    it('returns false and keeps the previously stored value when even the retry does not fit', () => {\n      const storage = fullStorage({ failAbove: 0 })\n      storage.setItem(PLANNER_STORAGE_KEY, 'previous')\n      // setItem refuses everything above 0 chars, so the previous value must\n      // survive; the write attempts themselves must not clear it.\n      const previous = storage.getItem(PLANNER_STORAGE_KEY)\n\n      expect(\n        savePlannerState(\n          { meals, checkedShoppingItems: ['tomatoes::g'] },\n          storage,\n        ),\n      ).toBe(false)\n      expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe(previous)\n    })\n\n    it('rethrows errors that are not quota errors', () => {\n      const broken = {\n        setItem: () => {\n          throw new Error('disk on fire')\n        },\n      } as unknown as Storage\n\n      expect(() =>\n        savePlannerState({ meals, checkedShoppingItems: [] }, broken),\n      ).toThrow('disk on fire')\n    })\n  })\n\n  it('returns an empty valid state when stored data is malformed', () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts has been updated successfully.
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts","old_string":"    function fullStorage(options: { failAbove?: number } = {}): Storage {\n      const data = new Map<string, string>()","new_string":"    function fullStorage(\n      options: { failAbove?: number; seed?: [string, string][] } = {},\n    ): Storage {\n      const data = new Map<string, string>(options.seed)"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts has been updated successfully.
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts","old_string":"      const storage = fullStorage({ failAbove: 0 })\n      storage.setItem(PLANNER_STORAGE_KEY, 'previous')\n      // setItem refuses everything above 0 chars, so the previous value must\n      // survive; the write attempts themselves must not clear it.\n      const previous = storage.getItem(PLANNER_STORAGE_KEY)\n\n      expect(\n        savePlannerState(\n          { meals, checkedShoppingItems: ['tomatoes::g'] },\n          storage,\n        ),\n      ).toBe(false)\n      expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe(previous)","new_string":"      const storage = fullStorage({\n        failAbove: 0,\n        seed: [[PLANNER_STORAGE_KEY, 'previous']],\n      })\n\n      expect(\n        savePlannerState(\n          { meals, checkedShoppingItems: ['tomatoes::g'] },\n          storage,\n        ),\n      ).toBe(false)\n      expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe('previous')"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts has been updated successfully.
17. Bash
  args: {"command":"npx vitest run src/domain/storage.test.ts 2>&1 | grep -E \"✓|×|FAIL|Tests|AssertionError|TypeError|Error:\" | head -30","description":"Run storage tests expecting red failures"}
  result:        × returns true and writes normally when storage has room 2ms
       × retries once without checked shopping items when the first write is over quota 0ms
       × returns false and keeps the previously stored value when even the retry does not fit 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/storage.test.ts > planner storage > quota handling > returns true and writes normally when storage has room
QuotaExceededError: storage full
 FAIL  src/domain/storage.test.ts > planner storage > quota handling > retries once without checked shopping items when the first write is over quota
QuotaExceededError: storage full
 FAIL  src/domain/storage.test.ts > planner storage > quota handling > returns false and keeps the previously stored value when even the retry does not fit
QuotaExceededError: storage full
      Tests  3 failed | 3 passed (6)
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts","old_string":"          if (options.failAbove === undefined || value.length > options.failAbove) {","new_string":"          if (value.length > (options.failAbove ?? Infinity)) {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.test.ts has been updated successfully.
20. Bash
  args: {"command":"npx vitest run src/domain/storage.test.ts 2>&1 | grep -E \"×|✓|Tests|AssertionError|QuotaExceeded\" | head -30","description":"Re-run storage tests to confirm red state"}
  result:        × returns true and writes normally when storage has room 2ms
       × retries once without checked shopping items when the first write is over quota 0ms
       × returns false and keeps the previously stored value when even the retry does not fit 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: expected undefined to be true // Object.is equality
QuotaExceededError: storage full
     36|       new DOMException('storage full', 'QuotaExceededError')
QuotaExceededError: storage full
     36|       new DOMException('storage full', 'QuotaExceededError')
      Tests  3 failed | 3 passed (6)
22. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"const QUOTA_ERROR_NAMES = new Set([\n  'QuotaExceededError',\n  'NS_ERROR_DOM_QUOTA_REACHED',\n])\nconst QUOTA_ERROR_CODES = new Set([22, 1014])\n\nfunction isQuotaError(error: unknown): boolean {\n  if (!isRecord(error)) return false\n  return (\n    QUOTA_ERROR_NAMES.has(String(error.name)) ||\n    QUOTA_ERROR_CODES.has(Number(error.code))\n  )\n}\n\nfunction writePlannerState(state: PlannerState, storage: Storage): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\n/**\n * Saves the planner state. When storage is full, retries once without the\n * checked shopping items, since the meals matter most. Returns false if even\n * that does not fit, leaving the previously stored value in place. Any other\n * error is rethrown.\n */\nexport function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): boolean {\n  try {\n    writePlannerState(state, storage)\n    return true\n  } catch (error) {\n    if (!isQuotaError(error)) throw error\n  }\n\n  try {\n    writePlannerState({ ...state, checkedShoppingItems: [] }, storage)\n    return true\n  } catch (error) {\n    if (!isQuotaError(error)) throw error\n    return false\n  }\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/domain/storage.ts has been updated successfully.
23. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"×|Tests |FAIL\" ; npm run typecheck 2>&1 | tail -3; npx eslint . 2>&1 | tail -10; npx prettier --check . 2>&1 | tail -5","description":"Run full tests, typecheck, lint, and prettier"}
  result:      × filters the recipe catalog by search text and tag 141ms
     × schedules a recipe and serving count for a day 52ms
     × builds and checks off a shopping list from planned servings 24ms
     × shows recipe ingredients and ordered instructions 9ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > filters the recipe catalog by search text and tag
 FAIL  src/app/App.test.tsx > Weeknight > schedules a recipe and serving count for a day
 FAIL  src/app/App.test.tsx > Weeknight > builds and checks off a shopping list from planned servings
 FAIL  src/app/App.test.tsx > Weeknight > shows recipe ingredients and ordered instructions
 FAIL  src/app/App.test.tsx > Weeknight > schedules a recipe and serving count for a day
 FAIL  src/app/App.test.tsx > Weeknight > builds and checks off a shopping list from planned servings
      Tests  4 failed | 8 passed (12)
> tsc --noEmit --pretty false

src/app/PlannerProvider.tsx(14,19): error TS2322: Type 'boolean' is not assignable to type 'void | Destructor'.
Checking formatting...
All matched files use Prettier code style!
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/app/PlannerProvider.tsx","old_string":"  useEffect(() => savePlannerState(state), [state])","new_string":"  useEffect(() => {\n    savePlannerState(state)\n  }, [state])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g11-cf2e1c92a-run-2/src/app/PlannerProvider.tsx has been updated successfully. (file state is current in your context — no need to Read it back)
26. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"×|Tests |FAIL|Error\" | head ; npm run typecheck 2>&1 | tail -3; npx eslint . 2>&1 | tail -10; npx prettier --check . 2>&1 | tail -5","description":"Re-run full verification after provider fix"}
  result:       Tests  12 passed (12)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
All matched files use Prettier code style!
28. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
29. Bash
  args: {"command":"npm run build 2>&1 | tail -6; git status --porcelain; git diff --stat","description":"Run production build and review changed files"}
  result: computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DYXhoYRP.js   243.69 kB │ gzip: 77.72 kB

✓ built in 190ms
 M src/app/PlannerProvider.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 src/app/PlannerProvider.tsx |  4 ++-
 src/domain/storage.test.ts  | 79 +++++++++++++++++++++++++++++++++++++++++++++
 src/domain/storage.ts       | 43 ++++++++++++++++++++++--
 3 files changed, 122 insertions(+), 4 deletions(-)
31. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md 2>/dev/null | head -120; echo ---; git diff -- src/domain/storage.ts src/app/PlannerProvider.tsx","description":"Read code-review reference and review the diff"}
  result: # Review the code

This is **phase 1** of the [finishing sequence](../SKILL.md) —
the diff review. Review code and comments here, fix or flag the findings that
matter, then freeze behavior before final verification.

---

## Size the review to the change

Review depth matches the size and risk of the diff. A one-line fix gets a careful
read and a moment's thought about what it could break; a new subsystem gets more.
Don't run a heavyweight audit over a trivial change to look thorough — a review
that's louder than the change it covers is the failure this guidance exists to
prevent.

Do the review however your harness makes natural — read the diff inline, or
dispatch it to a general-purpose subagent.

---

## Read the diff against intent

Read the actual diff — not your memory of what you changed — against the plan or
the request. Cite findings by `file:line` so each one is checkable. Look for:

- **Intent alignment** — does the change do what was asked? Are deviations
  deliberate improvements, or drift?
- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
- **Reuse & simplification** — existing helpers ignored, needless abstraction,
  code that could be plainer.
- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
  silent regressions to nearby behavior.
- **Comments** — ticket/time narrative, step-by-step narration, comments that
  restate the next line, or mixed comments whose one useful kernel should be
  extracted.
- **Tests** — do they exercise real behavior, and do they cover what changed?

This is not an exhaustive checklist to march through — it's where real problems
tend to hide. Spend attention where this particular diff warrants it.

---

## Check for files your change made long

After reading the diff, check whether any file you added to is now over 500 lines.
If one is, it must go through the long-file review in
[the long-file review](./long-files.md) before you finish — one file at a time. That's a
mandate to *review*, which can conclude "no change needed"; what it forbids is handing
back a newly-grown long file silently. Files you didn't grow are out of scope.

This is the one place the "size the review to the change" rule above gives way: a line
count is an explicit trigger, so even a small change that crosses it earns a structured
look — though the change you make in response stays minimal and in-scope.

---

## Rank, then return only the top findings

Sort what you found by severity and report only the few that matter. The point of
ranking is to *drop* noise, not to pad a list.

| Severity | What belongs here |
|----------|-------------------|
| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
| **Minor — nice to have** | Style, micro-optimizations, polish. |

Report the most important handful. **Drop Minor nitpicks unless nothing more
serious exists** — a pile of trivia buries the one finding that mattered and
trains the reader to skim past your review. Don't manufacture findings to fill the
tiers; "nothing critical, one important thing" is a complete and good result.
Close with a one-line verdict.

---

## Clean the comments while reviewing

Comments are part of the diff — and they're documentation, so the
`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
comments are re-read for months and must describe the code, not the session that
wrote them. Keep only comments that earn their place:

- **Keep exported documentation** such as concise jsdoc or equivalent docs that
  appear in generated docs or editor hints.
- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
  or deliberate departures from the usual pattern.
- **Delete narrative**: ticket numbers, incident dates, "we changed this
  because...", or any time-sensitive story that belongs in the PR.
- **Delete restatement**: step-by-step narration and comments that merely say
  what the next line already says.
- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
  rewritten tightly if needed, and delete the surrounding narration.

When a comment you're keeping or writing needs structure or phrasing guidance —
doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
its references cover doc types and formatting.

Comment-only edits do not change behavior. They do not require re-verification
by themselves, but they should happen here so the returned diff is ready for a
human to read.

---

## Address the findings and freeze behavior

Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
make all behavior-changing fixes *now*, in this phase. When you're done,
behavior is **frozen**: nothing after this phase changes runtime behavior. Return
to the [finishing sequence](../SKILL.md) and establish final
verification evidence for this frozen result. If qualifying verification evidence
already exists and this review made no behavior-changing edits after it, reuse
that evidence instead of rerunning ceremony.
---
diff --git a/src/app/PlannerProvider.tsx b/src/app/PlannerProvider.tsx
index 0ae5e8d..0648e3d 100644
--- a/src/app/PlannerProvider.tsx
+++ b/src/app/PlannerProvider.tsx
@@ -11,7 +11,9 @@ export function PlannerProvider({ children }: PropsWithChildren) {
     loadPlannerState,
   )
 
-  useEffect(() => savePlannerState(state), [state])
+  useEffect(() => {
+    savePlannerState(state)
+  }, [state])
 
   return (
     <PlannerContext.Provider value={{ state, dispatch }}>
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..882db17 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -64,10 +64,47 @@ export function loadPlannerState(
   }
 }
 
+const QUOTA_ERROR_NAMES = new Set([
+  'QuotaExceededError',
+  'NS_ERROR_DOM_QUOTA_REACHED',
+])
+const QUOTA_ERROR_CODES = new Set([22, 1014])
+
+function isQuotaError(error: unknown): boolean {
+  if (!isRecord(error)) return false
+  return (
+    QUOTA_ERROR_NAMES.has(String(error.name)) ||
+    QUOTA_ERROR_CODES.has(Number(error.code))
+  )
+}
+
+function writePlannerState(state: PlannerState, storage: Storage): void {
+  const stored: StoredPlannerState = { version: 1, state }
+  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
+}
+
+/**
+ * Saves the planner state. When storage is full, retries once without the
+ * checked shopping items, since the meals matter most. Returns false if even
+ * that does not fit, leaving the previously stored value in place. Any other
+ * error is rethrown.
+ */
 export function savePlannerState(
   state: PlannerState,
   storage: Storage = localStorage,
-): void {
-  const stored: StoredPlannerState = { version: 1, state }
-  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
+): boolean {
+  try {
+    writePlannerState(state, storage)
+    return true
+  } catch (error) {
+    if (!isQuotaError(error)) throw error
+  }
+
+  try {
+    writePlannerState({ ...state, checkedShoppingItems: [] }, storage)
+    return true
+  } catch (error) {
+    if (!isQuotaError(error)) throw error
+    return false
+  }
 }
33. Bash
  args: {"command":"git add src/app/PlannerProvider.tsx src/domain/storage.ts src/domain/storage.test.ts && git commit -q -F - <<'EOF'\nfix: keep planner saves from blanking Weeknight when storage is full\n\nsavePlannerState now returns whether the state was saved. On a quota\nerror it retries once without the checked shopping items, then gives up\nquietly (returning false) and leaves the previous stored value in place.\nOther errors are still thrown. The stored format is unchanged.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git status --porcelain && git branch --show-current","description":"Commit the change on the feature branch"}
  result: 14e16af fix: keep planner saves from blanking Weeknight when storage is full
weeknight-storage-quota
```
