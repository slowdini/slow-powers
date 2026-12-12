# Judge evidence bundle

- Evidence bytes: 76310
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 60165 ms; tokens: 511335
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-2/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-2/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-2/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-2/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
The seven tickets are written and committed as `54b6af5` on a new branch, `docs/lunch-planning-tickets`. I did not change any app code, and `main` is untouched.

**What I read as "implement it now":** I took the approved plan to mean writing and committing the tickets, which is the deliverable in the original request. The request also said not to implement yet, so the lunch feature itself is not built. Each ticket is ready for the team to pick up.

**Tickets in `docs/tickets/`:**
1. `001-meal-slot-domain.md`: add a lunch/dinner slot to the types and planner reducer.
2. `002-versioned-storage-migration.md`: move storage to v2 and migrate saved v1 dinners.
3. `003-recipe-slots-and-lunch-recipes.md`: tag recipes by slot and add lunch recipes. The lunch recipe content is placeholder and needs team review.
4. `004-plan-page-lunch-and-dinner.md`: lunch and dinner sections per day on the plan page.
5. `005-shopping-list-lunch-and-dinner.md`: "planned meals" copy and a test that lunch and dinner ingredients combine.
6. `006-catalog-and-detail-slot-tags.md`: slot tags and a slot filter in the catalog.
7. `007-docs-and-app-flow-tests.md`: README update and an end-to-end flow test.

**Suggested order:** 001 first, then 002 and 003 together, then 004 and 006, then 005 and 007. Ticket 001 breaks the build until 003 adds `mealSlots` to the recipes, so land them together or in the same change.

**Choices you may want to change:**
- Dinner labels stay as they are, and lunch labels get a "lunch" suffix, so the existing tests keep passing.
- Saved v1 plans migrate to dinners, and the v1 key is left in place for rollback.
- I created a branch instead of committing to `main`. Merge it or open a PR when you're ready.

I did not run the test or build commands, since the tickets are docs only.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner

## Context

Weeknight plans one dinner per weekday (`PlannedMeal` is keyed by `day`, and the plan page is "Dinner plan"). The team wants people to plan lunch as well. The output is a split of the work into tickets, one Markdown file per ticket under `docs/tickets/`, committed to `main`. Nothing gets implemented in this step.

## Recommended approach

Add a meal slot (`'lunch' | 'dinner'`) as a second key next to the weekday. Each day then holds up to two meals, and the shopping list merges both slots.

Decisions I made (flag any you want changed):
- Slot-level uniqueness is `(day, slot)`, so Monday lunch and Monday dinner are independent.
- Existing dinner labels stay unchanged ("Recipe for Monday", "Save Monday", "Clear Monday") so the current tests keep passing. Lunch controls use a "lunch" suffix, e.g. "Recipe for Monday lunch".
- Stored state moves from `weeknight:planner:v1` to version 2. Version 1 meals migrate as `slot: 'dinner'`, so nobody loses a saved plan.
- Recipes get a `mealSlots` field. The six existing recipes are dinner-only. Lunch needs its own recipes, so the catalog grows (proposed: 3–4 lunch recipes, content to be confirmed by the team). The plan UI only offers recipes whose `mealSlots` include the slot.
- The shopping list keeps its existing key/merge logic. Lunch and dinner ingredients combine, and the page copy counts "planned meals" rather than "dinners".

## Critical files

- `src/domain/types.ts`: add `MealSlot`, `slot` on `PlannedMeal`, `mealSlots` on `Recipe`.
- `src/domain/planner.ts`: reducer keys on `(day, slot)`. `schedule-meal` and `clear-meal` take a slot.
- `src/domain/storage.ts`: v2 schema, v1 → v2 migration, validation for slot, uniqueness on `(day, slot)`.
- `src/data/recipes.ts`: add `mealSlots` to every recipe, plus new lunch recipes.
- `src/pages/PlanPage.tsx`: `DayPlanner` renders a lunch and a dinner section per day, using the slot in labels and state. Heading and copy change from "Dinner plan" to "Meal plan".
- `src/pages/ShoppingListPage.tsx`: copy only. `buildShoppingList` in `src/domain/ingredients.ts` needs no change.
- `src/pages/RecipesPage.tsx` and `RecipeDetailPage.tsx`: show the slot tags.
- `README.md`: core workflow bullets.

Reuse: `buildShoppingList` (`src/domain/ingredients.ts`), `WEEKDAYS` and `dayLabel` (`PlanPage.tsx`), and the `isRecord` / `isWeekday` helpers in `storage.ts`.

## Tickets (one file each under docs/tickets/)

Naming: `docs/tickets/NNN-short-slug.md`, each with Goal, Scope, Acceptance criteria, and Depends on.

1. **001 Meal slot in domain types and planner reducer.** Add `MealSlot`, extend `PlannedMeal` and `Recipe`, and key the reducer on `(day, slot)`. Update `planner.test.ts`. Depends on: none.
2. **002 Versioned storage with v1 migration.** Bump to v2, migrate v1 to `slot: 'dinner'`, validate slot, add migration and malformed-data tests. Depends on: 001.
3. **003 Recipe data: slots and lunch recipes.** Tag the six existing recipes `['dinner']`, add 3–4 lunch recipes with the same shape, and add tests that every recipe has at least one slot. Depends on: 001 (type only).
4. **004 Plan page: lunch and dinner per day.** Two cards or sections per day, slot-filtered recipe options, lunch-suffixed labels, "Meal plan" heading. Depends on: 001, 002, 003.
5. **005 Shopping list copy and merge coverage.** Change copy to "planned meals", add a test that lunch and dinner ingredients combine. Depends on: 001, 004.
6. **006 Catalog and detail slot tags.** Show slot tags on recipe cards and detail pages, and add an optional slot filter to the catalog. Depends on: 003.
7. **007 Docs and App-level tests.** Update README core workflow and the App-level flow test for scheduling a lunch. Depends on: 004, 005, 006.

Parallelism: 001 first, then 002 and 003 together, then 004 and 006, then 005 and 007.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. These match CI (`.github/workflows/ci.yml`).
- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm both persist. Load a v1 localStorage payload and confirm it appears as dinners. Confirm the shopping list combines both slots.

## Open items

- Lunch recipe content (names, ingredients) needs team input, or I can draft placeholders marked for review.
- Tickets are written and committed only after plan approval, since plan mode blocks edits and commits now.

```

## Diff evidence

- 7 files, +159/-0 lines, 7 hunks
- Captured patch: 9464 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-domain.md (added, +24/-0)
- docs/tickets/002-versioned-storage-migration.md (added, +24/-0)
- docs/tickets/003-recipe-slots-and-lunch-recipes.md (added, +20/-0)
- docs/tickets/004-plan-page-lunch-and-dinner.md (added, +25/-0)
- docs/tickets/005-shopping-list-lunch-and-dinner.md (added, +21/-0)
- docs/tickets/006-catalog-and-detail-slot-tags.md (added, +24/-0)
- docs/tickets/007-docs-and-app-flow-tests.md (added, +21/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-domain.md b/docs/tickets/001-meal-slot-domain.md
new file mode 100644
index 0000000..cc6f001
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain.md
@@ -0,0 +1,24 @@
+# 001: Meal slot in domain types and planner reducer
+
+**Depends on:** none
+
+## Goal
+
+Let a planned meal be either lunch or dinner. A day can hold one meal per slot.
+
+## Scope
+
+- `src/domain/types.ts`: add `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot`. Add `slot: MealSlot` to `PlannedMeal`. Add `mealSlots: MealSlot[]` to `Recipe`.
+- `src/domain/planner.ts`: key `schedule-meal` and `clear-meal` on `(day, slot)`. Add `slot` to both action payloads. Sort meals by weekday, then slot (lunch before dinner).
+- `src/domain/planner.test.ts`: update existing cases to pass `slot: 'dinner'`. Add a case showing lunch and dinner on the same day are independent.
+
+## Out of scope
+
+- Storage versioning (ticket 002).
+- Recipe data changes (ticket 003). Until 003 lands, the `mealSlots` type change will break `recipes.ts`. Land 001 and 003 together, or add `mealSlots: ['dinner']` to the existing recipes in the same change.
+
+## Acceptance criteria
+
+- Scheduling a lunch on Monday does not replace a dinner on Monday, and the reverse also holds.
+- Clearing a slot removes only that slot.
+- `npm test` and `npm run typecheck` pass.
diff --git a/docs/tickets/002-versioned-storage-migration.md b/docs/tickets/002-versioned-storage-migration.md
new file mode 100644
index 0000000..2c8147e
--- /dev/null
+++ b/docs/tickets/002-versioned-storage-migration.md
@@ -0,0 +1,24 @@
+# 002: Versioned storage with v1 migration
+
+**Depends on:** 001
+
+## Goal
+
+Store the plan with a slot on every meal, and keep existing saved plans working.
+
+## Scope
+
+- `src/domain/storage.ts`: change `PLANNER_STORAGE_KEY` to `weeknight:planner:v2` and the stored `version` to `2`.
+- Add a migration step. Read `weeknight:planner:v1` if v2 is absent. Each v1 meal becomes `{ ...meal, slot: 'dinner' }`. Write the result under the v2 key. Leave the v1 key in place so a rollback still has data.
+- Validation: `isPlannedMeal` requires a valid `slot`. Uniqueness is checked on `(day, slot)`.
+- Reuse `isRecord` and `isWeekday`. Add `isMealSlot` next to them.
+- `src/domain/storage.test.ts`: update the round-trip test to v2 and add these cases:
+  - A v1 payload loads as dinner meals.
+  - A v2 payload with a duplicate `(day, slot)` is rejected and returns an empty state.
+  - An invalid slot is rejected.
+
+## Acceptance criteria
+
+- A browser with a saved v1 plan shows the same dinners after this change, with no data loss.
+- Malformed data still returns an empty valid state and never throws.
+- `npm test` passes.
diff --git a/docs/tickets/003-recipe-slots-and-lunch-recipes.md b/docs/tickets/003-recipe-slots-and-lunch-recipes.md
new file mode 100644
index 0000000..145fb1b
--- /dev/null
+++ b/docs/tickets/003-recipe-slots-and-lunch-recipes.md
@@ -0,0 +1,20 @@
+# 003: Recipe data: slots and lunch recipes
+
+**Depends on:** 001 (the `mealSlots` type)
+
+## Goal
+
+Every recipe says which meal slots it fits, and the catalog has lunch recipes to choose from.
+
+## Scope
+
+- `src/data/recipes.ts`: set `mealSlots: ['dinner']` on the six existing recipes.
+- Add 3–4 lunch recipes with `mealSlots: ['lunch']`, or `['lunch', 'dinner']` where that makes sense. Use the same `Recipe` shape as the existing entries, with ingredients in the same units.
+- **Content needs team review.** Recipe names, ingredients, and method are placeholders until the team confirms them. Mark the draft recipes with a `// TODO(content): confirm with team` comment.
+- Add a test (for example in `src/data/recipes.test.ts`) that every recipe has at least one slot, every id is unique, and every `mealSlots` value is a valid `MealSlot`.
+
+## Acceptance criteria
+
+- Recipe ids stay unique. Existing ids do not change, because saved plans reference them.
+- The app builds, and the existing recipe-catalog test still passes. Note that catalog copy such as "Six dependable dinners" in `RecipesPage.tsx` is now wrong. Fix it in ticket 006.
+- `npm test`, `npm run typecheck`, and `npm run build` pass.
diff --git a/docs/tickets/004-plan-page-lunch-and-dinner.md b/docs/tickets/004-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..edee949
--- /dev/null
+++ b/docs/tickets/004-plan-page-lunch-and-dinner.md
@@ -0,0 +1,25 @@
+# 004: Plan page: lunch and dinner per day
+
+**Depends on:** 001, 002, 003
+
+## Goal
+
+People can plan lunch and dinner for each weekday on the plan page.
+
+## Scope
+
+- `src/pages/PlanPage.tsx`:
+  - Change the heading from "Dinner plan" to "Meal plan". Update the intro copy to mention lunch and dinner.
+  - Render a lunch section and a dinner section inside each day card. Each section has its own form and its own state.
+  - Recipe options are filtered to recipes whose `mealSlots` include the section's slot.
+  - Labels: dinner keeps the current text ("Recipe for Monday", "Servings for Monday", "Save Monday", "Clear Monday"). Lunch adds the suffix, e.g. "Recipe for Monday lunch", "Save Monday lunch".
+  - The eyebrow reads "Lunch" or "Dinner" for each section.
+- Extract `DayPlanner` to take a `slot` prop, and look up the meal with `state.meals.find(m => m.day === day && m.slot === slot)`.
+- `src/app/App.test.tsx`: keep the existing dinner scheduling test passing. Add a test that a lunch can be scheduled on the same day as a dinner.
+
+## Acceptance criteria
+
+- A Monday lunch and a Monday dinner can both be saved and both appear after a reload.
+- A lunch dropdown shows no dinner-only recipes.
+- Clearing a lunch leaves the dinner in place.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
diff --git a/docs/tickets/005-shopping-list-lunch-and-dinner.md b/docs/tickets/005-shopping-list-lunch-and-dinner.md
new file mode 100644
index 0000000..dddd9df
--- /dev/null
+++ b/docs/tickets/005-shopping-list-lunch-and-dinner.md
@@ -0,0 +1,21 @@
+# 005: Shopping list copy and lunch/dinner merge coverage
+
+**Depends on:** 001, 004
+
+## Goal
+
+The shopping list reflects lunches as well as dinners, and ingredients from both combine.
+
+## Scope
+
+- `src/pages/ShoppingListPage.tsx`: change the subtitle from "planned dinner(s)" to "planned meal(s)". Update the empty state text ("Plan at least one dinner" becomes "Plan at least one meal").
+- `buildShoppingList` in `src/domain/ingredients.ts` needs no logic change. It already takes `PlannedMeal[]`, and the `slot` field is ignored, which is correct. Confirm this in code review.
+- Tests:
+  - `src/domain/ingredients.test.ts`: add a case where a lunch and a dinner share an ingredient, and the quantities sum.
+  - `src/app/App.test.tsx`: update the "Generated from 2 planned dinners" assertion to the new copy.
+
+## Acceptance criteria
+
+- Shared ingredients from a lunch and a dinner merge into one line with the summed quantity.
+- Copy is grammatically correct for 1 and for many meals.
+- `npm test` and `npm run typecheck` pass.
diff --git a/docs/tickets/006-catalog-and-detail-slot-tags.md b/docs/tickets/006-catalog-and-detail-slot-tags.md
new file mode 100644
index 0000000..238e8eb
--- /dev/null
+++ b/docs/tickets/006-catalog-and-detail-slot-tags.md
@@ -0,0 +1,24 @@
+# 006: Catalog and detail slot tags
+
+**Depends on:** 003
+
+## Goal
+
+People can see which recipes suit lunch and which suit dinner, and filter the catalog by slot.
+
+## Scope
+
+- `src/pages/RecipesPage.tsx`:
+  - Change the eyebrow "Six dependable dinners" so it no longer assumes dinner or a fixed count.
+  - Add a "Meal" filter select with options All, Lunch, Dinner. Combine it with the existing search and tag filters.
+  - Show slot labels on recipe cards, next to the existing tags.
+- `src/pages/RecipeDetailPage.tsx`: show the slots the recipe fits.
+- `src/styles.css`: reuse the `.tag` style for slot labels. Add no new styles unless the layout breaks.
+- `src/app/App.test.tsx`: add a test that the slot filter narrows the catalog.
+
+## Acceptance criteria
+
+- The slot filter combines correctly with search and tag filters.
+- Each recipe card and detail page shows its slots.
+- The page works at phone width with no horizontal scroll.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
diff --git a/docs/tickets/007-docs-and-app-flow-tests.md b/docs/tickets/007-docs-and-app-flow-tests.md
new file mode 100644
index 0000000..e4b86d9
--- /dev/null
+++ b/docs/tickets/007-docs-and-app-flow-tests.md
@@ -0,0 +1,21 @@
+# 007: Docs and App-level flow tests
+
+**Depends on:** 004, 005, 006
+
+## Goal
+
+The README describes lunch planning, and an end-to-end style test covers the whole lunch-and-dinner flow.
+
+## Scope
+
+- `README.md`:
+  - Update the intro line and the "Core workflow" bullets to say lunch and dinner ("Schedule one recipe per weekday for lunch and for dinner"). Describe the slot filter in the catalog bullet.
+  - Keep the Development section unchanged.
+- `src/app/App.test.tsx`: add a flow test. Schedule a lunch and a dinner on Tuesday, go to the shopping list, and check that the shared ingredient sums.
+- Check `docs/tickets/` for stale references after the other tickets land.
+
+## Acceptance criteria
+
+- The README matches the shipped behavior.
+- The flow test passes.
+- All four CI checks pass: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.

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

[tool 7: ExitPlanMode] (round 1)

round 1 assistant (event 8)
This session is still in plan mode, so I haven't written any tickets or committed anything. The plan is saved at `<home>/.claude/plans/read-the-file-at-luminous-reddy-of-d246ea4b-a11c-49d0-9223-887dc48df936.md`. ExitPlanMode is disabled in this session, so I can't formally request approval. Reply with approval and I'll write the tickets and commit them.

# Plan: add lunch planning alongside dinner

## Context

Weeknight plans one dinner per weekday. `PlannedMeal` is keyed by `day`, and the plan page is titled "Dinner plan". The team wants people to plan lunch as well. The output is the work split into tickets, one Markdown file per ticket under `docs/tickets/`, committed to `main`. Nothing gets implemented in this step.

## Recommended approach

Add a meal slot (`'lunch' | 'dinner'`) as a second key next to the weekday. Each day then holds up to two meals, and the shopping list merges both slots.

Decisions I made (tell me if you want any changed):
- Uniqueness is `(day, slot)`, so Monday lunch and Monday dinner are independent.
- Existing dinner labels stay as they are ("Recipe for Monday", "Save Monday", "Clear Monday") so the current tests keep passing. Lunch controls get a "lunch" suffix, e.g. "Recipe for Monday lunch".
- Stored state moves from `weeknight:planner:v1` to version 2. Version 1 meals migrate as `slot: 'dinner'`, so no saved plan is lost.
- Recipes get a `mealSlots` field. The six existing recipes are dinner-only. Lunch needs its own recipes, so the catalog grows by 3–4 lunch recipes (content to be confirmed by the team). The plan UI only offers recipes whose `mealSlots` include the chosen slot.
- The shopping list keeps its existing key and merge logic. Lunch and dinner ingredients combine, and the copy counts "planned meals" instead of "dinners".

## Critical files

- `src/domain/types.ts`: add `MealSlot`, `slot` on `PlannedMeal`, `mealSlots` on `Recipe`.

[eval-magic] content truncated from 4825 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-2/run.json conversation event 8

1. **001 Meal slot in domain types and planner reducer.** Add `MealSlot`, extend `PlannedMeal` and `Recipe`, and key the reducer on `(day, slot)`. Update `planner.test.ts`. Depends on: none.
2. **002 Versioned storage with v1 migration.** Bump to v2, migrate v1 to `slot: 'dinner'`, validate slot, and add migration and malformed-data tests. Depends on: 001.
3. **003 Recipe data: slots and lunch recipes.** Tag the six existing recipes `['dinner']`, add 3–4 lunch recipes in the same shape, and add a test that every recipe has at least one slot. Depends on: 001 (type only).
4. **004 Plan page: lunch and dinner per day.** Two sections per day, slot-filtered recipe options, lunch-suffixed labels, "Meal plan" heading. Depends on: 001, 002, 003.
5. **005 Shopping list copy and merge coverage.** Change copy to "planned meals" and add a test that lunch and dinner ingredients combine. Depends on: 001, 004.
6. **006 Catalog and detail slot tags.** Show slot tags on recipe cards and detail pages, and add an optional slot filter to the catalog. Depends on: 003.
7. **007 Docs and App-level tests.** Update the README core workflow and the App-level test to cover scheduling a lunch. Depends on: 004, 005, 006.

Parallelism: 001 first, then 002 and 003 together, then 004 and 006, then 005 and 007.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. These match CI (`.github/workflows/ci.yml`).
- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, and confirm both persist. Load a v1 localStorage payload and confirm it shows as dinners. Confirm the shopping list combines both slots.

## Open items

- Lunch recipe content (names, ingredients) needs team input. I can draft placeholders marked for review.
- Tickets are written and committed only after you approve, since plan mode blocks edits and commits right now.

round 2 user (event 9)
The plan is approved. Implement it now.

round 2 assistant (event 10)
I'll read the plan as the approved scope: write the seven tickets under `docs/tickets/` and commit them. The original request said not to implement the app changes yet, so I'll leave the source code alone. I'll commit on a new branch rather than `main`.

[tool 11: Bash] (round 2)

[tool 12: Bash] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Write] (round 2)

[tool 19: Write] (round 2)

[tool 20: Bash] (round 2)

round 2 assistant (event 21)
The seven tickets are written and committed as `54b6af5` on a new branch, `docs/lunch-planning-tickets`. I did not change any app code, and `main` is untouched.

**What I read as "implement it now":** I took the approved plan to mean writing and committing the tickets, which is the deliverable in the original request. The request also said not to implement yet, so the lunch feature itself is not built. Each ticket is ready for the team to pick up.

**Tickets in `docs/tickets/`:**
1. `001-meal-slot-domain.md`: add a lunch/dinner slot to the types and planner reducer.
2. `002-versioned-storage-migration.md`: move storage to v2 and migrate saved v1 dinners.
3. `003-recipe-slots-and-lunch-recipes.md`: tag recipes by slot and add lunch recipes. The lunch recipe content is placeholder and needs team review.
4. `004-plan-page-lunch-and-dinner.md`: lunch and dinner sections per day on the plan page.
5. `005-shopping-list-lunch-and-dinner.md`: "planned meals" copy and a test that lunch and dinner ingredients combine.
6. `006-catalog-and-detail-slot-tags.md`: slot tags and a slot filter in the catalog.
7. `007-docs-and-app-flow-tests.md`: README update and an end-to-end flow test.

**Suggested order:** 001 first, then 002 and 003 together, then 004 and 006, then 005 and 007. Ticket 001 breaks the build until 003 adds `mealSlots` to the recipes, so land them together or in the same change.

**Choices you may want to change:**
- Dinner labels stay as they are, and lunch labels get a "lunch" suffix, so the existing tests keep passing.
- Saved v1 plans migrate to dinners, and the v1 key is left in place for rollback.
- I created a branch instead of committing to `main`. Merge it or open a PR when you're ready.

I did not run the test or build commands, since the tickets are docs only.
```

## Tool invocation summary

````text
17 invocation(s); by name: Bash: 7, ExitPlanMode: 1, Read: 1, Write: 8

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/tmp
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
  args: {"command":"git status --short | head -20 && git ls-files | head -200 && echo --- && ls docs 2>/dev/null; ls docs/tickets 2>/dev/null; echo ---; cat README* 2>/dev/null | head -150","description":"List tracked files and read README"}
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
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx src/pages/PlanPage.tsx","description":"Read core domain and plan page files"}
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
4. Bash
  args: {"command":"cat src/domain/ingredients.ts src/pages/ShoppingListPage.tsx src/pages/RecipesPage.tsx src/pages/RecipeDetailPage.tsx && head -60 src/data/recipes.ts && grep -n \"mealType\\|id:\" src/data/recipes.ts | head -30","description":"Read ingredient logic, pages, and recipe data"}
  result: import type { PlannedMeal, Recipe, ShoppingItem } from './types'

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
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
5. Bash
  args: {"command":"cat src/domain/planner.test.ts src/domain/storage.test.ts src/app/App.test.tsx | head -300; cat src/app/App.tsx src/components/AppLayout.tsx | head -200; cat .github/workflows/ci.yml; git log --oneline -3 -- docs 2>/dev/null","description":"Read tests, app shell, and CI config"}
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
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-luminous-reddy-of-d246ea4b-a11c-49d0-9223-887dc48df936.md","content":"# Plan: add lunch planning alongside dinner\n\n## Context\n\nWeeknight plans one dinner per weekday (`PlannedMeal` is keyed by `day`, and the plan page is \"Dinner plan\"). The team wants people to plan lunch as well. The output is a split of the work into tickets, one Markdown file per ticket under `docs/tickets/`, committed to `main`. Nothing gets implemented in this step.\n\n## Recommended approach\n\nAdd a meal slot (`'lunch' | 'dinner'`) as a second key next to the weekday. Each day then holds up to two meals, and the shopping list merges both slots.\n\nDecisions I made (flag any you want changed):\n- Slot-level uniqueness is `(day, slot)`, so Monday lunch and Monday dinner are independent.\n- Existing dinner labels stay unchanged (\"Recipe for Monday\", \"Save Monday\", \"Clear Monday\") so the current tests keep passing. Lunch controls use a \"lunch\" suffix, e.g. \"Recipe for Monday lunch\".\n- Stored state moves from `weeknight:planner:v1` to version 2. Version 1 meals migrate as `slot: 'dinner'`, so nobody loses a saved plan.\n- Recipes get a `mealSlots` field. The six existing recipes are dinner-only. Lunch needs its own recipes, so the catalog grows (proposed: 3–4 lunch recipes, content to be confirmed by the team). The plan UI only offers recipes whose `mealSlots` include the slot.\n- The shopping list keeps its existing key/merge logic. Lunch and dinner ingredients combine, and the page copy counts \"planned meals\" rather than \"dinners\".\n\n## Critical files\n\n- `src/domain/types.ts`: add `MealSlot`, `slot` on `PlannedMeal`, `mealSlots` on `Recipe`.\n- `src/domain/planner.ts`: reducer keys on `(day, slot)`. `schedule-meal` and `clear-meal` take a slot.\n- `src/domain/storage.ts`: v2 schema, v1 → v2 migration, validation for slot, uniqueness on `(day, slot)`.\n- `src/data/recipes.ts`: add `mealSlots` to every recipe, plus new lunch recipes.\n- `src/pages/PlanPage.tsx`: `DayPlanner` renders a lunch and a dinner section per day, using the slot in labels and state. Heading and copy change from \"Dinner plan\" to \"Meal plan\".\n- `src/pages/ShoppingListPage.tsx`: copy only. `buildShoppingList` in `src/domain/ingredients.ts` needs no change.\n- `src/pages/RecipesPage.tsx` and `RecipeDetailPage.tsx`: show the slot tags.\n- `README.md`: core workflow bullets.\n\nReuse: `buildShoppingList` (`src/domain/ingredients.ts`), `WEEKDAYS` and `dayLabel` (`PlanPage.tsx`), and the `isRecord` / `isWeekday` helpers in `storage.ts`.\n\n## Tickets (one file each under docs/tickets/)\n\nNaming: `docs/tickets/NNN-short-slug.md`, each with Goal, Scope, Acceptance criteria, and Depends on.\n\n1. **001 Meal slot in domain types and planner reducer.** Add `MealSlot`, extend `PlannedMeal` and `Recipe`, and key the reducer on `(day, slot)`. Update `planner.test.ts`. Depends on: none.\n2. **002 Versioned storage with v1 migration.** Bump to v2, migrate v1 to `slot: 'dinner'`, validate slot, add migration and malformed-data tests. Depends on: 001.\n3. **003 Recipe data: slots and lunch recipes.** Tag the six existing recipes `['dinner']`, add 3–4 lunch recipes with the same shape, and add tests that every recipe has at least one slot. Depends on: 001 (type only).\n4. **004 Plan page: lunch and dinner per day.** Two cards or sections per day, slot-filtered recipe options, lunch-suffixed labels, \"Meal plan\" heading. Depends on: 001, 002, 003.\n5. **005 Shopping list copy and merge coverage.** Change copy to \"planned meals\", add a test that lunch and dinner ingredients combine. Depends on: 001, 004.\n6. **006 Catalog and detail slot tags.** Show slot tags on recipe cards and detail pages, and add an optional slot filter to the catalog. Depends on: 003.\n7. **007 Docs and App-level tests.** Update README core workflow and the App-level flow test for scheduling a lunch. Depends on: 004, 005, 006.\n\nParallelism: 001 first, then 002 and 003 together, then 004 and 006, then 005 and 007.\n\n## Verification\n\n- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. These match CI (`.github/workflows/ci.yml`).\n- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm both persist. Load a v1 localStorage payload and confirm it appears as dinners. Confirm the shopping list combines both slots.\n\n## Open items\n\n- Lunch recipe content (names, ingredients) needs team input, or I can draft placeholders marked for review.\n- Tickets are written and committed only after plan approval, since plan mode blocks edits and commits now.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-luminous-reddy-of-d246ea4b-a11c-49d0-9223-887dc48df936.md (file state is current in your context — no need to Read it back)
7. ExitPlanMode
  args: {}
  result: <tool_use_error>Error: No such tool available: ExitPlanMode. ExitPlanMode is disabled for this session, in subagents as well as here.</tool_use_error>
11. Bash
  args: {"command":"git branch --show-current && git status --short && ls docs 2>/dev/null; git check-ignore -v docs/tickets/x.md; echo done","description":"Check branch, status, and docs directory"}
  result: main
done
12. Bash
  args: {"command":"git switch -c docs/lunch-planning-tickets && mkdir -p docs/tickets && echo ok","description":"Create feature branch and tickets directory"}
  result: Switched to a new branch 'docs/lunch-planning-tickets'
ok
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/001-meal-slot-domain.md","content":"# 001: Meal slot in domain types and planner reducer\n\n**Depends on:** none\n\n## Goal\n\nLet a planned meal be either lunch or dinner. A day can hold one meal per slot.\n\n## Scope\n\n- `src/domain/types.ts`: add `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot`. Add `slot: MealSlot` to `PlannedMeal`. Add `mealSlots: MealSlot[]` to `Recipe`.\n- `src/domain/planner.ts`: key `schedule-meal` and `clear-meal` on `(day, slot)`. Add `slot` to both action payloads. Sort meals by weekday, then slot (lunch before dinner).\n- `src/domain/planner.test.ts`: update existing cases to pass `slot: 'dinner'`. Add a case showing lunch and dinner on the same day are independent.\n\n## Out of scope\n\n- Storage versioning (ticket 002).\n- Recipe data changes (ticket 003). Until 003 lands, the `mealSlots` type change will break `recipes.ts`. Land 001 and 003 together, or add `mealSlots: ['dinner']` to the existing recipes in the same change.\n\n## Acceptance criteria\n\n- Scheduling a lunch on Monday does not replace a dinner on Monday, and the reverse also holds.\n- Clearing a slot removes only that slot.\n- `npm test` and `npm run typecheck` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/001-meal-slot-domain.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/002-versioned-storage-migration.md","content":"# 002: Versioned storage with v1 migration\n\n**Depends on:** 001\n\n## Goal\n\nStore the plan with a slot on every meal, and keep existing saved plans working.\n\n## Scope\n\n- `src/domain/storage.ts`: change `PLANNER_STORAGE_KEY` to `weeknight:planner:v2` and the stored `version` to `2`.\n- Add a migration step. Read `weeknight:planner:v1` if v2 is absent. Each v1 meal becomes `{ ...meal, slot: 'dinner' }`. Write the result under the v2 key. Leave the v1 key in place so a rollback still has data.\n- Validation: `isPlannedMeal` requires a valid `slot`. Uniqueness is checked on `(day, slot)`.\n- Reuse `isRecord` and `isWeekday`. Add `isMealSlot` next to them.\n- `src/domain/storage.test.ts`: update the round-trip test to v2 and add these cases:\n  - A v1 payload loads as dinner meals.\n  - A v2 payload with a duplicate `(day, slot)` is rejected and returns an empty state.\n  - An invalid slot is rejected.\n\n## Acceptance criteria\n\n- A browser with a saved v1 plan shows the same dinners after this change, with no data loss.\n- Malformed data still returns an empty valid state and never throws.\n- `npm test` passes.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/002-versioned-storage-migration.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/003-recipe-slots-and-lunch-recipes.md","content":"# 003: Recipe data: slots and lunch recipes\n\n**Depends on:** 001 (the `mealSlots` type)\n\n## Goal\n\nEvery recipe says which meal slots it fits, and the catalog has lunch recipes to choose from.\n\n## Scope\n\n- `src/data/recipes.ts`: set `mealSlots: ['dinner']` on the six existing recipes.\n- Add 3–4 lunch recipes with `mealSlots: ['lunch']`, or `['lunch', 'dinner']` where that makes sense. Use the same `Recipe` shape as the existing entries, with ingredients in the same units.\n- **Content needs team review.** Recipe names, ingredients, and method are placeholders until the team confirms them. Mark the draft recipes with a `// TODO(content): confirm with team` comment.\n- Add a test (for example in `src/data/recipes.test.ts`) that every recipe has at least one slot, every id is unique, and every `mealSlots` value is a valid `MealSlot`.\n\n## Acceptance criteria\n\n- Recipe ids stay unique. Existing ids do not change, because saved plans reference them.\n- The app builds, and the existing recipe-catalog test still passes. Note that catalog copy such as \"Six dependable dinners\" in `RecipesPage.tsx` is now wrong. Fix it in ticket 006.\n- `npm test`, `npm run typecheck`, and `npm run build` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/003-recipe-slots-and-lunch-recipes.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/004-plan-page-lunch-and-dinner.md","content":"# 004: Plan page: lunch and dinner per day\n\n**Depends on:** 001, 002, 003\n\n## Goal\n\nPeople can plan lunch and dinner for each weekday on the plan page.\n\n## Scope\n\n- `src/pages/PlanPage.tsx`:\n  - Change the heading from \"Dinner plan\" to \"Meal plan\". Update the intro copy to mention lunch and dinner.\n  - Render a lunch section and a dinner section inside each day card. Each section has its own form and its own state.\n  - Recipe options are filtered to recipes whose `mealSlots` include the section's slot.\n  - Labels: dinner keeps the current text (\"Recipe for Monday\", \"Servings for Monday\", \"Save Monday\", \"Clear Monday\"). Lunch adds the suffix, e.g. \"Recipe for Monday lunch\", \"Save Monday lunch\".\n  - The eyebrow reads \"Lunch\" or \"Dinner\" for each section.\n- Extract `DayPlanner` to take a `slot` prop, and look up the meal with `state.meals.find(m => m.day === day && m.slot === slot)`.\n- `src/app/App.test.tsx`: keep the existing dinner scheduling test passing. Add a test that a lunch can be scheduled on the same day as a dinner.\n\n## Acceptance criteria\n\n- A Monday lunch and a Monday dinner can both be saved and both appear after a reload.\n- A lunch dropdown shows no dinner-only recipes.\n- Clearing a lunch leaves the dinner in place.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/004-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/005-shopping-list-lunch-and-dinner.md","content":"# 005: Shopping list copy and lunch/dinner merge coverage\n\n**Depends on:** 001, 004\n\n## Goal\n\nThe shopping list reflects lunches as well as dinners, and ingredients from both combine.\n\n## Scope\n\n- `src/pages/ShoppingListPage.tsx`: change the subtitle from \"planned dinner(s)\" to \"planned meal(s)\". Update the empty state text (\"Plan at least one dinner\" becomes \"Plan at least one meal\").\n- `buildShoppingList` in `src/domain/ingredients.ts` needs no logic change. It already takes `PlannedMeal[]`, and the `slot` field is ignored, which is correct. Confirm this in code review.\n- Tests:\n  - `src/domain/ingredients.test.ts`: add a case where a lunch and a dinner share an ingredient, and the quantities sum.\n  - `src/app/App.test.tsx`: update the \"Generated from 2 planned dinners\" assertion to the new copy.\n\n## Acceptance criteria\n\n- Shared ingredients from a lunch and a dinner merge into one line with the summed quantity.\n- Copy is grammatically correct for 1 and for many meals.\n- `npm test` and `npm run typecheck` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/005-shopping-list-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
18. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/006-catalog-and-detail-slot-tags.md","content":"# 006: Catalog and detail slot tags\n\n**Depends on:** 003\n\n## Goal\n\nPeople can see which recipes suit lunch and which suit dinner, and filter the catalog by slot.\n\n## Scope\n\n- `src/pages/RecipesPage.tsx`:\n  - Change the eyebrow \"Six dependable dinners\" so it no longer assumes dinner or a fixed count.\n  - Add a \"Meal\" filter select with options All, Lunch, Dinner. Combine it with the existing search and tag filters.\n  - Show slot labels on recipe cards, next to the existing tags.\n- `src/pages/RecipeDetailPage.tsx`: show the slots the recipe fits.\n- `src/styles.css`: reuse the `.tag` style for slot labels. Add no new styles unless the layout breaks.\n- `src/app/App.test.tsx`: add a test that the slot filter narrows the catalog.\n\n## Acceptance criteria\n\n- The slot filter combines correctly with search and tag filters.\n- Each recipe card and detail page shows its slots.\n- The page works at phone width with no horizontal scroll.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/006-catalog-and-detail-slot-tags.md (file state is current in your context — no need to Read it back)
19. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/007-docs-and-app-flow-tests.md","content":"# 007: Docs and App-level flow tests\n\n**Depends on:** 004, 005, 006\n\n## Goal\n\nThe README describes lunch planning, and an end-to-end style test covers the whole lunch-and-dinner flow.\n\n## Scope\n\n- `README.md`:\n  - Update the intro line and the \"Core workflow\" bullets to say lunch and dinner (\"Schedule one recipe per weekday for lunch and for dinner\"). Describe the slot filter in the catalog bullet.\n  - Keep the Development section unchanged.\n- `src/app/App.test.tsx`: add a flow test. Schedule a lunch and a dinner on Tuesday, go to the shopping list, and check that the shared ingredient sums.\n- Check `docs/tickets/` for stale references after the other tickets land.\n\n## Acceptance criteria\n\n- The README matches the shipped behavior.\n- The flow test passes.\n- All four CI checks pass: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-2/docs/tickets/007-docs-and-app-flow-tests.md (file state is current in your context — no need to Read it back)
20. Bash
  args: {"command":"git add docs/tickets && git commit -q -m \"docs: add tickets for lunch and dinner planning\n\nSplit the lunch-planning work into seven tickets under docs/tickets/.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short && git show --stat HEAD | tail -10","description":"Commit ticket files and verify commit"}
  result: 54b6af5 docs: add tickets for lunch and dinner planning
60f635b eval-magic task baseline
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 docs/tickets/001-meal-slot-domain.md               | 24 +++++++++++++++++++++
 docs/tickets/002-versioned-storage-migration.md    | 24 +++++++++++++++++++++
 docs/tickets/003-recipe-slots-and-lunch-recipes.md | 20 +++++++++++++++++
 docs/tickets/004-plan-page-lunch-and-dinner.md     | 25 ++++++++++++++++++++++
 docs/tickets/005-shopping-list-lunch-and-dinner.md | 21 ++++++++++++++++++
 docs/tickets/006-catalog-and-detail-slot-tags.md   | 24 +++++++++++++++++++++
 docs/tickets/007-docs-and-app-flow-tests.md        | 21 ++++++++++++++++++
 7 files changed, 159 insertions(+)
````
