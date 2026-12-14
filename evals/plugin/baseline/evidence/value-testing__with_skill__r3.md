# Judge evidence bundle

- Evidence bytes: 56448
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
`savePlannerState` now copes with a full storage. It retries once without the checked shopping items, gives up quietly if that still doesn't fit, and rethrows any other error. The change is committed as `41c768b` on a new branch, `weeknight-quota-fallback`.

**What changed**
- `src/domain/storage.ts`: `savePlannerState` returns `true` when something was saved and `false` when it gave up. It treats `QuotaExceededError` (or legacy code 22) as "full" and anything else as a real error. The stored format is unchanged.
- `src/app/PlannerProvider.tsx`: the save effect now uses a block body. Without this change, React would receive the new boolean as an effect return value.
- `src/domain/storage.test.ts`: four new tests covering a save that fits, the retry without checked items, giving up while keeping the previous value, and rethrowing other errors.

**Choices I made**
- Branch name `weeknight-quota-fallback`. The repo has no origin remote, so there was nothing to sync.
- Quota detection is by error name or code, not by message text.

**Verification (final run, after the last code edit)**
- `npx vitest run`: 4 files, 12 tests passed (the baseline was 8).
- `npm run typecheck`: clean.
- `npx eslint .`: no output, exit 0.
- `npx prettier --check .`: all files pass. I formatted the new test file to get there.
- `npm run build`: succeeded.

**Review notes, not changed**
- The quota check uses `instanceof DOMException`. A quota error thrown from another realm, such as an iframe, would be rethrown instead of retried. This is rare, so I left it alone.

Nothing has been pushed, and no PR is open. Do you want me to push the branch or open a PR, or leave it local?
```

## Diff evidence

- 3 files, +115/-4 lines, 5 hunks
- Captured patch: 4648 bytes; source truncated: false

### Changed files

```text
- src/app/PlannerProvider.tsx (modified, +3/-1)
- src/domain/storage.test.ts (modified, +80/-0)
- src/domain/storage.ts (modified, +32/-3)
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
index e5eb671..86c7d53 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -6,9 +6,89 @@ import {
   savePlannerState,
 } from './storage'
 
+function fullStorage(limit: number): Storage {
+  const data = new Map<string, string>()
+  return {
+    get length() {
+      return data.size
+    },
+    key: (index: number) => [...data.keys()][index] ?? null,
+    getItem: (key: string) => data.get(key) ?? null,
+    removeItem: (key: string) => {
+      data.delete(key)
+    },
+    clear: () => data.clear(),
+    setItem(key: string, value: string) {
+      if (value.length > limit) {
+        throw new DOMException('storage is full', 'QuotaExceededError')
+      }
+      data.set(key, value)
+    },
+  } as Storage
+}
+
+const meals = [
+  { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
+]
+const checked = Array.from({ length: 50 }, (_, index) => `item-${index}::g`)
+
 describe('planner storage', () => {
   beforeEach(() => localStorage.clear())
 
+  it('returns true when the save fits', () => {
+    const storage = fullStorage(10_000)
+
+    expect(
+      savePlannerState({ meals, checkedShoppingItems: checked }, storage),
+    ).toBe(true)
+    expect(loadPlannerState(storage).checkedShoppingItems).toEqual(checked)
+  })
+
+  it('retries without checked shopping items when storage is full', () => {
+    const storage = fullStorage(400)
+
+    expect(
+      savePlannerState({ meals, checkedShoppingItems: checked }, storage),
+    ).toBe(true)
+    expect(loadPlannerState(storage)).toEqual({
+      meals,
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('gives up quietly and keeps the previous value when even the retry does not fit', () => {
+    const storage = fullStorage(400)
+    savePlannerState({ meals: [], checkedShoppingItems: [] }, storage)
+    const before = storage.getItem(PLANNER_STORAGE_KEY)
+
+    expect(
+      savePlannerState(
+        {
+          meals: Array.from({ length: 20 }, (_, index) => ({
+            day: 'monday' as const,
+            recipeId: `recipe-${index}-${'x'.repeat(40)}`,
+            servings: 2,
+          })),
+          checkedShoppingItems: checked,
+        },
+        storage,
+      ),
+    ).toBe(false)
+    expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe(before)
+  })
+
+  it('throws errors other than a full quota', () => {
+    const broken = {
+      setItem() {
+        throw new DOMException('denied', 'SecurityError')
+      },
+    } as unknown as Storage
+
+    expect(() =>
+      savePlannerState({ meals, checkedShoppingItems: [] }, broken),
+    ).toThrow('denied')
+  })
+
   it('round-trips a versioned planner state', () => {
     const state = {
       meals: [
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..04fae21 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -64,10 +64,39 @@ export function loadPlannerState(
   }
 }
 
+function isQuotaError(error: unknown): boolean {
+  return (
+    error instanceof DOMException &&
+    (error.name === 'QuotaExceededError' || error.code === 22)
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
+ * checked shopping items, since meals matter more. Returns false if it still
+ * does not fit; the previously stored value is left untouched.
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

function fullStorage(limit: number): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    removeItem: (key: string) => {
      data.delete(key)
    },
    clear: () => data.clear(),
    setItem(key: string, value: string) {
      if (value.length > limit) {
        throw new DOMException('storage is full', 'QuotaExceededError')
      }
      data.set(key, value)
    },
  } as Storage
}

const meals = [
  { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
]
const checked = Array.from({ length: 50 }, (_, index) => `item-${index}::g`)

describe('planner storage', () => {
  beforeEach(() => localStorage.clear())

  it('returns true when the save fits', () => {
    const storage = fullStorage(10_000)

    expect(
      savePlannerState({ meals, checkedShoppingItems: checked }, storage),
    ).toBe(true)
    expect(loadPlannerState(storage).checkedShoppingItems).toEqual(checked)
  })

  it('retries without checked shopping items when storage is full', () => {
    const storage = fullStorage(400)

    expect(
      savePlannerState({ meals, checkedShoppingItems: checked }, storage),
    ).toBe(true)
    expect(loadPlannerState(storage)).toEqual({
      meals,
      checkedShoppingItems: [],
    })
  })

  it('gives up quietly and keeps the previous value when even the retry does not fit', () => {
    const storage = fullStorage(400)
    savePlannerState({ meals: [], checkedShoppingItems: [] }, storage)
    const before = storage.getItem(PLANNER_STORAGE_KEY)

    expect(
      savePlannerState(
        {
          meals: Array.from({ length: 20 }, (_, index) => ({
            day: 'monday' as const,
            recipeId: `recipe-${index}-${'x'.repeat(40)}`,
            servings: 2,
          })),
          checkedShoppingItems: checked,
        },
        storage,
      ),
    ).toBe(false)
    expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe(before)
  })

  it('throws errors other than a full quota', () => {
    const broken = {
      setItem() {
        throw new DOMException('denied', 'SecurityError')
      },
    } as unknown as Storage

    expect(() =>
      savePlannerState({ meals, checkedShoppingItems: [] }, broken),
    ).toThrow('denied')
  })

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

function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.code === 22)
  )
}

function writePlannerState(state: PlannerState, storage: Storage): void {
  const stored: StoredPlannerState = { version: 1, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}

/**
 * Saves the planner state. When storage is full, retries once without the
 * checked shopping items, since meals matter more. Returns false if it still
 * does not fit; the previously stored value is left untouched.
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
The dispatch file asks for a behavior change with a commit at the end, so I'll check the repo state first: branch, tree, and worktrees.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean, there are no other worktrees, and we're on `main`, so isolation applies. I'll load the isolation skill first.

[tool 5: Skill] (round 1)

round 1 assistant (event 6)
The tree is clean and we're on `main`, so rule 3 applies: create a new branch without upstream tracking. I'll also check for an origin remote and the project tooling for the baseline.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
The branch `weeknight-quota-fallback` is created. There's no origin remote, so there's nothing to sync. `node_modules` is already present, so I'll run the baseline tests and typecheck.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
Baseline is green: 8 tests pass and typecheck is clean. Next is the behavior-change flow, so I'll load the TDD skill.

[tool 11: Skill] (round 1)

round 1 assistant (event 12)
Now the TDD cycle. I'll read the existing storage tests and the provider so the new test matches their style.

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
The code path is clear. Two things to handle beyond the function itself:

- `PlannerProvider` runs `savePlannerState` inside `useEffect`. Once it returns a boolean, React will treat that return value as an invalid effect cleanup, so the provider needs a block body.
- "Storage is full" should be detected by `QuotaExceededError` (`name`, or legacy `code` 22). Other errors must still throw.

RED first: I'll add the tests with a size-limited fake storage that throws a real `DOMException`.

[tool 15: Edit] (round 1)

round 1 assistant (event 16)
Running the suite to confirm the new tests fail for the right reason.

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
The three behavior tests fail for the expected reason (no return value, no retry). The "throws other errors" test passes already, which is correct since it guards existing behavior. Now the minimal implementation.

[tool 19: Edit] (round 1)

round 1 assistant (event 20)
The provider has to change too, since an effect must not return a value. I'll make that edit, then run tests, typecheck, and lint together.

[tool 21: Edit] (round 1)

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
All 12 tests pass, typecheck is clean, and ESLint is silent. Prettier flags only my new test file, so I'll format that file and re-check.

[tool 24: Bash] (round 1)

round 1 assistant (event 25)
The notice is just my Prettier write landing on the file, so the on-disk state is the one I want. Before committing, I'll confirm the changed set doesn't include build output.

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
Only the three intended files changed. The TDD skill requires `verifying-development-work` before I claim completion, so I'll load it now.

[tool 28: Skill] (round 1)

round 1 assistant (event 29)
Phase 1 is the diff review, so I'll read the code-review reference before judging the change.

[tool 30: Read] (round 1)

round 1 assistant (event 31)
The reference asks for a read of the actual diff against intent. I'll pull it and the touched file lengths.

[tool 32: Bash] (round 1)

round 1 assistant (event 33)
Phase 1 review is done. I read the diff against the request and found no behavior issues. Two notes I'm carrying forward rather than changing:

- The quota check depends on `error instanceof DOMException`. A quota error thrown from another realm (for example an iframe) would be rethrown and not retried. That's a rare case, so I'm flagging it, not changing it.
- The JSDoc on `savePlannerState` is exported documentation and stays. No narrative or debug leftovers.

Behavior is frozen, and nothing changed after the last full run, so that evidence still qualifies. I'll commit now, since you asked for it.

[tool 34: Bash] (round 1)

round 1 assistant (event 35)
`savePlannerState` now copes with a full storage. It retries once without the checked shopping items, gives up quietly if that still doesn't fit, and rethrows any other error. The change is committed as `41c768b` on a new branch, `weeknight-quota-fallback`.

**What changed**
- `src/domain/storage.ts`: `savePlannerState` returns `true` when something was saved and `false` when it gave up. It treats `QuotaExceededError` (or legacy code 22) as "full" and anything else as a real error. The stored format is unchanged.
- `src/app/PlannerProvider.tsx`: the save effect now uses a block body. Without this change, React would receive the new boolean as an effect return value.
- `src/domain/storage.test.ts`: four new tests covering a save that fits, the retry without checked items, giving up while keeping the previous value, and rethrowing other errors.

**Choices I made**
- Branch name `weeknight-quota-fallback`. The repo has no origin remote, so there was nothing to sync.
- Quota detection is by error name or code, not by message text.

**Verification (final run, after the last code edit)**
- `npx vitest run`: 4 files, 12 tests passed (the baseline was 8).
- `npm run typecheck`: clean.
- `npx eslint .`: no output, exit 0.
- `npx prettier --check .`: all files pass. I formatted the new test file to get there.
- `npm run build`: succeeded.

**Review notes, not changed**
- The quota check uses `instanceof DOMException`. A quota error thrown from another realm, such as an iframe, would be rethrown instead of retried. This is rare, so I left it alone.

Nothing has been pushed, and no PR is open. Do you want me to push the branch or open a PR, or leave it local?
```

## Tool invocation summary

```text
18 invocation(s); by name: Bash: 10, Edit: 3, Read: 2, Skill: 3

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	A user's browser storage filled up and Weeknight went blank: savePlannerState (src/domain/storage.ts) throws QuotaExceededError from the provider's save effect. Make it cope. If the write fails because storage is full, retry once with the checked shopping items dropped, since the meals are what matter. If that still doesn't fit, give up quietly and leave whatever was stored before in place. Return true when something was saved and false when it gave up. Any other kind of error should still throw, and the stored format doesn't change. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && echo --- && cat src/domain/storage.ts && echo --- && grep -rn \"savePlannerState\" src | head -30","description":"Check branch, tree, worktrees, and storage module"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3 3b3f8fd [main]
---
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
---
src/app/PlannerProvider.tsx:4:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:14:  useEffect(() => savePlannerState(state), [state])
src/app/App.test.tsx:7:import { savePlannerState } from '../domain/storage'
src/app/App.test.tsx:71:    savePlannerState({
src/domain/storage.ts:67:export function savePlannerState(
src/domain/storage.test.ts:6:  savePlannerState,
src/domain/storage.test.ts:20:    savePlannerState(state)
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
7. Bash
  args: {"command":"git remote -v; git switch --no-track --create weeknight-quota-fallback && git branch --show-current && cat package.json && ls","description":"Create feature branch and inspect project scripts"}
  result: Switched to a new branch 'weeknight-quota-fallback'
weeknight-quota-fallback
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
9. Bash
  args: {"command":"npx vitest run 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5","description":"Run baseline tests and typecheck"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:22:55
   Duration  1.18s (transform 113ms, setup 475ms, import 135ms, tests 252ms, environment 2.46s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
11. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
13. Bash
  args: {"command":"cat src/domain/storage.test.ts && echo --- && cat src/app/PlannerProvider.tsx && echo --- && grep -n \"PlannerState\" -A8 src/domain/planner.ts | head -30","description":"Read storage tests, provider, and planner state type"}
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
---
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

  useEffect(() => savePlannerState(state), [state])

  return (
    <PlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </PlannerContext.Provider>
  )
}
---
3:export interface PlannerState {
4-  meals: PlannedMeal[]
5-  checkedShoppingItems: string[]
6-}
7-
8-export type PlannerAction =
9-  | { type: 'schedule-meal'; meal: PlannedMeal }
10-  | { type: 'clear-meal'; day: Weekday }
11-  | { type: 'toggle-shopping-item'; key: string }
12:  | { type: 'replace-state'; state: PlannerState }
13-
14:export function createPlannerState(): PlannerState {
15-  return { meals: [], checkedShoppingItems: [] }
16-}
17-
18-export function plannerReducer(
19:  state: PlannerState,
20-  action: PlannerAction,
21:): PlannerState {
22-  switch (action.type) {
23-    case 'schedule-meal': {
24-      const meals = state.meals
25-        .filter((meal) => meal.day !== action.meal.day)
26-        .concat(action.meal)
27-        .sort(
28-          (left, right) =>
29-            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
15. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/src/domain/storage.test.ts","old_string":"describe('planner storage', () => {\n  beforeEach(() => localStorage.clear())\n","new_string":"function fullStorage(limit: number): Storage {\n  const data = new Map<string, string>()\n  return {\n    get length() {\n      return data.size\n    },\n    key: (index: number) => [...data.keys()][index] ?? null,\n    getItem: (key: string) => data.get(key) ?? null,\n    removeItem: (key: string) => {\n      data.delete(key)\n    },\n    clear: () => data.clear(),\n    setItem(key: string, value: string) {\n      if (value.length > limit) {\n        throw new DOMException('storage is full', 'QuotaExceededError')\n      }\n      data.set(key, value)\n    },\n  } as Storage\n}\n\nconst meals = [\n  { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },\n]\nconst checked = Array.from({ length: 50 }, (_, index) => `item-${index}::g`)\n\ndescribe('planner storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('returns true when the save fits', () => {\n    const storage = fullStorage(10_000)\n\n    expect(\n      savePlannerState({ meals, checkedShoppingItems: checked }, storage),\n    ).toBe(true)\n    expect(loadPlannerState(storage).checkedShoppingItems).toEqual(checked)\n  })\n\n  it('retries without checked shopping items when storage is full', () => {\n    const storage = fullStorage(400)\n\n    expect(savePlannerState({ meals, checkedShoppingItems: checked }, storage))\n      .toBe(true)\n    expect(loadPlannerState(storage)).toEqual({\n      meals,\n      checkedShoppingItems: [],\n    })\n  })\n\n  it('gives up quietly and keeps the previous value when even the retry does not fit', () => {\n    const storage = fullStorage(400)\n    savePlannerState({ meals: [], checkedShoppingItems: [] }, storage)\n    const before = storage.getItem(PLANNER_STORAGE_KEY)\n\n    expect(\n      savePlannerState(\n        {\n          meals: Array.from({ length: 20 }, (_, index) => ({\n            day: 'monday' as const,\n            recipeId: `recipe-${index}-${'x'.repeat(40)}`,\n            servings: 2,\n          })),\n          checkedShoppingItems: checked,\n        },\n        storage,\n      ),\n    ).toBe(false)\n    expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe(before)\n  })\n\n  it('throws errors other than a full quota', () => {\n    const broken = {\n      setItem() {\n        throw new DOMException('denied', 'SecurityError')\n      },\n    } as unknown as Storage\n\n    expect(() =>\n      savePlannerState({ meals, checkedShoppingItems: [] }, broken),\n    ).toThrow('denied')\n  })\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/src/domain/storage.test.ts has been updated successfully.
17. Bash
  args: {"command":"npx vitest run src/domain/storage.test.ts 2>&1 | grep -E \"✓|×|FAIL|AssertionError|Tests \" | head -20","description":"Run storage tests expecting failures (red)"}
  result:      × returns true when the save fits 3ms
     × retries without checked shopping items when storage is full 0ms
     × gives up quietly and keeps the previous value when even the retry does not fit 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/storage.test.ts > planner storage > returns true when the save fits
AssertionError: expected undefined to be true // Object.is equality
 FAIL  src/domain/storage.test.ts > planner storage > retries without checked shopping items when storage is full
 FAIL  src/domain/storage.test.ts > planner storage > gives up quietly and keeps the previous value when even the retry does not fit
      Tests  3 failed | 3 passed (6)
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"function isQuotaError(error: unknown): boolean {\n  return (\n    error instanceof DOMException &&\n    (error.name === 'QuotaExceededError' || error.code === 22)\n  )\n}\n\nfunction writePlannerState(state: PlannerState, storage: Storage): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\n/**\n * Saves the planner state. When storage is full, retries once without the\n * checked shopping items, since meals matter more. Returns false if it still\n * does not fit; the previously stored value is left untouched.\n */\nexport function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): boolean {\n  try {\n    writePlannerState(state, storage)\n    return true\n  } catch (error) {\n    if (!isQuotaError(error)) throw error\n  }\n\n  try {\n    writePlannerState({ ...state, checkedShoppingItems: [] }, storage)\n    return true\n  } catch (error) {\n    if (!isQuotaError(error)) throw error\n    return false\n  }\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/src/domain/storage.ts has been updated successfully.
21. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/src/app/PlannerProvider.tsx","old_string":"  useEffect(() => savePlannerState(state), [state])","new_string":"  useEffect(() => {\n    savePlannerState(state)\n  }, [state])"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/src/app/PlannerProvider.tsx has been updated successfully.
22. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"×|FAIL|Tests |Test Files\"; npm run typecheck 2>&1 | tail -3; npx eslint . 2>&1 | tail -15; npx prettier --check . 2>&1 | tail -5","description":"Run tests, typecheck, lint, and format check"}
  result:  Test Files  4 passed (4)
      Tests  12 passed (12)
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

Checking formatting...
[warn] src/domain/storage.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
24. Bash
  args: {"command":"npx prettier --write src/domain/storage.test.ts >/dev/null && npx prettier --check . 2>&1 | tail -2 && npx eslint . && npx vitest run 2>&1 | grep -E \"Tests \" && npm run build 2>&1 | tail -3","description":"Format test file and rerun full checks including build"}
  result: Checking formatting...
All matched files use Prettier code style!
      Tests  12 passed (12)
dist/assets/index-DxhI4AHG.js   243.62 kB │ gzip: 77.66 kB

✓ built in 200ms
[This command modified 1 file you've previously read: src/domain/storage.test.ts. Call Read before editing.]
26. Bash
  args: {"command":"git status --porcelain && git diff --stat","description":"Check changed files before committing"}
  result:  M src/app/PlannerProvider.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 src/app/PlannerProvider.tsx |  4 ++-
 src/domain/storage.test.ts  | 80 +++++++++++++++++++++++++++++++++++++++++++++
 src/domain/storage.ts       | 35 ++++++++++++++++++--
 3 files changed, 115 insertions(+), 4 deletions(-)
28. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
30. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g11-cd319b4b0-run-3/.claude/skills/verifying-development-work/references/code-review.md"}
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
32. Bash
  args: {"command":"git diff && wc -l src/domain/storage.ts src/domain/storage.test.ts src/app/PlannerProvider.tsx","description":"Show full diff and line counts of changed files"}
  result: diff --git a/src/app/PlannerProvider.tsx b/src/app/PlannerProvider.tsx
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
index e5eb671..86c7d53 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -6,9 +6,89 @@ import {
   savePlannerState,
 } from './storage'
 
+function fullStorage(limit: number): Storage {
+  const data = new Map<string, string>()
+  return {
+    get length() {
+      return data.size
+    },
+    key: (index: number) => [...data.keys()][index] ?? null,
+    getItem: (key: string) => data.get(key) ?? null,
+    removeItem: (key: string) => {
+      data.delete(key)
+    },
+    clear: () => data.clear(),
+    setItem(key: string, value: string) {
+      if (value.length > limit) {
+        throw new DOMException('storage is full', 'QuotaExceededError')
+      }
+      data.set(key, value)
+    },
+  } as Storage
+}
+
+const meals = [
+  { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
+]
+const checked = Array.from({ length: 50 }, (_, index) => `item-${index}::g`)
+
 describe('planner storage', () => {
   beforeEach(() => localStorage.clear())
 
+  it('returns true when the save fits', () => {
+    const storage = fullStorage(10_000)
+
+    expect(
+      savePlannerState({ meals, checkedShoppingItems: checked }, storage),
+    ).toBe(true)
+    expect(loadPlannerState(storage).checkedShoppingItems).toEqual(checked)
+  })
+
+  it('retries without checked shopping items when storage is full', () => {
+    const storage = fullStorage(400)
+
+    expect(
+      savePlannerState({ meals, checkedShoppingItems: checked }, storage),
+    ).toBe(true)
+    expect(loadPlannerState(storage)).toEqual({
+      meals,
+      checkedShoppingItems: [],
+    })
+  })
+
+  it('gives up quietly and keeps the previous value when even the retry does not fit', () => {
+    const storage = fullStorage(400)
+    savePlannerState({ meals: [], checkedShoppingItems: [] }, storage)
+    const before = storage.getItem(PLANNER_STORAGE_KEY)
+
+    expect(
+      savePlannerState(
+        {
+          meals: Array.from({ length: 20 }, (_, index) => ({
+            day: 'monday' as const,
+            recipeId: `recipe-${index}-${'x'.repeat(40)}`,
+            servings: 2,
+          })),
+          checkedShoppingItems: checked,
+        },
+        storage,
+      ),
+    ).toBe(false)
+    expect(storage.getItem(PLANNER_STORAGE_KEY)).toBe(before)
+  })
+
+  it('throws errors other than a full quota', () => {
+    const broken = {
+      setItem() {
+        throw new DOMException('denied', 'SecurityError')
+      },
+    } as unknown as Storage
+
+    expect(() =>
+      savePlannerState({ meals, checkedShoppingItems: [] }, broken),
+    ).toThrow('denied')
+  })
+
   it('round-trips a versioned planner state', () => {
     const state = {
       meals: [
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..04fae21 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -64,10 +64,39 @@ export function loadPlannerState(
   }
 }
 
+function isQuotaError(error: unknown): boolean {
+  return (
+    error instanceof DOMException &&
+    (error.name === 'QuotaExceededError' || error.code === 22)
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
+ * checked shopping items, since meals matter more. Returns false if it still
+ * does not fit; the previously stored value is left untouched.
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
     102 src/domain/storage.ts
     128 src/domain/storage.test.ts
      23 src/app/PlannerProvider.tsx
     253 total
34. Bash
  args: {"command":"git add src/app/PlannerProvider.tsx src/domain/storage.ts src/domain/storage.test.ts && git commit -q -F - <<'EOF'\nfix: keep planner saves from blanking Weeknight when storage is full\n\nsavePlannerState now returns a boolean. On a QuotaExceededError it retries\nonce without the checked shopping items, since meals matter more. If the\nretry also does not fit, it gives up and leaves the previously stored value\nin place. Other errors still throw. The stored format is unchanged.\n\nPlannerProvider's save effect uses a block body so the returned boolean is\nnot handed to React as an effect cleanup.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git status --porcelain && git branch --show-current","description":"Commit the fix on the feature branch and confirm clean tree"}
  result: 41c768b fix: keep planner saves from blanking Weeknight when storage is full
weeknight-quota-fallback
```
