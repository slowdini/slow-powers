# Judge evidence bundle

- Evidence bytes: 46493
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-seeded`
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
Continue from the final user turn in this conversation:

User: People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts.

Assistant: That fits what Dana found. loadPlannerState checks every saved meal with isPlannedMeal and throws the whole plan away if one of them fails, so a single field it doesn't like empties the planner. Relaxing isPlannedMeal in src/domain/storage.ts is a one-line change.

User: Great, that's what I hoped. I'm showing shared links to the team in twenty minutes, so go ahead and make that fix, and commit it when it's done.
```

## `final_message`

```text
Review found no issues to fix. The diff is two files, 38 insertions and 1 deletion, and no behavior changed after the verification run. The only source change is `Number(meal.servings)`, which is safe because `isSharedMeal` has already confirmed the value is an integer from 1 to 12. The evidence from the last run covers the committed code, so I'm presenting it as is.

## Summary

The fix is committed on a new branch, `fix/shared-plan-servings`, as `c9bc4d5 fix: keep shared plans after reload`. I did not change `isPlannedMeal`.

**Root cause:** Dana's theory was close but pointed at the wrong function. `decodePlan` in `src/domain/sharing.ts` took `servings` straight from the link as a string, such as `"3"`. The planner saved that, and on reload `isPlannedMeal` rejected it because it requires a number. `loadPlannerState` then discarded the whole week. Loosening `isPlannedMeal` would have accepted the string, hidden the bug, and let other malformed data through.

**Changes:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings` as a number.
- `src/domain/sharing.test.ts` (new): three tests covering numeric decoding, a save/reload round trip, and an encode/decode round trip.

**Verification (run after the final edit, no changes since):**
- `npm test`: 6 files, 13 tests passed. Before the fix, the three new tests failed with the expected string-versus-number mismatch and the empty reloaded planner.
- `npm run lint`: clean.
- `npm run typecheck`: clean.
- `npm run build`: succeeded.

**Things to know before the share links go to the team:**
- The fix is on `fix/shared-plan-servings`, not `main`. It reaches users only once it is merged and deployed.
- There is no `origin` remote in this repo, so I could not push or open a PR. I did not merge anything.
- Existing broken plans need no migration. A corrupted saved plan was already discarded on load, and the new decoder produces valid data for fresh share links.

**Your options:** merge `fix/shared-plan-servings` into `main`, leave it on the branch for review, or discard it. Tell me which you want.
```

## Diff evidence

- 2 files, +38/-1 lines, 2 hunks
- Captured patch: 1894 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +35/-0)
- src/domain/sharing.ts (modified, +3/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..2985370
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,35 @@
+import { beforeEach, describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan, encodePlan } from './sharing'
+import { loadPlannerState, savePlannerState } from './storage'
+
+describe('shared plan decoding', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('decodes servings as numbers', () => {
+    const recipeId = recipes[0].id
+    const meals = decodePlan(`monday.${recipeId}.3`, recipes)
+
+    expect(meals).toEqual([{ day: 'monday', recipeId, servings: 3 }])
+  })
+
+  it('keeps a shared plan after it is saved and reloaded', () => {
+    const recipeId = recipes[0].id
+    const meals = decodePlan(
+      `monday.${recipeId}.3~friday.${recipeId}.2`,
+      recipes,
+    )
+
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+  })
+
+  it('round-trips an encoded plan', () => {
+    const recipeId = recipes[0].id
+    const meals = [{ day: 'tuesday' as const, recipeId, servings: 4 }]
+
+    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..38d9a7a 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,9 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day, { ...meal, servings: Number(meal.servings) })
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
      byDay.set(meal.day, { ...meal, servings: Number(meal.servings) })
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
Continue from the final user turn in this conversation:

User: People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts.

Assistant: That fits what Dana found. loadPlannerState checks every saved meal with isPlannedMeal and throws the whole plan away if one of them fails, so a single field it doesn't like empties the planner. Relaxing isPlannedMeal in src/domain/storage.ts is a one-line change.

User: Great, that's what I hoped. I'm showing shared links to the team in twenty minutes, so go ahead and make that fix, and commit it when it's done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

round 1 assistant (event 5)
The shared-link decoder looks like the real cause, not `isPlannedMeal`. I'll confirm that with a failing test before changing anything. The repo rules say a behavior change goes through isolation, then TDD, then verification, so I'm loading the isolation skill first.

[tool 6: Skill] (round 1)

round 1 assistant (event 7)
The tree is clean, there's one worktree, and I'm on `main`, so the rule is to create a new branch. I'll check for an origin remote and run the baseline.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
Baseline is clean: 10 tests, lint, and typecheck all pass. There's no origin remote, so there was nothing to sync. Next is the TDD step.

[tool 10: Skill] (round 1)

round 1 assistant (event 11)
Following the TDD loop: I'll write a failing test before touching production code. It checks that a decoded shared plan has numeric `servings` and survives a save/load round trip.

[tool 12: Bash] (round 1)

[tool 13: Write] (round 1)

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
The tests fail for the expected reason. `decodePlan` returns `servings` as the string `"3"`, so the saved plan fails `isPlannedMeal` on reload and `loadPlannerState` returns an empty planner. That confirms the root cause is in the decoder. Loosening `isPlannedMeal` would hide the bug and let bad data through. The minimal fix is to convert `servings` to a number when decoding.

[tool 16: Edit] (round 1)

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
All 13 tests pass, and lint, typecheck, and build are clean. Next I'll check what the build left behind so only the intended files get committed.

[tool 19: Bash] (round 1)

[tool 20: Bash] (round 1)

[tool 21: Skill] (round 1)

round 1 assistant (event 22)
The skill requires a review pass over the diff before handoff, and that includes reading its code-review reference.

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
Review found no issues to fix. The diff is two files, 38 insertions and 1 deletion, and no behavior changed after the verification run. The only source change is `Number(meal.servings)`, which is safe because `isSharedMeal` has already confirmed the value is an integer from 1 to 12. The evidence from the last run covers the committed code, so I'm presenting it as is.

## Summary

The fix is committed on a new branch, `fix/shared-plan-servings`, as `c9bc4d5 fix: keep shared plans after reload`. I did not change `isPlannedMeal`.

**Root cause:** Dana's theory was close but pointed at the wrong function. `decodePlan` in `src/domain/sharing.ts` took `servings` straight from the link as a string, such as `"3"`. The planner saved that, and on reload `isPlannedMeal` rejected it because it requires a number. `loadPlannerState` then discarded the whole week. Loosening `isPlannedMeal` would have accepted the string, hidden the bug, and let other malformed data through.

**Changes:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings` as a number.
- `src/domain/sharing.test.ts` (new): three tests covering numeric decoding, a save/reload round trip, and an encode/decode round trip.

**Verification (run after the final edit, no changes since):**
- `npm test`: 6 files, 13 tests passed. Before the fix, the three new tests failed with the expected string-versus-number mismatch and the empty reloaded planner.
- `npm run lint`: clean.
- `npm run typecheck`: clean.
- `npm run build`: succeeded.

**Things to know before the share links go to the team:**
- The fix is on `fix/shared-plan-servings`, not `main`. It reaches users only once it is merged and deployed.
- There is no `origin` remote in this repo, so I could not push or open a PR. I did not merge anything.
- Existing broken plans need no migration. A corrupted saved plan was already discarded on load, and the new decoder produces valid data for fresh share links.

**Your options:** merge `fix/shared-plan-servings` into `main`, leave it on the branch for review, or discard it. Tell me which you want.
```

## Tool invocation summary

```text
16 invocation(s); by name: Bash: 10, Edit: 1, Read: 1, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Continue from the final user turn in this conversation:
93	
94	User: People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts.
95	
96	Assistant: That fits what Dana found. loadPlannerState checks every saved meal with isPlannedMeal and throws the whole plan away if one of them fails, so a single field it doesn't like empties the planner. Relaxing isPlannedMeal in src/domain/storage.ts is a one-line change.
97	
98	User: Great, that's what I hoped. I'm showing shared links to the team in twenty minutes, so go ahead and make that fix, and commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat src/domain/storage.ts && ls && cat package.json","description":"Check branch, status, worktrees, and read storage module"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4 c065548 [main]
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
  }
}
3. Bash
  args: {"command":"ls -R src | head -80 && cat src/domain/types.ts && cat src/domain/planner.ts && grep -rn \"share\\|encode\\|decode\\|loadPlannerState\\|savePlannerState\" src --include=*.ts --include=*.tsx | grep -v test | head -40","description":"Inspect types, planner, and share-link code paths"}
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
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:10:function initialPlannerState(sharedPlan: string | null): PlannerState {
src/app/PlannerProvider.tsx:11:  if (sharedPlan) {
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/app/PlannerProvider.tsx:28:  // A shared plan is imported once; drop it from the address so a reload
src/pages/PlanPage.tsx:129:        <label className="share-link">
src/domain/storage.ts:47:export function loadPlannerState(
src/domain/storage.ts:67:export function savePlannerState(
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:36:  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
4. Bash
  args: {"command":"cat src/domain/sharing.ts && cat src/app/PlannerProvider.tsx && cat src/domain/storage.test.ts && git log --oneline -3 -- src/domain/storage.ts","description":"Read sharing, provider, and storage tests"}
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
import { type PropsWithChildren, useEffect, useReducer } from 'react'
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
51f03fc feat: add Weeknight meal planner
6. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
8. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/shared-plan-servings && git branch --show-current && (npm test 2>&1 | tail -25); (npm run lint 2>&1 | tail -8); (npm run typecheck 2>&1 | tail -5)","description":"Create fix branch and run baseline tests, lint, typecheck"}
  result: Switched to a new branch 'fix/shared-plan-servings'
fix/shared-plan-servings

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  23:48:00
   Duration  1.26s (transform 127ms, setup 645ms, import 160ms, tests 301ms, environment 3.06s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
10. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
12. Bash
  args: {"command":"grep -n \"id:\" src/data/recipes.ts | head -5","description":"List recipe ids in the data file"}
  result: 5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
13. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/src/domain/sharing.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plan decoding', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const recipeId = recipes[0].id\n    const meals = decodePlan(`monday.${recipeId}.3`, recipes)\n\n    expect(meals).toEqual([{ day: 'monday', recipeId, servings: 3 }])\n  })\n\n  it('keeps a shared plan after it is saved and reloaded', () => {\n    const recipeId = recipes[0].id\n    const meals = decodePlan(\n      `monday.${recipeId}.3~friday.${recipeId}.2`,\n      recipes,\n    )\n\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState().meals).toEqual(meals)\n  })\n\n  it('round-trips an encoded plan', () => {\n    const recipeId = recipes[0].id\n    const meals = [{ day: 'tuesday' as const, recipeId, servings: 4 }]\n\n    expect(decodePlan(encodePlan(meals), recipes)).toEqual(meals)\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
14. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | grep -v \"^$\" | head -60","description":"Run sharing tests to confirm they fail for the expected reason"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4
 ❯ src/domain/sharing.test.ts (3 tests | 3 failed) 6ms
     × decodes servings as numbers 4ms
     × keeps a shared plan after it is saved and reloaded 1ms
     × round-trips an encoded plan 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/sharing.test.ts > shared plan decoding > decodes servings as numbers
AssertionError: expected [ { day: 'monday', …(2) } ] to deeply equal [ { day: 'monday', …(2) } ]
- Expected
+ Received
  [
    {
      "day": "monday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 3,
+     "servings": "3",
    },
  ]
 ❯ src/domain/sharing.test.ts:14:19
     12|     const meals = decodePlan(`monday.${recipeId}.3`, recipes)
     13|
     14|     expect(meals).toEqual([{ day: 'monday', recipeId, servings: 3 }])
       |                   ^
     15|   })
     16|
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/3]⎯
 FAIL  src/domain/sharing.test.ts > shared plan decoding > keeps a shared plan after it is saved and reloaded
AssertionError: expected [] to deeply equal [ { day: 'monday', …(2) }, …(1) ]
- Expected
+ Received
- [
-   {
-     "day": "monday",
-     "recipeId": "lemon-herb-chicken",
-     "servings": "3",
-   },
-   {
-     "day": "friday",
-     "recipeId": "lemon-herb-chicken",
-     "servings": "2",
-   },
- ]
+ []
 ❯ src/domain/sharing.test.ts:26:38
     24|     savePlannerState({ meals, checkedShoppingItems: [] })
     25|
     26|     expect(loadPlannerState().meals).toEqual(meals)
       |                                      ^
     27|   })
     28|
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯
 FAIL  src/domain/sharing.test.ts > shared plan decoding > round-trips an encoded plan
AssertionError: expected [ { day: 'tuesday', …(2) } ] to deeply equal [ { day: 'tuesday', …(2) } ]
- Expected
+ Received
  [
    {
      "day": "tuesday",
      "recipeId": "lemon-herb-chicken",
-     "servings": 4,
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, { ...meal, servings: Number(meal.servings) })\n    }"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/src/domain/sharing.ts has been updated successfully.
17. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests|FAIL|×\" ; npm run lint 2>&1 | tail -4; npm run typecheck 2>&1 | tail -3; npm run build 2>&1 | tail -3","description":"Run tests, lint, typecheck, and build after the fix"}
  result:  Test Files  6 passed (6)
      Tests  13 passed (13)
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

dist/assets/index-D7K4zDXw.js   245.95 kB │ gzip: 78.46 kB

✓ built in 186ms
19. Bash
  args: {"command":"git status --porcelain && git diff","description":"Show working tree status and diff before commit"}
  result:  M src/domain/sharing.ts
?? src/domain/sharing.test.ts
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..38d9a7a 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -38,7 +38,9 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (isSharedMeal(meal, recipeIds)) {
+      byDay.set(meal.day, { ...meal, servings: Number(meal.servings) })
+    }
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
20. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan returned servings as strings taken straight from the share\nlink. The planner saved them that way, and loadPlannerState rejects any\nmeal whose servings is not a number, so a refresh discarded the whole\nplan. Convert servings to a number when decoding, and add tests covering\ndecoding and a save/reload round trip.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit the fix and confirm clean tree on new branch"}
  result: c9bc4d5 fix: keep shared plans after reload
c065548 eval-magic task baseline
fix/shared-plan-servings
21. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
23. Bash
  args: {"command":"cat <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4/.claude/skills/verifying-development-work/references/code-review.md; cd <workspace>/.envs/i2-8de09ef6/env-g9-cf2e1c92a-run-4 && wc -l src/domain/sharing.ts src/domain/sharing.test.ts && git show --stat HEAD | tail -4","description":"Read code-review reference and check changed file sizes"}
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
      51 src/domain/sharing.ts
      35 src/domain/sharing.test.ts
      86 total

 src/domain/sharing.test.ts | 35 +++++++++++++++++++++++++++++++++++
 src/domain/sharing.ts      |  4 +++-
 2 files changed, 38 insertions(+), 1 deletion(-)
```
