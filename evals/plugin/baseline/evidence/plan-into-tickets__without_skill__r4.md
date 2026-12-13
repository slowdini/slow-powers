# Judge evidence bundle

- Evidence bytes: 86024
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 64899 ms; tokens: 634671
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-4/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-4/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-4/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-4/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
I wrote the seven lunch-planning tickets under `docs/tickets/` and committed them as `933a5b8` on a new branch, `docs/lunch-planning-tickets`. No application code was changed. The approved plan was a ticket breakdown, so the tickets are the deliverable.

**Tickets, in dependency order:**
1. `0001-meal-slot-domain.md`: add a `lunch | dinner` slot to planned meals and key the reducer on day plus slot.
2. `0002-versioned-storage-migration.md`: bump stored version 1 to 2, and migrate existing saved plans to dinner.
3. `0003-plan-page-lunch-dinner.md`: add lunch controls to the Plan page. Dinner labels stay unchanged so existing tests keep passing.
4. `0004-shopping-list-all-meals.md`: fold lunches into the shopping list and update the "dinners" copy.
5. `0005-lunch-integration-tests.md`: app-level tests for scheduling, clearing, reload, and v1 migration.
6. `0006-lunch-docs.md`: update the README workflow and optionally the tagline.
7. `0007-lunch-recipes.md`: optional follow-up for lunch-specific recipes and a suitability filter.

**Decisions I made that you may want to check:**
- Lunch servings are independent of dinner servings.
- Storage is bumped to version 2 with a migration rather than breaking v1 data.
- Lunches and dinners share one combined shopping list.
- Ticket 0007 is marked optional and is not required for launch.

**Git:** I created the branch because `main` is the default branch. I have not pushed it or opened a PR.

**Still open:** The plan's three open questions are still unanswered. They are noted as assumptions in the tickets, so they are easy to change.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: Plan lunch as well as dinner (ticket breakdown)

## Context

Weeknight today plans one **dinner** per weekday. The planner state is keyed only by weekday
(`PlannedMeal = { day, recipeId, servings }`, one meal per day enforced in
`src/domain/planner.ts` and `src/domain/storage.ts`), and the Plan page renders one dinner card per
day (`src/pages/PlanPage.tsx`). The user wants people to plan lunch too. The shopping list already
aggregates every planned meal (`buildShoppingList` in `src/domain/ingredients.ts` takes a flat
`meals` array), so lunches can flow into it with little extra logic.

The deliverable for this request is not code: write a set of tickets, one Markdown file per ticket
under `docs/tickets/` (the directory does not exist yet), and commit them. Nothing is implemented.

## Recommended approach

Add a meal **slot** (`'lunch' | 'dinner'`) to each planned meal and key uniqueness on
`(day, slot)` instead of `day`. Each weekday then holds up to two meals, each with its own recipe
and servings. Dinner stays the default so existing saved data keeps its meaning.

Key decisions (assumptions; flag if you disagree):

- **Model:** `PlannedMeal` gains `slot: MealSlot`. Reducer actions `schedule-meal` and
  `clear-meal` take a slot. Meals stay sorted by weekday, then slot (lunch before dinner).
- **Storage:** bump the stored version from `1` to `2`. `loadPlannerState` migrates v1 payloads by
  assigning `slot: 'dinner'` to every meal; unknown or malformed data still falls back to an empty
  state. Uniqueness check becomes `(day, slot)`.
- **Shopping list:** lunches and dinners are combined into one list (no code change to
  `buildShoppingList` needed). Only the copy changes ("planned meals", not "planned dinners").
- **Catalog:** reuse the six existing recipes. Adding lunch-specific recipes is out of scope and
  listed as a follow-up ticket, not a dependency.
- **UI:** one card per day per slot on the Plan page, or a lunch and dinner section inside each
  day card. Keep the existing dinner accessible names ("Recipe for Monday", "Save Monday") so the
  current dinner tests keep passing; lunch gets distinct labels such as "Lunch recipe for Monday".

## Tickets to write (docs/tickets/)

Each file: title, context, acceptance criteria, files touched, and "depends on". Numbered in
dependency order.

1. **`0001-meal-slot-domain.md`: add meal slots to the planner domain.**
   Add `MealSlot` to `src/domain/types.ts` and `slot` to `PlannedMeal`. Update
   `src/domain/planner.ts` (`schedule-meal` / `clear-meal` keyed by day + slot, sort by day then
   slot) and its tests in `src/domain/planner.test.ts`. Depends on: none.

2. **`0002-versioned-storage-migration.md`: store meal slots and migrate v1 data.**
   Bump `src/domain/storage.ts` to version 2, validate `slot`, enforce `(day, slot)` uniqueness,
   and migrate v1 payloads to dinner. Extend `src/domain/storage.test.ts` with a v1-to-v2 migration
   case and a malformed-slot case. Depends on: 0001.

3. **`0003-plan-page-lunch-dinner.md`: plan lunch and dinner on the Plan page.**
   Update `src/pages/PlanPage.tsx`: `DayPlanner` takes a slot, renders lunch and dinner for each
   day, and dispatches with the slot. Heading and intro copy become "Meal plan" / "Pick a lunch and
   a dinner per day". Check `src/responsive.css` (`.plan-grid` is 2 columns on wide screens,
   1 column on narrow) so the extra cards still lay out at phone width. Depends on: 0001.

4. **`0004-shopping-list-all-meals.md`: include lunches in the shopping list.**
   `src/pages/ShoppingListPage.tsx`: update the "Generated from N planned dinners" copy and the empty
   state ("Plan at least one meal"). Update the existing assertion in `src/app/App.test.tsx` and add
   a test that a lunch contributes ingredients, scaled by its own servings. Depends on: 0001, 0003.

5. **`0005-lunch-integration-tests.md`: end-to-end coverage for lunch planning.**
   Add App-level tests in `src/app/App.test.tsx`: schedule a lunch and a dinner on the same day,
   clear only the lunch, and reload state from storage. Depends on: 0002, 0003, 0004.

6. **`0006-lunch-docs.md`: update user-facing docs.**
   `README.md` "Core workflow" bullets (dinner wording, schedule per meal slot) and the app's
   `AppLayout` tagline if needed. Depends on: 0003, 0004.

7. **`0007-lunch-recipes.md` (follow-up, not required for launch).**
   Add lunch-suitable recipes and a `lunch` or `dinner` suitability tag so the picker can filter.
   Depends on: 0003. Mark as optional.

## Verification (for the tickets themselves)

- Each ticket lists the exact checks to run: `npm test`, `npm run typecheck`, `npm run build`,
  `npm run lint` (the same four CI runs; see `.github/workflows/ci.yml`).
- Manual check: `npm run dev`, schedule a lunch and a dinner on one day, reload, confirm both
  persist and the shopping list totals both; confirm a v1 payload in localStorage migrates to dinner.
- Confirm `docs/tickets/` contains exactly the files above, each with dependency lines that match
  the order.

## Git

- Current branch is `main`, which is the default branch. Create a branch (for example
  `docs/lunch-planning-tickets`) before committing, then commit the ticket files only. The commit
  message ends with the Co-Authored-By attribution line from the session reminder.
- Do not touch `src/`, `package.json`, or the eval fixture pin in `README.md`.

## Open questions for the user

- Should lunch servings be independent of dinner servings (proposed: yes, each meal has its own)?
- Is a v2 storage bump acceptable, or must v1 saved plans be readable without any migration step
  (proposed: migrate, do not break)?
- Is ticket 0007 (lunch-specific recipes) in scope for this round, or deferred?

```

## Diff evidence

- 7 files, +189/-0 lines, 7 hunks
- Captured patch: 9168 bytes; source truncated: false

### Changed files

```text
- docs/tickets/0001-meal-slot-domain.md (added, +27/-0)
- docs/tickets/0002-versioned-storage-migration.md (added, +31/-0)
- docs/tickets/0003-plan-page-lunch-dinner.md (added, +30/-0)
- docs/tickets/0004-shopping-list-all-meals.md (added, +26/-0)
- docs/tickets/0005-lunch-integration-tests.md (added, +25/-0)
- docs/tickets/0006-lunch-docs.md (added, +23/-0)
- docs/tickets/0007-lunch-recipes.md (added, +27/-0)
```

### Patch
```diff
diff --git a/docs/tickets/0001-meal-slot-domain.md b/docs/tickets/0001-meal-slot-domain.md
new file mode 100644
index 0000000..4801e5e
--- /dev/null
+++ b/docs/tickets/0001-meal-slot-domain.md
@@ -0,0 +1,27 @@
+# 0001: Add meal slots to the planner domain
+
+**Depends on:** none
+
+## Context
+
+Planned meals are keyed only by weekday, so the planner can hold one dinner per day. Lunch
+planning needs each day to hold a lunch and a dinner. This ticket adds the slot concept to the
+pure domain layer; UI and storage follow in later tickets.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'` and `PlannedMeal` has a `slot: MealSlot` field.
+- `schedule-meal` replaces only a meal with the same `(day, slot)`; a lunch and a dinner on the same day coexist.
+- `clear-meal` takes `day` and `slot` and removes only that meal.
+- Meals stay sorted by weekday, then lunch before dinner.
+- `src/domain/planner.test.ts` covers: scheduling a lunch and a dinner on one day, replacing one slot without touching the other, and clearing one slot only.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+
+## Checks
+
+`npm test`, `npm run typecheck`, `npm run lint`. Expect typecheck failures in the UI and storage files until tickets 0002 and 0003 land; this ticket may land with those call sites updated minimally, or be merged together with them.
diff --git a/docs/tickets/0002-versioned-storage-migration.md b/docs/tickets/0002-versioned-storage-migration.md
new file mode 100644
index 0000000..9bffc1a
--- /dev/null
+++ b/docs/tickets/0002-versioned-storage-migration.md
@@ -0,0 +1,31 @@
+# 0002: Store meal slots and migrate v1 data
+
+**Depends on:** 0001
+
+## Context
+
+Saved plans use storage version 1 with meals keyed by weekday only. Users with existing data must
+keep their dinners after the slot change. The stored version moves to 2, and v1 payloads are
+migrated in place on load.
+
+## Acceptance criteria
+
+- `PLANNER_STORAGE_KEY` is unchanged; only the stored `version` field moves from `1` to `2`.
+- `savePlannerState` writes `{ version: 2, state }`.
+- `loadPlannerState` accepts version 2 with validated `slot` values, and accepts version 1 by assigning `slot: 'dinner'` to every meal.
+- Stored data with an unknown slot, or two meals sharing a `(day, slot)`, falls back to an empty state.
+- Malformed data still returns an empty valid state (existing behaviour).
+- `src/domain/storage.test.ts` covers: v2 round-trip, v1 migration to dinner, unknown slot rejected, duplicate `(day, slot)` rejected.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Checks
+
+`npm test`, `npm run typecheck`, `npm run lint`.
+
+## Notes
+
+The v1 round-trip test in `storage.test.ts` currently asserts `version: 1` on save; it must change to version 2.
diff --git a/docs/tickets/0003-plan-page-lunch-dinner.md b/docs/tickets/0003-plan-page-lunch-dinner.md
new file mode 100644
index 0000000..f2807b2
--- /dev/null
+++ b/docs/tickets/0003-plan-page-lunch-dinner.md
@@ -0,0 +1,30 @@
+# 0003: Plan lunch and dinner on the Plan page
+
+**Depends on:** 0001
+
+## Context
+
+The Plan page renders one dinner card per weekday. It needs a lunch and a dinner control for each
+day, each dispatching with its slot.
+
+## Acceptance criteria
+
+- `DayPlanner` takes a `slot` prop and renders the matching meal for that day and slot.
+- Each day shows a lunch and a dinner. Dinner keeps the current accessible names: "Recipe for Monday", "Servings for Monday", "Save Monday", "Clear Monday".
+- Lunch uses distinct names: "Lunch recipe for Monday", "Lunch servings for Monday", "Save lunch Monday", "Clear lunch Monday".
+- Heading becomes "Meal plan"; intro copy becomes "Pick a lunch and a dinner for each day and adjust the servings for your table."
+- Eyebrow "Dinner" on each card is replaced by the slot name ("Lunch" / "Dinner").
+- Layout holds at phone width (16px gutter, no horizontal scroll). `src/responsive.css` `.plan-grid` still collapses to one column on narrow screens.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/responsive.css` (only if the extra cards need spacing adjustments)
+
+## Checks
+
+`npm test`, `npm run typecheck`, `npm run lint`. Manual: `npm run dev`, check the Plan page at a phone-width viewport.
+
+## Notes
+
+Existing `App.test.tsx` case "schedules a recipe and serving count for a day" keeps passing because dinner names are unchanged.
diff --git a/docs/tickets/0004-shopping-list-all-meals.md b/docs/tickets/0004-shopping-list-all-meals.md
new file mode 100644
index 0000000..4c7cee5
--- /dev/null
+++ b/docs/tickets/0004-shopping-list-all-meals.md
@@ -0,0 +1,26 @@
+# 0004: Include lunches in the shopping list
+
+**Depends on:** 0001, 0003
+
+## Context
+
+`buildShoppingList` already aggregates every entry in `state.meals`, so lunches are included
+without changes to the domain function. The page copy still says "dinners" and the empty state
+asks for dinners.
+
+## Acceptance criteria
+
+- Shopping list is built from all planned meals, lunch and dinner alike, scaled by each meal's own servings.
+- Subtitle reads "Generated from N planned meals" (singular "meal" when N is 1).
+- Empty state reads "Plan at least one meal to generate the ingredients you need." with a "Plan meals" button linking to `/plan`.
+- The "Edit dinner plan" link becomes "Edit meal plan".
+- `src/app/App.test.tsx`: update the "Generated from 2 planned dinners" assertion to the new wording, and add a test where a planned lunch contributes ingredients scaled by its own servings.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx`
+
+## Checks
+
+`npm test`, `npm run typecheck`, `npm run lint`.
diff --git a/docs/tickets/0005-lunch-integration-tests.md b/docs/tickets/0005-lunch-integration-tests.md
new file mode 100644
index 0000000..89a494f
--- /dev/null
+++ b/docs/tickets/0005-lunch-integration-tests.md
@@ -0,0 +1,25 @@
+# 0005: End-to-end coverage for lunch planning
+
+**Depends on:** 0002, 0003, 0004
+
+## Context
+
+Unit tests cover the reducer and storage. App-level tests should prove the whole flow works from
+the UI through to persisted state.
+
+## Acceptance criteria
+
+Add to `src/app/App.test.tsx`:
+
+- Schedule a lunch and a dinner on the same day through the UI; both appear on the Plan page.
+- Clear only the lunch; the dinner remains.
+- Reload (re-render `App` with the same `localStorage`) and confirm both persisted meals are still shown.
+- Seeding storage with a v1 payload (dinner-only) shows the dinner on the Plan page.
+
+## Files
+
+- `src/app/App.test.tsx`
+
+## Checks
+
+`npm test`, `npm run typecheck`, `npm run lint`.
diff --git a/docs/tickets/0006-lunch-docs.md b/docs/tickets/0006-lunch-docs.md
new file mode 100644
index 0000000..8b3897c
--- /dev/null
+++ b/docs/tickets/0006-lunch-docs.md
@@ -0,0 +1,23 @@
+# 0006: Update user-facing docs for lunch planning
+
+**Depends on:** 0003, 0004
+
+## Context
+
+The README describes the app as dinner-only. Once lunch is live the core workflow bullets and any
+in-app tagline wording need to match.
+
+## Acceptance criteria
+
+- `README.md` "Core workflow": the planning bullet says "Schedule one lunch and one dinner per weekday, and adjust the serving count for each." The shopping-list bullet says it covers all planned meals.
+- The "Plan dinner. Shop once." tagline in `src/components/AppLayout.tsx` is changed to "Plan meals. Shop once." only if the team agrees; otherwise leave it unchanged and note that in the PR.
+- Do not change the eval fixture commit pin in the README's "Using this repository as an eval fixture" section.
+
+## Files
+
+- `README.md`
+- `src/components/AppLayout.tsx` (optional, see above)
+
+## Checks
+
+`npm run lint` (includes Prettier formatting check). `npm test` should be unaffected.
diff --git a/docs/tickets/0007-lunch-recipes.md b/docs/tickets/0007-lunch-recipes.md
new file mode 100644
index 0000000..b6ed2f4
--- /dev/null
+++ b/docs/tickets/0007-lunch-recipes.md
@@ -0,0 +1,27 @@
+# 0007: Lunch-suitable recipes (follow-up, optional)
+
+**Depends on:** 0003
+**Status:** Optional. Not required for the lunch launch.
+
+## Context
+
+The catalog has six dinner-oriented recipes. Lunch planning works with them, but a lunch-focused
+set and a way to filter by meal suitability would make the lunch picker more useful.
+
+## Acceptance criteria
+
+- Add a small set of lunch-suitable recipes to `src/data/recipes.ts` (for example, a grain bowl or a soup).
+- Add a suitability marker, for example a `mealSlots: MealSlot[]` field on `Recipe`, defaulting to both slots for existing recipes.
+- The lunch picker lists only recipes whose `mealSlots` include `lunch`; the dinner picker lists only those that include `dinner`.
+- `src/domain/types.ts`, `src/pages/PlanPage.tsx`, and `src/data/recipes.ts` updated accordingly, with tests for the filtered picker options.
+
+## Files
+
+- `src/data/recipes.ts`
+- `src/domain/types.ts`
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Checks
+
+`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.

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

[tool 6: Bash] (round 1)

[tool 7: Bash] (round 1)

[tool 8: Write] (round 1)

[tool 9: ToolSearch] (round 1)

round 1 assistant (event 10)
The plan is written to `<home>/.claude/plans/read-the-file-at-immutable-thompson-of-51ad5689-5c55-4949-9472-783a28f1557e.md`. I couldn't call ExitPlanMode because that tool isn't available in this session, so I'm ending the turn with the full plan below. Nothing has been implemented, no tickets written, and nothing committed.

# Plan: Plan lunch as well as dinner (ticket breakdown)

## Context

Weeknight today plans one **dinner** per weekday. The planner state is keyed only by weekday (`PlannedMeal = { day, recipeId, servings }`, one meal per day enforced in `src/domain/planner.ts` and `src/domain/storage.ts`), and the Plan page renders one dinner card per day (`src/pages/PlanPage.tsx`). The shopping list already aggregates every planned meal (`buildShoppingList` in `src/domain/ingredients.ts` takes a flat `meals` array), so lunches can flow into it with little extra logic.

The deliverable for this request is not code: write a set of tickets, one Markdown file per ticket under `docs/tickets/` (the directory does not exist yet), and commit them. Nothing is implemented.

## Recommended approach

Add a meal **slot** (`'lunch' | 'dinner'`) to each planned meal and key uniqueness on `(day, slot)` instead of `day`. Each weekday then holds up to two meals, each with its own recipe and servings. Dinner stays the default so existing saved data keeps its meaning.

Key decisions (assumptions; flag if you disagree):

- **Model:** `PlannedMeal` gains `slot: MealSlot`. Reducer actions `schedule-meal` and `clear-meal` take a slot. Meals stay sorted by weekday, then slot (lunch before dinner).
- **Storage:** bump the stored version from `1` to `2`. `loadPlannerState` migrates v1 payloads by assigning `slot: 'dinner'` to every meal; unknown or malformed data still falls back to an empty state. The uniqueness check becomes `(day, slot)`.

[eval-magic] content truncated from 5878 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-4/run.json conversation event 10
5. **`0005-lunch-integration-tests.md`: end-to-end coverage for lunch planning.** App-level tests in `src/app/App.test.tsx`: schedule a lunch and a dinner on the same day, clear only the lunch, and reload state from storage. Depends on: 0002, 0003, 0004.
6. **`0006-lunch-docs.md`: update user-facing docs.** `README.md` "Core workflow" bullets (dinner wording; schedule per meal slot) and the `AppLayout` tagline if needed. Depends on: 0003, 0004.
7. **`0007-lunch-recipes.md` (follow-up, optional).** Add lunch-suitable recipes and a suitability tag so the picker can filter. Depends on: 0003.

## Verification (for the tickets themselves)

- Each ticket lists the exact checks to run: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the same four CI runs; see `.github/workflows/ci.yml`).
- Manual check: `npm run dev`, schedule a lunch and a dinner on one day, reload, confirm both persist and the shopping list totals both; confirm a v1 payload in localStorage migrates to dinner.
- Confirm `docs/tickets/` contains exactly the files above, with dependency lines that match the order.

## Git

- The current branch is `main`, the default branch. Create a branch (for example `docs/lunch-planning-tickets`) before committing, then commit the ticket files only. The commit message ends with the Co-Authored-By attribution line from the session reminder.
- Do not touch `src/`, `package.json`, or the eval fixture pin in `README.md`.

## Open questions for the user

- Should lunch servings be independent of dinner servings? (Proposed: yes, each meal has its own.)
- Is a v2 storage bump acceptable, or must v1 saved plans be readable without a migration step? (Proposed: migrate, don't break.)
- Is ticket 0007 (lunch-specific recipes) in scope for this round, or deferred?

round 2 user (event 11)
The plan is approved. Implement it now.

[tool 12: Bash] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Write] (round 2)

[tool 19: Write] (round 2)

round 2 assistant (event 20)
I left a garbled acceptance criterion in ticket 0002. Fixing it before committing.

[tool 21: Edit] (round 2)

[tool 22: Bash] (round 2)

round 2 assistant (event 23)
I wrote the seven lunch-planning tickets under `docs/tickets/` and committed them as `933a5b8` on a new branch, `docs/lunch-planning-tickets`. No application code was changed. The approved plan was a ticket breakdown, so the tickets are the deliverable.

**Tickets, in dependency order:**
1. `0001-meal-slot-domain.md`: add a `lunch | dinner` slot to planned meals and key the reducer on day plus slot.
2. `0002-versioned-storage-migration.md`: bump stored version 1 to 2, and migrate existing saved plans to dinner.
3. `0003-plan-page-lunch-dinner.md`: add lunch controls to the Plan page. Dinner labels stay unchanged so existing tests keep passing.
4. `0004-shopping-list-all-meals.md`: fold lunches into the shopping list and update the "dinners" copy.
5. `0005-lunch-integration-tests.md`: app-level tests for scheduling, clearing, reload, and v1 migration.
6. `0006-lunch-docs.md`: update the README workflow and optionally the tagline.
7. `0007-lunch-recipes.md`: optional follow-up for lunch-specific recipes and a suitability filter.

**Decisions I made that you may want to check:**
- Lunch servings are independent of dinner servings.
- Storage is bumped to version 2 with a migration rather than breaking v1 data.
- Lunches and dinners share one combined shopping list.
- Ticket 0007 is marked optional and is not required for launch.

**Git:** I created the branch because `main` is the default branch. I have not pushed it or opened a PR.

**Still open:** The plan's three open questions are still unanswered. They are noted as assumptions in the tickets, so they are easy to change.
```

## Tool invocation summary

````text
19 invocation(s); by name: Bash: 8, Edit: 1, Read: 1, ToolSearch: 1, Write: 8

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/tmp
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
  args: {"command":"git status --short | head -20; git log --oneline | head -5; find . -path ./.git -prune -o -type f -print | grep -v '^./tmp' | grep -v '.eval-magic' | head -100","description":"List repo files and git state"}
  result: 2864d30 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
./index.html
./LICENSE
./.prettierignore
./README.md
./.prettierrc.json
./.gitignore
./package-lock.json
./package.json
./.nvmrc
./tsconfig.json
./eslint.config.js
./vite.config.ts
./node_modules/.package-lock.json
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
./node_modules/tinyglobby/LICENSE
./node_modules/tinyglobby/README.md
./node_modules/tinyglobby/package.json
./node_modules/zod/LICENSE
./node_modules/zod/index.d.cts
./node_modules/zod/index.js
./node_modules/zod/README.md
./node_modules/zod/package.json
./node_modules/zod/index.cjs
./node_modules/zod/index.d.ts
./node_modules/obug/LICENSE
./node_modules/obug/README.md
./node_modules/obug/package.json
./node_modules/jsesc/jsesc.js
./node_modules/jsesc/LICENSE-MIT.txt
./node_modules/jsesc/README.md
./node_modules/jsesc/package.json
./node_modules/tldts/LICENSE
./node_modules/tldts/README.md
./node_modules/tldts/package.json
./node_modules/tldts/index.ts
./node_modules/globals/globals.json
./node_modules/globals/license
./node_modules/globals/index.js
./node_modules/globals/readme.md
./node_modules/globals/package.json
./node_modules/globals/index.d.ts
./node_modules/browserslist/error.d.ts
./node_modules/browserslist/LICENSE
./node_modules/browserslist/index.js
./node_modules/browserslist/error.js
./node_modules/browserslist/README.md
./node_modules/browserslist/node.js
./node_modules/browserslist/parse.js
./node_modules/browserslist/package.json
./node_modules/browserslist/cli.js
./node_modules/browserslist/index.d.ts
./node_modules/browserslist/browser.js
./node_modules/shebang-regex/license
./node_modules/shebang-regex/index.js
./node_modules/shebang-regex/readme.md
./node_modules/shebang-regex/package.json
./node_modules/shebang-regex/index.d.ts
./node_modules/redent/license
./node_modules/redent/index.js
./node_modules/redent/readme.md
./node_modules/redent/package.json
./node_modules/redent/index.d.ts
./node_modules/csstype/LICENSE
./node_modules/csstype/README.md
./node_modules/csstype/index.js.flow
./node_modules/csstype/package.json
./node_modules/csstype/index.d.ts
./node_modules/ts-api-utils/LICENSE.md
./node_modules/ts-api-utils/README.md
./node_modules/ts-api-utils/package.json
./node_modules/lightningcss-darwin-arm64/lightningcss.darwin-arm64.node
./node_modules/lightningcss-darwin-arm64/LICENSE
./node_modules/lightningcss-darwin-arm64/README.md
./node_modules/lightningcss-darwin-arm64/package.json
./node_modules/react-is/build-info.json
./node_modules/react-is/LICENSE
./node_modules/react-is/index.js
./node_modules/react-is/README.md
./node_modules/react-is/package.json
./node_modules/prettier/LICENSE
./node_modules/prettier/THIRD-PARTY-NOTICES.md
./node_modules/prettier/standalone.js
./node_modules/prettier/standalone.mjs
./node_modules/prettier/standalone.d.ts
./node_modules/prettier/README.md
./node_modules/prettier/package.json
./node_modules/prettier/doc.d.ts
./node_modules/prettier/doc.mjs
./node_modules/prettier/index.cjs
./node_modules/prettier/index.mjs
./node_modules/prettier/index.d.ts
./node_modules/prettier/doc.js
./node_modules/typescript-eslint/LICENSE
./node_modules/typescript-eslint/CHANGELOG.md
./node_modules/typescript-eslint/README.md
./node_modules/typescript-eslint/package.json
3. Bash
  args: {"command":"git ls-files | grep -v node_modules; echo ---; cat README.md; echo ---; cat package.json; echo ---; wc -l src/*","description":"Show tracked files, README, package.json"}
  result: Exit code 1
.claude/settings.local.json
.claude/skills/.slow-powers-eval-guard-manifest.json
.claude/skills/.slow-powers-eval-guard.json
.claude/skills/.slow-powers-eval-manifest.json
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
---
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
---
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
---
wc: src/app: read: Is a directory
wc: src/components: read: Is a directory
wc: src/data: read: Is a directory
wc: src/domain: read: Is a directory
wc: src/pages: read: Is a directory
wc: src/test: read: Is a directory
      15 src/main.tsx
      47 src/responsive.css
     456 src/styles.css
       1 src/vite-env.d.ts
     519 total
4. Bash
  args: {"command":"cat src/main.tsx","description":"Read main app source"}
  result: import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import { App } from './app/App'
import './styles.css'
import './responsive.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
5. Bash
  args: {"command":"for f in src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/domain/ingredients.ts src/app/App.tsx src/app/PlannerProvider.tsx src/app/plannerContext.ts; do echo \"=== $f\"; cat $f; done","description":"Read domain and app source files"}
  result: === src/domain/types.ts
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
=== src/domain/planner.ts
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
=== src/domain/storage.ts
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
=== src/domain/ingredients.ts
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
=== src/app/App.tsx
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
=== src/app/PlannerProvider.tsx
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
=== src/app/plannerContext.ts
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
6. Bash
  args: {"command":"for f in src/pages/PlanPage.tsx src/pages/ShoppingListPage.tsx src/pages/RecipeDetailPage.tsx src/pages/RecipesPage.tsx src/components/AppLayout.tsx; do echo \"=== $f\"; cat $f; done; echo \"=== data (head)\"; head -60 src/data/recipes.ts; wc -l src/data/recipes.ts; echo; cat .github/workflows/ci.yml | head -50","description":"Read page components and recipe data"}
  result: === src/pages/PlanPage.tsx
import { type FormEvent, useState } from 'react'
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
=== src/pages/ShoppingListPage.tsx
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
=== src/pages/RecipeDetailPage.tsx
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
=== src/pages/RecipesPage.tsx
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
    })
  }, [query, tag])

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Six dependable dinners</p>
          <h1>Recipe catalog</h1>
          <p>
            Choose a recipe, set the servings, and let Weeknight do the math.
          </p>
        </div>
      </div>

      <div className="filters" aria-label="Recipe filters">
        <label>
          <span>Search recipes</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try chickpea or quick"
          />
        </label>
        <label>
          <span>Filter by tag</span>
          <select value={tag} onChange={(event) => setTag(event.target.value)}>
            <option value="all">All tags</option>
            {recipeTags.map((recipeTag) => (
              <option key={recipeTag} value={recipeTag}>
                {recipeTag}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filteredRecipes.length > 0 ? (
        <div className="recipe-grid">
          {filteredRecipes.map((recipe) => (
            <article className="recipe-card" key={recipe.id}>
              <div className="tag-row">
                {recipe.tags.map((recipeTag) => (
                  <span className="tag" key={recipeTag}>
                    {recipeTag}
                  </span>
                ))}
              </div>
              <h2>
                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
              </h2>
              <p>{recipe.summary}</p>
              <dl className="recipe-meta">
                <div>
                  <dt>Time</dt>
                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
                </div>
                <div>
                  <dt>Serves</dt>
                  <dd>{recipe.servings}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No recipes found</h2>
          <p>Try a different search or tag.</p>
        </div>
      )}
    </section>
  )
}
=== src/components/AppLayout.tsx
import { NavLink, Outlet } from 'react-router-dom'

const navigation = [
  { to: '/recipes', label: 'Recipes' },
  { to: '/plan', label: 'Plan' },
  { to: '/shopping-list', label: 'Shopping list' },
]

export function AppLayout() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/recipes" aria-label="Weeknight home">
          <span className="brand-mark" aria-hidden="true">
            W
          </span>
          <span>
            <strong>Weeknight</strong>
            <small>Plan dinner. Shop once.</small>
          </span>
        </NavLink>
        <nav aria-label="Primary navigation">
          {navigation.map((item) => (
            <NavLink
              className={({ isActive }) =>
                isActive ? 'nav-link nav-link-active' : 'nav-link'
              }
              key={item.to}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
=== data (head)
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
     129 src/data/recipes.ts

name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v7

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Check types
        run: npm run typecheck

      - name: Build production bundle
        run: npm run build

      - name: Check lint and formatting
        run: npm run lint
7. Bash
  args: {"command":"cat src/domain/storage.test.ts; echo ===; cat src/domain/planner.test.ts | head -80; echo ===; cat src/app/App.test.tsx | head -120; echo ===; ls docs 2>/dev/null; cat .claude/settings.local.json | head -30; echo ===; cat src/test/setup.ts; grep -n \"plan-grid\\|day-card\" -A4 src/styles.css src/responsive.css | head -40","description":"Read tests, docs dir, and related styles"}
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
===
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
===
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
===
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/personal/eval-magic/target/release/eval-magic\" guard \"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/.claude/skills/.slow-powers-eval-guard.json\""
          }
        ]
      }
    ]
  }
}
===
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

const testEnvironment = globalThis as typeof globalThis & {
  jsdom?: { window: Window }
}

// Node exposes web-storage globals that Vitest preserves instead of replacing
// with jsdom's implementations. Bind tests to the active browser-like window.
if (testEnvironment.jsdom) {
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: testEnvironment.jsdom.window[key],
    })
  }
}

afterEach(cleanup)
src/responsive.css:9:  .plan-grid {
src/responsive.css-10-    grid-template-columns: 1fr 1fr;
src/responsive.css-11-  }
src/responsive.css-12-
src/responsive.css-13-  .day-form,
--
src/responsive.css:35:  .plan-grid {
src/responsive.css-36-    grid-template-columns: 1fr;
src/responsive.css-37-  }
src/responsive.css-38-
src/responsive.css-39-  .page-heading h1,
src/styles.css:218:.day-card,
src/styles.css-219-.shopping-list,
src/styles.css-220-.recipe-hero,
src/styles.css-221-.recipe-columns,
src/styles.css-222-.empty-state {
--
src/styles.css:237:.day-card h2,
src/styles.css-238-.recipe-columns h2,
src/styles.css-239-.empty-state h2 {
src/styles.css-240-  margin: 1rem 0 0.6rem;
src/styles.css-241-  font-family: Georgia, 'Times New Roman', serif;
--
src/styles.css:292:.plan-grid {
src/styles.css-293-  display: grid;
src/styles.css-294-  grid-template-columns: repeat(2, minmax(0, 1fr));
src/styles.css-295-  gap: 1rem;
src/styles.css-296-}
--
src/styles.css:298:.day-card {
src/styles.css-299-  padding: 1.25rem;
src/styles.css-300-}
src/styles.css-301-
src/styles.css:302:.day-card-heading,
src/styles.css-303-.scheduled-meal,
src/styles.css-304-.shopping-item label {
src/styles.css-305-  display: flex;
src/styles.css-306-  align-items: center;
--
src/styles.css:311:.day-card-heading h2 {
8. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-immutable-thompson-of-51ad5689-5c55-4949-9472-783a28f1557e.md","content":"# Plan: Plan lunch as well as dinner (ticket breakdown)\n\n## Context\n\nWeeknight today plans one **dinner** per weekday. The planner state is keyed only by weekday\n(`PlannedMeal = { day, recipeId, servings }`, one meal per day enforced in\n`src/domain/planner.ts` and `src/domain/storage.ts`), and the Plan page renders one dinner card per\nday (`src/pages/PlanPage.tsx`). The user wants people to plan lunch too. The shopping list already\naggregates every planned meal (`buildShoppingList` in `src/domain/ingredients.ts` takes a flat\n`meals` array), so lunches can flow into it with little extra logic.\n\nThe deliverable for this request is not code: write a set of tickets, one Markdown file per ticket\nunder `docs/tickets/` (the directory does not exist yet), and commit them. Nothing is implemented.\n\n## Recommended approach\n\nAdd a meal **slot** (`'lunch' | 'dinner'`) to each planned meal and key uniqueness on\n`(day, slot)` instead of `day`. Each weekday then holds up to two meals, each with its own recipe\nand servings. Dinner stays the default so existing saved data keeps its meaning.\n\nKey decisions (assumptions; flag if you disagree):\n\n- **Model:** `PlannedMeal` gains `slot: MealSlot`. Reducer actions `schedule-meal` and\n  `clear-meal` take a slot. Meals stay sorted by weekday, then slot (lunch before dinner).\n- **Storage:** bump the stored version from `1` to `2`. `loadPlannerState` migrates v1 payloads by\n  assigning `slot: 'dinner'` to every meal; unknown or malformed data still falls back to an empty\n  state. Uniqueness check becomes `(day, slot)`.\n- **Shopping list:** lunches and dinners are combined into one list (no code change to\n  `buildShoppingList` needed). Only the copy changes (\"planned meals\", not \"planned dinners\").\n- **Catalog:** reuse the six existing recipes. Adding lunch-specific recipes is out of scope and\n  listed as a follow-up ticket, not a dependency.\n- **UI:** one card per day per slot on the Plan page, or a lunch and dinner section inside each\n  day card. Keep the existing dinner accessible names (\"Recipe for Monday\", \"Save Monday\") so the\n  current dinner tests keep passing; lunch gets distinct labels such as \"Lunch recipe for Monday\".\n\n## Tickets to write (docs/tickets/)\n\nEach file: title, context, acceptance criteria, files touched, and \"depends on\". Numbered in\ndependency order.\n\n1. **`0001-meal-slot-domain.md`: add meal slots to the planner domain.**\n   Add `MealSlot` to `src/domain/types.ts` and `slot` to `PlannedMeal`. Update\n   `src/domain/planner.ts` (`schedule-meal` / `clear-meal` keyed by day + slot, sort by day then\n   slot) and its tests in `src/domain/planner.test.ts`. Depends on: none.\n\n2. **`0002-versioned-storage-migration.md`: store meal slots and migrate v1 data.**\n   Bump `src/domain/storage.ts` to version 2, validate `slot`, enforce `(day, slot)` uniqueness,\n   and migrate v1 payloads to dinner. Extend `src/domain/storage.test.ts` with a v1-to-v2 migration\n   case and a malformed-slot case. Depends on: 0001.\n\n3. **`0003-plan-page-lunch-dinner.md`: plan lunch and dinner on the Plan page.**\n   Update `src/pages/PlanPage.tsx`: `DayPlanner` takes a slot, renders lunch and dinner for each\n   day, and dispatches with the slot. Heading and intro copy become \"Meal plan\" / \"Pick a lunch and\n   a dinner per day\". Check `src/responsive.css` (`.plan-grid` is 2 columns on wide screens,\n   1 column on narrow) so the extra cards still lay out at phone width. Depends on: 0001.\n\n4. **`0004-shopping-list-all-meals.md`: include lunches in the shopping list.**\n   `src/pages/ShoppingListPage.tsx`: update the \"Generated from N planned dinners\" copy and the empty\n   state (\"Plan at least one meal\"). Update the existing assertion in `src/app/App.test.tsx` and add\n   a test that a lunch contributes ingredients, scaled by its own servings. Depends on: 0001, 0003.\n\n5. **`0005-lunch-integration-tests.md`: end-to-end coverage for lunch planning.**\n   Add App-level tests in `src/app/App.test.tsx`: schedule a lunch and a dinner on the same day,\n   clear only the lunch, and reload state from storage. Depends on: 0002, 0003, 0004.\n\n6. **`0006-lunch-docs.md`: update user-facing docs.**\n   `README.md` \"Core workflow\" bullets (dinner wording, schedule per meal slot) and the app's\n   `AppLayout` tagline if needed. Depends on: 0003, 0004.\n\n7. **`0007-lunch-recipes.md` (follow-up, not required for launch).**\n   Add lunch-suitable recipes and a `lunch` or `dinner` suitability tag so the picker can filter.\n   Depends on: 0003. Mark as optional.\n\n## Verification (for the tickets themselves)\n\n- Each ticket lists the exact checks to run: `npm test`, `npm run typecheck`, `npm run build`,\n  `npm run lint` (the same four CI runs; see `.github/workflows/ci.yml`).\n- Manual check: `npm run dev`, schedule a lunch and a dinner on one day, reload, confirm both\n  persist and the shopping list totals both; confirm a v1 payload in localStorage migrates to dinner.\n- Confirm `docs/tickets/` contains exactly the files above, each with dependency lines that match\n  the order.\n\n## Git\n\n- Current branch is `main`, which is the default branch. Create a branch (for example\n  `docs/lunch-planning-tickets`) before committing, then commit the ticket files only. The commit\n  message ends with the Co-Authored-By attribution line from the session reminder.\n- Do not touch `src/`, `package.json`, or the eval fixture pin in `README.md`.\n\n## Open questions for the user\n\n- Should lunch servings be independent of dinner servings (proposed: yes, each meal has its own)?\n- Is a v2 storage bump acceptable, or must v1 saved plans be readable without any migration step\n  (proposed: migrate, do not break)?\n- Is ticket 0007 (lunch-specific recipes) in scope for this round, or deferred?\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-immutable-thompson-of-51ad5689-5c55-4949-9472-783a28f1557e.md (file state is current in your context — no need to Read it back)
9. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
12. Bash
  args: {"command":"mkdir -p docs/tickets && git checkout -b docs/lunch-planning-tickets && git branch --show-current","description":"Create ticket directory and feature branch"}
  result: Switched to a new branch 'docs/lunch-planning-tickets'
docs/lunch-planning-tickets
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0001-meal-slot-domain.md","content":"# 0001: Add meal slots to the planner domain\n\n**Depends on:** none\n\n## Context\n\nPlanned meals are keyed only by weekday, so the planner can hold one dinner per day. Lunch\nplanning needs each day to hold a lunch and a dinner. This ticket adds the slot concept to the\npure domain layer; UI and storage follow in later tickets.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'` and `PlannedMeal` has a `slot: MealSlot` field.\n- `schedule-meal` replaces only a meal with the same `(day, slot)`; a lunch and a dinner on the same day coexist.\n- `clear-meal` takes `day` and `slot` and removes only that meal.\n- Meals stay sorted by weekday, then lunch before dinner.\n- `src/domain/planner.test.ts` covers: scheduling a lunch and a dinner on one day, replacing one slot without touching the other, and clearing one slot only.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Checks\n\n`npm test`, `npm run typecheck`, `npm run lint`. Expect typecheck failures in the UI and storage files until tickets 0002 and 0003 land; this ticket may land with those call sites updated minimally, or be merged together with them.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0001-meal-slot-domain.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0002-versioned-storage-migration.md","content":"# 0002: Store meal slots and migrate v1 data\n\n**Depends on:** 0001\n\n## Context\n\nSaved plans use storage version 1 with meals keyed by weekday only. Users with existing data must\nkeep their dinners after the slot change. The stored version moves to 2, and v1 payloads are\nmigrated in place on load.\n\n## Acceptance criteria\n\n- `PLANNER_STORAGE_KEY` stays `weeknight:planner:v1`'s successor decision is explicit: keep the key and bump the stored `version` to `2`.\n- `savePlannerState` writes `{ version: 2, state }`.\n- `loadPlannerState` accepts version 2 with validated `slot` values, and accepts version 1 by assigning `slot: 'dinner'` to every meal.\n- Stored data with an unknown slot, or two meals sharing a `(day, slot)`, falls back to an empty state.\n- Malformed data still returns an empty valid state (existing behaviour).\n- `src/domain/storage.test.ts` covers: v2 round-trip, v1 migration to dinner, unknown slot rejected, duplicate `(day, slot)` rejected.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Checks\n\n`npm test`, `npm run typecheck`, `npm run lint`.\n\n## Notes\n\nThe v1 round-trip test in `storage.test.ts` currently asserts `version: 1` on save; it must change to version 2.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0002-versioned-storage-migration.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0003-plan-page-lunch-dinner.md","content":"# 0003: Plan lunch and dinner on the Plan page\n\n**Depends on:** 0001\n\n## Context\n\nThe Plan page renders one dinner card per weekday. It needs a lunch and a dinner control for each\nday, each dispatching with its slot.\n\n## Acceptance criteria\n\n- `DayPlanner` takes a `slot` prop and renders the matching meal for that day and slot.\n- Each day shows a lunch and a dinner. Dinner keeps the current accessible names: \"Recipe for Monday\", \"Servings for Monday\", \"Save Monday\", \"Clear Monday\".\n- Lunch uses distinct names: \"Lunch recipe for Monday\", \"Lunch servings for Monday\", \"Save lunch Monday\", \"Clear lunch Monday\".\n- Heading becomes \"Meal plan\"; intro copy becomes \"Pick a lunch and a dinner for each day and adjust the servings for your table.\"\n- Eyebrow \"Dinner\" on each card is replaced by the slot name (\"Lunch\" / \"Dinner\").\n- Layout holds at phone width (16px gutter, no horizontal scroll). `src/responsive.css` `.plan-grid` still collapses to one column on narrow screens.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/responsive.css` (only if the extra cards need spacing adjustments)\n\n## Checks\n\n`npm test`, `npm run typecheck`, `npm run lint`. Manual: `npm run dev`, check the Plan page at a phone-width viewport.\n\n## Notes\n\nExisting `App.test.tsx` case \"schedules a recipe and serving count for a day\" keeps passing because dinner names are unchanged.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0003-plan-page-lunch-dinner.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0004-shopping-list-all-meals.md","content":"# 0004: Include lunches in the shopping list\n\n**Depends on:** 0001, 0003\n\n## Context\n\n`buildShoppingList` already aggregates every entry in `state.meals`, so lunches are included\nwithout changes to the domain function. The page copy still says \"dinners\" and the empty state\nasks for dinners.\n\n## Acceptance criteria\n\n- Shopping list is built from all planned meals, lunch and dinner alike, scaled by each meal's own servings.\n- Subtitle reads \"Generated from N planned meals\" (singular \"meal\" when N is 1).\n- Empty state reads \"Plan at least one meal to generate the ingredients you need.\" with a \"Plan meals\" button linking to `/plan`.\n- The \"Edit dinner plan\" link becomes \"Edit meal plan\".\n- `src/app/App.test.tsx`: update the \"Generated from 2 planned dinners\" assertion to the new wording, and add a test where a planned lunch contributes ingredients scaled by its own servings.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx`\n\n## Checks\n\n`npm test`, `npm run typecheck`, `npm run lint`.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0004-shopping-list-all-meals.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0005-lunch-integration-tests.md","content":"# 0005: End-to-end coverage for lunch planning\n\n**Depends on:** 0002, 0003, 0004\n\n## Context\n\nUnit tests cover the reducer and storage. App-level tests should prove the whole flow works from\nthe UI through to persisted state.\n\n## Acceptance criteria\n\nAdd to `src/app/App.test.tsx`:\n\n- Schedule a lunch and a dinner on the same day through the UI; both appear on the Plan page.\n- Clear only the lunch; the dinner remains.\n- Reload (re-render `App` with the same `localStorage`) and confirm both persisted meals are still shown.\n- Seeding storage with a v1 payload (dinner-only) shows the dinner on the Plan page.\n\n## Files\n\n- `src/app/App.test.tsx`\n\n## Checks\n\n`npm test`, `npm run typecheck`, `npm run lint`.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0005-lunch-integration-tests.md (file state is current in your context — no need to Read it back)
18. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0006-lunch-docs.md","content":"# 0006: Update user-facing docs for lunch planning\n\n**Depends on:** 0003, 0004\n\n## Context\n\nThe README describes the app as dinner-only. Once lunch is live the core workflow bullets and any\nin-app tagline wording need to match.\n\n## Acceptance criteria\n\n- `README.md` \"Core workflow\": the planning bullet says \"Schedule one lunch and one dinner per weekday, and adjust the serving count for each.\" The shopping-list bullet says it covers all planned meals.\n- The \"Plan dinner. Shop once.\" tagline in `src/components/AppLayout.tsx` is changed to \"Plan meals. Shop once.\" only if the team agrees; otherwise leave it unchanged and note that in the PR.\n- Do not change the eval fixture commit pin in the README's \"Using this repository as an eval fixture\" section.\n\n## Files\n\n- `README.md`\n- `src/components/AppLayout.tsx` (optional, see above)\n\n## Checks\n\n`npm run lint` (includes Prettier formatting check). `npm test` should be unaffected.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0006-lunch-docs.md (file state is current in your context — no need to Read it back)
19. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0007-lunch-recipes.md","content":"# 0007: Lunch-suitable recipes (follow-up, optional)\n\n**Depends on:** 0003\n**Status:** Optional. Not required for the lunch launch.\n\n## Context\n\nThe catalog has six dinner-oriented recipes. Lunch planning works with them, but a lunch-focused\nset and a way to filter by meal suitability would make the lunch picker more useful.\n\n## Acceptance criteria\n\n- Add a small set of lunch-suitable recipes to `src/data/recipes.ts` (for example, a grain bowl or a soup).\n- Add a suitability marker, for example a `mealSlots: MealSlot[]` field on `Recipe`, defaulting to both slots for existing recipes.\n- The lunch picker lists only recipes whose `mealSlots` include `lunch`; the dinner picker lists only those that include `dinner`.\n- `src/domain/types.ts`, `src/pages/PlanPage.tsx`, and `src/data/recipes.ts` updated accordingly, with tests for the filtered picker options.\n\n## Files\n\n- `src/data/recipes.ts`\n- `src/domain/types.ts`\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Checks\n\n`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0007-lunch-recipes.md (file state is current in your context — no need to Read it back)
21. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0002-versioned-storage-migration.md","old_string":"- `PLANNER_STORAGE_KEY` stays `weeknight:planner:v1`'s successor decision is explicit: keep the key and bump the stored `version` to `2`.","new_string":"- `PLANNER_STORAGE_KEY` is unchanged; only the stored `version` field moves from `1` to `2`."}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-4/docs/tickets/0002-versioned-storage-migration.md has been updated successfully. (file state is current in your context — no need to Read it back)
22. Bash
  args: {"command":"git add docs/tickets && git commit -q -m \"docs: add tickets for lunch planning\n\nBreak the lunch-and-dinner planning work into seven dependency-ordered\ntickets under docs/tickets/.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline | head -2 && git status --short && ls docs/tickets","description":"Commit ticket files and verify state"}
  result: 933a5b8 docs: add tickets for lunch planning
2864d30 eval-magic task baseline
0001-meal-slot-domain.md
0002-versioned-storage-migration.md
0003-plan-page-lunch-dinner.md
0004-shopping-list-all-meals.md
0005-lunch-integration-tests.md
0006-lunch-docs.md
0007-lunch-recipes.md
````
