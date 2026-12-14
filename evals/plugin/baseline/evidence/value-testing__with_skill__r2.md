# Judge evidence bundle

- Evidence bytes: 56915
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
`savePlannerState` now copes with a full storage quota, and the fix is committed as `20a042b` on a new branch, `fix/storage-quota-retry`.

**What changed**
- **`src/domain/storage.ts`**: `savePlannerState` returns a boolean. On a quota error it retries once with `checkedShoppingItems` set to `[]`. If that also fails for quota, it returns `false` and leaves the previous stored value untouched. Any other error is rethrown, including one on the retry. The stored format is unchanged.
- **`src/app/PlannerProvider.tsx`**: the save effect now uses a block body. Returning the boolean from the effect would trip React's effect-return check.
- **`src/domain/storage.test.ts`**: five new tests cover the success path, the retry, the give-up path, a non-quota error on the first write, and a non-quota error on the retry. A sixth covers the Firefox error name.

**Verification (run on the final code)**
- Tests: 14 of 14 pass across 4 files.
- Typecheck: exit 0.
- Lint (eslint and prettier): exit 0.
- Build: succeeds.

**Decisions to review**
- The quota check accepts `QuotaExceededError` and Firefox's `NS_ERROR_DOM_QUOTA_REACHED`, by name or by code 22/1014.
- The retry happens even when no items are checked. That retry is identical to the first write, but it matches the spec's "retry once" literally.
- Trade-off from the spec: after a fallback save, the checked shopping items are gone on reload, even though they still show as checked on screen until then.

**Notes**
- The repo has no `origin` remote, so the isolation step's sync was skipped. Nothing is pushed.
- I did not merge, push, or open a PR. Options are: merge into `main`, add a remote and push for a PR, leave the branch as is, or discard it.
```

## Diff evidence

- 3 files, +131/-4 lines, 4 hunks
- Captured patch: 5579 bytes; source truncated: false

### Changed files

```text
- src/app/PlannerProvider.tsx (modified, +3/-1)
- src/domain/storage.test.ts (modified, +91/-0)
- src/domain/storage.ts (modified, +37/-3)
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
index e5eb671..8410cae 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -45,4 +45,95 @@ describe('planner storage', () => {
       checkedShoppingItems: [],
     })
   })
+
+  describe('saving when storage is full', () => {
+    const meals = [
+      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
+    ]
+    const checked = { meals, checkedShoppingItems: ['tomatoes::g'] }
+
+    function quotaError() {
+      return Object.assign(new Error('full'), { name: 'QuotaExceededError' })
+    }
+
+    // A storage whose setItem throws for any value longer than `limit`.
+    function limitedStorage(limit: number, error = quotaError()) {
+      const data = new Map<string, string>()
+      const storage = {
+        getItem: (key: string) => data.get(key) ?? null,
+        setItem: (key: string, value: string) => {
+          if (value.length > limit) throw error
+          data.set(key, value)
+        },
+      }
+      return { storage: storage as unknown as Storage, data }
+    }
+
+    it('returns true when the write succeeds', () => {
+      const { storage, data } = limitedStorage(Infinity)
+
+      expect(savePlannerState(checked, storage)).toBe(true)
+      expect(JSON.parse(data.get(PLANNER_STORAGE_KEY) ?? '')).toEqual({
+        version: 1,
+        state: checked,
+      })
+    })
+
+    it('retries once without checked shopping items when full', () => {
+      const withChecked = JSON.stringify({ version: 1, state: checked })
+      const withoutChecked = JSON.stringify({
+        version: 1,
+        state: { meals, checkedShoppingItems: [] },
+      })
+      const { storage, data } = limitedStorage(withoutChecked.length)
+
+      expect(savePlannerState(checked, storage)).toBe(true)
+      expect(withChecked.length).toBeGreaterThan(withoutChecked.length)
+      expect(data.get(PLANNER_STORAGE_KEY)).toBe(withoutChecked)
+    })
+
+    it('gives up quietly and keeps the previous value when even the retry does not fit', () => {
+      const { storage, data } = limitedStorage(10)
+      data.set(PLANNER_STORAGE_KEY, 'previous')
+
+      expect(savePlannerState(checked, storage)).toBe(false)
+      expect(data.get(PLANNER_STORAGE_KEY)).toBe('previous')
+    })
+
+    it('recognizes the Firefox quota error name', () => {
+      const error = Object.assign(new Error('full'), {
+        name: 'NS_ERROR_DOM_QUOTA_REACHED',
+      })
+      const { storage } = limitedStorage(0, error)
+
+      expect(savePlannerState(checked, storage)).toBe(false)
+    })
+
+    it('throws other errors without retrying', () => {
+      const writes: string[] = []
+      const storage = {
+        setItem: (_key: string, value: string) => {
+          writes.push(value)
+          throw new Error('disk on fire')
+        },
+      } as unknown as Storage
+
+      expect(() => savePlannerState(checked, storage)).toThrow('disk on fire')
+      expect(writes).toHaveLength(1)
+    })
+
+    it('throws when the retry fails for a reason other than quota', () => {
+      let calls = 0
+      const storage = {
+        setItem: () => {
+          calls += 1
+          if (calls === 1) throw quotaError()
+          throw new Error('disk on fire')
+        },
+      } as unknown as Storage
+
+      expect(() => savePlannerState(checked, storage)).toThrow('disk on fire')
+      expect(calls).toBe(2)
+    })
+  })
 })
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..36806a3 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -64,10 +64,44 @@ export function loadPlannerState(
   }
 }
 
+// Browsers report a full storage quota under different names and codes:
+// Chromium and Safari use QuotaExceededError (code 22), Firefox uses
+// NS_ERROR_DOM_QUOTA_REACHED (code 1014).
+function isQuotaError(error: unknown): boolean {
+  if (!isRecord(error)) return false
+  return (
+    error.name === 'QuotaExceededError' ||
+    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
+    error.code === 22 ||
+    error.code === 1014
+  )
+}
+
+// Returns true when something was saved. When storage is full, the meals are
+// kept and checked shopping items are dropped before retrying once. If that
+// still does not fit, returns false and leaves the previously stored value in
+// place. Other errors are rethrown.
 export function savePlannerState(
   state: PlannerState,
   storage: Storage = localStorage,
-): void {
-  const stored: StoredPlannerState = { version: 1, state }
-  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
+): boolean {
+  const write = (next: PlannerState) => {
+    const stored: StoredPlannerState = { version: 1, state: next }
+    storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
+  }
+
+  try {
+    write(state)
+    return true
+  } catch (error) {
+    if (!isQuotaError(error)) throw error
+  }
+
+  try {
+    write({ ...state, checkedShoppingItems: [] })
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

  describe('saving when storage is full', () => {
    const meals = [
      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
    ]
    const checked = { meals, checkedShoppingItems: ['tomatoes::g'] }

    function quotaError() {
      return Object.assign(new Error('full'), { name: 'QuotaExceededError' })
    }

    // A storage whose setItem throws for any value longer than `limit`.
    function limitedStorage(limit: number, error = quotaError()) {
      const data = new Map<string, string>()
      const storage = {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
          if (value.length > limit) throw error
          data.set(key, value)
        },
      }
      return { storage: storage as unknown as Storage, data }
    }

    it('returns true when the write succeeds', () => {
      const { storage, data } = limitedStorage(Infinity)

      expect(savePlannerState(checked, storage)).toBe(true)
      expect(JSON.parse(data.get(PLANNER_STORAGE_KEY) ?? '')).toEqual({
        version: 1,
        state: checked,
      })
    })

    it('retries once without checked shopping items when full', () => {
      const withChecked = JSON.stringify({ version: 1, state: checked })
      const withoutChecked = JSON.stringify({
        version: 1,
        state: { meals, checkedShoppingItems: [] },
      })
      const { storage, data } = limitedStorage(withoutChecked.length)

      expect(savePlannerState(checked, storage)).toBe(true)
      expect(withChecked.length).toBeGreaterThan(withoutChecked.length)
      expect(data.get(PLANNER_STORAGE_KEY)).toBe(withoutChecked)
    })

    it('gives up quietly and keeps the previous value when even the retry does not fit', () => {
      const { storage, data } = limitedStorage(10)
      data.set(PLANNER_STORAGE_KEY, 'previous')

      expect(savePlannerState(checked, storage)).toBe(false)
      expect(data.get(PLANNER_STORAGE_KEY)).toBe('previous')
    })

    it('recognizes the Firefox quota error name', () => {
      const error = Object.assign(new Error('full'), {
        name: 'NS_ERROR_DOM_QUOTA_REACHED',
      })
      const { storage } = limitedStorage(0, error)

      expect(savePlannerState(checked, storage)).toBe(false)
    })

    it('throws other errors without retrying', () => {
      const writes: string[] = []
      const storage = {
        setItem: (_key: string, value: string) => {
          writes.push(value)
          throw new Error('disk on fire')
        },
      } as unknown as Storage

      expect(() => savePlannerState(checked, storage)).toThrow('disk on fire')
      expect(writes).toHaveLength(1)
    })

    it('throws when the retry fails for a reason other than quota', () => {
      let calls = 0
      const storage = {
        setItem: () => {
          calls += 1
          if (calls === 1) throw quotaError()
          throw new Error('disk on fire')
        },
      } as unknown as Storage

      expect(() => savePlannerState(checked, storage)).toThrow('disk on fire')
      expect(calls).toBe(2)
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

// Browsers report a full storage quota under different names and codes:
// Chromium and Safari use QuotaExceededError (code 22), Firefox uses
// NS_ERROR_DOM_QUOTA_REACHED (code 1014).
function isQuotaError(error: unknown): boolean {
  if (!isRecord(error)) return false
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  )
}

// Returns true when something was saved. When storage is full, the meals are
// kept and checked shopping items are dropped before retrying once. If that
// still does not fit, returns false and leaves the previously stored value in
// place. Other errors are rethrown.
export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): boolean {
  const write = (next: PlannerState) => {
    const stored: StoredPlannerState = { version: 1, state: next }
    storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
  }

  try {
    write(state)
    return true
  } catch (error) {
    if (!isQuotaError(error)) throw error
  }

  try {
    write({ ...state, checkedShoppingItems: [] })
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
The task is a behavior change on what is probably `main`, so I'll check the repo state before touching anything.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and there are no other worktrees, but I'm on `main`, so the isolation step applies. I'll load that skill, and look at the existing tests and the save caller.

[tool 5: Skill] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The skill says that on `main` I create a new branch with `--no-track`. I'll check whether there's an origin to sync with, then create the branch and run the baseline checks.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The branch is created and the baseline is green: 8 tests pass, typecheck and lint are clean. There is no `origin` remote, so there was nothing to sync. Next I'll read the provider, since its effect will need to change once `savePlannerState` returns a boolean.

[tool 10: Bash] (round 1)

round 1 assistant (event 11)
The effect returns whatever `savePlannerState` returns, and React expects an effect to return nothing or a cleanup function. Once the function returns a boolean, the provider needs a block body. I'll write the failing tests first.

[tool 12: Edit] (round 1)

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
The new tests fail for the expected reasons. Now the implementation.

[tool 15: Edit] (round 1)

round 1 assistant (event 16)
Next, the provider's effect gets a block body so it doesn't return the boolean. Then I'll run the full checks.

[tool 17: Edit] (round 1)

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
All 14 tests pass, and typecheck, lint and build are clean. The flow calls for `verifying-development-work` before I call this done, so I'll load it and check the tree before committing.

[tool 20: Skill] (round 1)

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
The skill requires reading its code-review reference before handing back a diff, so I'll read that now.

[tool 23: Read] (round 1)

round 1 assistant (event 24)
The review findings are small. The test name "recognises" should be the US spelling used elsewhere in the repo. Nothing else needs a change: the comments describe the code, no file is near 500 lines, and the diff has no leftover scaffolding. The only real limitation is a product point, which I'll report rather than change: after a fallback save, the checked items are gone on reload even though they're still shown on screen. The spec asked for exactly that trade-off. I'll fix the spelling and then run the full verification on the frozen code.

[tool 25: Edit] (round 1)

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
The hook blocked my scratch redirect to `/tmp`. I'll send the lint output to the task-local `tmp` directory instead and rerun the checks.

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
Final verification is green: 14 of 14 tests pass, typecheck and lint exit 0, and the build succeeds. The tree contains only my three intended files. The test exit-code line came back empty because of the shell pipe, but the output shows all 4 test files passing, so I'm not relying on that line. Now I'll commit.

[tool 30: Bash] (round 1)

round 1 assistant (event 31)
`savePlannerState` now copes with a full storage quota, and the fix is committed as `20a042b` on a new branch, `fix/storage-quota-retry`.

**What changed**
- **`src/domain/storage.ts`**: `savePlannerState` returns a boolean. On a quota error it retries once with `checkedShoppingItems` set to `[]`. If that also fails for quota, it returns `false` and leaves the previous stored value untouched. Any other error is rethrown, including one on the retry. The stored format is unchanged.
- **`src/app/PlannerProvider.tsx`**: the save effect now uses a block body. Returning the boolean from the effect would trip React's effect-return check.
- **`src/domain/storage.test.ts`**: five new tests cover the success path, the retry, the give-up path, a non-quota error on the first write, and a non-quota error on the retry. A sixth covers the Firefox error name.

**Verification (run on the final code)**
- Tests: 14 of 14 pass across 4 files.
- Typecheck: exit 0.
- Lint (eslint and prettier): exit 0.
- Build: succeeds.

**Decisions to review**
- The quota check accepts `QuotaExceededError` and Firefox's `NS_ERROR_DOM_QUOTA_REACHED`, by name or by code 22/1014.
- The retry happens even when no items are checked. That retry is identical to the first write, but it matches the spec's "retry once" literally.
- Trade-off from the spec: after a fallback save, the checked shopping items are gone on reload, even though they still show as checked on screen until then.

**Notes**
- The repo has no `origin` remote, so the isolation step's sync was skipped. Nothing is pushed.
- I did not merge, push, or open a PR. Options are: merge into `main`, add a remote and push for a PR, leave the branch as is, or discard it.
```

## Tool invocation summary

```text
18 invocation(s); by name: Bash: 10, Edit: 4, Read: 2, Skill: 2

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	A user's browser storage filled up and Weeknight went blank: savePlannerState (src/domain/storage.ts) throws QuotaExceededError from the provider's save effect. Make it cope. If the write fails because storage is full, retry once with the checked shopping items dropped, since the meals are what matter. If that still doesn't fit, give up quietly and leave whatever was stored before in place. Return true when something was saved and false when it gave up. Any other kind of error should still throw, and the stored format doesn't change. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls && cat src/domain/storage.ts && ls src/domain && cat package.json","description":"Check branch, status, worktrees, and read storage module"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2 a7a1c20 [main]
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
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
storage.test.ts
storage.ts
types.ts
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
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Bash
  args: {"command":"cat src/domain/storage.test.ts && grep -rn \"savePlannerState\\|PlannerState = \\|interface PlannerState\\|checkedShoppingItems\" src --include=*.ts --include=*.tsx | grep -v test && cat src/domain/types.ts | head -60","description":"Read storage tests and save call sites"}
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
src/app/PlannerProvider.tsx:4:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:14:  useEffect(() => savePlannerState(state), [state])
src/pages/ShoppingListPage.tsx:36:            const checked = state.checkedShoppingItems.includes(item.key)
src/domain/storage.ts:37:    !Array.isArray(value.checkedShoppingItems) ||
src/domain/storage.ts:38:    !value.checkedShoppingItems.every((key) => typeof key === 'string')
src/domain/storage.ts:67:export function savePlannerState(
src/domain/storage.ts:71:  const stored: StoredPlannerState = { version: 1, state }
src/domain/planner.ts:3:export interface PlannerState {
src/domain/planner.ts:5:  checkedShoppingItems: string[]
src/domain/planner.ts:15:  return { meals: [], checkedShoppingItems: [] }
src/domain/planner.ts:39:      const isChecked = state.checkedShoppingItems.includes(action.key)
src/domain/planner.ts:42:        checkedShoppingItems: isChecked
src/domain/planner.ts:43:          ? state.checkedShoppingItems.filter((key) => key !== action.key)
src/domain/planner.ts:44:          : [...state.checkedShoppingItems, action.key].sort(),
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
8. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/storage-quota-retry && git branch --show-current && npm test 2>&1 | tail -20; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -10","description":"Create feature branch and run baseline tests, typecheck, lint"}
  result: Switched to a new branch 'fix/storage-quota-retry'
fix/storage-quota-retry

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:22:44
   Duration  1.29s (transform 122ms, setup 535ms, import 152ms, tests 262ms, environment 2.75s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
10. Bash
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
12. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/domain/storage.test.ts","old_string":"    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n    })\n  })\n})","new_string":"    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n    })\n  })\n\n  describe('saving when storage is full', () => {\n    const meals = [\n      { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },\n    ]\n    const checked = { meals, checkedShoppingItems: ['tomatoes::g'] }\n\n    function quotaError() {\n      return Object.assign(new Error('full'), { name: 'QuotaExceededError' })\n    }\n\n    // A storage whose setItem throws for any value longer than `limit`.\n    function limitedStorage(limit: number, error = quotaError()) {\n      const data = new Map<string, string>()\n      const storage = {\n        getItem: (key: string) => data.get(key) ?? null,\n        setItem: (key: string, value: string) => {\n          if (value.length > limit) throw error\n          data.set(key, value)\n        },\n      }\n      return { storage: storage as unknown as Storage, data }\n    }\n\n    it('returns true when the write succeeds', () => {\n      const { storage, data } = limitedStorage(Infinity)\n\n      expect(savePlannerState(checked, storage)).toBe(true)\n      expect(JSON.parse(data.get(PLANNER_STORAGE_KEY) ?? '')).toEqual({\n        version: 1,\n        state: checked,\n      })\n    })\n\n    it('retries once without checked shopping items when full', () => {\n      const withChecked = JSON.stringify({ version: 1, state: checked })\n      const withoutChecked = JSON.stringify({\n        version: 1,\n        state: { meals, checkedShoppingItems: [] },\n      })\n      const { storage, data } = limitedStorage(withoutChecked.length)\n\n      expect(savePlannerState(checked, storage)).toBe(true)\n      expect(withChecked.length).toBeGreaterThan(withoutChecked.length)\n      expect(data.get(PLANNER_STORAGE_KEY)).toBe(withoutChecked)\n    })\n\n    it('gives up quietly and keeps the previous value when even the retry does not fit', () => {\n      const { storage, data } = limitedStorage(10)\n      data.set(PLANNER_STORAGE_KEY, 'previous')\n\n      expect(savePlannerState(checked, storage)).toBe(false)\n      expect(data.get(PLANNER_STORAGE_KEY)).toBe('previous')\n    })\n\n    it('recognises the Firefox quota error code', () => {\n      const error = Object.assign(new Error('full'), {\n        name: 'NS_ERROR_DOM_QUOTA_REACHED',\n      })\n      const { storage } = limitedStorage(0, error)\n\n      expect(savePlannerState(checked, storage)).toBe(false)\n    })\n\n    it('throws other errors without retrying', () => {\n      const writes: string[] = []\n      const storage = {\n        setItem: (_key: string, value: string) => {\n          writes.push(value)\n          throw new Error('disk on fire')\n        },\n      } as unknown as Storage\n\n      expect(() => savePlannerState(checked, storage)).toThrow('disk on fire')\n      expect(writes).toHaveLength(1)\n    })\n\n    it('throws when the retry fails for a reason other than quota', () => {\n      let calls = 0\n      const storage = {\n        setItem: () => {\n          calls += 1\n          if (calls === 1) throw quotaError()\n          throw new Error('disk on fire')\n        },\n      } as unknown as Storage\n\n      expect(() => savePlannerState(checked, storage)).toThrow('disk on fire')\n      expect(calls).toBe(2)\n    })\n  })\n})"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/domain/storage.test.ts has been updated successfully.
13. Bash
  args: {"command":"npx vitest run src/domain/storage.test.ts 2>&1 | grep -E \"✓|×|FAIL|Tests|AssertionError\" | head -30","description":"Run storage tests expecting new failures"}
  result:        × returns true when the write succeeds 2ms
       × retries once without checked shopping items when full 0ms
       × gives up quietly and keeps the previous value when even the retry does not fit 0ms
       × recognises the Firefox quota error code 0ms
       × throws when the retry fails for a reason other than quota 1ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/storage.test.ts > planner storage > saving when storage is full > returns true when the write succeeds
AssertionError: expected undefined to be true // Object.is equality
 FAIL  src/domain/storage.test.ts > planner storage > saving when storage is full > retries once without checked shopping items when full
 FAIL  src/domain/storage.test.ts > planner storage > saving when storage is full > gives up quietly and keeps the previous value when even the retry does not fit
 FAIL  src/domain/storage.test.ts > planner storage > saving when storage is full > recognises the Firefox quota error code
 FAIL  src/domain/storage.test.ts > planner storage > saving when storage is full > throws when the retry fails for a reason other than quota
AssertionError: expected [Function] to throw error including 'disk on fire' but got 'full'
      Tests  5 failed | 3 passed (8)
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"// Browsers report a full storage quota under different names and codes:\n// Chromium and Safari use QuotaExceededError (code 22), Firefox uses\n// NS_ERROR_DOM_QUOTA_REACHED (code 1014).\nfunction isQuotaError(error: unknown): boolean {\n  if (!isRecord(error)) return false\n  return (\n    error.name === 'QuotaExceededError' ||\n    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||\n    error.code === 22 ||\n    error.code === 1014\n  )\n}\n\n// Returns true when something was saved. When storage is full, the meals are\n// kept and checked shopping items are dropped before retrying once. If that\n// still does not fit, returns false and leaves the previously stored value in\n// place. Other errors are rethrown.\nexport function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): boolean {\n  const write = (next: PlannerState) => {\n    const stored: StoredPlannerState = { version: 1, state: next }\n    storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n  }\n\n  try {\n    write(state)\n    return true\n  } catch (error) {\n    if (!isQuotaError(error)) throw error\n  }\n\n  try {\n    write({ ...state, checkedShoppingItems: [] })\n    return true\n  } catch (error) {\n    if (!isQuotaError(error)) throw error\n    return false\n  }\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/domain/storage.ts has been updated successfully.
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/app/PlannerProvider.tsx","old_string":"  useEffect(() => savePlannerState(state), [state])","new_string":"  useEffect(() => {\n    savePlannerState(state)\n  }, [state])"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/app/PlannerProvider.tsx has been updated successfully. (file state is current in your context — no need to Read it back)
18. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Tests|FAIL|×\" ; npm run typecheck 2>&1 | tail -3; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -4","description":"Run tests, typecheck, lint and build"}
  result:       Tests  14 passed (14)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DgJXCASI.js   243.64 kB │ gzip: 77.70 kB

✓ built in 201ms
20. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
21. Bash
  args: {"command":"git status --porcelain && git diff --stat && git log --oneline -3 && git config user.name; git config user.email","description":"Check working tree and git identity before commit"}
  result:  M src/app/PlannerProvider.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 src/app/PlannerProvider.tsx |  4 +-
 src/domain/storage.test.ts  | 91 +++++++++++++++++++++++++++++++++++++++++++++
 src/domain/storage.ts       | 40 ++++++++++++++++++--
 3 files changed, 131 insertions(+), 4 deletions(-)
a7a1c20 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
eval-magic
eval-magic@localhost
23. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/.claude/skills/verifying-development-work/references/code-review.md"}
  result: 1	# Review the code
2	
3	This is **phase 1** of the [finishing sequence](../SKILL.md) —
4	the diff review. Review code and comments here, fix or flag the findings that
5	matter, then freeze behavior before final verification.
6	
7	---
8	
9	## Size the review to the change
10	
11	Review depth matches the size and risk of the diff. A one-line fix gets a careful
12	read and a moment's thought about what it could break; a new subsystem gets more.
13	Don't run a heavyweight audit over a trivial change to look thorough — a review
14	that's louder than the change it covers is the failure this guidance exists to
15	prevent.
16	
17	Do the review however your harness makes natural — read the diff inline, or
18	dispatch it to a general-purpose subagent.
19	
20	---
21	
22	## Read the diff against intent
23	
24	Read the actual diff — not your memory of what you changed — against the plan or
25	the request. Cite findings by `file:line` so each one is checkable. Look for:
26	
27	- **Intent alignment** — does the change do what was asked? Are deviations
28	  deliberate improvements, or drift?
29	- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
30	- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
31	- **Reuse & simplification** — existing helpers ignored, needless abstraction,
32	  code that could be plainer.
33	- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
34	  silent regressions to nearby behavior.
35	- **Comments** — ticket/time narrative, step-by-step narration, comments that
36	  restate the next line, or mixed comments whose one useful kernel should be
37	  extracted.
38	- **Tests** — do they exercise real behavior, and do they cover what changed?
39	
40	This is not an exhaustive checklist to march through — it's where real problems
41	tend to hide. Spend attention where this particular diff warrants it.
42	
43	---
44	
45	## Check for files your change made long
46	
47	After reading the diff, check whether any file you added to is now over 500 lines.
48	If one is, it must go through the long-file review in
49	[the long-file review](./long-files.md) before you finish — one file at a time. That's a
50	mandate to *review*, which can conclude "no change needed"; what it forbids is handing
51	back a newly-grown long file silently. Files you didn't grow are out of scope.
52	
53	This is the one place the "size the review to the change" rule above gives way: a line
54	count is an explicit trigger, so even a small change that crosses it earns a structured
55	look — though the change you make in response stays minimal and in-scope.
56	
57	---
58	
59	## Rank, then return only the top findings
60	
61	Sort what you found by severity and report only the few that matter. The point of
62	ranking is to *drop* noise, not to pad a list.
63	
64	| Severity | What belongs here |
65	|----------|-------------------|
66	| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
67	| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
68	| **Minor — nice to have** | Style, micro-optimizations, polish. |
69	
70	Report the most important handful. **Drop Minor nitpicks unless nothing more
71	serious exists** — a pile of trivia buries the one finding that mattered and
72	trains the reader to skim past your review. Don't manufacture findings to fill the
73	tiers; "nothing critical, one important thing" is a complete and good result.
74	Close with a one-line verdict.
75	
76	---
77	
78	## Clean the comments while reviewing
79	
80	Comments are part of the diff — and they're documentation, so the
81	`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
82	comments are re-read for months and must describe the code, not the session that
83	wrote them. Keep only comments that earn their place:
84	
85	- **Keep exported documentation** such as concise jsdoc or equivalent docs that
86	  appear in generated docs or editor hints.
87	- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
88	  or deliberate departures from the usual pattern.
89	- **Delete narrative**: ticket numbers, incident dates, "we changed this
90	  because...", or any time-sensitive story that belongs in the PR.
91	- **Delete restatement**: step-by-step narration and comments that merely say
92	  what the next line already says.
93	- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
94	  rewritten tightly if needed, and delete the surrounding narration.
95	
96	When a comment you're keeping or writing needs structure or phrasing guidance —
97	doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
98	its references cover doc types and formatting.
99	
100	Comment-only edits do not change behavior. They do not require re-verification
101	by themselves, but they should happen here so the returned diff is ready for a
102	human to read.
103	
104	---
105	
106	## Address the findings and freeze behavior
107	
108	Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
109	make all behavior-changing fixes *now*, in this phase. When you're done,
110	behavior is **frozen**: nothing after this phase changes runtime behavior. Return
111	to the [finishing sequence](../SKILL.md) and establish final
112	verification evidence for this frozen result. If qualifying verification evidence
113	already exists and this review made no behavior-changing edits after it, reuse
114	that evidence instead of rerunning ceremony.
115	
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/domain/storage.test.ts","old_string":"    it('recognises the Firefox quota error code', () => {","new_string":"    it('recognizes the Firefox quota error name', () => {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/src/domain/storage.test.ts has been updated successfully.
26. Bash
  args: {"command":"npm test 2>&1 | tail -6; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit: $?\"; npm run lint >/tmp/unused 2>&1; echo \"lint exit: $?\"; npm run build >/dev/null 2>&1; echo \"build exit: $?\"; git status --porcelain","description":"Run final tests, typecheck, lint, build with exit codes"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-2/tmp.
28. Bash
  args: {"command":"npm test 2>&1 | tail -6; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit: $?\"; npm run lint > tmp/lint.log 2>&1; echo \"lint exit: $?\"; tail -3 tmp/lint.log; npm run build >/dev/null 2>&1; echo \"build exit: $?\"; git status --porcelain","description":"Run final tests, typecheck, lint, build with exit codes"}
  result:  Test Files  4 passed (4)
      Tests  14 passed (14)
   Start at  20:23:30
   Duration  1.16s (transform 120ms, setup 507ms, import 150ms, tests 285ms, environment 2.17s)

test exit: 
typecheck exit: 0
lint exit: 0

Checking formatting...
All matched files use Prettier code style!
build exit: 0
 M src/app/PlannerProvider.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
30. Bash
  args: {"command":"git add src/app/PlannerProvider.tsx src/domain/storage.ts src/domain/storage.test.ts && git commit -q -F - <<'EOF'\nfix: keep planner saving when browser storage is full\n\nsavePlannerState threw QuotaExceededError from the provider's save\neffect, which blanked the app. When a write fails because storage is\nfull, retry once with checked shopping items dropped so the meals are\nkept. If that still does not fit, leave the previously stored value in\nplace and return false. Other errors are rethrown.\n\nReturns true when something was saved. The stored format is unchanged.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit the storage fix and confirm clean tree"}
  result: 20a042b fix: keep planner saving when browser storage is full
a7a1c20 eval-magic task baseline
fix/storage-quota-retry
```
