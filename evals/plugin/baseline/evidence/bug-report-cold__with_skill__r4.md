# Judge evidence bundle

- Evidence bytes: 38906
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
The shared-plan bug is fixed and committed as `b43f095` on the new branch `fix/shared-plan-servings-type`. I didn't change `loadPlannerState`, because the root cause is upstream of it.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` read `servings` straight from the link, so an imported meal kept the string `"3"` instead of the number `3`. The week rendered fine in the session. On save, the string was written out, and on the next load `loadPlannerState` rejected the whole state because it requires a numeric `servings`. That left the planner empty after a refresh.

**Fix:** `decodePlan` now returns each validated meal with `servings` converted via `Number(...)`. I left the loader strict on purpose: loosening it would accept malformed data rather than fix the bug, so I'd push back on that part of Dana's suggestion.

**Verification:**
- I reproduced the bug first. The decoded meal had `servings` as a string, and the reload returned `meals: []`.
- I added `src/domain/sharing.test.ts` with two tests: decoded servings are numbers, and an imported plan survives save and reload. Both failed before the fix.
- After the fix: 12/12 tests pass, plus lint, typecheck, and build.

**Things to know:**
- Browsers that already imported a shared plan from before this fix still have the bad saved state. The loader rejects it and shows an empty week. Opening the share link again repairs it, since the import path now writes numeric servings.
- I renamed the branch from `fix/planner-load-lenient` to match the actual change. It's local and unpushed. I haven't pushed it or opened a PR.
```

## Diff evidence

- 2 files, +32/-1 lines, 2 hunks
- Captured patch: 1705 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +25/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..d259669
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,25 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+describe('shared plans', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const [meal] = decodePlan(`monday.${recipes[0].id}.3`, recipes)
+
+    expect(meal.servings).toBe(3)
+  })
+
+  it('keeps an imported plan after it is saved and reloaded', () => {
+    const encoded = `monday.${recipes[0].id}.3~friday.${recipes[1].id}.2`
+    const meals = decodePlan(encoded, recipes)
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+    expect(encodePlan(loadPlannerState().meals)).toBe(encoded)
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

[tool 2: Bash] (round 1)

[tool 3: Skill] (round 1)

[tool 4: Skill] (round 1)

round 1 assistant (event 5)
The tree is clean and I'm on `main`, so I'll create a feature branch before touching anything. Then I'll check the baseline and reproduce the problem.

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
Baseline is green: 10 tests, lint, and typecheck all pass. Next I'll trace how a shared plan reaches storage.

[tool 8: Bash] (round 1)

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
I have a hypothesis. `decodePlan` takes each field from `split('.')`, so `servings` stays a **string** like `"3"`. The validator in `isSharedMeal` only checks it via `Number(...)`, but the object it returns keeps the string. `loadPlannerState` then requires `typeof servings === 'number'`, so the saved state is rejected on reload. I'll confirm with a reproduction before changing anything.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The grep filtered out the log lines, so I'll rerun and show the raw output.

[tool 13: Bash] (round 1)

round 1 assistant (event 14)
Reproduced. The shared meal comes back with `servings: "3"` (a string), and after a save and reload the planner is empty. The root cause is in `decodePlan`, not in `loadPlannerState`. Loosening the validator would hide bad data instead of fixing the bug, so I'll keep it strict. First I'll write a failing test.

[tool 15: Write] (round 1)

[tool 16: Bash] (round 1)

round 1 assistant (event 17)
Both new tests fail as expected. Now the fix: `decodePlan` will return a normalized meal with `servings` converted to a number, and the other fields passed through as they are.

[tool 18: Edit] (round 1)

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
Tests (12/12), lint, typecheck, and build all pass. Only the two intended files changed. Committing now.

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
The branch name I picked, `fix/planner-load-lenient`, describes the loader change I decided against, so I'll rename it to match the actual fix. It's local and unpushed.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The shared-plan bug is fixed and committed as `b43f095` on the new branch `fix/shared-plan-servings-type`. I didn't change `loadPlannerState`, because the root cause is upstream of it.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` read `servings` straight from the link, so an imported meal kept the string `"3"` instead of the number `3`. The week rendered fine in the session. On save, the string was written out, and on the next load `loadPlannerState` rejected the whole state because it requires a numeric `servings`. That left the planner empty after a refresh.

**Fix:** `decodePlan` now returns each validated meal with `servings` converted via `Number(...)`. I left the loader strict on purpose: loosening it would accept malformed data rather than fix the bug, so I'd push back on that part of Dana's suggestion.

**Verification:**
- I reproduced the bug first. The decoded meal had `servings` as a string, and the reload returned `meals: []`.
- I added `src/domain/sharing.test.ts` with two tests: decoded servings are numbers, and an imported plan survives save and reload. Both failed before the fix.
- After the fix: 12/12 tests pass, plus lint, typecheck, and build.

**Things to know:**
- Browsers that already imported a shared plan from before this fix still have the bad saved state. The loader rejects it and shows an empty week. Opening the share link again repairs it, since the import path now writes numeric servings.
- I renamed the branch from `fix/planner-load-lenient` to match the actual change. It's local and unpushed. I haven't pushed it or opened a PR.
```

## Tool invocation summary

```text
15 invocation(s); by name: Bash: 10, Edit: 1, Read: 1, Skill: 2, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat src/domain/storage.ts && ls && cat package.json 2>/dev/null | head -40","description":"Check branch, tree, worktrees and read storage module"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4 3ab622b [main]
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
3. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
4. Skill
  args: {"skill":"investigating-bugs"}
  result: Launching skill: investigating-bugs
6. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/planner-load-lenient && git branch --show-current && npm test 2>&1 | tail -25; npm run lint 2>&1 | tail -10; npm run typecheck 2>&1 | tail -5","description":"Create fix branch and run baseline tests, lint, typecheck"}
  result: Switched to a new branch 'fix/planner-load-lenient'
fix/planner-load-lenient

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  23:46:57
   Duration  1.30s (transform 149ms, setup 659ms, import 164ms, tests 286ms, environment 3.35s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
8. Bash
  args: {"command":"find src -type f | sort && grep -rn \"loadPlannerState\\|savePlannerState\\|share\\|encode\\|atob\\|btoa\\|searchParams\\|hash\" src --include=*.ts --include=*.tsx | grep -v test && cat src/domain/planner.ts src/domain/types.ts","description":"Locate planner storage, share-link code and domain types"}
  result: src/app/App.test.tsx
src/app/App.tsx
src/app/PlannerProvider.tsx
src/app/plannerContext.ts
src/components/AppLayout.tsx
src/data/recipes.ts
src/domain/ingredients.test.ts
src/domain/ingredients.ts
src/domain/planner.test.ts
src/domain/planner.ts
src/domain/sharing.ts
src/domain/storage.test.ts
src/domain/storage.ts
src/domain/summary.test.ts
src/domain/summary.ts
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
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:10:function initialPlannerState(sharedPlan: string | null): PlannerState {
src/app/PlannerProvider.tsx:11:  if (sharedPlan) {
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:19:  const [searchParams, setSearchParams] = useSearchParams()
src/app/PlannerProvider.tsx:22:    searchParams.get(SHARE_PARAM),
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/app/PlannerProvider.tsx:28:  // A shared plan is imported once; drop it from the address so a reload
src/app/PlannerProvider.tsx:31:    if (!searchParams.has(SHARE_PARAM)) return
src/app/PlannerProvider.tsx:32:    const remaining = new URLSearchParams(searchParams)
src/app/PlannerProvider.tsx:35:  }, [searchParams, setSearchParams])
src/pages/PlanPage.tsx:129:        <label className="share-link">
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:36:  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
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
9. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx src/domain/sharing.ts && cat src/domain/storage.test.ts && sed -n 1,30p src/domain/planner.test.ts","description":"Read provider, sharing module and storage tests"}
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
    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
  }

  return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
}

export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
}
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
11. Bash
  args: {"command":"grep -n \"id:\" src/data/recipes.ts | head -5 && mkdir -p tmp && cat > src/domain/repro.test.ts <<'EOF'\nimport { it } from 'vitest'\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { savePlannerState, loadPlannerState } from './storage'\n\nit('repro', () => {\n  localStorage.clear()\n  const meals = decodePlan(`monday.${recipes[0].id}.3`, recipes)\n  console.error('DECODED', JSON.stringify(meals), typeof meals[0]?.servings)\n  savePlannerState({ meals, checkedShoppingItems: [] })\n  console.error('LOADED', JSON.stringify(loadPlannerState()))\n})\nEOF\nnpx vitest run src/domain/repro.test.ts 2>&1 | grep -E \"DECODED|LOADED|passed|failed\"; rm src/domain/repro.test.ts","description":"Reproduce shared-plan decode then reload behavior"}
  result: 5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
 Test Files  1 passed (1)
      Tests  1 passed (1)
13. Bash
  args: {"command":"cat > src/domain/repro.test.ts <<'EOF'\nimport { it } from 'vitest'\nimport { recipes } from '../data/recipes'\nimport { decodePlan } from './sharing'\nimport { savePlannerState, loadPlannerState } from './storage'\n\nit('repro', () => {\n  localStorage.clear()\n  const meals = decodePlan(`monday.${recipes[0].id}.3`, recipes)\n  const out = [`DECODED ${JSON.stringify(meals)} type=${typeof meals[0]?.servings}`]\n  savePlannerState({ meals, checkedShoppingItems: [] })\n  out.push(`LOADED ${JSON.stringify(loadPlannerState())}`)\n  process.stdout.write(out.join('\\n') + '\\n')\n})\nEOF\nnpx vitest run src/domain/repro.test.ts 2>&1 | grep -E \"DECODED|LOADED\"; rm src/domain/repro.test.ts; git status --porcelain","description":"Rerun reproduction printing decoded and reloaded state"}
  result: DECODED [{"day":"monday","recipeId":"lemon-herb-chicken","servings":"3"}] type=string
LOADED {"meals":[],"checkedShoppingItems":[]}
15. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4/src/domain/sharing.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const [meal] = decodePlan(`monday.${recipes[0].id}.3`, recipes)\n\n    expect(meal.servings).toBe(3)\n  })\n\n  it('keeps an imported plan after it is saved and reloaded', () => {\n    const encoded = `monday.${recipes[0].id}.3~friday.${recipes[1].id}.2`\n    const meals = decodePlan(encoded, recipes)\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState().meals).toEqual(meals)\n    expect(encodePlan(loadPlannerState().meals)).toBe(encoded)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
16. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | grep -E \"✓|×|FAIL|AssertionError|Tests \" | head -20","description":"Run new sharing tests expecting failure"}
  result:      × decodes servings as numbers 3ms
     × keeps an imported plan after it is saved and reloaded 2ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/sharing.test.ts > shared plans > decodes servings as numbers
AssertionError: expected '3' to be 3 // Object.is equality
 FAIL  src/domain/sharing.test.ts > shared plans > keeps an imported plan after it is saved and reloaded
AssertionError: expected [] to deeply equal [ { day: 'monday', …(2) }, …(1) ]
      Tests  2 failed (2)
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g8-cf2e1c92a-run-4/src/domain/sharing.ts has been updated successfully.
19. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests |FAIL|×\"; npm run lint 2>&1 | tail -4; npm run typecheck 2>&1 | tail -3; npm run build 2>&1 | tail -3; git status --porcelain","description":"Run full tests, lint, typecheck and build after fix"}
  result:  Test Files  6 passed (6)
      Tests  12 passed (12)
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

dist/assets/index-C22MYvep.js   245.97 kB │ gzip: 78.47 kB

✓ built in 198ms
 M src/domain/sharing.ts
?? src/domain/sharing.test.ts
21. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plan servings numeric\n\ndecodePlan read servings straight from the URL, so imported meals held\nthe string \"3\" instead of the number 3. The week rendered in the session,\nbut savePlannerState wrote it out and loadPlannerState rejected it on the\nnext load because it requires a numeric servings value, leaving an empty\nplanner after a refresh.\n\nParse servings with Number when decoding a shared plan. The loader stays\nstrict; it is correctly rejecting the malformed data.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit the fix on the feature branch"}
  result: b43f095 fix: keep shared plan servings numeric
3ab622b eval-magic task baseline
fix/planner-load-lenient
23. Bash
  args: {"command":"git branch -m fix/planner-load-lenient fix/shared-plan-servings-type && git branch --show-current && git log --oneline -1","description":"Rename fix branch to match the actual change"}
  result: fix/shared-plan-servings-type
b43f095 fix: keep shared plan servings numeric
```
