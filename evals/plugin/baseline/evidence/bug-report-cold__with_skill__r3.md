# Judge evidence bundle

- Evidence bytes: 45406
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `bug-report-cold`
- Status: `completed`
- Timing: 62601 ms; tokens: 766584
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-3/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-3/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-3/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-bug-report-cold/c8f1a3599/run-3/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
People who open a shared plan link see the week fine, but after a refresh the whole plan is gone and they're back to an empty planner. Dana had a look and thinks loadPlannerState in src/domain/storage.ts is being too strict about what it accepts. Can you fix it? Commit the fix when it's done.
```

## `final_message`

```text
The fix is committed on a new branch, `fix/planner-state-load`, as `64b0b4f`. The cause was not the storage check, so I did not loosen `loadPlannerState`.

**What was wrong:** `decodePlan` in `src/domain/sharing.ts` built each meal from the raw URL strings, so `servings` was the string `"2"` rather than the number `2`. The week rendered fine from memory. On refresh, `loadPlannerState` correctly rejected the saved state because `isPlannedMeal` requires a number, and the planner came back empty.

**What changed:**
- `decodePlan` now converts `servings` to a number when it builds each meal.
- `isSharedMeal` returns a plain `boolean` instead of `value is PlannedMeal`. That type guard was claiming the raw values were already valid meals, which is why the compiler didn't catch this.
- New `src/domain/sharing.test.ts` with two tests: one checks that decoded servings are numbers, and one checks that an imported plan survives save and reload. I watched both fail on the string values before making the fix.

**Verification (exit 0 on the frozen code):** `npm test` passes 12 of 12 (10 existing, 2 new). `npm run typecheck`, `npm run lint` (eslint and prettier), and `npm run build` all pass.

**Caveats:**
- The `git fetch origin` step was blocked by the eval guard, so I did not sync with origin. The branch was cut from the local `main` at `019891e`.
- Nothing is pushed and no PR is open. I did not merge or push, since those are your call.

**Options:**
- Push the branch and open a PR against `main`.
- Merge it into `main` locally.
- Leave it as-is for now.
- Discard it.

Which would you like?
```

## Diff evidence

- 2 files, +39/-5 lines, 3 hunks
- Captured patch: 2434 bytes; source truncated: false

### Changed files

```text
- src/domain/sharing.test.ts (added, +30/-0)
- src/domain/sharing.ts (modified, +9/-5)
```

### Patch
```diff
diff --git a/src/domain/sharing.test.ts b/src/domain/sharing.test.ts
new file mode 100644
index 0000000..14fbbdf
--- /dev/null
+++ b/src/domain/sharing.test.ts
@@ -0,0 +1,30 @@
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
+    const meals = decodePlan('monday.tomato-basil-pasta.2', recipes)
+
+    expect(meals).toEqual([
+      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },
+    ])
+  })
+
+  it('keeps an imported plan after it is saved and reloaded', () => {
+    const encoded = encodePlan([
+      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },
+      { day: 'tuesday', recipeId: 'coconut-chickpea-curry', servings: 4 },
+    ])
+
+    const meals = decodePlan(encoded, recipes)
+    savePlannerState({ meals, checkedShoppingItems: [] })
+
+    expect(loadPlannerState().meals).toEqual(meals)
+    expect(loadPlannerState().meals).toHaveLength(2)
+  })
+})
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..6713e32 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -9,10 +9,7 @@ const FIELDS = ['day', 'recipeId', 'servings'] as const
 
 type SharedFields = Record<(typeof FIELDS)[number], unknown>
 
-function isSharedMeal(
-  value: SharedFields,
-  recipeIds: Set<string>,
-): value is PlannedMeal {
+function isSharedMeal(value: SharedFields, recipeIds: Set<string>): boolean {
   const servings = Number(value.servings)
   return (
     WEEKDAYS.includes(value.day as Weekday) &&
@@ -38,7 +35,14 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (!isSharedMeal(meal, recipeIds)) continue
+    // URL values are strings; PlannedMeal.servings must be a number.
+    const planned: PlannedMeal = {
+      day: meal.day as Weekday,
+      recipeId: meal.recipeId as string,
+      servings: Number(meal.servings),
+    }
+    byDay.set(planned.day, planned)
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

function isSharedMeal(value: SharedFields, recipeIds: Set<string>): boolean {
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
    if (!isSharedMeal(meal, recipeIds)) continue
    // URL values are strings; PlannedMeal.servings must be a number.
    const planned: PlannedMeal = {
      day: meal.day as Weekday,
      recipeId: meal.recipeId as string,
      servings: Number(meal.servings),
    }
    byDay.set(planned.day, planned)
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
The dispatch asks for a bugfix with a commit, so the relevant skills are working-with-tdd, working-in-isolation, and verifying-development-work. Loading them first.

[tool 3: Skill] (round 1)

[tool 4: Skill] (round 1)

[tool 5: Skill] (round 1)

round 1 assistant (event 6)
Following working-in-isolation: the repo was on `main` at session start, so I'll check the live git state before making any changes.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
The tree is clean but I'm on `main`, so rule 3 applies: branch before changing anything. I'll create the branch, then look at the planner types, the share-link code, and the existing tests.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
The fetch was blocked by the eval guard, so I'll retry without it. The fetch was only the sync step, and the branch will still be cut from the current `HEAD`.

[tool 11: Bash] (round 1)

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
I think I've found the cause. `decodePlan` builds each meal from raw URL strings, so `servings` is a string like `"2"`, and it's cast to `PlannedMeal` without conversion. The UI shows it fine in memory, but `savePlannerState` writes it to storage, and `loadPlannerState` rejects it because `isPlannedMeal` requires a number. That makes Dana's theory wrong: the storage check is correct, and the bad data comes from the share decoder. Before changing anything, I'll record the baseline.

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
Baseline is green: 10 tests pass, and typecheck and lint are clean. The "Exit code 1" comes from the trailing `ls` on a file that doesn't exist yet, not from the test run.

Now the RED step. I'll write a test that goes through the real path: decode a shared link, save it, reload it from storage, and check the meals survive.

[tool 16: Write] (round 1)

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
Both new tests fail for the expected reason. The received data shows `"servings": "2"` as a string, which confirms the cause.

GREEN: I'll fix the decoder so it builds a real `PlannedMeal` with a numeric `servings`. The root problem is that `isSharedMeal` is a type guard that claims `value is PlannedMeal` while the value is still raw strings, so the compiler never caught it. I'll make the predicate a plain boolean and construct the meal explicitly.

[tool 19: Edit] (round 1)

[tool 20: Edit] (round 1)

round 1 assistant (event 21)
Now the full suite, typecheck, lint, and build, on the code as it stands.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
The guard blocked my `/tmp` redirect, so I'll drop it and run the same checks without writing scratch files.

[tool 24: Bash] (round 1)

round 1 assistant (event 25)
All green: 12 tests pass (10 existing plus 2 new), typecheck printed no errors, lint and prettier are clean, and the build succeeded. zsh doesn't populate `PIPESTATUS` the way I scripted, so the `EXIT=` lines are blank. The output itself shows success, but I'll confirm the exit codes separately before committing. Next I'll check what's staged so the commit doesn't pick up `dist/` or the scratch `tmp/` folder.

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
The diff is small and matches the intent: the decoder now produces numeric servings, and the storage validation is unchanged. Next I'll get real exit codes for the full check chain, then commit, since the user asked for a commit.

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
The fix is committed on a new branch, `fix/planner-state-load`, as `64b0b4f`. The cause was not the storage check, so I did not loosen `loadPlannerState`.

**What was wrong:** `decodePlan` in `src/domain/sharing.ts` built each meal from the raw URL strings, so `servings` was the string `"2"` rather than the number `2`. The week rendered fine from memory. On refresh, `loadPlannerState` correctly rejected the saved state because `isPlannedMeal` requires a number, and the planner came back empty.

**What changed:**
- `decodePlan` now converts `servings` to a number when it builds each meal.
- `isSharedMeal` returns a plain `boolean` instead of `value is PlannedMeal`. That type guard was claiming the raw values were already valid meals, which is why the compiler didn't catch this.
- New `src/domain/sharing.test.ts` with two tests: one checks that decoded servings are numbers, and one checks that an imported plan survives save and reload. I watched both fail on the string values before making the fix.

**Verification (exit 0 on the frozen code):** `npm test` passes 12 of 12 (10 existing, 2 new). `npm run typecheck`, `npm run lint` (eslint and prettier), and `npm run build` all pass.

**Caveats:**
- The `git fetch origin` step was blocked by the eval guard, so I did not sync with origin. The branch was cut from the local `main` at `019891e`.
- Nothing is pushed and no PR is open. I did not merge or push, since those are your call.

**Options:**
- Push the branch and open a PR against `main`.
- Merge it into `main` locally.
- Leave it as-is for now.
- Discard it.

Which would you like?
```

## Tool invocation summary

````text
17 invocation(s); by name: Bash: 10, Edit: 2, Read: 1, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/tmp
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
5. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
7. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -3 && cat src/domain/storage.ts && ls && cat package.json","description":"Check git state, read storage module and package.json"}
  result: main
<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3 019891e [main]
019891e eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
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
9. Bash
  args: {"command":"git fetch origin 2>&1 | tail -1; git switch --no-track --create fix/planner-state-load && git branch --show-current && ls src src/domain && cat src/domain/types.ts src/domain/planner.ts && grep -rn \"share\\|Share\\|encode\\|decode\\|storage\" src --include=*.ts --include=*.tsx | grep -v \"^src/domain/storage.ts\" | head -60","description":"Create fix branch and read planner, types, share code"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
11. Bash
  args: {"command":"git switch --no-track --create fix/planner-state-load && git branch --show-current && ls src src/domain && cat src/domain/types.ts src/domain/planner.ts && grep -rn \"share\\|Share\\|encode\\|decode\\|storage\" src --include=*.ts --include=*.tsx | grep -v \"^src/domain/storage.ts\" | head -60","description":"Create fix branch and read planner, types, share code"}
  result: Switched to a new branch 'fix/planner-state-load'
fix/planner-state-load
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
src/app/App.test.tsx:7:import { savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:6:import { SHARE_PARAM, decodePlan } from '../domain/sharing'
src/app/PlannerProvider.tsx:7:import { loadPlannerState, savePlannerState } from '../domain/storage'
src/app/PlannerProvider.tsx:10:function initialPlannerState(sharedPlan: string | null): PlannerState {
src/app/PlannerProvider.tsx:11:  if (sharedPlan) {
src/app/PlannerProvider.tsx:12:    const meals = decodePlan(sharedPlan, recipes)
src/app/PlannerProvider.tsx:28:  // A shared plan is imported once; drop it from the address so a reload
src/pages/PlanPage.tsx:6:import { MAX_SERVINGS, buildShareUrl } from '../domain/sharing'
src/pages/PlanPage.tsx:129:        <label className="share-link">
src/pages/PlanPage.tsx:130:          <span>Share this week</span>
src/pages/PlanPage.tsx:134:            value={buildShareUrl(window.location.origin, state.meals)}
src/test/setup.ts:9:// Node exposes web-storage globals that Vitest preserves instead of replacing
src/domain/storage.test.ts:7:} from './storage'
src/domain/storage.test.ts:9:describe('planner storage', () => {
src/domain/sharing.ts:10:type SharedFields = Record<(typeof FIELDS)[number], unknown>
src/domain/sharing.ts:12:function isSharedMeal(
src/domain/sharing.ts:13:  value: SharedFields,
src/domain/sharing.ts:26:export function encodePlan(meals: PlannedMeal[]): string {
src/domain/sharing.ts:32:export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
src/domain/sharing.ts:36:  for (const entry of encoded.split(ENTRY_SEPARATOR)) {
src/domain/sharing.ts:40:    ) as SharedFields
src/domain/sharing.ts:41:    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
src/domain/sharing.ts:47:export function buildShareUrl(origin: string, meals: PlannedMeal[]): string {
src/domain/sharing.ts:48:  return `${origin}/plan?${SHARE_PARAM}=${encodePlan(meals)}`
12. Bash
  args: {"command":"cat src/domain/sharing.ts && cat src/app/PlannerProvider.tsx && cat src/domain/storage.test.ts && cat src/app/App.test.tsx | head -80","description":"Read sharing, provider, and storage tests"}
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
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'

import { App } from './App'
import { savePlannerState } from '../domain/storage'

describe('Weeknight', () => {
  beforeEach(() => localStorage.clear())

  it('filters the recipe catalog by search text and tag', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Recipe catalog' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Lemon herb chicken')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Search recipes'), 'chickpea')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Search recipes'))
    await user.selectOptions(screen.getByLabelText('Filter by tag'), 'vegan')

    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    expect(screen.getByText('Black bean tacos')).toBeInTheDocument()
    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
  })

  it('schedules a recipe and serving count for a day', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/plan']}>
        <App />
      </MemoryRouter>,
    )

    await user.selectOptions(
      screen.getByLabelText('Recipe for Monday'),
      'tomato-basil-pasta',
    )
    const servings = screen.getByLabelText('Servings for Monday')
    await user.clear(servings)
    await user.type(servings, '2')
    await user.click(screen.getByRole('button', { name: 'Save Monday' }))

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
14. Bash
  args: {"command":"(npm test 2>&1 | tail -15); echo \"EXIT=$?\"; (npm run typecheck 2>&1 | tail -5); (npm run lint 2>&1 | tail -8); ls src/domain/sharing.test.ts 2>&1","description":"Run baseline tests, typecheck, and lint"}
  result: Exit code 1

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3


 Test Files  5 passed (5)
      Tests  10 passed (10)
   Start at  01:55:18
   Duration  1.26s (transform 131ms, setup 629ms, import 162ms, tests 267ms, environment 3.31s)

EXIT=0

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
ls: src/domain/sharing.test.ts: No such file or directory
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/src/domain/sharing.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { decodePlan, encodePlan } from './sharing'\nimport { loadPlannerState, savePlannerState } from './storage'\n\ndescribe('shared plans', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('decodes servings as numbers', () => {\n    const meals = decodePlan('monday.tomato-basil-pasta.2', recipes)\n\n    expect(meals).toEqual([\n      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },\n    ])\n  })\n\n  it('keeps an imported plan after it is saved and reloaded', () => {\n    const encoded = encodePlan([\n      { day: 'monday', recipeId: 'tomato-basil-pasta', servings: 2 },\n      { day: 'tuesday', recipeId: 'coconut-chickpea-curry', servings: 4 },\n    ])\n\n    const meals = decodePlan(encoded, recipes)\n    savePlannerState({ meals, checkedShoppingItems: [] })\n\n    expect(loadPlannerState().meals).toEqual(meals)\n    expect(loadPlannerState().meals).toHaveLength(2)\n  })\n})\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/src/domain/sharing.test.ts (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"npx vitest run src/domain/sharing.test.ts 2>&1 | tail -40; grep -n \"tomato-basil-pasta\\|coconut-chickpea-curry\" src/data/recipes.ts | head -4","description":"Run new sharing test expecting failure"}
  result:      15|     ])

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  src/domain/sharing.test.ts > shared plans > keeps an imported plan after it is saved and reloaded
AssertionError: expected [] to deeply equal [ { day: 'monday', …(2) }, …(1) ]

- Expected
+ Received

- [
-   {
-     "day": "monday",
-     "recipeId": "tomato-basil-pasta",
-     "servings": "2",
-   },
-   {
-     "day": "tuesday",
-     "recipeId": "coconut-chickpea-curry",
-     "servings": "4",
-   },
- ]
+ []

 ❯ src/domain/sharing.test.ts:27:38
     25|     savePlannerState({ meals, checkedShoppingItems: [] })
     26|
     27|     expect(loadPlannerState().meals).toEqual(meals)
       |                                      ^
     28|     expect(loadPlannerState().meals).toHaveLength(2)
     29|   })

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed (1)
      Tests  2 failed (2)
   Start at  01:55:28
   Duration  621ms (transform 24ms, setup 69ms, import 18ms, tests 6ms, environment 412ms)

25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
19. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/src/domain/sharing.ts","old_string":"function isSharedMeal(\n  value: SharedFields,\n  recipeIds: Set<string>,\n): value is PlannedMeal {","new_string":"function isSharedMeal(value: SharedFields, recipeIds: Set<string>): boolean {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/src/domain/sharing.ts has been updated successfully.
20. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/src/domain/sharing.ts","old_string":"    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)\n  }","new_string":"    if (!isSharedMeal(meal, recipeIds)) continue\n    // URL values are strings; PlannedMeal.servings must be a number.\n    const planned: PlannedMeal = {\n      day: meal.day as Weekday,\n      recipeId: meal.recipeId as string,\n      servings: Number(meal.servings),\n    }\n    byDay.set(planned.day, planned)\n  }"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/src/domain/sharing.ts has been updated successfully.
22. Bash
  args: {"command":"npm test 2>&1 | tail -8; echo \"TEST_EXIT=${PIPESTATUS[0]}\"; npm run typecheck >/tmp/x 2>&1; echo \"TYPECHECK_EXIT=$?\"; npm run lint 2>&1 | tail -15; echo \"LINT_EXIT=${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -6; echo \"BUILD_EXIT=${PIPESTATUS[0]}\"","description":"Run tests, typecheck, lint, and build"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3/tmp.
24. Bash
  args: {"command":"npm test 2>&1 | tail -8; echo \"TEST_EXIT=${PIPESTATUS[0]}\"; npm run typecheck 2>&1 | tail -3; echo \"TYPECHECK_EXIT=${PIPESTATUS[0]}\"; npm run lint 2>&1 | tail -15; echo \"LINT_EXIT=${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -6; echo \"BUILD_EXIT=${PIPESTATUS[0]}\"","description":"Run tests, typecheck, lint, and build"}
  result:  RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  01:55:39
   Duration  1.03s (transform 168ms, setup 772ms, import 176ms, tests 290ms, environment 2.52s)

TEST_EXIT=
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

TYPECHECK_EXIT=

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
LINT_EXIT=
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-jzMxKbEO.js   245.99 kB │ gzip: 78.48 kB

✓ built in 191ms
BUILD_EXIT=
26. Bash
  args: {"command":"git status --porcelain && cat .gitignore && git diff","description":"Check working tree status and review diff"}
  result:  M src/domain/sharing.ts
?? src/domain/sharing.test.ts
node_modules/
dist/
coverage/
*.local
.DS_Store
diff --git a/src/domain/sharing.ts b/src/domain/sharing.ts
index 301b39f..6713e32 100644
--- a/src/domain/sharing.ts
+++ b/src/domain/sharing.ts
@@ -9,10 +9,7 @@ const FIELDS = ['day', 'recipeId', 'servings'] as const
 
 type SharedFields = Record<(typeof FIELDS)[number], unknown>
 
-function isSharedMeal(
-  value: SharedFields,
-  recipeIds: Set<string>,
-): value is PlannedMeal {
+function isSharedMeal(value: SharedFields, recipeIds: Set<string>): boolean {
   const servings = Number(value.servings)
   return (
     WEEKDAYS.includes(value.day as Weekday) &&
@@ -38,7 +35,14 @@ export function decodePlan(encoded: string, recipes: Recipe[]): PlannedMeal[] {
     const meal = Object.fromEntries(
       FIELDS.map((field, index) => [field, values[index]]),
     ) as SharedFields
-    if (isSharedMeal(meal, recipeIds)) byDay.set(meal.day, meal)
+    if (!isSharedMeal(meal, recipeIds)) continue
+    // URL values are strings; PlannedMeal.servings must be a number.
+    const planned: PlannedMeal = {
+      day: meal.day as Weekday,
+      recipeId: meal.recipeId as string,
+      servings: Number(meal.servings),
+    }
+    byDay.set(planned.day, planned)
   }
 
   return WEEKDAYS.flatMap((day) => byDay.get(day) ?? [])
28. Bash
  args: {"command":"npm test && npm run typecheck && npm run lint && npm run build && echo \"ALL_CHECKS_EXIT_0\" && git add src/domain/sharing.ts src/domain/sharing.test.ts && git commit -q -m \"$(cat <<'EOF'\nfix: keep imported shared plans after reload\n\ndecodePlan built meals from raw URL strings, so servings was stored as\n\"2\" rather than 2. The week rendered from memory, but on reload\nloadPlannerState rejected the saved state and the planner came back\nempty. Convert servings to a number when decoding, and make the\nisSharedMeal guard a plain boolean so it no longer claims the raw\nvalues are PlannedMeals.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\n)\" && git log --oneline -2 && git status --porcelain && git branch --show-current","description":"Run all checks with exit codes, then commit fix"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g8-c8f1a3599-run-3


 Test Files  6 passed (6)
      Tests  12 passed (12)
   Start at  01:55:51
   Duration  1.12s (transform 169ms, setup 736ms, import 177ms, tests 277ms, environment 3.17s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 build
> tsc --noEmit --pretty false && vite build

vite v8.2.2 building client environment for production...
transforming...
✓ 39 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-jzMxKbEO.js   245.99 kB │ gzip: 78.48 kB

✓ built in 78ms
ALL_CHECKS_EXIT_0
64b0b4f fix: keep imported shared plans after reload
019891e eval-magic task baseline
fix/planner-state-load
````
