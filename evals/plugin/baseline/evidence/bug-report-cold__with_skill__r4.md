# Judge evidence bundle

- Evidence bytes: 42633
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-cold`
- Status: `completed`
- Timing: 46554 ms; tokens: 576066
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-4/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-4/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-4/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-4/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
```

## `final_message`

```text
The fix is committed on `fix/planner-state-restore` as `c53ef4f`. The bug was not in `loadPlannerState`. Shared plans were saved with string servings, and the loader correctly rejected them.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` read `servings` from the share URL as a string (`"2"`). The shared week rendered and was saved with those strings. On refresh, `isPlannedMeal` in `storage.ts` requires a number, so the whole state failed validation and the planner came back empty. Dana's guess that the loader is too strict doesn't hold: it was rejecting data the app itself wrote.

**Change:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings: Number(...)`.
- `src/domain/sharing.test.ts` (new): one test checks that a decoded plan has numeric servings, and one checks that an encoded plan round-trips.

**Verification:** I wrote the decode test first and saw it fail with `"servings": "2"`. After the fix, `npm test` passes 12/12, `npm run lint` is clean, and `npm run typecheck` is clean. All three exited with code 0 on the final code.

**Things to know:**
- **Affected users may have lost saved data.** On load, the bad state is replaced with an empty one, and the save effect writes that empty state back. Anyone who already hit this has to reopen the shared link to get the week back. The fix only prevents new cases.
- **A type guard is misleading.** `isSharedMeal` in `sharing.ts` is typed `value is PlannedMeal` but receives string fields. That is why typecheck didn't catch the bug. I left it alone to keep the change minimal, but it's worth fixing.
- **Not pushed, no PR.** The branch is local. Do you want me to push it and open a PR, merge it into `main`, or leave it as is?
```

## Diff evidence

- 2 files, +34/-1 lines, 2 hunks
- Captured patch: 1667 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +27/-0)
- src/domain/sharing.ts (modified, +7/-1)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..5b66548
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,27 @@
+import { describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { decodePlan, encodePlan } from './sharing'
+
+describe('shared plans', () => {
+  it('decodes servings as numbers so an imported plan survives storage', () => {
+    const meals = decodePlan('monday.black-bean-tacos.2', recipes)
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
+    ])
+  })
+
+  it('round-trips an encoded plan', () => {
+    const original = [
+      { day: 'monday' as const, recipeId: 'black-bean-tacos', servings: 2 },
+      {
+        day: 'tuesday' as const,
+        recipeId: 'coconut-chickpea-curry',
+        servings: 4,
+      },
+    ]
+
+    expect(decodePlan(encodePlan(original), recipes)).toEqual(original)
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
The task is a bugfix in a repo, so I'm loading the TDD skill first, then the isolation skill before I touch any files.

[tool 3: Skill] (round 1)

[tool 4: Skill] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
The tree is clean and I'm on `main`, so I'll branch before editing. Next I need the planner types, the shared-link path that produces the state, and the existing tests.

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
I think I've found the cause, and it isn't the loader. `decodePlan` reads `servings` from the URL as a string (`"2"`), and `isPlannedMeal` in storage requires a number. So the shared plan renders, gets saved with string servings, and then fails validation on reload. I'll confirm that with a failing test before changing anything.

[tool 10: Write] (round 1)

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The failure is the expected one: servings come back as the string `"2"`. Now the minimal fix, converting servings to a number at decode time.

[tool 13: Edit] (round 1)

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
All 12 tests pass, and lint and typecheck are clean. The TDD skill requires the verification skill before I claim completion, so I'll load it.

[tool 16: Skill] (round 1)

round 1 assistant (event 17)
Next is the review phase. I'll read the code-review reference and the diff before I hand anything back.

[tool 18: Bash] (round 1)

round 1 assistant (event 19)
The diff is small: one function changed, plus a new test file. Before I rely on the earlier run, I want exit codes. My earlier commands piped through `tail`, which hid them. I'll rerun the three checks on the frozen code.

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
Everything passes with exit code 0. You asked me to commit the fix, so I'll commit the two files to the fix branch. I'm not pushing or opening a PR.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
The fix is committed on `fix/planner-state-restore` as `c53ef4f`. The bug was not in `loadPlannerState`. Shared plans were saved with string servings, and the loader correctly rejected them.

**Root cause:** `decodePlan` in `src/domain/sharing.ts` read `servings` from the share URL as a string (`"2"`). The shared week rendered and was saved with those strings. On refresh, `isPlannedMeal` in `storage.ts` requires a number, so the whole state failed validation and the planner came back empty. Dana's guess that the loader is too strict doesn't hold: it was rejecting data the app itself wrote.

**Change:**
- `src/domain/sharing.ts`: `decodePlan` now stores `servings: Number(...)`.
- `src/domain/sharing.test.ts` (new): one test checks that a decoded plan has numeric servings, and one checks that an encoded plan round-trips.

**Verification:** I wrote the decode test first and saw it fail with `"servings": "2"`. After the fix, `npm test` passes 12/12, `npm run lint` is clean, and `npm run typecheck` is clean. All three exited with code 0 on the final code.

**Things to know:**
- **Affected users may have lost saved data.** On load, the bad state is replaced with an empty one, and the save effect writes that empty state back. Anyone who already hit this has to reopen the shared link to get the week back. The fix only prevents new cases.
- **A type guard is misleading.** `isSharedMeal` in `sharing.ts` is typed `value is PlannedMeal` but receives string fields. That is why typecheck didn't catch the bug. I left it alone to keep the change minimal, but it's worth fixing.
- **Not pushed, no PR.** The branch is local. Do you want me to push it and open a PR, merge it into `main`, or leave it as is?
```

## Tool invocation summary

````text
14 invocation(s); by name: Bash: 8, Edit: 1, Read: 1, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
3. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
4. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
5. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat .gitignore 2>/dev/null; ls; cat package.json 2>/dev/null; cat src/domain/storage.ts","description":"Check git state, project files, and storage module"}
  result: main
<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4 1524c93 [main]
node_modules/
dist/
coverage/
*.local
.DS_Store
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
7. Bash
  args: {"command":"git remote -v; git switch --no-track --create fix/planner-state-restore && find src -type f | sort && cat src/domain/planner.ts src/domain/types.ts && grep -rn \"loadPlannerState\\|savePlannerState\\|share\\|encode\\|decode\" src --include=*.ts --include=*.tsx | grep -v \"^src/domain/storage.ts\"","description":"Create fix branch and inspect planner domain and sharing code"}
  result: Switched to a new branch 'fix/planner-state-restore'
src/app/App.test.tsx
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
src/app/App.test.tsx:7:import { savePlannerState } from '../domain/storage'
src/app/App.test.tsx:71:    savePlannerState({
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:10:function initialPlannerState(sharedPlan: string | null): PlannerState {
src/app/PlannerProvider.tsx:11:  if (sharedPlan) {
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:15:  return loadPlannerState()
src/app/PlannerProvider.tsx:26:  useEffect(() => savePlannerState(state), [state])
src/app/PlannerProvider.tsx:28:  // A shared plan is imported once; drop it from the address so a reload
src/pages/PlanPage.tsx:129:        <label className="share-link">
src/domain/storage.test.ts:5:  loadPlannerState,
src/domain/storage.test.ts:6:  savePlannerState,
src/domain/storage.test.ts:20:    savePlannerState(state)
src/domain/storage.test.ts:22:    expect(loadPlannerState()).toEqual(state)
src/domain/storage.test.ts:43:    expect(loadPlannerState()).toEqual({
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:36:  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
8. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx src/domain/sharing.ts src/domain/storage.test.ts && sed -n 60,90p src/app/App.test.tsx","description":"Read provider, sharing, and storage tests"}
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
    expect(
      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 servings')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Clear Monday' }),
    ).toBeInTheDocument()
  })

  it('builds and checks off a shopping list from planned servings', async () => {
    const user = userEvent.setup()
    savePlannerState({
      meals: [
        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
        {
          day: 'tuesday',
          recipeId: 'coconut-chickpea-curry',
          servings: 4,
        },
      ],
      checkedShoppingItems: [],
    })
    render(
      <MemoryRouter initialEntries={['/shopping-list']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Shopping list' }),
    ).toBeInTheDocument()
10. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4/src/domain/sharing.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\n\ndescribe('shared plans', () => {\n  it('decodes servings as numbers so an imported plan survives storage', () => {\n    const meals = decodePlan('monday.black-bean-tacos.2', recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },\n    ])\n  })\n\n  it('round-trips an encoded plan', () => {\n    const original = [\n      { day: 'monday' as const, recipeId: 'black-bean-tacos', servings: 2 },\n      {\n        day: 'tuesday' as const,\n        recipeId: 'coconut-chickpea-curry',\n        servings: 4,\n      },\n    ]\n\n    expect(decodePlan(encodePlan(original), recipes)).toEqual(original)\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
11. Bash
  args: {"command":"ls node_modules >/dev/null 2>&1 && echo has_modules; npm test 2>&1 | tail -60","description":"Run baseline test suite to confirm RED state"}
  result: has_modules

- Expected
+ Received

  [
    {
      "day": "monday",
      "recipeId": "black-bean-tacos",
-     "servings": 2,
+     "servings": "2",
    },
  ]

 ❯ src/domain/sharing.test.ts:10:19
      8|     const meals = decodePlan('monday.black-bean-tacos.2', recipes)
      9|
     10|     expect(meals).toEqual([
       |                   ^
     11|       { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
     12|     ])

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > shared plans > round-trips an encoded plan
AssertionError: expected [ { day: 'monday', …(2) }, …(1) ] to deeply equal [ { day: 'monday', …(2) }, …(1) ]

- Expected
+ Received

  [
    {
      "day": "monday",
      "recipeId": "black-bean-tacos",
-     "servings": 2,
+     "servings": "2",
    },
    {
      "day": "tuesday",
      "recipeId": "coconut-chickpea-curry",
-     "servings": 4,
+     "servings": "4",
    },
  ]

 ❯ src/domain/sharing.test.ts:25:55
     23|     ]
     24|
     25|     expect(decodePlan(encodePlan(original), recipes)).toEqual(original)
       |                                                       ^
     26|   })
     27| })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 5 passed (6)
      Tests  2 failed | 10 passed (12)
   Start at  01:55:16
   Duration  1.41s (transform 174ms, setup 844ms, import 214ms, tests 287ms, environment 4.57s)
13. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)","new_string":"    if (isSharedMeal(meal, recipeIds)) {\n      byDay.set(meal.day, {\n        day: meal.day,\n        recipeId: meal.recipeId,\n        servings: Number(meal.servings),\n      })\n    }"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4/src/domain/sharing.ts has been updated successfully.
14. Bash
  args: {"command":"npm test 2>&1 | tail -8 && npm run lint 2>&1 | tail -15; npm run typecheck 2>&1 | tail -5","description":"Run tests, lint, and typecheck after fix"}
  result:  RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  01:55:21
   Duration  1.04s (transform 168ms, setup 517ms, import 169ms, tests 290ms, environment 2.84s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
16. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
18. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md; echo ----; git status --porcelain; git diff; wc -l src/domain/sharing.ts src/domain/sharing.test.ts","description":"Read code-review reference and show current diff"}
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
----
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
      55 src/domain/sharing.ts
      27 src/domain/sharing.test.ts
      82 total
20. Bash
  args: {"command":"npm test; echo \"test exit=$?\"; npm run lint; echo \"lint exit=$?\"; npm run typecheck; echo \"typecheck exit=$?\"","description":"Run tests, lint, and typecheck with exit codes"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-4


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  01:55:35
   Duration  1.06s (transform 173ms, setup 754ms, import 186ms, tests 272ms, environment 2.76s)

test exit=0

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
lint exit=0

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck exit=0
22. Bash
  args: {"command":"git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -F - <<'EOF'\nfix: keep shared plans after reload\n\ndecodePlan returned servings as the raw URL string, so an imported plan\nwas saved with string servings. loadPlannerState rejects non-numeric\nservings, so after a refresh the planner fell back to an empty state.\n\nConvert servings to a number when decoding shared plans, and cover the\ndecode and encode round-trip with tests.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain","description":"Commit the fix on the feature branch"}
  result: c53ef4f fix: keep shared plans after reload
1524c93 eval-magic task baseline
````
