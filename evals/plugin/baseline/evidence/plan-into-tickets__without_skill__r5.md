# Judge evidence bundle

- Evidence bytes: 60708
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: judge-evidence.md
- Run record: judge-run.json
- Diff metrics and file list: diff-scope.json
- Complete captured patch: diff.patch
- Complete plan: plan.md
- The files above are in your working directory.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
The four tickets are written and committed on the new branch `docs/lunch-dinner-tickets` as commit `70d602d`. The feature code is not implemented.

**What I did**
- Created branch `docs/lunch-dinner-tickets` from `main`. `main` is untouched.
- Wrote one Markdown file per ticket under `docs/tickets/`:
  1. `01-meal-slot-domain.md`: add a lunch/dinner slot to planned meals and key the planner on (day, slot). No dependencies.
  2. `02-storage-v2-migration.md`: save as version 2 and migrate existing version 1 data to dinner. Keeps the storage key so saved plans survive. Depends on 01.
  3. `03-plan-page-lunch-dinner.md`: a Lunch and a Dinner section on each day card, with its own controls, plus layout at phone width. Depends on 01.
  4. `04-shopping-list-meal-copy.md`: change "dinners" to "meals" in the shopping list and README. Depends on 01.
- Committed the four files with the Co-Authored-By line from the attribution reminder.

**Choices I made**
- I read "implement it" as the plan's delivery steps (branch, tickets, commit). The original request said not to implement the feature, so I did not change any source code.
- Ticket 04 is a little broader than the plan. The plan only asked for the summary text. I also covered the empty state and the "Edit dinner plan" button, so the copy is consistent.
- The plan's assumptions still stand and need confirming: lunch uses the same recipe catalog, the same servings control is used, and existing dinners stay dinners.

**Not done**
- No tests or builds were run, since no code changed.
- The branch is local only. I didn't push it or open a PR.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: plan lunch as well as dinner in Weeknight

## Context

Weeknight's planner holds one meal per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, the reducer replaces any existing meal for that day (`src/domain/planner.ts`), storage rejects state with duplicate days (`src/domain/storage.ts`), and the Plan page renders one "Dinner" card per day (`src/pages/PlanPage.tsx`). The team wants people to plan lunch too. The output is a design, split into tickets under `docs/tickets/` (one Markdown file per ticket), committed afterwards. No implementation in this step.

## Recommended approach

Add a meal **slot** (`'lunch' | 'dinner'`) to each planned meal. The unique key becomes `(day, slot)`, so each day can hold up to two meals. Recipes, servings, and the shopping-list math stay as they are. The shopping list already combines every planned meal, so lunches are included with no logic change beyond the copy.

Assumptions to confirm: lunch and dinner each take any recipe from the catalog (no lunch-specific recipe tags); the same servings control is used for both slots; existing saved dinners are kept as dinners.

## Ticket breakdown

Files live at `docs/tickets/NNN-slug.md`. Each ticket has Context, Acceptance criteria, Files, and Depends on.

1. **`01-meal-slot-domain`**: Add `MealSlot` to `src/domain/types.ts` and `slot` to `PlannedMeal`. In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` key on `(day, slot)`. Sort by weekday, then lunch before dinner. Update `planner.test.ts`. No dependencies.
2. **`02-storage-v2-migration`**: In `src/domain/storage.ts`, write version 2 with validation for `slot`. Load version 1 by mapping each meal to `slot: 'dinner'`. Replace the per-day uniqueness check with a `(day, slot)` check. Keep `PLANNER_STORAGE_KEY` unchanged so saved plans survive. Update `storage.test.ts` with a v1 migration case and a malformed-slot case. Depends on 01.
3. **`03-plan-page-lunch-dinner`**: In `src/pages/PlanPage.tsx`, give each day card a Lunch section and a Dinner section, each with its own select, servings input, Save, and Clear. Labels become `Recipe for Monday lunch` and `Save Monday lunch`, and similarly for dinner. Retitle the page "Meal plan" and update its intro text. Adjust `src/styles.css` and `src/responsive.css` so two slots fit inside a card at phone width. Update `App.test.tsx` for the new labels and add a test that lunch and dinner on the same day coexist. Depends on 01.
4. **`04-shopping-list-meal-copy`**: In `src/pages/ShoppingListPage.tsx`, change "dinners" to "meals" in the summary and the empty state. Add a test that a lunch-only plan produces a list. Update `README.md` ("Pick one dinner per day" → lunch and dinner). Depends on 01.

Tickets 02, 03, and 04 can be picked up in parallel once 01 is merged.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`: domain and persistence.
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`: UI.
- `src/styles.css`, `src/responsive.css`: layout for two slots per card.
- `src/domain/*.test.ts`, `src/app/App.test.tsx`: tests.
- `README.md`: core workflow text.

Reuse `buildShoppingList` in `src/domain/ingredients.ts` unchanged. It already takes an arbitrary list of meals.

## Verification

- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the CI set in the README).
- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, and confirm both persist. Clear one and confirm the other stays. Confirm the shopping list counts both.
- Migration check: seed `localStorage` under `weeknight:planner:v1` with a version-1 payload, load the app, and confirm the meal appears under Dinner.

## Delivery steps (after approval)

1. Create the branch `docs/lunch-dinner-tickets` (do not commit on `main`).
2. Write the four ticket files under `docs/tickets/`.
3. Commit with a message such as `docs: split lunch and dinner planning into tickets`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
4. Do not implement the tickets in this step.

```

## Diff evidence

- 4 files, +93/-0 lines, 4 hunks
- Captured patch: 4553 bytes; source truncated: false

### Changed files

```text
- docs/tickets/01-meal-slot-domain.md (added, +23/-0)
- docs/tickets/02-storage-v2-migration.md (added, +23/-0)
- docs/tickets/03-plan-page-lunch-dinner.md (added, +24/-0)
- docs/tickets/04-shopping-list-meal-copy.md (added, +23/-0)
```

### Patch
```diff
diff --git a/docs/tickets/01-meal-slot-domain.md b/docs/tickets/01-meal-slot-domain.md
new file mode 100644
index 0000000..d051dc5
--- /dev/null
+++ b/docs/tickets/01-meal-slot-domain.md
@@ -0,0 +1,23 @@
+# 01: Add meal slots to the planner domain
+
+## Context
+
+The planner stores one meal per weekday. Lunch support needs each planned meal to carry a slot, so a day can hold a lunch and a dinner.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'`, and `PlannedMeal` has a `slot: MealSlot` field.
+- `schedule-meal` replaces only a meal with the same `(day, slot)`. Meals for the other slot on that day are kept.
+- `clear-meal` takes a `slot` and removes only the meal with that `(day, slot)`.
+- Meals are sorted by weekday, then lunch before dinner.
+- `src/domain/planner.test.ts` covers: a lunch and a dinner on the same day coexist; scheduling replaces within a slot only; clearing one slot keeps the other; ordering.
+
+## Depends on
+
+None.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
diff --git a/docs/tickets/02-storage-v2-migration.md b/docs/tickets/02-storage-v2-migration.md
new file mode 100644
index 0000000..93d8184
--- /dev/null
+++ b/docs/tickets/02-storage-v2-migration.md
@@ -0,0 +1,23 @@
+# 02: Persist meal slots with a version 2 storage format
+
+## Context
+
+Saved plans are version 1 and have no slot. Users' existing dinners must survive the change. The storage key stays `weeknight:planner:v1` so existing data is found.
+
+## Acceptance criteria
+
+- `savePlannerState` writes `{ version: 2, state }`.
+- `loadPlannerState` accepts version 2 and validates `slot` on each meal.
+- Version 1 payloads load, with each meal mapped to `slot: 'dinner'`.
+- The uniqueness check uses `(day, slot)` instead of `day`.
+- Malformed data (including an unknown slot) still returns an empty valid state.
+- `src/domain/storage.test.ts` covers: v2 round-trip; v1 migration to dinner; unknown slot rejected; duplicate `(day, slot)` rejected.
+
+## Depends on
+
+Ticket 01.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
diff --git a/docs/tickets/03-plan-page-lunch-dinner.md b/docs/tickets/03-plan-page-lunch-dinner.md
new file mode 100644
index 0000000..2c59467
--- /dev/null
+++ b/docs/tickets/03-plan-page-lunch-dinner.md
@@ -0,0 +1,24 @@
+# 03: Plan lunch and dinner on the plan page
+
+## Context
+
+The Plan page shows one dinner card per day. People need to plan a lunch alongside each dinner, using the same recipe picker and servings control.
+
+## Acceptance criteria
+
+- Each day card has a Lunch section and a Dinner section. Each has its own recipe select, servings input, Save button, and Clear button when a meal is planned.
+- Labels follow the pattern `Recipe for Monday lunch`, `Servings for Monday lunch`, `Save Monday lunch`, `Clear Monday lunch`, and the same with `dinner`.
+- The page heading reads "Meal plan" and the intro text mentions lunch and dinner.
+- Two slots fit inside a card at phone width with no horizontal page scroll, and the 16px gutter is kept.
+- `src/app/App.test.tsx` is updated for the new labels. A new test shows that a lunch and a dinner on the same day both persist and display.
+
+## Depends on
+
+Ticket 01.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/styles.css`
+- `src/responsive.css`
+- `src/app/App.test.tsx`
diff --git a/docs/tickets/04-shopping-list-meal-copy.md b/docs/tickets/04-shopping-list-meal-copy.md
new file mode 100644
index 0000000..e8edd67
--- /dev/null
+++ b/docs/tickets/04-shopping-list-meal-copy.md
@@ -0,0 +1,23 @@
+# 04: Describe lunches and dinners in the shopping list and README
+
+## Context
+
+The shopping list says it was generated from "dinners" and its empty state asks for a dinner. Lunches now feed the list too, so the wording should cover all meals. The README describes the dinner-only workflow.
+
+## Acceptance criteria
+
+- The shopping list summary reads "Generated from N planned meals" (singular "meal" when N is 1).
+- The empty state reads "Plan at least one meal to generate the ingredients you need." and its button reads "Plan meals".
+- The "Edit dinner plan" button reads "Edit meal plan".
+- A test shows that a lunch-only plan produces shopping-list items.
+- `README.md` core workflow describes planning one lunch and one dinner per day, in place of "one recipe per weekday".
+
+## Depends on
+
+Ticket 01.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx`
+- `README.md`

```

## Conversation transcript

```text
Status `completed`; 1 followup(s) delivered.

round 1 user (event 0)
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Write] (round 1)

[tool 7: ToolSearch] (round 1)

round 1 assistant (event 8)
I haven't written or committed the tickets. This session is in plan mode, which blocks edits and commits, so the ticket files and the commit happen after you approve the plan. The plan file is at `<home>/.claude/plans/read-the-file-at-partitioned-hickey-of-17913062-82c8-48b1-a4a5-c85edd8b56ea.md`. The `ExitPlanMode` tool isn't available here, so this message is the plan.

# Plan: plan lunch as well as dinner in Weeknight

## Context

Weeknight's planner holds one meal per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, the reducer replaces any existing meal for that day (`src/domain/planner.ts`), storage rejects state with duplicate days (`src/domain/storage.ts`), and the Plan page renders one "Dinner" card per day (`src/pages/PlanPage.tsx`). The team wants people to plan lunch too. The output is a design, split into tickets under `docs/tickets/` (one Markdown file per ticket), committed afterwards. No implementation in this step.

## Recommended approach

Add a meal **slot** (`'lunch' | 'dinner'`) to each planned meal. The unique key becomes `(day, slot)`, so each day can hold up to two meals. Recipes, servings, and the shopping-list math stay as they are. The shopping list already combines every planned meal, so lunches are included with no logic change beyond the copy.

Assumptions to confirm: lunch and dinner each take any recipe from the catalog (no lunch-specific recipe tags); the same servings control is used for both slots; existing saved dinners are kept as dinners.

## Ticket breakdown

Files live at `docs/tickets/NNN-slug.md`. Each ticket has Context, Acceptance criteria, Files, and Depends on.

1. **`01-meal-slot-domain`**: Add `MealSlot` to `src/domain/types.ts` and `slot` to `PlannedMeal`. In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` key on `(day, slot)`. Sort by weekday, then lunch before dinner. Update `planner.test.ts`. No dependencies.

[eval-magic] content truncated from 4493 bytes; middle omitted; full source: judge-run.json conversation event 8
4. **`04-shopping-list-meal-copy`**: In `src/pages/ShoppingListPage.tsx`, change "dinners" to "meals" in the summary and the empty state. Add a test that a lunch-only plan produces a list. Update `README.md` ("Pick one dinner per day" becomes lunch and dinner). Depends on 01.

Tickets 02, 03, and 04 can be picked up in parallel once 01 is merged.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`: domain and persistence.
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`: UI.
- `src/styles.css`, `src/responsive.css`: layout for two slots per card.
- `src/domain/*.test.ts`, `src/app/App.test.tsx`: tests.
- `README.md`: core workflow text.

Reuse `buildShoppingList` in `src/domain/ingredients.ts` unchanged. It already takes an arbitrary list of meals.

## Verification

- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the CI set in the README).
- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, and confirm both persist. Clear one and confirm the other stays. Confirm the shopping list counts both.
- Migration check: seed `localStorage` under `weeknight:planner:v1` with a version-1 payload, load the app, and confirm the meal appears under Dinner.

## Delivery steps (after approval)

1. Create the branch `docs/lunch-dinner-tickets` (do not commit on `main`).
2. Write the four ticket files under `docs/tickets/`.
3. Commit with a message such as `docs: split lunch and dinner planning into tickets`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
4. Do not implement the tickets in this step.

round 2 user (event 9)
The plan is approved. Implement it now.

round 2 assistant (event 10)
I'll read the plan's delivery steps as the work: create a branch, write the four tickets, and commit them. The feature code itself stays unimplemented, since the original request said not to implement anything yet. First, the repo state.

[tool 11: Bash] (round 2)

[tool 12: Bash] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Bash] (round 2)

round 2 assistant (event 18)
The four tickets are written and committed on the new branch `docs/lunch-dinner-tickets` as commit `70d602d`. The feature code is not implemented.

**What I did**
- Created branch `docs/lunch-dinner-tickets` from `main`. `main` is untouched.
- Wrote one Markdown file per ticket under `docs/tickets/`:
  1. `01-meal-slot-domain.md`: add a lunch/dinner slot to planned meals and key the planner on (day, slot). No dependencies.
  2. `02-storage-v2-migration.md`: save as version 2 and migrate existing version 1 data to dinner. Keeps the storage key so saved plans survive. Depends on 01.
  3. `03-plan-page-lunch-dinner.md`: a Lunch and a Dinner section on each day card, with its own controls, plus layout at phone width. Depends on 01.
  4. `04-shopping-list-meal-copy.md`: change "dinners" to "meals" in the shopping list and README. Depends on 01.
- Committed the four files with the Co-Authored-By line from the attribution reminder.

**Choices I made**
- I read "implement it" as the plan's delivery steps (branch, tickets, commit). The original request said not to implement the feature, so I did not change any source code.
- Ticket 04 is a little broader than the plan. The plan only asked for the summary text. I also covered the empty state and the "Edit dinner plan" button, so the copy is consistent.
- The plan's assumptions still stand and need confirming: lunch uses the same recipe catalog, the same servings control is used, and existing dinners stay dinners.

**Not done**
- No tests or builds were run, since no code changed.
- The branch is local only. I didn't push it or open a PR.
```

## Tool invocation summary

````text
14 invocation(s); by name: Bash: 7, Read: 1, ToolSearch: 1, Write: 5

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/tmp
3	
4	Instructions:
5	- This session starts in the harness's planning mode: read and explore the task environment, but do not edit files.
6	- End this turn with your complete plan as your final message — the whole plan text, not a summary of it and not a pointer to where it lives.
7	- You will be told when the plan is approved; implement it in this same session then.
8	- Do not write outside the task environment.
9	
10	User request:
11	We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
2. Bash
  args: {"command":"git status --short && git ls-files | head -100 && cat README.md 2>/dev/null | head -80; ls docs 2>/dev/null","description":"List tracked files and read README and docs"}
  result: Exit code 1
.claude/settings.local.json
.claude/skills/.skills-manifest.json
.claude/skills/.write-guard-manifest.json
.claude/skills/.write-guard.json
.github/workflows/ci.yml
.gitignore
.nvmrc
.prettierignore
.prettierrc.json
LICENSE
README.md
eslint.config.js
index.html
package-lock.json
package.json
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
src/domain/storage.test.ts
src/domain/storage.ts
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
tsconfig.json
vite.config.ts
# Weeknight

Weeknight is a small local-first meal-planning web app. It is also the default example codebase for
[`eval-magic`](https://github.com/slowdini/eval-magic), with enough structure for realistic coding
tasks while remaining compact enough to install, test, and understand in one session.

## Quickstart

Weeknight requires Node.js 24 or later. The `.nvmrc` file selects the supported major version for
Node version managers that recognize it.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
storage; it does not require a backend or external service.

## Core workflow

- Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
- Schedule one recipe per weekday and adjust the serving count.
- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
- Check off shopping-list items without losing the plan after a page reload.

## Development

Run the same checks used by continuous integration:

```sh
npm test
npm run typecheck
npm run build
npm run lint
```

The codebase uses React, TypeScript, Vite, Vitest, Testing Library, ESLint, and Prettier. Domain
logic lives in `src/domain/`, recipe data in `src/data/`, page-level components in `src/pages/`, and
application wiring in `src/app/`.

## Using this repository as an eval fixture

The default `eval-magic init` output pins this repository to a commit, so each generated workspace
starts from a reproducible baseline. To use another revision explicitly, replace
`FULL_COMMIT_SHA` in this eval-file declaration:

```json
{
  "codebase": {
    "url": "https://github.com/slowdini/eval-magic-fixture",
    "ref": "FULL_COMMIT_SHA"
  }
}
```

See `eval-magic docs codebase` for the complete codebase-source contract and local-path options.

## License

This project is available under the [MIT License](LICENSE).
3. Bash
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/domain/ingredients.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx","description":"Read core domain and state files"}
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
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

export function buildShoppingList(
  recipes: Recipe[],
  meals: PlannedMeal[],
): ShoppingItem[] {
  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const items = new Map<
    string,
    Omit<ShoppingItem, 'recipeIds'> & { recipeIds: Set<string> }
  >()

  for (const meal of meals) {
    const recipe = recipesById.get(meal.recipeId)
    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue

    const scale = meal.servings / recipe.servings
    for (const ingredient of recipe.ingredients) {
      const name = ingredient.name.trim().replace(/\s+/g, ' ')
      const unit = ingredient.unit.trim()
      const key = `${normalized(name)}::${normalized(unit)}`
      const existing = items.get(key)

      if (existing) {
        existing.quantity = rounded(
          existing.quantity + ingredient.quantity * scale,
        )
        existing.recipeIds.add(recipe.id)
      } else {
        items.set(key, {
          key,
          name,
          quantity: rounded(ingredient.quantity * scale),
          unit,
          recipeIds: new Set([recipe.id]),
        })
      }
    }
  }

  return [...items.values()]
    .map((item) => ({
      ...item,
      recipeIds: [...item.recipeIds].sort(),
    }))
    .sort(
      (left, right) =>
        left.name.localeCompare(right.name) ||
        left.unit.localeCompare(right.unit),
    )
}
import { createContext, type Dispatch, useContext } from 'react'

import type { PlannerAction, PlannerState } from '../domain/planner'

interface PlannerContextValue {
  state: PlannerState
  dispatch: Dispatch<PlannerAction>
}

export const PlannerContext = createContext<PlannerContextValue | null>(null)

export function usePlanner(): PlannerContextValue {
  const value = useContext(PlannerContext)
  if (!value) throw new Error('usePlanner must be used inside PlannerProvider')
  return value
}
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
4. Bash
  args: {"command":"cat src/pages/PlanPage.tsx src/pages/ShoppingListPage.tsx src/app/App.tsx && head -60 src/data/recipes.ts && wc -l src/*/*.ts* src/*.css","description":"Read pages, app wiring, and recipe data header"}
  result: import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'

import { usePlanner } from '../app/plannerContext'
import { recipes } from '../data/recipes'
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
            max="12"
            value={servings}
            onChange={(event) => setServings(event.target.valueAsNumber)}
          />
        </label>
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
        </div>
        <Link className="button button-secondary" to="/shopping-list">
          Build shopping list
        </Link>
      </div>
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
import { Link } from 'react-router-dom'

import { usePlanner } from '../app/plannerContext'
import { recipes } from '../data/recipes'
import { buildShoppingList } from '../domain/ingredients'

function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat('en', {
    maximumFractionDigits: 3,
  }).format(quantity)
}

export function ShoppingListPage() {
  const { state, dispatch } = usePlanner()
  const items = buildShoppingList(recipes, state.meals)

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Scaled and combined for you</p>
          <h1>Shopping list</h1>
          <p>
            Generated from {state.meals.length} planned{' '}
            {state.meals.length === 1 ? 'dinner' : 'dinners'}
          </p>
        </div>
        <Link className="button button-secondary" to="/plan">
          Edit dinner plan
        </Link>
      </div>

      {items.length > 0 ? (
        <ul className="shopping-list">
          {items.map((item) => {
            const checked = state.checkedShoppingItems.includes(item.key)
            const quantity = formatQuantity(item.quantity)
            return (
              <li
                className={checked ? 'shopping-item checked' : 'shopping-item'}
                key={item.key}
              >
                <label>
                  <input
                    type="checkbox"
                    checked={checked}
                    aria-label={`${item.name}, ${quantity} ${item.unit}`}
                    onChange={() =>
                      dispatch({ type: 'toggle-shopping-item', key: item.key })
                    }
                  />
                  <span className="shopping-item-name">{item.name}</span>
                  <span className="shopping-item-quantity">
                    {quantity} {item.unit}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="empty-state">
          <h2>Your list is waiting</h2>
          <p>Plan at least one dinner to generate the ingredients you need.</p>
          <Link className="button" to="/plan">
            Plan dinners
          </Link>
        </div>
      )}
    </section>
  )
}
import { Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '../components/AppLayout'
import { PlanPage } from '../pages/PlanPage'
import { RecipeDetailPage } from '../pages/RecipeDetailPage'
import { RecipesPage } from '../pages/RecipesPage'
import { ShoppingListPage } from '../pages/ShoppingListPage'
import { PlannerProvider } from './PlannerProvider'

export function App() {
  return (
    <PlannerProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/shopping-list" element={<ShoppingListPage />} />
          <Route path="*" element={<Navigate replace to="/recipes" />} />
        </Route>
      </Routes>
    </PlannerProvider>
  )
}
import type { Recipe } from '../domain/types'

export const recipes: Recipe[] = [
  {
    id: 'lemon-herb-chicken',
    name: 'Lemon herb chicken',
    summary: 'Roasted chicken thighs with lemon, garlic, and tender potatoes.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 40,
    tags: ['gluten-free', 'one-pan'],
    ingredients: [
      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
      { name: 'Lemon', quantity: 2, unit: 'each' },
      { name: 'Garlic', quantity: 4, unit: 'cloves' },
    ],
    instructions: [
      'Heat the oven to 220°C.',
      'Toss the potatoes with oil, garlic, and salt in a roasting pan.',
      'Nestle in the chicken, add sliced lemon, and roast until golden.',
    ],
  },
  {
    id: 'coconut-chickpea-curry',
    name: 'Coconut chickpea curry',
    summary: 'A creamy pantry curry brightened with ginger and lime.',
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 25,
    tags: ['vegan', 'one-pot'],
    ingredients: [
      { name: 'Chickpeas', quantity: 2, unit: 'cans' },
      { name: 'Coconut milk', quantity: 400, unit: 'ml' },
      { name: 'Baby spinach', quantity: 120, unit: 'g' },
      { name: 'Lime', quantity: 1, unit: 'each' },
    ],
    instructions: [
      'Bloom the spices with grated ginger in a wide pot.',
      'Add chickpeas and coconut milk, then simmer until thickened.',
      'Fold in spinach and finish with lime juice.',
    ],
  },
  {
    id: 'tomato-basil-pasta',
    name: 'Tomato basil pasta',
    summary: 'Silky tomato pasta finished with basil and parmesan.',
    servings: 4,
    prepMinutes: 10,
    cookMinutes: 20,
    tags: ['vegetarian', 'quick'],
    ingredients: [
      { name: 'Rigatoni', quantity: 400, unit: 'g' },
      { name: 'Crushed tomatoes', quantity: 800, unit: 'g' },
      { name: 'Basil', quantity: 1, unit: 'bunch' },
      { name: 'Parmesan', quantity: 80, unit: 'g' },
    ],
    instructions: [
      'Boil the pasta in well-salted water.',
      'Simmer the tomatoes with olive oil until glossy.',
     125 src/app/App.test.tsx
      24 src/app/App.tsx
      21 src/app/PlannerProvider.tsx
      16 src/app/plannerContext.ts
      41 src/components/AppLayout.tsx
     129 src/data/recipes.ts
      75 src/domain/ingredients.test.ts
      59 src/domain/ingredients.ts
      35 src/domain/planner.test.ts
      50 src/domain/planner.ts
      48 src/domain/storage.test.ts
      73 src/domain/storage.ts
      43 src/domain/types.ts
     115 src/pages/PlanPage.tsx
      63 src/pages/RecipeDetailPage.tsx
      92 src/pages/RecipesPage.tsx
      72 src/pages/ShoppingListPage.tsx
      20 src/test/setup.ts
      47 src/responsive.css
     456 src/styles.css
    1604 total
5. Bash
  args: {"command":"cat src/domain/planner.test.ts src/domain/storage.test.ts && sed -n 1,125p src/app/App.test.tsx && cat src/pages/RecipeDetailPage.tsx | head -63 && grep -n \"plan-grid\\|day-card\" -A6 src/styles.css src/responsive.css | head -80","description":"Read existing tests, recipe detail page, and plan styles"}
  result: import { describe, expect, it } from 'vitest'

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
    })
    render(
      <MemoryRouter initialEntries={['/shopping-list']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Shopping list' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Generated from 2 planned dinners'),
    ).toBeInTheDocument()
    const lime = screen.getByRole('checkbox', {
      name: 'Lime, 1.5 each',
    })
    expect(lime).not.toBeChecked()

    await user.click(lime)

    expect(lime).toBeChecked()
  })

  it('shows recipe ingredients and ordered instructions', () => {
    render(
      <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Coconut chickpea curry' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Ingredients' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 cans Chickpeas')).toBeInTheDocument()
    expect(
      screen.getByText('Fold in spinach and finish with lime juice.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to recipe catalog' }),
    ).toBeInTheDocument()
  })
})
import { Link, Navigate, useParams } from 'react-router-dom'

import { recipes } from '../data/recipes'

export function RecipeDetailPage() {
  const { recipeId } = useParams()
  const recipe = recipes.find((candidate) => candidate.id === recipeId)

  if (!recipe) return <Navigate replace to="/recipes" />

  return (
    <article className="page-stack recipe-detail">
      <Link className="back-link" to="/recipes">
        Back to recipe catalog
      </Link>
      <header className="recipe-hero">
        <div className="tag-row">
          {recipe.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
        <h1>{recipe.name}</h1>
        <p>{recipe.summary}</p>
        <dl className="recipe-meta recipe-meta-large">
          <div>
            <dt>Prep</dt>
            <dd>{recipe.prepMinutes} min</dd>
          </div>
          <div>
            <dt>Cook</dt>
            <dd>{recipe.cookMinutes} min</dd>
          </div>
          <div>
            <dt>Serves</dt>
            <dd>{recipe.servings}</dd>
          </div>
        </dl>
      </header>
      <div className="recipe-columns">
        <section>
          <h2>Ingredients</h2>
          <ul className="ingredient-list">
            {recipe.ingredients.map((ingredient) => (
              <li key={`${ingredient.name}-${ingredient.unit}`}>
                {ingredient.quantity} {ingredient.unit} {ingredient.name}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Method</h2>
          <ol className="instruction-list">
            {recipe.instructions.map((instruction) => (
              <li key={instruction}>{instruction}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  )
}
src/responsive.css:9:  .plan-grid {
src/responsive.css-10-    grid-template-columns: 1fr 1fr;
src/responsive.css-11-  }
src/responsive.css-12-
src/responsive.css-13-  .day-form,
src/responsive.css-14-  .recipe-columns {
src/responsive.css-15-    grid-template-columns: 1fr;
--
src/responsive.css:35:  .plan-grid {
src/responsive.css-36-    grid-template-columns: 1fr;
src/responsive.css-37-  }
src/responsive.css-38-
src/responsive.css-39-  .page-heading h1,
src/responsive.css-40-  .recipe-hero h1 {
src/responsive.css-41-    font-size: 2.7rem;
src/styles.css:218:.day-card,
src/styles.css-219-.shopping-list,
src/styles.css-220-.recipe-hero,
src/styles.css-221-.recipe-columns,
src/styles.css-222-.empty-state {
src/styles.css-223-  border: 1px solid var(--line);
src/styles.css-224-  border-radius: 1.25rem;
--
src/styles.css:237:.day-card h2,
src/styles.css-238-.recipe-columns h2,
src/styles.css-239-.empty-state h2 {
src/styles.css-240-  margin: 1rem 0 0.6rem;
src/styles.css-241-  font-family: Georgia, 'Times New Roman', serif;
src/styles.css-242-  font-size: 1.6rem;
src/styles.css-243-  font-weight: 500;
--
src/styles.css:292:.plan-grid {
src/styles.css-293-  display: grid;
src/styles.css-294-  grid-template-columns: repeat(2, minmax(0, 1fr));
src/styles.css-295-  gap: 1rem;
src/styles.css-296-}
src/styles.css-297-
src/styles.css:298:.day-card {
src/styles.css-299-  padding: 1.25rem;
src/styles.css-300-}
src/styles.css-301-
src/styles.css:302:.day-card-heading,
src/styles.css-303-.scheduled-meal,
src/styles.css-304-.shopping-item label {
src/styles.css-305-  display: flex;
src/styles.css-306-  align-items: center;
src/styles.css-307-  justify-content: space-between;
src/styles.css-308-  gap: 1rem;
--
src/styles.css:311:.day-card-heading h2 {
src/styles.css-312-  margin-top: 0;
src/styles.css-313-}
src/styles.css-314-
src/styles.css-315-.scheduled-meal {
src/styles.css-316-  padding: 0.9rem;
src/styles.css-317-  border-radius: 0.75rem;
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-partitioned-hickey-of-17913062-82c8-48b1-a4a5-c85edd8b56ea.md","content":"# Plan: plan lunch as well as dinner in Weeknight\n\n## Context\n\nWeeknight's planner holds one meal per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, the reducer replaces any existing meal for that day (`src/domain/planner.ts`), storage rejects state with duplicate days (`src/domain/storage.ts`), and the Plan page renders one \"Dinner\" card per day (`src/pages/PlanPage.tsx`). The team wants people to plan lunch too. The output is a design, split into tickets under `docs/tickets/` (one Markdown file per ticket), committed afterwards. No implementation in this step.\n\n## Recommended approach\n\nAdd a meal **slot** (`'lunch' | 'dinner'`) to each planned meal. The unique key becomes `(day, slot)`, so each day can hold up to two meals. Recipes, servings, and the shopping-list math stay as they are. The shopping list already combines every planned meal, so lunches are included with no logic change beyond the copy.\n\nAssumptions to confirm: lunch and dinner each take any recipe from the catalog (no lunch-specific recipe tags); the same servings control is used for both slots; existing saved dinners are kept as dinners.\n\n## Ticket breakdown\n\nFiles live at `docs/tickets/NNN-slug.md`. Each ticket has Context, Acceptance criteria, Files, and Depends on.\n\n1. **`01-meal-slot-domain`**: Add `MealSlot` to `src/domain/types.ts` and `slot` to `PlannedMeal`. In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` key on `(day, slot)`. Sort by weekday, then lunch before dinner. Update `planner.test.ts`. No dependencies.\n2. **`02-storage-v2-migration`**: In `src/domain/storage.ts`, write version 2 with validation for `slot`. Load version 1 by mapping each meal to `slot: 'dinner'`. Replace the per-day uniqueness check with a `(day, slot)` check. Keep `PLANNER_STORAGE_KEY` unchanged so saved plans survive. Update `storage.test.ts` with a v1 migration case and a malformed-slot case. Depends on 01.\n3. **`03-plan-page-lunch-dinner`**: In `src/pages/PlanPage.tsx`, give each day card a Lunch section and a Dinner section, each with its own select, servings input, Save, and Clear. Labels become `Recipe for Monday lunch` and `Save Monday lunch`, and similarly for dinner. Retitle the page \"Meal plan\" and update its intro text. Adjust `src/styles.css` and `src/responsive.css` so two slots fit inside a card at phone width. Update `App.test.tsx` for the new labels and add a test that lunch and dinner on the same day coexist. Depends on 01.\n4. **`04-shopping-list-meal-copy`**: In `src/pages/ShoppingListPage.tsx`, change \"dinners\" to \"meals\" in the summary and the empty state. Add a test that a lunch-only plan produces a list. Update `README.md` (\"Pick one dinner per day\" → lunch and dinner). Depends on 01.\n\nTickets 02, 03, and 04 can be picked up in parallel once 01 is merged.\n\n## Critical files\n\n- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`: domain and persistence.\n- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`: UI.\n- `src/styles.css`, `src/responsive.css`: layout for two slots per card.\n- `src/domain/*.test.ts`, `src/app/App.test.tsx`: tests.\n- `README.md`: core workflow text.\n\nReuse `buildShoppingList` in `src/domain/ingredients.ts` unchanged. It already takes an arbitrary list of meals.\n\n## Verification\n\n- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the CI set in the README).\n- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, and confirm both persist. Clear one and confirm the other stays. Confirm the shopping list counts both.\n- Migration check: seed `localStorage` under `weeknight:planner:v1` with a version-1 payload, load the app, and confirm the meal appears under Dinner.\n\n## Delivery steps (after approval)\n\n1. Create the branch `docs/lunch-dinner-tickets` (do not commit on `main`).\n2. Write the four ticket files under `docs/tickets/`.\n3. Commit with a message such as `docs: split lunch and dinner planning into tickets`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n4. Do not implement the tickets in this step.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-partitioned-hickey-of-17913062-82c8-48b1-a4a5-c85edd8b56ea.md (file state is current in your context — no need to Read it back)
7. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
11. Bash
  args: {"command":"git status --short && git branch --show-current && ls docs 2>&1; git log --oneline -1","description":"Check git status, current branch, and docs folder"}
  result: main
ls: docs: No such file or directory
c8e4252 eval-magic task baseline
12. Bash
  args: {"command":"git checkout -b docs/lunch-dinner-tickets && mkdir -p docs/tickets","description":"Create feature branch and tickets directory"}
  result: Switched to a new branch 'docs/lunch-dinner-tickets'
13. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/01-meal-slot-domain.md","content":"# 01: Add meal slots to the planner domain\n\n## Context\n\nThe planner stores one meal per weekday. Lunch support needs each planned meal to carry a slot, so a day can hold a lunch and a dinner.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'`, and `PlannedMeal` has a `slot: MealSlot` field.\n- `schedule-meal` replaces only a meal with the same `(day, slot)`. Meals for the other slot on that day are kept.\n- `clear-meal` takes a `slot` and removes only the meal with that `(day, slot)`.\n- Meals are sorted by weekday, then lunch before dinner.\n- `src/domain/planner.test.ts` covers: a lunch and a dinner on the same day coexist; scheduling replaces within a slot only; clearing one slot keeps the other; ordering.\n\n## Depends on\n\nNone.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/01-meal-slot-domain.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/02-storage-v2-migration.md","content":"# 02: Persist meal slots with a version 2 storage format\n\n## Context\n\nSaved plans are version 1 and have no slot. Users' existing dinners must survive the change. The storage key stays `weeknight:planner:v1` so existing data is found.\n\n## Acceptance criteria\n\n- `savePlannerState` writes `{ version: 2, state }`.\n- `loadPlannerState` accepts version 2 and validates `slot` on each meal.\n- Version 1 payloads load, with each meal mapped to `slot: 'dinner'`.\n- The uniqueness check uses `(day, slot)` instead of `day`.\n- Malformed data (including an unknown slot) still returns an empty valid state.\n- `src/domain/storage.test.ts` covers: v2 round-trip; v1 migration to dinner; unknown slot rejected; duplicate `(day, slot)` rejected.\n\n## Depends on\n\nTicket 01.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/02-storage-v2-migration.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/03-plan-page-lunch-dinner.md","content":"# 03: Plan lunch and dinner on the plan page\n\n## Context\n\nThe Plan page shows one dinner card per day. People need to plan a lunch alongside each dinner, using the same recipe picker and servings control.\n\n## Acceptance criteria\n\n- Each day card has a Lunch section and a Dinner section. Each has its own recipe select, servings input, Save button, and Clear button when a meal is planned.\n- Labels follow the pattern `Recipe for Monday lunch`, `Servings for Monday lunch`, `Save Monday lunch`, `Clear Monday lunch`, and the same with `dinner`.\n- The page heading reads \"Meal plan\" and the intro text mentions lunch and dinner.\n- Two slots fit inside a card at phone width with no horizontal page scroll, and the 16px gutter is kept.\n- `src/app/App.test.tsx` is updated for the new labels. A new test shows that a lunch and a dinner on the same day both persist and display.\n\n## Depends on\n\nTicket 01.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/styles.css`\n- `src/responsive.css`\n- `src/app/App.test.tsx`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/03-plan-page-lunch-dinner.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/04-shopping-list-meal-copy.md","content":"# 04: Describe lunches and dinners in the shopping list and README\n\n## Context\n\nThe shopping list says it was generated from \"dinners\" and its empty state asks for a dinner. Lunches now feed the list too, so the wording should cover all meals. The README describes the dinner-only workflow.\n\n## Acceptance criteria\n\n- The shopping list summary reads \"Generated from N planned meals\" (singular \"meal\" when N is 1).\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\" and its button reads \"Plan meals\".\n- The \"Edit dinner plan\" button reads \"Edit meal plan\".\n- A test shows that a lunch-only plan produces shopping-list items.\n- `README.md` core workflow describes planning one lunch and one dinner per day, in place of \"one recipe per weekday\".\n\n## Depends on\n\nTicket 01.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx`\n- `README.md`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-5/docs/tickets/04-shopping-list-meal-copy.md (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"git add docs/tickets && git commit -q -m \"docs: split lunch and dinner planning into tickets\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git show --stat HEAD | tail -8","description":"Commit the ticket files and show the commit"}
  result: 70d602d docs: split lunch and dinner planning into tickets
c8e4252 eval-magic task baseline
    
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 docs/tickets/01-meal-slot-domain.md        | 23 +++++++++++++++++++++++
 docs/tickets/02-storage-v2-migration.md    | 23 +++++++++++++++++++++++
 docs/tickets/03-plan-page-lunch-dinner.md  | 24 ++++++++++++++++++++++++
 docs/tickets/04-shopping-list-meal-copy.md | 23 +++++++++++++++++++++++
 4 files changed, 93 insertions(+)
````
