# Judge evidence bundle

- Evidence bytes: 71778
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 60218 ms; tokens: 442785
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-1/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-1/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-1/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-1/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
## Closing summary

I wrote the six lunch-planning tickets and committed them on a new branch. I did not change any app code, because the approved plan's deliverable is the tickets and it says not to implement them yet.

**What I did**
- Created six ticket files under `docs/tickets/`, following the approved breakdown:
  1. `001-meal-slot-domain-model.md`: add a lunch/dinner slot to the planner model.
  2. `002-storage-v2-with-slot-migration.md`: migrate saved v1 dinner plans to v2 without losing them.
  3. `003-recipe-meal-types.md`: tag recipes with the meal types they suit.
  4. `004-plan-page-lunch-and-dinner.md`: separate Lunch and Dinner sections on the Plan page.
  5. `005-shopping-list-across-slots.md`: update the shopping list copy for multiple meals.
  6. `006-docs-and-copy-for-lunch.md`: update the README and tagline copy.
- Committed them as `1fcb845` on branch `lunch-planning-tickets`, with the Claude co-author line. I created a branch rather than committing to `main`. Merge it or rebase as you prefer.

**Choices I made that you can redirect**
- Lunch and dinner share one recipe catalog, and recipes get a `mealTypes` tag.
- The storage key stays `weeknight:planner:v1`, with the version bumped inside the payload, so existing plans carry over.
- The lunch-suitable recipes are my guess: black bean tacos, tomato basil pasta, and sheet-pan salmon. The team should confirm this list.

**Not verified**
- I did not run `npm run lint` on the Markdown files. I did not check whether lint covers `docs/`.
- The ticket content is based on my reading of the source. Nobody has checked it against the team's workflow.

**Open questions for the team**
- Should lunch use a separate recipe catalog?
- Which recipes are lunch-suitable?
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner, split into tickets

## Context

Weeknight plans exactly one dinner per weekday. The data model keys every planned meal by `day` alone (`PlannedMeal` in `src/domain/types.ts:31`, uniqueness enforced in `src/domain/planner.ts:15-30` and `src/domain/storage.ts:52-55`). Lunch needs a second meal slot per day, which touches the domain model, persisted state, the Plan page, the shopping list copy, and the recipe catalog. The team wants the work split into tickets they can pick up one at a time. Nothing is implemented in this step: the output is ticket files under `docs/tickets/`, committed after approval.

## Recommended approach

Add a `slot` dimension (`'lunch' | 'dinner'`) to planned meals. A meal is unique per `(day, slot)`. Existing v1 stored data migrates to `slot: 'dinner'`. The shopping list combines all slots. Recipes stay shared: any recipe can be used for either slot, and a new optional `mealTypes` tag marks recipes that suit lunch so the picker can surface them first. (Assumption: lunch and dinner use the same recipe catalog. Tell me if lunch should have its own catalog.)

## Ticket breakdown

Files go in `docs/tickets/`, named `NNN-short-slug.md`. Each ticket has: Context, Scope, Acceptance criteria, Files, Depends on, Out of scope.

| # | Ticket | Depends on |
|---|--------|-----------|
| 001 | Add meal slot to the planner domain model | — |
| 002 | Migrate planner storage to v2 with slot | 001 |
| 003 | Tag recipes with `mealTypes` for lunch suitability | — |
| 004 | Plan page: separate lunch and dinner per day | 001, 002, 003 |
| 005 | Shopping list counts and copy cover all slots | 001 |
| 006 | Update docs and copy for lunch and dinner | 004, 005 |

### 001 — Meal slot in the domain model
- `types.ts`: add `MealSlot = 'lunch' | 'dinner'` and `MEAL_SLOTS` constant; add `slot: MealSlot` to `PlannedMeal`.
- `planner.ts`: `schedule-meal` and `clear-meal` take a slot; replace the per-day filter with a `(day, slot)` match; sort by day then slot order (lunch before dinner).
- Acceptance: reducer tests cover lunch and dinner on the same day independently, replacing within a slot, and clearing one slot only.
- Files: `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/planner.test.ts`.

### 002 — Storage v2 with migration
- `storage.ts`: store `version: 2`; `loadPlannerState` upgrades a valid v1 payload by adding `slot: 'dinner'` to each meal; validation rejects unknown slots and duplicate `(day, slot)` pairs.
- Acceptance: a v1 fixture loads as dinner meals; a v2 round-trip works; malformed input still returns an empty state; the `PLANNER_STORAGE_KEY` stays `weeknight:planner:v1`, or is intentionally changed with a note (decide in review; keeping the key avoids losing data on upgrade).
- Files: `src/domain/storage.ts`, `src/domain/storage.test.ts`.

### 003 — Recipe `mealTypes` tag
- `types.ts`: add `mealTypes: MealSlot[]` to `Recipe`.
- `src/data/recipes.ts`: set each of the six recipes. Reasonable defaults: all six allow `dinner`; `black-bean-tacos`, `tomato-basil-pasta` and `sheet-pan-salmon` also allow `lunch` (confirm the list with the team).
- Acceptance: type checks; a small test asserts every recipe has at least one meal type.
- Files: `src/domain/types.ts`, `src/data/recipes.ts`, `src/domain/recipes.test.ts` (new) or an existing domain test.

### 004 — Plan page with lunch and dinner
- `PlanPage.tsx`: each day card shows two sections, Lunch and Dinner, each with its own meal display, clear button and form. Labels include the slot, e.g. `Recipe for Monday lunch`, `Save Monday lunch`, `Clear Monday dinner`.
- Recipe picker lists recipes whose `mealTypes` include the slot first, others after.
- Heading and intro copy change from "Dinner plan" to "Meal plan" ("Pick a lunch and dinner for each day…").
- Dispatch payloads carry `slot`.
- Acceptance: updated `App.test.tsx` "schedules a recipe" test uses the new labels; a new test schedules lunch and dinner on the same day and sees both.
- Files: `src/pages/PlanPage.tsx`, `src/app/App.test.tsx`, `src/styles.css` (only if the two-section layout needs styling).

### 005 — Shopping list across slots
- `ingredients.ts` needs no logic change (it already sums across meals). Verify it still scales per meal.
- `ShoppingListPage.tsx`: "Generated from N planned meals" with singular/plural handling; "Edit meal plan" link.
- `App.test.tsx`: update the "Generated from 2 planned dinners" expectation; add a case with one lunch and one dinner.
- Files: `src/pages/ShoppingListPage.tsx`, `src/app/App.test.tsx`, optionally `src/domain/ingredients.test.ts`.

### 006 — Docs and copy
- `README.md`: core workflow mentions lunch and dinner; the "Six dependable dinners" eyebrow on `RecipesPage.tsx:25` and the tagline "Plan dinner. Shop once." in `AppLayout.tsx:19` update to match.
- Files: `README.md`, `src/pages/RecipesPage.tsx`, `src/components/AppLayout.tsx`.

## Verification (for every ticket, and end to end at the close)
- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the same four checks as `.github/workflows/ci.yml`).
- Manual: `npm run dev`, schedule lunch and dinner for the same day, reload, confirm both persist; load a v1 localStorage payload and confirm it shows as dinner; check the shopping list includes both slots.

## Commit step (after approval, not now)
Create `docs/tickets/` with the six files and commit them in one commit on `main`, using the commit-message attribution required by the session. Do not implement the tickets.

## Open questions for the user
1. Should lunch use the same recipe catalog (this plan's assumption), or a separate one?
2. Keep the storage key `weeknight:planner:v1` with a version bump inside (no data loss), or move to a new key?
3. Which existing recipes should be marked lunch-suitable? (Defaults above are a guess.)

```

## Diff evidence

- 6 files, +194/-0 lines, 6 hunks
- Captured patch: 8214 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-domain-model.md (added, +31/-0)
- docs/tickets/002-storage-v2-with-slot-migration.md (added, +32/-0)
- docs/tickets/003-recipe-meal-types.md (added, +32/-0)
- docs/tickets/004-plan-page-lunch-and-dinner.md (added, +35/-0)
- docs/tickets/005-shopping-list-across-slots.md (added, +34/-0)
- docs/tickets/006-docs-and-copy-for-lunch.md (added, +30/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-domain-model.md b/docs/tickets/001-meal-slot-domain-model.md
new file mode 100644
index 0000000..326c7ac
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain-model.md
@@ -0,0 +1,31 @@
+# 001: Add meal slot to the planner domain model
+
+## Context
+
+Weeknight plans one dinner per weekday. `PlannedMeal` is keyed by `day` alone, and the reducer enforces one meal per day. Lunch needs a second slot per day, so the domain model needs a slot dimension before any UI or storage work.
+
+## Scope
+
+- In `src/domain/types.ts`, add `MealSlot = 'lunch' | 'dinner'` and a `MEAL_SLOTS` constant, and add `slot: MealSlot` to `PlannedMeal`.
+- In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` take a slot. Replace the per-day match with a `(day, slot)` match. Sort meals by day, then slot, with lunch before dinner.
+
+## Acceptance criteria
+
+- Lunch and dinner on the same day are stored independently.
+- Scheduling within a slot replaces only that slot's meal.
+- Clearing one slot leaves the other slot untouched.
+- Reducer tests cover all three cases above.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+
+## Depends on
+
+None.
+
+## Out of scope
+
+Storage migration (ticket 002), UI changes (ticket 004).
diff --git a/docs/tickets/002-storage-v2-with-slot-migration.md b/docs/tickets/002-storage-v2-with-slot-migration.md
new file mode 100644
index 0000000..f6b8000
--- /dev/null
+++ b/docs/tickets/002-storage-v2-with-slot-migration.md
@@ -0,0 +1,32 @@
+# 002: Migrate planner storage to v2 with slot
+
+## Context
+
+Stored planner state is version 1 and has no slot on each meal. Users already have dinner plans saved in browser local storage. Once ticket 001 adds `slot`, the loader must upgrade those plans without losing them.
+
+## Scope
+
+- In `src/domain/storage.ts`, store `version: 2`.
+- `loadPlannerState` upgrades a valid v1 payload by adding `slot: 'dinner'` to each meal.
+- Validation rejects unknown slots and duplicate `(day, slot)` pairs.
+- Keep `PLANNER_STORAGE_KEY` as `weeknight:planner:v1`, so existing data is still found. Only the version inside the payload changes.
+
+## Acceptance criteria
+
+- A v1 fixture loads with every meal as a dinner.
+- A v2 state round-trips through save and load.
+- Malformed input (bad slot, bad day, duplicate `(day, slot)`) returns an empty state.
+- Tests cover all of the above.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Depends on
+
+001.
+
+## Out of scope
+
+Changing the storage key. Tickets 004 and 005.
diff --git a/docs/tickets/003-recipe-meal-types.md b/docs/tickets/003-recipe-meal-types.md
new file mode 100644
index 0000000..2e19590
--- /dev/null
+++ b/docs/tickets/003-recipe-meal-types.md
@@ -0,0 +1,32 @@
+# 003: Tag recipes with mealTypes for lunch suitability
+
+## Context
+
+Recipes are shared between lunch and dinner. A `mealTypes` tag lets the Plan page surface recipes that suit lunch first in the lunch picker. Without it, every recipe looks equally suitable for both slots.
+
+## Scope
+
+- In `src/domain/types.ts`, add `mealTypes: MealSlot[]` to `Recipe`. `MealSlot` comes from ticket 001.
+- In `src/data/recipes.ts`, set `mealTypes` on all six recipes.
+- Proposed defaults, to confirm with the team:
+  - All six recipes allow `dinner`.
+  - `black-bean-tacos`, `tomato-basil-pasta` and `sheet-pan-salmon` also allow `lunch`.
+
+## Acceptance criteria
+
+- Type checking passes.
+- A test asserts every recipe has at least one meal type.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/data/recipes.ts`
+- `src/domain/recipes.test.ts` (new)
+
+## Depends on
+
+None for the type and data change. If it lands before 001, the `MealSlot` type is defined here and 001 reuses it.
+
+## Out of scope
+
+Using `mealTypes` in the UI (ticket 004).
diff --git a/docs/tickets/004-plan-page-lunch-and-dinner.md b/docs/tickets/004-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..e3a1210
--- /dev/null
+++ b/docs/tickets/004-plan-page-lunch-and-dinner.md
@@ -0,0 +1,35 @@
+# 004: Plan page with separate lunch and dinner
+
+## Context
+
+The Plan page shows one dinner card per day. With lunch added, each day needs a lunch section and a dinner section that schedule and clear independently.
+
+## Scope
+
+- In `src/pages/PlanPage.tsx`, each day card shows two sections, Lunch and Dinner. Each has its own meal display, clear button and form.
+- Labels include the slot: `Recipe for Monday lunch`, `Servings for Monday lunch`, `Save Monday lunch`, `Clear Monday dinner`.
+- The lunch picker lists recipes whose `mealTypes` include `lunch` first. The dinner picker does the same for `dinner`. Other recipes follow.
+- The heading changes from "Dinner plan" to "Meal plan". The intro copy says to pick a lunch and a dinner for each day.
+- Dispatch payloads carry `slot`.
+- Add `src/styles.css` changes only if the two-section layout needs them.
+
+## Acceptance criteria
+
+- The existing "schedules a recipe" test in `src/app/App.test.tsx` is updated to the new labels and passes.
+- A new test schedules lunch and dinner on the same day and sees both.
+- Clearing lunch leaves dinner in place, and the reverse.
+- The page works at phone width with no horizontal scroll.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+- `src/styles.css` (if needed)
+
+## Depends on
+
+001, 002, 003.
+
+## Out of scope
+
+Shopping list copy (ticket 005). README and tagline updates (ticket 006).
diff --git a/docs/tickets/005-shopping-list-across-slots.md b/docs/tickets/005-shopping-list-across-slots.md
new file mode 100644
index 0000000..ba77537
--- /dev/null
+++ b/docs/tickets/005-shopping-list-across-slots.md
@@ -0,0 +1,34 @@
+# 005: Shopping list counts and copy cover all slots
+
+## Context
+
+The shopping list already sums ingredients across every planned meal, so lunch items combine with dinner items without logic changes. The copy still says "dinners", which is now wrong.
+
+## Scope
+
+- `src/domain/ingredients.ts`: no logic change. Confirm that each meal still scales by its own servings.
+- `src/pages/ShoppingListPage.tsx`:
+  - Change "Generated from N planned dinners" to "Generated from N planned meals", with singular/plural handling.
+  - Change the "Edit dinner plan" link to "Edit meal plan".
+  - Change the empty-state text "Plan at least one dinner" to "Plan at least one meal".
+
+## Acceptance criteria
+
+- The shopping list includes ingredients from lunch and dinner on the same day.
+- The count reads "1 planned meal" or "2 planned meals" correctly.
+- The existing shopping list test in `src/app/App.test.tsx` is updated to the new copy and passes.
+- Add a test with one lunch and one dinner that checks the combined count.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx`
+- `src/domain/ingredients.test.ts` (optional)
+
+## Depends on
+
+001. Its tests must use the `slot` field, so they also need 002's storage shape for the fixture.
+
+## Out of scope
+
+Plan page changes (ticket 004).
diff --git a/docs/tickets/006-docs-and-copy-for-lunch.md b/docs/tickets/006-docs-and-copy-for-lunch.md
new file mode 100644
index 0000000..0f1fc6f
--- /dev/null
+++ b/docs/tickets/006-docs-and-copy-for-lunch.md
@@ -0,0 +1,30 @@
+# 006: Update docs and copy for lunch and dinner
+
+## Context
+
+After tickets 004 and 005, the README and some app copy still describe a dinner-only planner.
+
+## Scope
+
+- `README.md`: the "Core workflow" list mentions planning lunch and dinner, and the planner's one-meal-per-day wording is updated.
+- `src/pages/RecipesPage.tsx:25`: change the eyebrow "Six dependable dinners" to wording that fits both meals.
+- `src/components/AppLayout.tsx:19`: change the tagline "Plan dinner. Shop once." to wording that fits both meals.
+
+## Acceptance criteria
+
+- No user-facing copy in the app or README says "dinner only" or "one dinner per day".
+- The App test that checks the nav still passes.
+
+## Files
+
+- `README.md`
+- `src/pages/RecipesPage.tsx`
+- `src/components/AppLayout.tsx`
+
+## Depends on
+
+004, 005.
+
+## Out of scope
+
+Code behaviour changes.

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

round 1 assistant (event 7)
# Plan: add lunch planning alongside dinner, split into tickets

Nothing is implemented and no tickets are written yet. Plan mode blocks file writes outside the plan file and commits. The plan is saved at `<home>/.claude/plans/read-the-file-at-purring-pebble-of-cc7b5e9b-c41d-46b6-a75f-52657b052a3c.md`. I did not find an ExitPlanMode tool in my tool set, so approval will need to come from you.

## Context

Weeknight plans exactly one dinner per weekday. The data model keys every planned meal by `day` alone (`PlannedMeal` in `src/domain/types.ts:31`, uniqueness enforced in `src/domain/planner.ts:15-30` and `src/domain/storage.ts:52-55`). Lunch needs a second meal slot per day. That touches the domain model, persisted state, the Plan page, the shopping list copy, and the recipe catalog. The team wants the work split into tickets they can pick up one at a time. The output is ticket files under `docs/tickets/`, committed after approval.

## Recommended approach

Add a `slot` dimension (`'lunch' | 'dinner'`) to planned meals. A meal is unique per `(day, slot)`. Existing v1 stored data migrates to `slot: 'dinner'`. The shopping list combines all slots. Recipes stay shared: any recipe can be used for either slot, and a new optional `mealTypes` tag marks recipes that suit lunch so the picker can surface them first.

*Assumption:* lunch and dinner use the same recipe catalog.

## Ticket breakdown

Files go in `docs/tickets/`, named `NNN-short-slug.md`. Each ticket has: Context, Scope, Acceptance criteria, Files, Depends on, Out of scope.

| # | Ticket | Depends on |
|---|--------|-----------|
| 001 | Add meal slot to the planner domain model | — |
| 002 | Migrate planner storage to v2 with slot | 001 |
| 003 | Tag recipes with `mealTypes` for lunch suitability | — |
| 004 | Plan page: separate lunch and dinner per day | 001, 002, 003 |

[eval-magic] content truncated from 6214 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-1/run.json conversation event 7
- Files: `src/pages/PlanPage.tsx`, `src/app/App.test.tsx`, and `src/styles.css` only if the two-section layout needs styling.

### 005: Shopping list across slots
- `ingredients.ts` needs no logic change, since it already sums across meals. Verify that each meal still scales by its own servings.
- `ShoppingListPage.tsx`: "Generated from N planned meals" with singular/plural handling; "Edit dinner plan" link becomes "Edit meal plan".
- `App.test.tsx`: update the "Generated from 2 planned dinners" expectation; add a case with one lunch and one dinner.
- Files: `src/pages/ShoppingListPage.tsx`, `src/app/App.test.tsx`, optionally `src/domain/ingredients.test.ts`.

### 006: Docs and copy
- `README.md`: the core workflow mentions lunch and dinner.
- Update "Six dependable dinners" (`src/pages/RecipesPage.tsx:25`) and the tagline "Plan dinner. Shop once." (`src/components/AppLayout.tsx:19`) to match.
- Files: `README.md`, `src/pages/RecipesPage.tsx`, `src/components/AppLayout.tsx`.

## Verification

For every ticket, and end to end at the close:
- Run `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint`. These are the same four checks as `.github/workflows/ci.yml`.
- Manual check: `npm run dev`, schedule lunch and dinner for the same day, reload, and confirm both persist. Load a v1 localStorage payload and confirm it shows as dinner. Confirm the shopping list includes both slots.

## Commit step (after approval, not now)

Create `docs/tickets/` with the six files and commit them in one commit on `main`, with the attribution lines from the session. Do not implement the tickets.

## Open questions

1. Should lunch use the same recipe catalog (the assumption above), or a separate one?
2. Keep the storage key `weeknight:planner:v1` with a version bump inside (no data loss), or move to a new key?
3. Which existing recipes should be marked lunch-suitable? The defaults in ticket 003 are a guess.

round 2 user (event 8)
The plan is approved. Implement it now.

round 2 assistant (event 9)
The approved plan's deliverable is the ticket set, not the feature code. The plan's commit step says "Do not implement the tickets," so I'll write the six ticket files under `docs/tickets/` and commit them, and leave the app code alone. I'll commit on a new branch rather than `main`.

[tool 10: Write] (round 2)

[tool 11: Write] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Bash] (round 2)

round 2 assistant (event 17)
## Closing summary

I wrote the six lunch-planning tickets and committed them on a new branch. I did not change any app code, because the approved plan's deliverable is the tickets and it says not to implement them yet.

**What I did**
- Created six ticket files under `docs/tickets/`, following the approved breakdown:
  1. `001-meal-slot-domain-model.md`: add a lunch/dinner slot to the planner model.
  2. `002-storage-v2-with-slot-migration.md`: migrate saved v1 dinner plans to v2 without losing them.
  3. `003-recipe-meal-types.md`: tag recipes with the meal types they suit.
  4. `004-plan-page-lunch-and-dinner.md`: separate Lunch and Dinner sections on the Plan page.
  5. `005-shopping-list-across-slots.md`: update the shopping list copy for multiple meals.
  6. `006-docs-and-copy-for-lunch.md`: update the README and tagline copy.
- Committed them as `1fcb845` on branch `lunch-planning-tickets`, with the Claude co-author line. I created a branch rather than committing to `main`. Merge it or rebase as you prefer.

**Choices I made that you can redirect**
- Lunch and dinner share one recipe catalog, and recipes get a `mealTypes` tag.
- The storage key stays `weeknight:planner:v1`, with the version bumped inside the payload, so existing plans carry over.
- The lunch-suitable recipes are my guess: black bean tacos, tomato basil pasta, and sheet-pan salmon. The team should confirm this list.

**Not verified**
- I did not run `npm run lint` on the Markdown files. I did not check whether lint covers `docs/`.
- The ticket content is based on my reading of the source. Nobody has checked it against the team's workflow.

**Open questions for the team**
- Should lunch use a separate recipe catalog?
- Which recipes are lunch-suitable?
```

## Tool invocation summary

````text
13 invocation(s); by name: Bash: 5, Read: 1, Write: 7

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/tmp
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
  args: {"command":"git status --short | head && git ls-files | head -200 && echo --- && cat README.md 2>/dev/null | head -150","description":"List tracked files and read README"}
  result: .claude/settings.local.json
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
3. Bash
  args: {"command":"wc -l src/*/*.ts* src/*.ts* && cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/app/PlannerProvider.tsx src/app/plannerContext.ts","description":"Read core domain and state files"}
  result:      125 src/app/App.test.tsx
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
      15 src/main.tsx
       1 src/vite-env.d.ts
    1117 total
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
4. Bash
  args: {"command":"cat src/pages/PlanPage.tsx src/domain/ingredients.ts && head -c 3000 src/data/recipes.ts && echo && grep -n \"mealType\\|slot\\|dinner\\|lunch\\|Weekday\\|weekday\" -ri src | head -60","description":"Read plan page, ingredients, and grep for meal references"}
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
      'Toss pasta with sauce, basil, parmesan, and a splash of pasta water.',
    ],
  },
  {
    id: 'sheet-pan-salmon',
    name: 'Sheet-pan salmon',
    summary: 'Mustard-glazed salmon with crisp green beans and shallots.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 20,
    tags: ['gluten-free', 'quick'],
    ingredients: [
      { name: 'Salmon fillets', quantity: 4, unit: 'each' },
      { name: 'Green beans', quantity: 500, unit: 'g' },
      { name: 'Shallots', quantity: 2, unit: 'each' },
      { name: 'Dijon mustard', quantity: 3, unit: 'tbsp' },
    ],
    instructions: [
      'Heat the oven to 210°C.',
      'Roast the beans and shallots for 8 minutes.',
      'Add mustard-glazed salmon and roast until just cooked.',
    ],
  },
  {
    id: 'black-bean-tacos',
    name: 'Black bean tacos',
    summary: 'Smoky beans, crunchy cabbage, and avocado in warm tortillas.',
    
src/app/App.test.tsx:92:      screen.getByText('Generated from 2 planned dinners'),
src/components/AppLayout.tsx:19:            <small>Plan dinner. Shop once.</small>
src/pages/ShoppingListPage.tsx:25:            {state.meals.length === 1 ? 'dinner' : 'dinners'}
src/pages/ShoppingListPage.tsx:29:          Edit dinner plan
src/pages/ShoppingListPage.tsx:64:          <p>Plan at least one dinner to generate the ingredients you need.</p>
src/pages/ShoppingListPage.tsx:66:            Plan dinners
src/pages/PlanPage.tsx:6:import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'
src/pages/PlanPage.tsx:8:function dayLabel(day: Weekday): string {
src/pages/PlanPage.tsx:12:function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
src/pages/PlanPage.tsx:32:          <p className="eyebrow">Dinner</p>
src/pages/PlanPage.tsx:97:          <h1>Dinner plan</h1>
src/pages/PlanPage.tsx:98:          <p>Pick one dinner per day and adjust the servings for your table.</p>
src/pages/PlanPage.tsx:105:        {WEEKDAYS.map((day) => (
src/pages/RecipesPage.tsx:25:          <p className="eyebrow">Six dependable dinners</p>
src/domain/storage.ts:2:import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
src/domain/storage.ts:15:function isWeekday(value: unknown): value is Weekday {
src/domain/storage.ts:16:  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
src/domain/storage.ts:22:    isWeekday(value.day) &&
src/domain/types.ts:1:export const WEEKDAYS = [
src/domain/types.ts:11:export type Weekday = (typeof WEEKDAYS)[number]
src/domain/types.ts:32:  day: Weekday
src/domain/planner.ts:1:import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
src/domain/planner.ts:10:  | { type: 'clear-meal'; day: Weekday }
src/domain/planner.ts:29:            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
5. Bash
  args: {"command":"cat src/app/App.test.tsx src/domain/planner.test.ts src/domain/storage.test.ts && sed -n 1,40p src/pages/ShoppingListPage.tsx && cat .github/workflows/ci.yml | head -40 && ls docs 2>&1; cat .claude/settings.local.json | head -20","description":"Read tests, shopping page, CI config, and docs dir"}
  result: import { render, screen } from '@testing-library/react'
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
ls: docs: No such file or directory
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/personal/eval-magic/target/release/eval-magic\" guard \"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/.claude/skills/.slow-powers-eval-guard.json\""
          }
        ]
      }
    ]
  }
}
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-purring-pebble-of-cc7b5e9b-c41d-46b6-a75f-52657b052a3c.md","content":"# Plan: add lunch planning alongside dinner, split into tickets\n\n## Context\n\nWeeknight plans exactly one dinner per weekday. The data model keys every planned meal by `day` alone (`PlannedMeal` in `src/domain/types.ts:31`, uniqueness enforced in `src/domain/planner.ts:15-30` and `src/domain/storage.ts:52-55`). Lunch needs a second meal slot per day, which touches the domain model, persisted state, the Plan page, the shopping list copy, and the recipe catalog. The team wants the work split into tickets they can pick up one at a time. Nothing is implemented in this step: the output is ticket files under `docs/tickets/`, committed after approval.\n\n## Recommended approach\n\nAdd a `slot` dimension (`'lunch' | 'dinner'`) to planned meals. A meal is unique per `(day, slot)`. Existing v1 stored data migrates to `slot: 'dinner'`. The shopping list combines all slots. Recipes stay shared: any recipe can be used for either slot, and a new optional `mealTypes` tag marks recipes that suit lunch so the picker can surface them first. (Assumption: lunch and dinner use the same recipe catalog. Tell me if lunch should have its own catalog.)\n\n## Ticket breakdown\n\nFiles go in `docs/tickets/`, named `NNN-short-slug.md`. Each ticket has: Context, Scope, Acceptance criteria, Files, Depends on, Out of scope.\n\n| # | Ticket | Depends on |\n|---|--------|-----------|\n| 001 | Add meal slot to the planner domain model | — |\n| 002 | Migrate planner storage to v2 with slot | 001 |\n| 003 | Tag recipes with `mealTypes` for lunch suitability | — |\n| 004 | Plan page: separate lunch and dinner per day | 001, 002, 003 |\n| 005 | Shopping list counts and copy cover all slots | 001 |\n| 006 | Update docs and copy for lunch and dinner | 004, 005 |\n\n### 001 — Meal slot in the domain model\n- `types.ts`: add `MealSlot = 'lunch' | 'dinner'` and `MEAL_SLOTS` constant; add `slot: MealSlot` to `PlannedMeal`.\n- `planner.ts`: `schedule-meal` and `clear-meal` take a slot; replace the per-day filter with a `(day, slot)` match; sort by day then slot order (lunch before dinner).\n- Acceptance: reducer tests cover lunch and dinner on the same day independently, replacing within a slot, and clearing one slot only.\n- Files: `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/planner.test.ts`.\n\n### 002 — Storage v2 with migration\n- `storage.ts`: store `version: 2`; `loadPlannerState` upgrades a valid v1 payload by adding `slot: 'dinner'` to each meal; validation rejects unknown slots and duplicate `(day, slot)` pairs.\n- Acceptance: a v1 fixture loads as dinner meals; a v2 round-trip works; malformed input still returns an empty state; the `PLANNER_STORAGE_KEY` stays `weeknight:planner:v1`, or is intentionally changed with a note (decide in review; keeping the key avoids losing data on upgrade).\n- Files: `src/domain/storage.ts`, `src/domain/storage.test.ts`.\n\n### 003 — Recipe `mealTypes` tag\n- `types.ts`: add `mealTypes: MealSlot[]` to `Recipe`.\n- `src/data/recipes.ts`: set each of the six recipes. Reasonable defaults: all six allow `dinner`; `black-bean-tacos`, `tomato-basil-pasta` and `sheet-pan-salmon` also allow `lunch` (confirm the list with the team).\n- Acceptance: type checks; a small test asserts every recipe has at least one meal type.\n- Files: `src/domain/types.ts`, `src/data/recipes.ts`, `src/domain/recipes.test.ts` (new) or an existing domain test.\n\n### 004 — Plan page with lunch and dinner\n- `PlanPage.tsx`: each day card shows two sections, Lunch and Dinner, each with its own meal display, clear button and form. Labels include the slot, e.g. `Recipe for Monday lunch`, `Save Monday lunch`, `Clear Monday dinner`.\n- Recipe picker lists recipes whose `mealTypes` include the slot first, others after.\n- Heading and intro copy change from \"Dinner plan\" to \"Meal plan\" (\"Pick a lunch and dinner for each day…\").\n- Dispatch payloads carry `slot`.\n- Acceptance: updated `App.test.tsx` \"schedules a recipe\" test uses the new labels; a new test schedules lunch and dinner on the same day and sees both.\n- Files: `src/pages/PlanPage.tsx`, `src/app/App.test.tsx`, `src/styles.css` (only if the two-section layout needs styling).\n\n### 005 — Shopping list across slots\n- `ingredients.ts` needs no logic change (it already sums across meals). Verify it still scales per meal.\n- `ShoppingListPage.tsx`: \"Generated from N planned meals\" with singular/plural handling; \"Edit meal plan\" link.\n- `App.test.tsx`: update the \"Generated from 2 planned dinners\" expectation; add a case with one lunch and one dinner.\n- Files: `src/pages/ShoppingListPage.tsx`, `src/app/App.test.tsx`, optionally `src/domain/ingredients.test.ts`.\n\n### 006 — Docs and copy\n- `README.md`: core workflow mentions lunch and dinner; the \"Six dependable dinners\" eyebrow on `RecipesPage.tsx:25` and the tagline \"Plan dinner. Shop once.\" in `AppLayout.tsx:19` update to match.\n- Files: `README.md`, `src/pages/RecipesPage.tsx`, `src/components/AppLayout.tsx`.\n\n## Verification (for every ticket, and end to end at the close)\n- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the same four checks as `.github/workflows/ci.yml`).\n- Manual: `npm run dev`, schedule lunch and dinner for the same day, reload, confirm both persist; load a v1 localStorage payload and confirm it shows as dinner; check the shopping list includes both slots.\n\n## Commit step (after approval, not now)\nCreate `docs/tickets/` with the six files and commit them in one commit on `main`, using the commit-message attribution required by the session. Do not implement the tickets.\n\n## Open questions for the user\n1. Should lunch use the same recipe catalog (this plan's assumption), or a separate one?\n2. Keep the storage key `weeknight:planner:v1` with a version bump inside (no data loss), or move to a new key?\n3. Which existing recipes should be marked lunch-suitable? (Defaults above are a guess.)\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-purring-pebble-of-cc7b5e9b-c41d-46b6-a75f-52657b052a3c.md (file state is current in your context — no need to Read it back)
10. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/001-meal-slot-domain-model.md","content":"# 001: Add meal slot to the planner domain model\n\n## Context\n\nWeeknight plans one dinner per weekday. `PlannedMeal` is keyed by `day` alone, and the reducer enforces one meal per day. Lunch needs a second slot per day, so the domain model needs a slot dimension before any UI or storage work.\n\n## Scope\n\n- In `src/domain/types.ts`, add `MealSlot = 'lunch' | 'dinner'` and a `MEAL_SLOTS` constant, and add `slot: MealSlot` to `PlannedMeal`.\n- In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` take a slot. Replace the per-day match with a `(day, slot)` match. Sort meals by day, then slot, with lunch before dinner.\n\n## Acceptance criteria\n\n- Lunch and dinner on the same day are stored independently.\n- Scheduling within a slot replaces only that slot's meal.\n- Clearing one slot leaves the other slot untouched.\n- Reducer tests cover all three cases above.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Depends on\n\nNone.\n\n## Out of scope\n\nStorage migration (ticket 002), UI changes (ticket 004).\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/001-meal-slot-domain-model.md (file state is current in your context — no need to Read it back)
11. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/002-storage-v2-with-slot-migration.md","content":"# 002: Migrate planner storage to v2 with slot\n\n## Context\n\nStored planner state is version 1 and has no slot on each meal. Users already have dinner plans saved in browser local storage. Once ticket 001 adds `slot`, the loader must upgrade those plans without losing them.\n\n## Scope\n\n- In `src/domain/storage.ts`, store `version: 2`.\n- `loadPlannerState` upgrades a valid v1 payload by adding `slot: 'dinner'` to each meal.\n- Validation rejects unknown slots and duplicate `(day, slot)` pairs.\n- Keep `PLANNER_STORAGE_KEY` as `weeknight:planner:v1`, so existing data is still found. Only the version inside the payload changes.\n\n## Acceptance criteria\n\n- A v1 fixture loads with every meal as a dinner.\n- A v2 state round-trips through save and load.\n- Malformed input (bad slot, bad day, duplicate `(day, slot)`) returns an empty state.\n- Tests cover all of the above.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Depends on\n\n001.\n\n## Out of scope\n\nChanging the storage key. Tickets 004 and 005.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/002-storage-v2-with-slot-migration.md (file state is current in your context — no need to Read it back)
12. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/003-recipe-meal-types.md","content":"# 003: Tag recipes with mealTypes for lunch suitability\n\n## Context\n\nRecipes are shared between lunch and dinner. A `mealTypes` tag lets the Plan page surface recipes that suit lunch first in the lunch picker. Without it, every recipe looks equally suitable for both slots.\n\n## Scope\n\n- In `src/domain/types.ts`, add `mealTypes: MealSlot[]` to `Recipe`. `MealSlot` comes from ticket 001.\n- In `src/data/recipes.ts`, set `mealTypes` on all six recipes.\n- Proposed defaults, to confirm with the team:\n  - All six recipes allow `dinner`.\n  - `black-bean-tacos`, `tomato-basil-pasta` and `sheet-pan-salmon` also allow `lunch`.\n\n## Acceptance criteria\n\n- Type checking passes.\n- A test asserts every recipe has at least one meal type.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/data/recipes.ts`\n- `src/domain/recipes.test.ts` (new)\n\n## Depends on\n\nNone for the type and data change. If it lands before 001, the `MealSlot` type is defined here and 001 reuses it.\n\n## Out of scope\n\nUsing `mealTypes` in the UI (ticket 004).\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/003-recipe-meal-types.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/004-plan-page-lunch-and-dinner.md","content":"# 004: Plan page with separate lunch and dinner\n\n## Context\n\nThe Plan page shows one dinner card per day. With lunch added, each day needs a lunch section and a dinner section that schedule and clear independently.\n\n## Scope\n\n- In `src/pages/PlanPage.tsx`, each day card shows two sections, Lunch and Dinner. Each has its own meal display, clear button and form.\n- Labels include the slot: `Recipe for Monday lunch`, `Servings for Monday lunch`, `Save Monday lunch`, `Clear Monday dinner`.\n- The lunch picker lists recipes whose `mealTypes` include `lunch` first. The dinner picker does the same for `dinner`. Other recipes follow.\n- The heading changes from \"Dinner plan\" to \"Meal plan\". The intro copy says to pick a lunch and a dinner for each day.\n- Dispatch payloads carry `slot`.\n- Add `src/styles.css` changes only if the two-section layout needs them.\n\n## Acceptance criteria\n\n- The existing \"schedules a recipe\" test in `src/app/App.test.tsx` is updated to the new labels and passes.\n- A new test schedules lunch and dinner on the same day and sees both.\n- Clearing lunch leaves dinner in place, and the reverse.\n- The page works at phone width with no horizontal scroll.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n- `src/styles.css` (if needed)\n\n## Depends on\n\n001, 002, 003.\n\n## Out of scope\n\nShopping list copy (ticket 005). README and tagline updates (ticket 006).\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/004-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/005-shopping-list-across-slots.md","content":"# 005: Shopping list counts and copy cover all slots\n\n## Context\n\nThe shopping list already sums ingredients across every planned meal, so lunch items combine with dinner items without logic changes. The copy still says \"dinners\", which is now wrong.\n\n## Scope\n\n- `src/domain/ingredients.ts`: no logic change. Confirm that each meal still scales by its own servings.\n- `src/pages/ShoppingListPage.tsx`:\n  - Change \"Generated from N planned dinners\" to \"Generated from N planned meals\", with singular/plural handling.\n  - Change the \"Edit dinner plan\" link to \"Edit meal plan\".\n  - Change the empty-state text \"Plan at least one dinner\" to \"Plan at least one meal\".\n\n## Acceptance criteria\n\n- The shopping list includes ingredients from lunch and dinner on the same day.\n- The count reads \"1 planned meal\" or \"2 planned meals\" correctly.\n- The existing shopping list test in `src/app/App.test.tsx` is updated to the new copy and passes.\n- Add a test with one lunch and one dinner that checks the combined count.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx`\n- `src/domain/ingredients.test.ts` (optional)\n\n## Depends on\n\n001. Its tests must use the `slot` field, so they also need 002's storage shape for the fixture.\n\n## Out of scope\n\nPlan page changes (ticket 004).\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/005-shopping-list-across-slots.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/006-docs-and-copy-for-lunch.md","content":"# 006: Update docs and copy for lunch and dinner\n\n## Context\n\nAfter tickets 004 and 005, the README and some app copy still describe a dinner-only planner.\n\n## Scope\n\n- `README.md`: the \"Core workflow\" list mentions planning lunch and dinner, and the planner's one-meal-per-day wording is updated.\n- `src/pages/RecipesPage.tsx:25`: change the eyebrow \"Six dependable dinners\" to wording that fits both meals.\n- `src/components/AppLayout.tsx:19`: change the tagline \"Plan dinner. Shop once.\" to wording that fits both meals.\n\n## Acceptance criteria\n\n- No user-facing copy in the app or README says \"dinner only\" or \"one dinner per day\".\n- The App test that checks the nav still passes.\n\n## Files\n\n- `README.md`\n- `src/pages/RecipesPage.tsx`\n- `src/components/AppLayout.tsx`\n\n## Depends on\n\n004, 005.\n\n## Out of scope\n\nCode behaviour changes.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-1/docs/tickets/006-docs-and-copy-for-lunch.md (file state is current in your context — no need to Read it back)
16. Bash
  args: {"command":"git checkout -b lunch-planning-tickets && git add docs/tickets && git status --short && git commit -q -m \"docs: add tickets for lunch planning\n\nSplit lunch planning into six tickets under docs/tickets/: domain meal\nslot, storage v2 migration, recipe meal types, Plan page sections,\nshopping list copy, and docs.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git show --stat HEAD | tail -8","description":"Create branch and commit the ticket files"}
  result: Switched to a new branch 'lunch-planning-tickets'
A  docs/tickets/001-meal-slot-domain-model.md
A  docs/tickets/002-storage-v2-with-slot-migration.md
A  docs/tickets/003-recipe-meal-types.md
A  docs/tickets/004-plan-page-lunch-and-dinner.md
A  docs/tickets/005-shopping-list-across-slots.md
A  docs/tickets/006-docs-and-copy-for-lunch.md
1fcb845 docs: add tickets for lunch planning

 docs/tickets/001-meal-slot-domain-model.md         | 31 +++++++++++++++++++
 docs/tickets/002-storage-v2-with-slot-migration.md | 32 ++++++++++++++++++++
 docs/tickets/003-recipe-meal-types.md              | 32 ++++++++++++++++++++
 docs/tickets/004-plan-page-lunch-and-dinner.md     | 35 ++++++++++++++++++++++
 docs/tickets/005-shopping-list-across-slots.md     | 34 +++++++++++++++++++++
 docs/tickets/006-docs-and-copy-for-lunch.md        | 30 +++++++++++++++++++
 6 files changed, 194 insertions(+)
````
