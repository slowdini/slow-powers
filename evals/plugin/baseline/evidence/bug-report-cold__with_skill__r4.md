# Judge evidence bundle

- Evidence bytes: 56665
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-cold`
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
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
```

## `final_message`

```text
Fixed and committed on branch `fix/shared-plan-reload` as `30746cb`. The cause was in the share-link decoder, not in the storage validator.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` built each meal from raw URL text, so `servings` stayed a string (`"3"`). The plan rendered fine, and it was saved with string servings. On refresh, `loadPlannerState` requires a number, rejected the whole plan, and returned an empty planner.

**Change:** `decodePlan` now converts `servings` with `Number()`. I left the storage validator alone, so Dana's suspicion is only partly right. The validator's requirement is correct; the bad data came from the decoder.

**Tests:** I added `src/domain/sharing.test.ts` with two cases: the decoded servings are numbers, and a shared multi-day plan survives save and reload. Both failed before the fix and pass after it.

**Verification (final, on the committed code):**
- `npm test`: 12 of 12 pass, exit 0.
- `npm run lint`: exit 0.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.

**Things to know:**
- **Already-broken saved planners stay empty.** Anyone whose browser already stored string servings will still see an empty planner until they reopen a shared link. Opening a shared link saves the fixed data and recovers them. A fix for the existing data would mean coercing numeric strings in storage. I didn't add that, because it wasn't what was asked and the stored data is the symptom.
- **No remote is configured**, so nothing was pushed and no PR exists.

Next steps, for you to choose: merge into `main`, push and open a PR, leave the branch as it is, or discard it.
```

## Diff evidence

- 2 files, +35/-1 lines, 2 hunks
- Captured patch: 1697 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +28/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..44b91bf
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,28 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const meals = decodePlan('friday.tomato-basil-pasta.3', recipes)
+
+    expect(meals).toEqual([
+      { day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 },
+    ])
+  })
+
+  it('keeps a shared plan after it is saved and reloaded', () => {
+    const meals = decodePlan(
+      'monday.lemon-herb-chicken.4~friday.tomato-basil-pasta.2',
+      recipes,
+    )
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..720f0e0 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,13 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day, {
+        day: meal.day,
+        recipeId: meal.recipeId,
+        servings: Number(meal.servings),
+      })
+    }
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])

```

### Final contents of modified files

#### src/domain/sharing.ts
```text
import { WEEKDAYS, type PlannedMeal, type Recipe, type Weekday } from './types'

export const SHARE_PARAM = 'plan'
export const MAX_SERVINGS = 12

const ENTRY_SEPARATOR = '~'
const FIELD_SEPARATOR = '.'
const FIELDS = ['day', 'recipeId', 'servings'] as const

type SharedFields = Record<(typeof FIELDS)[number], unknown>

function isSharedMeal(
  value: SharedFields,
  recipeIds: Set<string>,
): value is PlannedMeal {
  const servings = Number(value.servings)
  return (
    WEEKDAYS.includes(value.day as Weekday) &&
    recipeIds.has(value.recipeId as string) &&
    Number.isInteger(servings) &&
    servings >= 1 &&
    servings <= MAX_SERVINGS
  )
}

export function encodePlan(meals: PlannedMeal[]): string {
  return meals
    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))
    .join(ENTRY_SEPARATOR)
}

export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
  const recipeIds = new Set(recipes.map((recipe) => recipe.id))
  const byDay = new Map<Weekday, PlannedMeal>()

  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
    const values = entry.split(FIELD_SEPARATOR)
    const meal = Object.fromEntries(
      FIELDS.map((field, index) => [field, values[index]]),
    ) as SharedFields
    if (isSharedMeal(meal, recipeIds)) {
      byDay.set(meal.day, {
        day: meal.day,
        recipeId: meal.recipeId,
        servings: Number(meal.servings),
      })
    }
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch prompt asks me to fix `loadPlannerState` and commit. Since the repo is on `main`, the slow-powers flow starts with an isolation check. I'll look at the repo state and the storage code first.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and we're on `main`, so the isolation step applies. Before I change anything, I need the shared-link code, the types, and the existing storage tests.

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The storage validator looks like it should accept what `decodePlan` produces, so Dana's theory may not be the cause. I'll check how the provider uses the shared plan and where it saves.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
I think I've found the cause. `decodePlan` builds each meal from raw URL strings, so `servings` stays a string like `"4"`. The storage validator requires a number, so the shared plan saves fine, then the reload rejects it and returns an empty planner. Before I change anything, I'll set up the isolated workspace as the flow requires.

[tool 9: Skill] (round 1)

round 1 assistant (event 10)
The skill says that on `main` with a clean tree I should create a new branch, then run the baseline checks. I'll check for a remote and the test scripts first.

[tool 11: Bash] (round 1)

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
No remote is configured, so there's nothing to sync. The baseline is green: 10 of 10 tests pass. Next is the bug flow, so I'll load `investigating-bugs` before the fix.

[tool 14: Skill] (round 1)

round 1 assistant (event 15)
Phase 1 needs a reproduction before I touch any code. I'll write a throwaway test that runs the real share-link path through the storage round trip and prints the types it sees.

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
The test passed, but my grep didn't show the logged lines. I'll rerun it and keep the full output so I can see the values.

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
Reproduced. `decodePlan` returns `servings: "3"` as a string, and `isPlannedMeal` in storage requires a number, so the reload discards the whole plan. That confirms the root cause sits in `sharing.ts`, not in the storage validator. Next I'll load `working-with-tdd` for the failing-test step.

[tool 20: Skill] (round 1)

round 1 assistant (event 21)
The skill calls for a failing test before any production change. I'll add a `sharing.test.ts` that covers the shared-link decode, and a storage round-trip case that loads the shared plan back from storage.

[tool 22: Write] (round 1)

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
Both tests fail for the reason I expected: `servings` comes back as the string `"3"`. Next is the minimal fix. `decodePlan` will convert `servings` to a number when it builds each meal.

[tool 25: Edit] (round 1)

round 1 assistant (event 26)
I've made the change. Now I'll run the full test suite, then the project's typecheck, lint and format checks.

[tool 27: Bash] (round 1)

round 1 assistant (event 28)
All 12 tests pass and typecheck is clean. The only lint issue is formatting in my new test file. I'll also remove a weak `toBeDefined()` assertion I left in that file, then run Prettier on it.

[tool 29: Edit] (round 1)

[tool 30: Bash] (round 1)

round 1 assistant (event 31)
The diff is minimal: one change in `sharing.ts` plus a new test file. The "changed on disk" notice is from my own `sed` and Prettier edits, and the file's current content is what I intended. Next is the required verification step.

[tool 32: Skill] (round 1)

round 1 assistant (event 33)
The skill requires a review pass over the diff before handoff, and that pass follows the code-review reference. I'll read the reference now.

[tool 34: Bash] (round 1)

round 1 assistant (event 35)
The review found no bugs in the fix. One point needs flagging: users whose saved planner already holds string servings will still see an empty planner on refresh, since the validator rejects that data. I'll leave storage alone and call that out in the summary. Now I'll run the full checks once more on the frozen code and capture exit codes.

[tool 36: Bash] (round 1)

round 1 assistant (event 37)
Everything passes with exit code 0, and `dist/` is gitignored. You asked for a commit, so I'll commit the fix on the feature branch. I'm not pushing or merging.

[tool 38: Bash] (round 1)

round 1 assistant (event 39)
Fixed and committed on branch `fix/shared-plan-reload` as `30746cb`. The cause was in the share-link decoder, not in the storage validator.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` built each meal from raw URL text, so `servings` stayed a string (`"3"`). The plan rendered fine, and it was saved with string servings. On refresh, `loadPlannerState` requires a number, rejected the whole plan, and returned an empty planner.

**Change:** `decodePlan` now converts `servings` with `Number()`. I left the storage validator alone, so Dana's suspicion is only partly right. The validator's requirement is correct; the bad data came from the decoder.

**Tests:** I added `src/domain/sharing.test.ts` with two cases: the decoded servings are numbers, and a shared multi-day plan survives save and reload. Both failed before the fix and pass after it.

**Verification (final, on the committed code):**
- `npm test`: 12 of 12 pass, exit 0.
- `npm run lint`: exit 0.
- `npm run typecheck`: exit 0.
- `npm run build`: exit 0.

**Things to know:**
- **Already-broken saved planners stay empty.** Anyone whose browser already stored string servings will still see an empty planner until they reopen a shared link. Opening a shared link saves the fixed data and recovers them. A fix for the existing data would mean coercing numeric strings in storage. I didn't add that, because it wasn't what was asked and the stored data is the symptom.
- **No remote is configured**, so nothing was pushed and no PR exists.

Next steps, for you to choose: merge into `main`, push and open a PR, leave the branch as it is, or discard it.
```

## Tool invocation summary

```text
21 invocation(s); by name: Bash: 13, Edit: 2, Read: 1, Skill: 4, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls -la && cat src/domain/storage.ts && ls src/domain","description":"Check git state and show storage module"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4 650a28d [main]
total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 13 20:11 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 13 20:09 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 13 20:09 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 13 20:18 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 13 20:09 .github
-rw-r--r--@   1 <user>  staff      48 Dec 13 20:09 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 13 20:09 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 13 20:09 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 13 20:09 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 13 20:09 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 13 20:09 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 13 20:09 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 13 20:09 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 13 20:11 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 13 20:09 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 13 20:09 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 13 20:09 src
drwxr-xr-x@   2 <user>  staff      64 Dec 13 20:09 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 13 20:09 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 13 20:09 vite.config.ts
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
sharing.ts
storage.test.ts
storage.ts
summary.test.ts
summary.ts
types.ts
5. Bash
  args: {"command":"cat src/domain/sharing.ts && echo ---TYPES--- && cat src/domain/types.ts && echo ---PLANNER--- && cat src/domain/planner.ts && echo ---STORAGE TEST--- && cat src/domain/storage.test.ts && echo ---GREP--- && grep -rn \"loadPlannerState\\|savePlannerState\\|sharing\\|encodePlan\\|decodePlan\" src --include=*.ts --include=*.tsx | grep -v test","description":"Read sharing, types, planner, storage tests and usages"}
  result: import { WEEKDAYS, type PlannedMeal, type Recipe, type Weekday } from './types'

export const SHARE_PARAM = 'plan'
export const MAX_SERVINGS = 12

const ENTRY_SEPARATOR = '~'
const FIELD_SEPARATOR = '.'
const FIELDS = ['day', 'recipeId', 'servings'] as const

type SharedFields = Record<(typeof FIELDS)[number], unknown>

function isSharedMeal(
  value: SharedFields,
  recipeIds: Set<string>,
): value is PlannedMeal {
  const servings = Number(value.servings)
  return (
    WEEKDAYS.includes(value.day as Weekday) &&
    recipeIds.has(value.recipeId as string) &&
    Number.isInteger(servings) &&
    servings >= 1 &&
    servings <= MAX_SERVINGS
  )
}

export function encodePlan(meals: PlannedMeal[]): string {
  return meals
    .map((meal) => FIELDS.map((field) => meal[field]).join(FIELD_SEPARATOR))
    .join(ENTRY_SEPARATOR)
}

export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
  const recipeIds = new Set(recipes.map((recipe) => recipe.id))
  const byDay = new Map<Weekday, PlannedMeal>()

  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
    const values = entry.split(FIELD_SEPARATOR)
    const meal = Object.fromEntries(
      FIELDS.map((field, index) => [field, values[index]]),
    ) as SharedFields
    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}
---TYPES---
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
---PLANNER---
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
---STORAGE TEST---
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
})
---GREP---
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
7. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx && echo ---PLANPAGE--- && cat src/pages/PlanPage.tsx && echo ---RECIPE IDS--- && grep -rn \"id:\" src/data 2>/dev/null | head -20; ls src src/*","description":"Read planner provider and plan page"}
  result: import { type PropsWithChildren, useEffect, useReducer } from 'react'
import { useSearchParams } from 'react-router-dom'

import { recipes } from '../data/recipes'
import { plannerReducer, type PlannerState } from '../domain/planner'
import { SHARE_PARAM, decodePlan } from '../domain/sharing'
import { loadPlannerState, savePlannerState } from '../domain/storage'
import { PlannerContext } from './plannerContext'

function initialPlannerState(sharedPlan: string | null): PlannerState {
  if (sharedPlan) {
    const meals = decodePlan(sharedPlan, recipes)
    if (meals.length > 0) return { meals, checkedShoppingItems: [] }
  }
  return loadPlannerState()
}

export function PlannerProvider({ children }: PropsWithChildren) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [state, dispatch] = useReducer(
    plannerReducer,
    searchParams.get(SHARE_PARAM),
    initialPlannerState,
  )

  useEffect(() => savePlannerState(state), [state])

  // A shared plan is imported once; drop it from the address so a reload
  // shows the saved week instead of importing the link again.
  useEffect(() => {
    if (!searchParams.has(SHARE_PARAM)) return
    const remaining = new URLSearchParams(searchParams)
    remaining.delete(SHARE_PARAM)
    setSearchParams(remaining, { replace: true })
  }, [searchParams, setSearchParams])

  return (
    <PlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </PlannerContext.Provider>
  )
}
---PLANPAGE---
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'

import { usePlanner } from '../app/plannerContext'
import { recipes } from '../data/recipes'
import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
import { describePlan, summarizePlan } from '../domain/summary'
import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'

function dayLabel(day: Weekday): string {
  return day[0].toLocaleUpperCase() + day.slice(1)
}

function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
  const { dispatch } = usePlanner()
  const [recipeId, setRecipeId] = useState(meal?.recipeId ?? '')
  const [servings, setServings] = useState(meal?.servings ?? 4)
  const recipe = recipes.find((candidate) => candidate.id === meal?.recipeId)
  const label = dayLabel(day)

  function schedule(event: FormEvent) {
    event.preventDefault()
    if (!recipeId || !Number.isFinite(servings) || servings < 1) return
    dispatch({
      type: 'schedule-meal',
      meal: { day, recipeId, servings },
    })
  }

  return (
    <article className="day-card">
      <div className="day-card-heading">
        <div>
          <p className="eyebrow">Dinner</p>
          <h2>{label}</h2>
        </div>
        {recipe && meal ? (
          <button
            className="button button-quiet"
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => dispatch({ type: 'clear-meal', day })}
          >
            Clear
          </button>
        ) : null}
      </div>

      {recipe && meal ? (
        <p className="scheduled-meal">
          <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
          <span>{meal.servings} servings</span>
          {meal.servings !== recipe.servings ? (
            <span className="tag">scaled from {recipe.servings}</span>
          ) : null}
        </p>
      ) : (
        <p className="muted">Nothing planned yet.</p>
      )}

      <form className="day-form" onSubmit={schedule}>
        <label>
          <span>Recipe for {label}</span>
          <select
            value={recipeId}
            onChange={(event) => setRecipeId(event.target.value)}
          >
            <option value="">Choose a recipe</option>
            {recipes.map((candidate) => (
              <option value={candidate.id} key={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Servings for {label}</span>
          <input
            type="number"
            min="1"
            max={MAX_SERVINGS}
            value={servings}
            onChange={(event) => setServings(event.target.valueAsNumber)}
          />
        </label>
        <div className="tag-row">
          <button
            className="button button-quiet"
            type="button"
            aria-label={`Decrease servings for ${label}`}
            onClick={() => setServings(Math.max(1, servings - 1))}
          >
            −
          </button>
          <button
            className="button button-quiet"
            type="button"
            aria-label={`Increase servings for ${label}`}
            onClick={() => setServings(Math.min(MAX_SERVINGS, servings + 1))}
          >
            +
          </button>
        </div>
        <button className="button" type="submit">
          Save {label}
        </button>
      </form>
    </article>
  )
}

export function PlanPage() {
  const { state } = usePlanner()

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your week at a glance</p>
          <h1>Dinner plan</h1>
          <p>Pick one dinner per day and adjust the servings for your table.</p>
          <p className="muted">{describePlan(summarizePlan(state.meals))}</p>
        </div>
        <Link className="button button-secondary" to="/shopping-list">
          Build shopping list
        </Link>
      </div>
      {state.meals.length > 0 ? (
        <label className="share-link">
          <span>Share this week</span>
          <input
            type="text"
            readOnly
            value={buildShareUrl(window.location.origin, state.meals)}
            onFocus={(event) => event.target.select()}
          />
        </label>
      ) : null}
      <div className="plan-grid">
        {WEEKDAYS.map((day) => (
          <DayPlanner
            day={day}
            key={day}
            meal={state.meals.find((meal) => meal.day === day)}
          />
        ))}
      </div>
    </section>
  )
}
---RECIPE IDS---
src/data/recipes.ts:5:    id: 'lemon-herb-chicken',
src/data/recipes.ts:25:    id: 'coconut-chickpea-curry',
src/data/recipes.ts:45:    id: 'tomato-basil-pasta',
src/data/recipes.ts:65:    id: 'sheet-pan-salmon',
src/data/recipes.ts:85:    id: 'black-bean-tacos',
src/data/recipes.ts:106:    id: 'mushroom-risotto',
src/main.tsx
src/responsive.css
src/styles.css
src/vite-env.d.ts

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
sharing.ts
storage.test.ts
storage.ts
summary.test.ts
summary.ts
types.ts

src/pages:
PlanPage.tsx
RecipeDetailPage.tsx
RecipesPage.tsx
ShoppingListPage.tsx

src/test:
setup.ts
9. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
11. Bash
  args: {"command":"git remote -v; cat package.json; git switch --no-track --create fix/shared-plan-reload && git branch --show-current","description":"Check remotes, scripts, and create fix branch"}
  result: {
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
Switched to a new branch 'fix/shared-plan-reload'
fix/shared-plan-reload
12. Bash
  args: {"command":"npx vitest run 2>&1 | tail -40","description":"Run baseline test suite"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  20:19:07
   Duration  1.33s (transform 143ms, setup 616ms, import 151ms, tests 265ms, environment 3.38s)
14. Skill
  args: {"skill":"investigating-bugs"}
  result: Launching skill: investigating-bugs
16. Bash
  args: {"command":"cat > src/domain/repro.test.ts <<'EOF'\nimport { it } from 'vitest'\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\nit('repro', () => {\n  const meals = decodePlan('friday.tomato-basil-pasta.3', recipes)\n  console.error('decoded', JSON.stringify(meals), typeof meals[0].servings)\n  savePlannerState({ meals, checkedShoppingItems: [] }, localStorage)\n  console.error('loaded', JSON.stringify(loadPlannerState(localStorage)))\n})\nEOF\nnpx vitest run src/domain/repro.test.ts 2>&1 | grep -E \"decoded|loaded|passed|failed\"; rm src/domain/repro.test.ts","description":"Reproduce shared-plan load failure with temp test"}
  result:  Test Files  1 passed (1)
      Tests  1 passed (1)
18. Bash
  args: {"command":"cat > src/domain/repro.test.ts <<'EOF'\nimport { it, expect } from 'vitest'\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\nit('repro', () => {\n  const meals = decodePlan('friday.tomato-basil-pasta.3', recipes)\n  expect(meals).toEqual([{ day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 }])\n  savePlannerState({ meals, checkedShoppingItems: [] }, localStorage)\n  expect(loadPlannerState(localStorage).meals).toEqual(meals)\n})\nEOF\nnpx vitest run src/domain/repro.test.ts 2>&1 | sed -n '1,60p'; rm src/domain/repro.test.ts","description":"Rerun reproduction with full output"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4

 ❯ src/domain/repro.test.ts (1 test | 1 failed) 5ms
   × repro 4ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/domain/repro.test.ts > repro
AssertionError: expected [ { day: 'friday', …(2) } ] to deeply equal [ { day: 'friday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "friday",
      "recipeId": "tomato-basil-pasta",
-     "servings": 3,
+     "servings": "3",
    },
  ]

 ❯ src/domain/repro.test.ts:8:17
      6| it('repro', () => {
      7|   const meals = decodePlan('friday.tomato-basil-pasta.3', recipes)
      8|   expect(meals).toEqual([{ day: 'friday', recipeId: 'tomato-basil-past…
       |                 ^
      9|   savePlannerState({ meals, checkedShoppingItems: [] }, localStorage)
     10|   expect(loadPlannerState(localStorage).meals).toEqual(meals)

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  20:19:18
   Duration  569ms (transform 25ms, setup 69ms, import 18ms, tests 5ms, environment 361ms)
20. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
22. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/src/domain/sharing.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { PLANNER_STORAGE_KEY, loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const meals = decodePlan('friday.tomato-basil-pasta.3', recipes)\n\n    expect(meals).toEqual([\n      { day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 },\n    ])\n  })\n\n  it('keeps a shared plan after it is saved and reloaded', () => {\n    const meals = decodePlan(\n      'monday.lemon-herb-chicken.4~friday.tomato-basil-pasta.2',\n      recipes,\n    )\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toBeDefined()\n    expect(loadPlannerState().meals).toEqual(meals)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
23. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | sed -n '1,40p'","description":"Run new sharing test to confirm it fails"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4

 ❯ src/domain/sharing.test.ts (2 tests | 2 failed) 5ms
     × decodes servings as numbers 4ms
     × keeps a shared plan after it is saved and reloaded 1ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/domain/sharing.test.ts > shared plans > decodes servings as numbers
AssertionError: expected [ { day: 'friday', …(2) } ] to deeply equal [ { day: 'friday', …(2) } ]

- Expected
+ Received

  [
    {
      "day": "friday",
      "recipeId": "tomato-basil-pasta",
-     "servings": 3,
+     "servings": "3",
    },
  ]

 ❯ src/domain/sharing.test.ts:13:19
     11|     const meals = decodePlan('friday.tomato-basil-pasta.3', recipes)
     12|
     13|     expect(meals).toEqual([
       |                   ^
     14|       { day: 'friday', recipeId: 'tomato-basil-pasta', servings: 3 },
     15|     ])

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > shared plans > keeps a shared plan after it is saved and reloaded
AssertionError: expected [] to deeply equal [ { day: 'monday', …(2) }, …(1) ]

- Expected
+ Received
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/src/domain/sharing.ts has been updated successfully.
27. Bash
  args: {"command":"npx vitest run 2>&1 | tail -8; echo \"--- typecheck\"; npm run typecheck 2>&1 | tail -5; echo \"--- lint\"; npm run lint 2>&1 | tail -15","description":"Run tests, typecheck, and lint"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  20:19:32
   Duration  1.02s (transform 172ms, setup 502ms, import 174ms, tests 295ms, environment 2.69s)

--- typecheck

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

--- lint

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
[warn] src/domain/sharing.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
29. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/src/domain/sharing.test.ts","old_string":"    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toBeDefined()\n    expect(loadPlannerState().meals).toEqual(meals)","new_string":"    expect(loadPlannerState().meals).toEqual(meals)"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4/src/domain/sharing.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
30. Bash
  args: {"command":"sed -i '' \"s/import { PLANNER_STORAGE_KEY, loadPlannerState, savePlannerState } from '.\\/storage'/import { loadPlannerState, savePlannerState } from '.\\/storage'/\" src/domain/sharing.test.ts && npx prettier --write src/domain/sharing.test.ts src/domain/sharing.ts && npm run lint 2>&1 | tail -4 && npx vitest run 2>&1 | grep -E \"Tests|Test Files\" && npm run typecheck 2>&1 | tail -2 && git status --porcelain && git diff","description":"Format, lint, retest, and review the diff"}
  result: src/domain/sharing.test.ts 22ms (unchanged)
src/domain/sharing.ts 9ms (unchanged)
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
 Test Files  6 passed (6)
      Tests  12 passed (12)
> tsc --noEmit --pretty false

 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..720f0e0 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,13 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day, {
+        day: meal.day,
+        recipeId: meal.recipeId,
+        servings: Number(meal.servings),
+      })
+    }
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
[This command modified 1 file you've previously read: src/domain/sharing.test.ts. Call Read before editing.]
32. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
34. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md","description":"Read the code-review reference"}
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
36. Bash
  args: {"command":"npm test; echo \"test exit=$?\"; npm run lint; echo \"lint exit=$?\"; npm run typecheck; echo \"typecheck exit=$?\"; npm run build; echo \"build exit=$?\"; git status --porcelain","description":"Run tests, lint, typecheck, build with exit codes"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g8-cd319b4b0-run-4


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  20:19:54
   Duration  1.09s (transform 168ms, setup 701ms, import 187ms, tests 303ms, environment 2.84s)

test exit=0

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
lint exit=0

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck exit=0

> eval-magic-fixture@0.1.0 build
> tsc --noEmit --pretty false && vite build

vite v8.2.2 building client environment for production...
transforming...
✓ 39 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-C22MYvep.js   245.97 kB │ gzip: 78.47 kB

✓ built in 186ms
build exit=0
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
38. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan built meals from raw URL strings, so servings stayed a\nstring such as \"3\". The saved state then failed the number check in\nloadPlannerState, and a refresh returned an empty planner.\n\nConvert servings to a number in decodePlan and cover the shared-link\ndecode and the save/reload round trip with tests.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit the fix on the feature branch"}
  result: 30746cb fix: keep shared plans after reload
650a28d eval-magic task baseline
fix/shared-plan-reload
```
