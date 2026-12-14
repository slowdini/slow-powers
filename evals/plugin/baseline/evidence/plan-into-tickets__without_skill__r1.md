# Judge evidence bundle

- Evidence bytes: 96222
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: true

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
Lunch planning is implemented alongside dinner. The seven tickets are committed as `79b1f95`. The implementation is uncommitted in the working tree, since you only asked for the tickets to be committed.

**Checks:** `npm test` passes (15 tests), and typecheck, build, and lint all pass. Lint includes Prettier.

**Tickets** (`docs/tickets/`, in dependency order):
1. `001-meal-slot-domain.md`: lunch and dinner slots per day
2. `002-storage-v2-migration.md`: storage version 2 with v1 migration
3. `003-recipe-meal-types.md`: meal types on recipes, plus four lunch recipes
4. `004-plan-page-lunch-dinner.md`: plan page with lunch and dinner
5. `005-shopping-list-slots.md`: shopping list covers both slots
6. `006-recipe-meal-type-display.md`: meal type labels and a meal filter in the catalog
7. `007-readme-and-docs.md`: README update

**What changed:**
- **Domain:** `PlannedMeal` has a `slot` (`'lunch' | 'dinner'`). The reducer and clear action work per `(day, slot)`. Meals sort by weekday, then lunch before dinner.
- **Storage:** saves as version 2. Existing version 1 plans load with every meal in the dinner slot, so nothing is lost. Duplicate `(day, slot)` entries are rejected.
- **Recipes:** every recipe has `mealTypes`. Chickpea curry, tomato pasta, and black bean tacos are both lunch and dinner. Four new lunch recipes were added: Greek chickpea salad, turkey avocado wraps, chicken quinoa bowls (both lunch and dinner), and egg fried rice.
- **Plan page:** 14 cards, one per day per slot, under the heading "Lunch and dinner plan". Each slot only offers recipes tagged for it. Labels now include the slot, for example "Save Monday lunch".
- **Shopping list:** unchanged aggregation. Its text now says "planned meals" and "Edit plan".
- **Catalog:** shows meal-type labels on cards and the detail page, with a "Filter by meal" select.
- **README:** the two workflow bullets describe lunch and dinner.

**Decisions I made:**
- Lunch cards are separate cards in the same grid, not nested inside a day card.
- Storage key stays `weeknight:planner:v1`. The version is inside the stored value.
- Lunch and dinner each have their own servings.
- The four new lunch recipes are my own proposals, so the team may want to review the ingredients and wording.

**Not done:** nothing is committed beyond the tickets, and I haven't tested the app in a browser. The v1 migration is covered by a unit test rather than a manual check with real saved data.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner

## Context

Weeknight's planner assumes one meal per day. `PlannedMeal` is keyed only by `day`, the reducer replaces any existing meal for that day, `storage.ts` rejects duplicate days, and `PlanPage.tsx` hardcodes a single "Dinner" card per weekday. Recipes have no notion of meal type, so the catalog cannot say which dishes suit lunch. The goal is to let people plan lunch and dinner for each weekday, keep existing saved plans working, and split the work into tickets under `docs/tickets/` that can be picked up one at a time. Nothing is implemented in this plan.

## Recommended approach

- **Slot model:** add `MealSlot = 'lunch' | 'dinner'` and a `slot` field on `PlannedMeal`. A planned meal is now unique per `(day, slot)`.
- **Recipe meal types:** add `mealTypes: MealSlot[]` to `Recipe`. Existing recipes default to `['dinner']` unless a recipe is clearly lunch-suitable. The plan UI only offers recipes whose `mealTypes` includes the slot.
- **Storage:** bump the stored version from 1 to 2. Load migrates v1 meals by adding `slot: 'dinner'`, so saved plans survive. Invalid data still falls back to an empty state.
- **Plan UI:** each weekday card shows two sections, Lunch and Dinner, each with its own select, servings field, save, and clear. Heading and copy change from "Dinner plan" to "Lunch and dinner plan".
- **Shopping list:** unchanged algorithm. `buildShoppingList` already scales and combines any `PlannedMeal[]`, so lunch and dinner ingredients merge automatically. Only labels in the UI change.

Rejected: a separate lunch planner page (duplicates the week UI and the shopping list flow) and a boolean `isLunch` flag (cannot extend to breakfast or snacks).

## Critical files

- `src/domain/types.ts`: add `MealSlot`, `slot` on `PlannedMeal`, `mealTypes` on `Recipe`.
- `src/domain/planner.ts`: reducer actions `schedule-meal` and `clear-meal` take a slot; uniqueness and sort use `(day, slot)`.
- `src/domain/storage.ts`: version 2, v1 migration, validation for `slot` and unique `(day, slot)`.
- `src/data/recipes.ts`: add `mealTypes` to each recipe; add lunch recipes.
- `src/pages/PlanPage.tsx`: `DayPlanner` becomes per-slot; filter options by `mealTypes`.
- `src/pages/RecipesPage.tsx` and `src/pages/RecipeDetailPage.tsx`: show meal types (small label or filter).
- `src/app/App.test.tsx`, `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/domain/ingredients.test.ts`: update and extend.
- `README.md`: core workflow bullet about scheduling.

Reuse: `WEEKDAYS` ordering in `types.ts` for sorting; `buildShoppingList` in `src/domain/ingredients.ts` unchanged; `usePlanner` in `src/app/plannerContext.ts`.

## Tickets (one file each under `docs/tickets/`)

Proposed names: `docs/tickets/NNN-slug.md`, numbered in dependency order. Each ticket has Goal, Acceptance criteria, Dependencies, and Notes.

1. **001-meal-slot-domain.md**: Add `MealSlot`, `slot` on `PlannedMeal`; reducer keyed by `(day, slot)`; tests for scheduling lunch and dinner on the same day and clearing one without the other. No dependencies.
2. **002-storage-v2-migration.md**: Bump storage to version 2; migrate v1 to dinner; reject duplicate `(day, slot)`; tests for v1 load, v2 round-trip, malformed data. Depends on 001.
3. **003-recipe-meal-types.md**: Add `mealTypes` to `Recipe` and all six existing recipes; add lunch-suitable recipes (proposed: 3 to 4 new entries, each with `mealTypes: ['lunch']` or both); test that every recipe has at least one meal type. Depends on 001.
4. **004-plan-page-lunch-dinner.md**: Per-slot sections in `PlanPage`; filter recipe options by slot; updated heading and copy; tests in `App.test.tsx` for scheduling lunch and dinner on one day. Depends on 001, 002, 003.
5. **005-shopping-list-slots.md**: Confirm shopping list covers lunch and dinner; add a test where the same recipe is planned for lunch and dinner and quantities sum; optionally label source slots in the list. Depends on 001, 004.
6. **006-recipe-meal-type-display.md**: Show meal types on recipe cards and detail page; optional filter on `RecipesPage`. Depends on 003.
7. **007-readme-and-docs.md**: Update README core workflow and planner description. Depends on 004.

## Verification

- Unit: `npm test` covers reducer, storage migration, ingredients, and app flows.
- Full CI parity: `npm run typecheck`, `npm run build`, `npm run lint`.
- Manual: `npm run dev`, schedule lunch and dinner for Monday, reload, confirm both persist; load a v1 localStorage fixture (version 1, meals without slot) and confirm the meals appear under dinner; open the shopping list and confirm combined quantities.

## Open questions for the user

1. Should the lunch catalog be new recipes only, or may existing dinner recipes also be scheduled at lunch? (Plan assumes a `mealTypes` tag allowing both.)
2. How many new lunch recipes should ticket 003 add? (Plan assumes 3 to 4.)
3. Should lunch and dinner each have its own servings value? (Plan assumes yes, same as today.)

## Execution note

Plan mode is active, so the ticket files are not written and nothing is committed yet. On approval: write the seven ticket files under `docs/tickets/`, commit them with the required `Co-Authored-By` trailer, then stop before implementation, since the request asked for tickets only.

```

## Diff evidence

- 20 files, +690/-67 lines, 85 hunks
- Captured patch: 41935 bytes; source truncated: false

### Changed files

```text
- README.md (modified, +2/-2)
- docs/tickets/001-meal-slot-domain.md (added, +22/-0)
- docs/tickets/002-storage-v2-migration.md (added, +22/-0)
- docs/tickets/003-recipe-meal-types.md (added, +25/-0)
- docs/tickets/004-plan-page-lunch-dinner.md (added, +24/-0)
- docs/tickets/005-shopping-list-slots.md (added, +23/-0)
- docs/tickets/006-recipe-meal-type-display.md (added, +20/-0)
- docs/tickets/007-readme-and-docs.md (added, +20/-0)
- src/app/App.test.tsx (modified, +90/-7)
- src/data/recipes.ts (modified, +98/-0)
- src/domain/ingredients.test.ts (modified, +35/-0)
- src/domain/planner.test.ts (modified, +69/-5)
- src/domain/planner.ts (modified, +23/-8)
- src/domain/storage.test.ts (modified, +73/-4)
- src/domain/storage.ts (modified, +46/-15)
- src/domain/types.ts (modified, +10/-0)
- src/pages/PlanPage.tsx (modified, +50/-19)
- src/pages/RecipeDetailPage.tsx (modified, +6/-0)
- src/pages/RecipesPage.tsx (modified, +28/-3)
- src/pages/ShoppingListPage.tsx (modified, +4/-4)
```

### Patch
```diff
diff --git a/README.md b/README.md
index f8a8b63..4a14f86 100644
--- a/README.md
+++ b/README.md
@@ -20,8 +20,8 @@ storage; it does not require a backend or external service.
 ## Core workflow
 
 - Search or filter the six-recipe catalog and open a recipe for its ingredients and instructions.
-- Schedule one recipe per weekday and adjust the serving count.
-- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
+- Schedule one lunch and one dinner recipe per weekday, each with its own serving count.
+- Generate a shopping list covering all planned lunches and dinners, with quantities scaled and combined across the plan.
 - Check off shopping-list items without losing the plan after a page reload.
 
 ## Development
diff --git a/docs/tickets/001-meal-slot-domain.md b/docs/tickets/001-meal-slot-domain.md
new file mode 100644
index 0000000..86d2d69
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain.md
@@ -0,0 +1,22 @@
+# 001: Meal slot domain model
+
+## Goal
+
+Let a planned meal belong to a lunch or dinner slot, so one weekday can hold both.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot`.
+- `PlannedMeal` has a `slot: MealSlot` field.
+- `schedule-meal` replaces only the meal with the same `(day, slot)`.
+- `clear-meal` takes `day` and `slot` and removes only that meal.
+- Meals sort by weekday, then lunch before dinner.
+- Tests cover scheduling lunch and dinner on the same day, and clearing one without the other.
+
+## Dependencies
+
+None.
+
+## Notes
+
+- Storage and UI changes belong to tickets 002 and 004.
diff --git a/docs/tickets/002-storage-v2-migration.md b/docs/tickets/002-storage-v2-migration.md
new file mode 100644
index 0000000..335939c
--- /dev/null
+++ b/docs/tickets/002-storage-v2-migration.md
@@ -0,0 +1,22 @@
+# 002: Planner storage version 2 and migration
+
+## Goal
+
+Store meal slots and keep existing version 1 plans working.
+
+## Acceptance criteria
+
+- `savePlannerState` writes `version: 2`.
+- `loadPlannerState` accepts version 2 with a valid `slot` on every meal.
+- Version 1 data loads, and each meal gets `slot: 'dinner'`.
+- Duplicate `(day, slot)` pairs are rejected, so the state falls back to empty.
+- Malformed data still falls back to an empty state.
+- Tests cover v1 load, v2 round-trip, duplicate rejection, and malformed data.
+
+## Dependencies
+
+- 001
+
+## Notes
+
+- `PLANNER_STORAGE_KEY` stays the same, since the version is stored inside the value.
diff --git a/docs/tickets/003-recipe-meal-types.md b/docs/tickets/003-recipe-meal-types.md
new file mode 100644
index 0000000..6c08795
--- /dev/null
+++ b/docs/tickets/003-recipe-meal-types.md
@@ -0,0 +1,25 @@
+# 003: Recipe meal types and lunch recipes
+
+## Goal
+
+Record which meal slots each recipe suits, and add a small set of lunch recipes.
+
+## Acceptance criteria
+
+- `Recipe` has `mealTypes: MealSlot[]`.
+- Every existing recipe has `mealTypes`. Coconut chickpea curry, tomato basil pasta, and black bean tacos are `['lunch', 'dinner']`. The others are `['dinner']`.
+- Four new lunch recipes are added with `mealTypes: ['lunch']`, except quinoa bowls, which are `['lunch', 'dinner']`:
+  - Greek chickpea salad
+  - Turkey avocado wraps
+  - Chicken quinoa bowls
+  - Egg fried rice
+- Every recipe has a non-empty `mealTypes` array, with a test that checks this.
+- Recipe ids are unique.
+
+## Dependencies
+
+- 001
+
+## Notes
+
+- Ingredient units follow the existing catalog (`g`, `ml`, `each`, `cans`, `tbsp`).
diff --git a/docs/tickets/004-plan-page-lunch-dinner.md b/docs/tickets/004-plan-page-lunch-dinner.md
new file mode 100644
index 0000000..7799408
--- /dev/null
+++ b/docs/tickets/004-plan-page-lunch-dinner.md
@@ -0,0 +1,24 @@
+# 004: Plan page with lunch and dinner
+
+## Goal
+
+Let people plan lunch and dinner for each weekday on the plan page.
+
+## Acceptance criteria
+
+- The page heading reads "Lunch and dinner plan".
+- Each weekday shows a lunch card and a dinner card. Each card's eyebrow reads "Lunch" or "Dinner".
+- Each card's recipe select lists only recipes whose `mealTypes` include that slot.
+- Labels include the slot: "Recipe for Monday dinner", "Servings for Monday dinner", "Save Monday dinner", "Clear Monday dinner".
+- Saving and clearing one slot does not change the other.
+- `App.test.tsx` covers scheduling lunch and dinner on the same day, and updates the existing dinner test to the new labels.
+
+## Dependencies
+
+- 001
+- 002
+- 003
+
+## Notes
+
+- The shopping-list page's "Edit dinner plan" link becomes "Edit plan" (see ticket 005).
diff --git a/docs/tickets/005-shopping-list-slots.md b/docs/tickets/005-shopping-list-slots.md
new file mode 100644
index 0000000..f631b89
--- /dev/null
+++ b/docs/tickets/005-shopping-list-slots.md
@@ -0,0 +1,23 @@
+# 005: Shopping list covers lunch and dinner
+
+## Goal
+
+Make the shopping list reflect meals from both slots.
+
+## Acceptance criteria
+
+- The list is built from all planned meals, lunch and dinner alike. The aggregation in `buildShoppingList` is unchanged.
+- The summary reads "Generated from N planned meals", with the singular "meal" when N is 1.
+- The empty state reads "Plan at least one meal to generate the ingredients you need."
+- The link text reads "Edit plan".
+- A test plans the same recipe for lunch and dinner on one day and checks that quantities are summed.
+- The existing shopping-list test in `App.test.tsx` is updated to the new summary text.
+
+## Dependencies
+
+- 001
+- 004
+
+## Notes
+
+- Showing which slot each ingredient came from is out of scope.
diff --git a/docs/tickets/006-recipe-meal-type-display.md b/docs/tickets/006-recipe-meal-type-display.md
new file mode 100644
index 0000000..6b1e6f2
--- /dev/null
+++ b/docs/tickets/006-recipe-meal-type-display.md
@@ -0,0 +1,20 @@
+# 006: Show meal types in the recipe catalog
+
+## Goal
+
+Let people see and filter recipes by whether they suit lunch or dinner.
+
+## Acceptance criteria
+
+- Recipe cards and the recipe detail page show each meal type ("Lunch", "Dinner").
+- The catalog has a "Filter by meal" select with All, Lunch, and Dinner options. It combines with the search and tag filters.
+- The catalog eyebrow no longer says "Six dependable dinners".
+- Tests cover the meal filter.
+
+## Dependencies
+
+- 003
+
+## Notes
+
+- Existing tag and search labels stay the same.
diff --git a/docs/tickets/007-readme-and-docs.md b/docs/tickets/007-readme-and-docs.md
new file mode 100644
index 0000000..f5c46d5
--- /dev/null
+++ b/docs/tickets/007-readme-and-docs.md
@@ -0,0 +1,20 @@
+# 007: Update README for lunch planning
+
+## Goal
+
+Make the README describe lunch and dinner planning.
+
+## Acceptance criteria
+
+- The core workflow bullet about scheduling says that you schedule a lunch or dinner recipe per weekday, with its own servings.
+- The core workflow bullet about the shopping list says it covers lunches and dinners.
+- The "Quickstart" section is unchanged.
+- No other README sections change.
+
+## Dependencies
+
+- 004
+
+## Notes
+
+- The README is the only documentation file. Keep the change short.
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..90862e2 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -1,4 +1,4 @@
-import { render, screen } from '@testing-library/react'
+import { render, screen, within } from '@testing-library/react'
 import userEvent from '@testing-library/user-event'
 import { MemoryRouter } from 'react-router-dom'
 import { beforeEach, describe, expect, it } from 'vitest'
@@ -40,6 +40,26 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('filters the recipe catalog by meal type', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    await user.selectOptions(screen.getByLabelText('Filter by meal'), 'lunch')
+
+    expect(screen.getByText('Greek chickpea salad')).toBeInTheDocument()
+    expect(screen.getByText('Turkey avocado wraps')).toBeInTheDocument()
+    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
+
+    await user.selectOptions(screen.getByLabelText('Filter by meal'), 'dinner')
+
+    expect(screen.getByText('Lemon herb chicken')).toBeInTheDocument()
+    expect(screen.queryByText('Greek chickpea salad')).not.toBeInTheDocument()
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
@@ -49,20 +69,77 @@ describe('Weeknight', () => {
     )
 
     await user.selectOptions(
-      screen.getByLabelText('Recipe for Monday'),
+      screen.getByLabelText('Recipe for Monday dinner'),
       'tomato-basil-pasta',
     )
-    const servings = screen.getByLabelText('Servings for Monday')
+    const servings = screen.getByLabelText('Servings for Monday dinner')
     await user.clear(servings)
     await user.type(servings, '2')
-    await user.click(screen.getByRole('button', { name: 'Save Monday' }))
+    await user.click(screen.getByRole('button', { name: 'Save Monday dinner' }))
 
     expect(
       screen.getByRole('link', { name: 'Tomato basil pasta' }),
     ).toBeInTheDocument()
     expect(screen.getByText('2 servings')).toBeInTheDocument()
     expect(
-      screen.getByRole('button', { name: 'Clear Monday' }),
+      screen.getByRole('button', { name: 'Clear Monday dinner' }),
+    ).toBeInTheDocument()
+  })
+
+  it('plans lunch and dinner separately on the same day', async () => {
+    const user = userEvent.setup()
+    render(
+      <MemoryRouter initialEntries={['/plan']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('heading', { name: 'Lunch and dinner plan' }),
+    ).toBeInTheDocument()
+
+    await user.selectOptions(
+      screen.getByLabelText('Recipe for Monday lunch'),
+      'turkey-avocado-wraps',
+    )
+    await user.click(screen.getByRole('button', { name: 'Save Monday lunch' }))
+
+    await user.selectOptions(
+      screen.getByLabelText('Recipe for Monday dinner'),
+      'lemon-herb-chicken',
+    )
+    await user.click(screen.getByRole('button', { name: 'Save Monday dinner' }))
+
+    expect(
+      screen.getByRole('link', { name: 'Turkey avocado wraps' }),
+    ).toBeInTheDocument()
+    expect(
+      screen.getByRole('link', { name: 'Lemon herb chicken' }),
+    ).toBeInTheDocument()
+
+    await user.click(screen.getByRole('button', { name: 'Clear Monday lunch' }))
+
+    expect(
+      screen.queryByRole('link', { name: 'Turkey avocado wraps' }),
+    ).not.toBeInTheDocument()
+    expect(
+      screen.getByRole('link', { name: 'Lemon herb chicken' }),
+    ).toBeInTheDocument()
+  })
+
+  it('does not offer dinner-only recipes for lunch', () => {
+    render(
+      <MemoryRouter initialEntries={['/plan']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const lunchSelect = screen.getByLabelText('Recipe for Monday lunch')
+    expect(
+      within(lunchSelect).queryByRole('option', { name: 'Lemon herb chicken' }),
+    ).not.toBeInTheDocument()
+    expect(
+      within(lunchSelect).getByRole('option', { name: 'Greek chickpea salad' }),
     ).toBeInTheDocument()
   })
 
@@ -70,9 +147,15 @@ describe('Weeknight', () => {
     const user = userEvent.setup()
     savePlannerState({
       meals: [
-        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
+        {
+          day: 'monday',
+          slot: 'dinner',
+          recipeId: 'black-bean-tacos',
+          servings: 2,
+        },
         {
           day: 'tuesday',
+          slot: 'dinner',
           recipeId: 'coconut-chickpea-curry',
           servings: 4,
         },
@@ -89,7 +172,7 @@ describe('Weeknight', () => {
       screen.getByRole('heading', { name: 'Shopping list' }),
     ).toBeInTheDocument()
     expect(
-      screen.getByText('Generated from 2 planned dinners'),
+      screen.getByText('Generated from 2 planned meals'),
     ).toBeInTheDocument()
     const lime = screen.getByRole('checkbox', {
       name: 'Lime, 1.5 each',
diff --git a/src/data/recipes.ts b/src/data/recipes.ts
index 7d06f53..1e54a0a 100644
--- a/src/data/recipes.ts
+++ b/src/data/recipes.ts
@@ -9,6 +9,7 @@ export const recipes: Recipe[] = [
     prepMinutes: 15,
     cookMinutes: 40,
     tags: ['gluten-free', 'one-pan'],
+    mealTypes: ['dinner'],
     ingredients: [
       { name: 'Chicken thighs', quantity: 8, unit: 'each' },
       { name: 'Baby potatoes', quantity: 700, unit: 'g' },
@@ -29,6 +30,7 @@ export const recipes: Recipe[] = [
     prepMinutes: 10,
     cookMinutes: 25,
     tags: ['vegan', 'one-pot'],
+    mealTypes: ['lunch', 'dinner'],
     ingredients: [
       { name: 'Chickpeas', quantity: 2, unit: 'cans' },
       { name: 'Coconut milk', quantity: 400, unit: 'ml' },
@@ -49,6 +51,7 @@ export const recipes: Recipe[] = [

[eval-magic] content truncated from 41935 bytes; middle omitted; full source: diff.patch
+}
+
+function isValidServings(value: unknown): value is number {
+  return typeof value === 'number' && Number.isFinite(value) && value > 0
+}
+
 function isPlannedMeal(value: unknown): value is PlannedMeal {
   return (
     isRecord(value) &&
     isWeekday(value.day) &&
+    isMealSlot(value.slot) &&
     typeof value.recipeId === 'string' &&
     value.recipeId.length > 0 &&
-    typeof value.servings === 'number' &&
-    Number.isFinite(value.servings) &&
-    value.servings > 0
+    isValidServings(value.servings)
+  )
+}
+
+function hasUniqueSlots(meals: PlannedMeal[]): boolean {
+  return (
+    new Set(meals.map((meal) => `${meal.day}:${meal.slot}`)).size ===
+    meals.length
   )
 }
 
@@ -39,9 +61,17 @@ function isPlannerState(value: unknown): value is PlannerState {
   ) {
     return false
   }
-  return (
-    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
+  return hasUniqueSlots(value.meals)
+}
+
+/** Version 1 stored only dinners, one per day, with no slot field. */
+function migrateV1State(value: unknown): PlannerState | null {
+  if (!isRecord(value) || !Array.isArray(value.meals)) return null
+  const meals = value.meals.map((meal) =>
+    isRecord(meal) ? { ...meal, slot: 'dinner' } : meal,
   )
+  const migrated = { ...value, meals }
+  return isPlannerState(migrated) ? migrated : null
 }
 
 export function loadPlannerState(
@@ -51,14 +81,15 @@ export function loadPlannerState(
     const raw = storage.getItem(PLANNER_STORAGE_KEY)
     if (!raw) return createPlannerState()
     const stored: unknown = JSON.parse(raw)
-    if (
-      !isRecord(stored) ||
-      stored.version !== 1 ||
-      !isPlannerState(stored.state)
-    ) {
-      return createPlannerState()
+    if (!isRecord(stored)) return createPlannerState()
+
+    if (stored.version === 1) {
+      return migrateV1State(stored.state) ?? createPlannerState()
+    }
+    if (stored.version === CURRENT_VERSION && isPlannerState(stored.state)) {
+      return stored.state
     }
-    return stored.state
+    return createPlannerState()
   } catch {
     return createPlannerState()
   }
@@ -68,6 +99,6 @@ export function savePlannerState(
   state: PlannerState,
   storage: Storage = localStorage,
 ): void {
-  const stored: StoredPlannerState = { version: 1, state }
+  const stored: StoredPlannerState = { version: CURRENT_VERSION, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
diff --git a/src/domain/types.ts b/src/domain/types.ts
index abfb931..0215368 100644
--- a/src/domain/types.ts
+++ b/src/domain/types.ts
@@ -10,6 +10,10 @@ export const WEEKDAYS = [
 
 export type Weekday = (typeof WEEKDAYS)[number]
 
+export const MEAL_SLOTS = ['lunch', 'dinner'] as const
+
+export type MealSlot = (typeof MEAL_SLOTS)[number]
+
 export interface Ingredient {
   name: string
   quantity: number
@@ -24,12 +28,14 @@ export interface Recipe {
   prepMinutes: number
   cookMinutes: number
   tags: string[]
+  mealTypes: MealSlot[]
   ingredients: Ingredient[]
   instructions: string[]
 }
 
 export interface PlannedMeal {
   day: Weekday
+  slot: MealSlot
   recipeId: string
   servings: number
 }
@@ -41,3 +47,7 @@ export interface ShoppingItem {
   unit: string
   recipeIds: string[]
 }
+
+export function mealSlotLabel(slot: MealSlot): string {
+  return slot[0].toLocaleUpperCase() + slot.slice(1)
+}
diff --git a/src/pages/PlanPage.tsx b/src/pages/PlanPage.tsx
index 7b502a1..b2d12fb 100644
--- a/src/pages/PlanPage.tsx
+++ b/src/pages/PlanPage.tsx
@@ -3,25 +3,44 @@ import { Link } from 'react-router-dom'
 
 import { usePlanner } from '../app/plannerContext'
 import { recipes } from '../data/recipes'
-import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'
+import {
+  MEAL_SLOTS,
+  WEEKDAYS,
+  mealSlotLabel,
+  type MealSlot,
+  type PlannedMeal,
+  type Weekday,
+} from '../domain/types'
 
 function dayLabel(day: Weekday): string {
   return day[0].toLocaleUpperCase() + day.slice(1)
 }
 
-function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
+function SlotPlanner({
+  day,
+  slot,
+  meal,
+}: {
+  day: Weekday
+  slot: MealSlot
+  meal?: PlannedMeal
+}) {
   const { dispatch } = usePlanner()
   const [recipeId, setRecipeId] = useState(meal?.recipeId ?? '')
   const [servings, setServings] = useState(meal?.servings ?? 4)
   const recipe = recipes.find((candidate) => candidate.id === meal?.recipeId)
   const label = dayLabel(day)
+  const slotName = mealSlotLabel(slot).toLocaleLowerCase()
+  const eligibleRecipes = recipes.filter((candidate) =>
+    candidate.mealTypes.includes(slot),
+  )
 
   function schedule(event: FormEvent) {
     event.preventDefault()
     if (!recipeId || !Number.isFinite(servings) || servings < 1) return
     dispatch({
       type: 'schedule-meal',
-      meal: { day, recipeId, servings },
+      meal: { day, slot, recipeId, servings },
     })
   }
 
@@ -29,15 +48,15 @@ function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
     <article className="day-card">
       <div className="day-card-heading">
         <div>
-          <p className="eyebrow">Dinner</p>
+          <p className="eyebrow">{mealSlotLabel(slot)}</p>
           <h2>{label}</h2>
         </div>
         {recipe && meal ? (
           <button
             className="button button-quiet"
             type="button"
-            aria-label={`Clear ${label}`}
-            onClick={() => dispatch({ type: 'clear-meal', day })}
+            aria-label={`Clear ${label} ${slotName}`}
+            onClick={() => dispatch({ type: 'clear-meal', day, slot })}
           >
             Clear
           </button>
@@ -55,13 +74,15 @@ function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
 
       <form className="day-form" onSubmit={schedule}>
         <label>
-          <span>Recipe for {label}</span>
+          <span>
+            Recipe for {label} {slotName}
+          </span>
           <select
             value={recipeId}
             onChange={(event) => setRecipeId(event.target.value)}
           >
             <option value="">Choose a recipe</option>
-            {recipes.map((candidate) => (
+            {eligibleRecipes.map((candidate) => (
               <option value={candidate.id} key={candidate.id}>
                 {candidate.name}
               </option>
@@ -69,7 +90,9 @@ function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
           </select>
         </label>
         <label>
-          <span>Servings for {label}</span>
+          <span>
+            Servings for {label} {slotName}
+          </span>
           <input
             type="number"
             min="1"
@@ -79,7 +102,7 @@ function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
           />
         </label>
         <button className="button" type="submit">
-          Save {label}
+          Save {label} {slotName}
         </button>
       </form>
     </article>
@@ -94,21 +117,29 @@ export function PlanPage() {
       <div className="page-heading">
         <div>
           <p className="eyebrow">Your week at a glance</p>
-          <h1>Dinner plan</h1>
-          <p>Pick one dinner per day and adjust the servings for your table.</p>
+          <h1>Lunch and dinner plan</h1>
+          <p>
+            Pick lunch and dinner for each day and adjust the servings for your
+            table.
+          </p>
         </div>
         <Link className="button button-secondary" to="/shopping-list">
           Build shopping list
         </Link>
       </div>
       <div className="plan-grid">
-        {WEEKDAYS.map((day) => (
-          <DayPlanner
-            day={day}
-            key={day}
-            meal={state.meals.find((meal) => meal.day === day)}
-          />
-        ))}
+        {WEEKDAYS.flatMap((day) =>
+          MEAL_SLOTS.map((slot) => (
+            <SlotPlanner
+              day={day}
+              slot={slot}
+              key={`${day}-${slot}`}
+              meal={state.meals.find(
+                (meal) => meal.day === day && meal.slot === slot,
+              )}
+            />
+          )),
+        )}
       </div>
     </section>
   )
diff --git a/src/pages/RecipeDetailPage.tsx b/src/pages/RecipeDetailPage.tsx
index 68780f9..52ae1c6 100644
--- a/src/pages/RecipeDetailPage.tsx
+++ b/src/pages/RecipeDetailPage.tsx
@@ -1,6 +1,7 @@
 import { Link, Navigate, useParams } from 'react-router-dom'
 
 import { recipes } from '../data/recipes'
+import { mealSlotLabel } from '../domain/types'
 
 export function RecipeDetailPage() {
   const { recipeId } = useParams()
@@ -15,6 +16,11 @@ export function RecipeDetailPage() {
       </Link>
       <header className="recipe-hero">
         <div className="tag-row">
+          {recipe.mealTypes.map((mealType) => (
+            <span className="tag" key={`meal-${mealType}`}>
+              {mealSlotLabel(mealType)}
+            </span>
+          ))}
           {recipe.tags.map((tag) => (
             <span className="tag" key={tag}>
               {tag}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..6d264a5 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -2,10 +2,12 @@ import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { MEAL_SLOTS, mealSlotLabel, type MealSlot } from '../domain/types'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [meal, setMeal] = useState<'all' | MealSlot>('all')
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
     return recipes.filter((recipe) => {
@@ -14,15 +16,17 @@ export function RecipesPage() {
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
           .toLocaleLowerCase()
           .includes(normalizedQuery)
-      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
+      const matchesTag = tag === 'all' || recipe.tags.includes(tag)
+      const matchesMeal = meal === 'all' || recipe.mealTypes.includes(meal)
+      return matchesQuery && matchesTag && matchesMeal
     })
-  }, [query, tag])
+  }, [query, tag, meal])
 
   return (
     <section className="page-stack">
       <div className="page-heading">
         <div>
-          <p className="eyebrow">Six dependable dinners</p>
+          <p className="eyebrow">Dependable lunches and dinners</p>
           <h1>Recipe catalog</h1>
           <p>
             Choose a recipe, set the servings, and let Weeknight do the math.
@@ -51,6 +55,22 @@ export function RecipesPage() {
             ))}
           </select>
         </label>
+        <label>
+          <span>Filter by meal</span>
+          <select
+            value={meal}
+            onChange={(event) =>
+              setMeal(event.target.value as 'all' | MealSlot)
+            }
+          >
+            <option value="all">All meals</option>
+            {MEAL_SLOTS.map((slot) => (
+              <option value={slot} key={slot}>
+                {mealSlotLabel(slot)}
+              </option>
+            ))}
+          </select>
+        </label>
       </div>
 
       {filteredRecipes.length > 0 ? (
@@ -58,6 +78,11 @@ export function RecipesPage() {
           {filteredRecipes.map((recipe) => (
             <article className="recipe-card" key={recipe.id}>
               <div className="tag-row">
+                {recipe.mealTypes.map((mealType) => (
+                  <span className="tag" key={`meal-${mealType}`}>
+                    {mealSlotLabel(mealType)}
+                  </span>
+                ))}
                 {recipe.tags.map((recipeTag) => (
                   <span className="tag" key={recipeTag}>
                     {recipeTag}
diff --git a/src/pages/ShoppingListPage.tsx b/src/pages/ShoppingListPage.tsx
index ddde0fd..a73fd4f 100644
--- a/src/pages/ShoppingListPage.tsx
+++ b/src/pages/ShoppingListPage.tsx
@@ -22,11 +22,11 @@ export function ShoppingListPage() {
           <h1>Shopping list</h1>
           <p>
             Generated from {state.meals.length} planned{' '}
-            {state.meals.length === 1 ? 'dinner' : 'dinners'}
+            {state.meals.length === 1 ? 'meal' : 'meals'}
           </p>
         </div>
         <Link className="button button-secondary" to="/plan">
-          Edit dinner plan
+          Edit plan
         </Link>
       </div>
 
@@ -61,9 +61,9 @@ export function ShoppingListPage() {
       ) : (
         <div className="empty-state">
           <h2>Your list is waiting</h2>
-          <p>Plan at least one dinner to generate the ingredients you need.</p>
+          <p>Plan at least one meal to generate the ingredients you need.</p>
           <Link className="button" to="/plan">
-            Plan dinners
+            Plan meals
           </Link>
         </div>
       )}

```

### Final contents of modified files

#### README.md
````text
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
- Schedule one lunch and one dinner recipe per weekday, each with its own serving count.
- Generate a shopping list covering all planned lunches and dinners, with quantities scaled and combined across the plan.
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

````

#### src/domain/ingredients.test.ts
```text
import { describe, expect, it } from 'vitest'

import { buildShoppingList } from './ingredients'
import type { PlannedMeal, Recipe } from './types'

describe('buildShoppingList', () => {
  it('scales planned servings and aggregates only matching ingredient units', () => {
    const recipes: Recipe[] = [
      {
        id: 'tomato-soup',
        name: 'Tomato soup',
        summary: 'A quick soup',
        servings: 2,
        prepMinutes: 10,
        cookMinutes: 20,
        tags: ['vegetarian'],
        mealTypes: ['dinner'],
        ingredients: [
          { name: 'Tomatoes', quantity: 400, unit: 'g' },
          { name: 'Stock', quantity: 500, unit: 'ml' },
        ],
        instructions: ['Simmer.'],
      },
      {
        id: 'tomato-pasta',
        name: 'Tomato pasta',
        summary: 'A weeknight pasta',
        servings: 4,
        prepMinutes: 10,
        cookMinutes: 15,
        tags: ['quick'],
        mealTypes: ['lunch', 'dinner'],
        ingredients: [
          { name: ' tomatoes ', quantity: 600, unit: 'g' },
          { name: 'Stock', quantity: 1, unit: 'l' },
        ],
        instructions: ['Toss.'],
      },
    ]
    const meals: PlannedMeal[] = [
      {
        day: 'monday',
        slot: 'dinner',
        recipeId: 'tomato-soup',
        servings: 3,
      },
      {
        day: 'tuesday',
        slot: 'dinner',
        recipeId: 'tomato-pasta',
        servings: 2,
      },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'stock::l',
        name: 'Stock',
        quantity: 0.5,
        unit: 'l',
        recipeIds: ['tomato-pasta'],
      },
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 750,
        unit: 'ml',
        recipeIds: ['tomato-soup'],
      },
      {
        key: 'tomatoes::g',
        name: 'Tomatoes',
        quantity: 900,
        unit: 'g',
        recipeIds: ['tomato-pasta', 'tomato-soup'],
      },
    ])
  })

  it('sums the same recipe planned for lunch and dinner on one day', () => {
    const recipes: Recipe[] = [
      {
        id: 'tomato-soup',
        name: 'Tomato soup',
        summary: 'A quick soup',
        servings: 2,
        prepMinutes: 10,
        cookMinutes: 20,
        tags: ['quick'],
        mealTypes: ['lunch', 'dinner'],
        ingredients: [{ name: 'Tomatoes', quantity: 400, unit: 'g' }],
        instructions: ['Simmer.'],
      },
    ]
    const meals: PlannedMeal[] = [
      { day: 'monday', slot: 'lunch', recipeId: 'tomato-soup', servings: 2 },
      { day: 'monday', slot: 'dinner', recipeId: 'tomato-soup', servings: 4 },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'tomatoes::g',
        name: 'Tomatoes',
        quantity: 1200,
        unit: 'g',
        recipeIds: ['tomato-soup'],
      },
    ])
  })
})

```

#### src/domain/planner.test.ts
```text
import { describe, expect, it } from 'vitest'

import { createPlannerState, plannerReducer } from './planner'

describe('plannerReducer', () => {
  it('keeps one meal per day and slot and toggles shopping-list checks', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: {
        day: 'monday',
        slot: 'dinner',
        recipeId: 'tomato-soup',
        servings: 2,
      },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: {
        day: 'monday',
        slot: 'dinner',
        recipeId: 'tomato-pasta',
        servings: 4,
      },
    })
    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })

    expect(state).toEqual({
      meals: [
        {
          day: 'monday',
          slot: 'dinner',
          recipeId: 'tomato-pasta',
          servings: 4,
        },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })

    state = plannerReducer(state, {
      type: 'toggle-shopping-item',
      key: 'tomatoes::g',
    })
    state = plannerReducer(state, {
      type: 'clear-meal',
      day: 'monday',
      slot: 'dinner',
    })

    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
  })

  it('keeps lunch and dinner on the same day independent', () => {
    let state = createPlannerState()

    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: {
        day: 'tuesday',
        slot: 'dinner',
        recipeId: 'tomato-pasta',
        servings: 4,
      },
    })
    state = plannerReducer(state, {
      type: 'schedule-meal',
      meal: {
        day: 'tuesday',
        slot: 'lunch',
        recipeId: 'egg-fried-rice',
        servings: 2,
      },
    })

    expect(state.meals).toEqual([
      {
        day: 'tuesday',
        slot: 'lunch',
        recipeId: 'egg-fried-rice',
        servings: 2,
      },
      { day: 'tuesday', slot: 'dinner', recipeId: 'tomato-pasta', servings: 4 },
    ])

    state = plannerReducer(state, {
      type: 'clear-meal',
      day: 'tuesday',
      slot: 'lunch',
    })

    expect(state.meals).toEqual([
      { day: 'tuesday', slot: 'dinner', recipeId: 'tomato-pasta', servings: 4 },
    ])
  })
})

```

#### src/domain/planner.ts
```text
import {
  MEAL_SLOTS,
  WEEKDAYS,
  type MealSlot,
  type PlannedMeal,
  type Weekday,
} from './types'

export interface PlannerState {
  meals: PlannedMeal[]
  checkedShoppingItems: string[]
}

export type PlannerAction =
  | { type: 'schedule-meal'; meal: PlannedMeal }
  | { type: 'clear-meal'; day: Weekday; slot: MealSlot }
  | { type: 'toggle-shopping-item'; key: string }
  | { type: 'replace-state'; state: PlannerState }

export function createPlannerState(): PlannerState {
  return { meals: [], checkedShoppingItems: [] }
}

function mealOrder(meal: PlannedMeal): number {
  return (
    WEEKDAYS.indexOf(meal.day) * MEAL_SLOTS.length +
    MEAL_SLOTS.indexOf(meal.slot)
  )
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case 'schedule-meal': {
      const meals = state.meals
        .filter(
          (meal) =>
            meal.day !== action.meal.day || meal.slot !== action.meal.slot,
        )
        .concat(action.meal)
        .sort((left, right) => mealOrder(left) - mealOrder(right))
      return { ...state, meals }
    }
    case 'clear-meal':
      return {
        ...state,
        meals: state.meals.filter(
          (meal) => meal.day !== action.day || meal.slot !== action.slot,
        ),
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

```

#### src/domain/storage.test.ts
```text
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
        {
          day: 'friday' as const,
          slot: 'lunch' as const,
          recipeId: 'tomato-pasta',
          servings: 3,
        },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    }

    savePlannerState(state)

    expect(loadPlannerState()).toEqual(state)
    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 2,
        state,
      },
    )
  })

  it('migrates version 1 dinner-only plans into the dinner slot', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          meals: [
            { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
            { day: 'friday', recipeId: 'black-bean-tacos', servings: 2 },
          ],
          checkedShoppingItems: ['tomatoes::g'],
        },
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [
        {
          day: 'monday',
          slot: 'dinner',
          recipeId: 'tomato-pasta',
          servings: 4,
        },
        {
          day: 'friday',
          slot: 'dinner',
          recipeId: 'black-bean-tacos',
          servings: 2,
        },
      ],
      checkedShoppingItems: ['tomatoes::g'],
    })
  })

  it('rejects duplicate day and slot pairs', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        state: {
          meals: [
            {
              day: 'monday',
              slot: 'lunch',
              recipeId: 'egg-fried-rice',
              servings: 2,
            },
            {
              day: 'monday',
              slot: 'lunch',
              recipeId: 'turkey-avocado-wraps',
              servings: 2,
            },
          ],
          checkedShoppingItems: [],
        },
      }),
    )

    expect(loadPlannerState()).toEqual({ meals: [], checkedShoppingItems: [] })
  })

  it('returns an empty valid state when stored data is malformed', () => {
    localStorage.setItem(
      PLANNER_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        state: {
          meals: [
            { day: 'funday', slot: 'brunch', recipeId: 42, servings: -1 },
          ],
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
import {
  MEAL_SLOTS,
  WEEKDAYS,
  type MealSlot,
  type PlannedMeal,
  type Weekday,
} from './types'

export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'

const CURRENT_VERSION = 2

interface StoredPlannerState {
  version: typeof CURRENT_VERSION
  state: PlannerState
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
}

function isMealSlot(value: unknown): value is MealSlot {
  return typeof value === 'string' && MEAL_SLOTS.includes(value as MealSlot)
}

function isValidServings(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isPlannedMeal(value: unknown): value is PlannedMeal {
  return (
    isRecord(value) &&
    isWeekday(value.day) &&
    isMealSlot(value.slot) &&
    typeof value.recipeId === 'string' &&
    value.recipeId.length > 0 &&
    isValidServings(value.servings)
  )
}

function hasUniqueSlots(meals: PlannedMeal[]): boolean {
  return (
    new Set(meals.map((meal) => `${meal.day}:${meal.slot}`)).size ===
    meals.length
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
  return hasUniqueSlots(value.meals)
}

/** Version 1 stored only dinners, one per day, with no slot field. */
function migrateV1State(value: unknown): PlannerState | null {
  if (!isRecord(value) || !Array.isArray(value.meals)) return null
  const meals = value.meals.map((meal) =>
    isRecord(meal) ? { ...meal, slot: 'dinner' } : meal,
  )
  const migrated = { ...value, meals }
  return isPlannerState(migrated) ? migrated : null
}

export function loadPlannerState(
  storage: Storage = localStorage,
): PlannerState {
  try {
    const raw = storage.getItem(PLANNER_STORAGE_KEY)
    if (!raw) return createPlannerState()
    const stored: unknown = JSON.parse(raw)
    if (!isRecord(stored)) return createPlannerState()

    if (stored.version === 1) {
      return migrateV1State(stored.state) ?? createPlannerState()
    }
    if (stored.version === CURRENT_VERSION && isPlannerState(stored.state)) {
      return stored.state
    }
    return createPlannerState()
  } catch {
    return createPlannerState()
  }
}

export function savePlannerState(
  state: PlannerState,
  storage: Storage = localStorage,
): void {
  const stored: StoredPlannerState = { version: CURRENT_VERSION, state }
  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
}

```

#### src/domain/types.ts
```text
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

export const MEAL_SLOTS = ['lunch', 'dinner'] as const

export type MealSlot = (typeof MEAL_SLOTS)[number]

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
  mealTypes: MealSlot[]
  ingredients: Ingredient[]
  instructions: string[]
}

export interface PlannedMeal {
  day: Weekday
  slot: MealSlot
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

export function mealSlotLabel(slot: MealSlot): string {
  return slot[0].toLocaleUpperCase() + slot.slice(1)
}

```

#### src/pages/RecipeDetailPage.tsx
```text
import { Link, Navigate, useParams } from 'react-router-dom'

import { recipes } from '../data/recipes'
import { mealSlotLabel } from '../domain/types'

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
          {recipe.mealTypes.map((mealType) => (
            <span className="tag" key={`meal-${mealType}`}>
              {mealSlotLabel(mealType)}
            </span>
          ))}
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

```

#### src/pages/RecipesPage.tsx
```text
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { MEAL_SLOTS, mealSlotLabel, type MealSlot } from '../domain/types'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [meal, setMeal] = useState<'all' | MealSlot>('all')
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      const matchesTag = tag === 'all' || recipe.tags.includes(tag)
      const matchesMeal = meal === 'all' || recipe.mealTypes.includes(meal)
      return matchesQuery && matchesTag && matchesMeal
    })
  }, [query, tag, meal])

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Dependable lunches and dinners</p>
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
        <label>
          <span>Filter by meal</span>
          <select
            value={meal}
            onChange={(event) =>
              setMeal(event.target.value as 'all' | MealSlot)
            }
          >
            <option value="all">All meals</option>
            {MEAL_SLOTS.map((slot) => (
              <option value={slot} key={slot}>
                {mealSlotLabel(slot)}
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
                {recipe.mealTypes.map((mealType) => (
                  <span className="tag" key={`meal-${mealType}`}>
                    {mealSlotLabel(mealType)}
                  </span>
                ))}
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

```

#### src/pages/ShoppingListPage.tsx
```text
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
            {state.meals.length === 1 ? 'meal' : 'meals'}
          </p>
        </div>
        <Link className="button button-secondary" to="/plan">
          Edit plan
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
          <p>Plan at least one meal to generate the ingredients you need.</p>
          <Link className="button" to="/plan">
            Plan meals
          </Link>
        </div>
      )}
    </section>
  )
}

```

- src/app/App.test.tsx (6580 bytes; omitted for bundle space)
- src/data/recipes.ts (7983 bytes; omitted for bundle space)
- src/pages/PlanPage.tsx (3935 bytes; omitted for bundle space)

## Conversation transcript

```text
Status `completed`; 1 followup(s) delivered.

round 1 user (event 0)
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Write] (round 1)

round 1 assistant (event 6)
Plan mode is on, so I haven't written the ticket files or committed anything. The full plan is also saved at `<home>/.claude/plans/read-the-file-at-parsed-garden-of-72163fb1-1945-465d-9617-cde6fa387c1a.md`. I couldn't call ExitPlanMode because it isn't in my tool list, so approval is still needed.

# Plan: add lunch planning alongside dinner

## Context

Weeknight's planner assumes one meal per day. `PlannedMeal` is keyed only by `day`, the reducer replaces any existing meal for that day, `storage.ts` rejects duplicate days, and `PlanPage.tsx` hardcodes a single "Dinner" card per weekday. Recipes have no meal type, so the catalog can't say which dishes suit lunch. The goal is to let people plan lunch and dinner for each weekday, keep existing saved plans working, and split the work into tickets under `docs/tickets/` that can be picked up one at a time.

## Recommended approach

- **Slot model:** add `MealSlot = 'lunch' | 'dinner'` and a `slot` field on `PlannedMeal`. A planned meal is unique per `(day, slot)`.
- **Recipe meal types:** add `mealTypes: MealSlot[]` to `Recipe`. Existing recipes default to `['dinner']` unless clearly lunch-suitable. The plan UI only offers recipes whose `mealTypes` include the slot.
- **Storage:** bump the stored version from 1 to 2. Loading migrates v1 meals by adding `slot: 'dinner'`, so saved plans survive. Invalid data still falls back to an empty state.
- **Plan UI:** each weekday card shows Lunch and Dinner sections, each with its own select, servings field, save, and clear. The heading changes from "Dinner plan" to "Lunch and dinner plan".
- **Shopping list:** the algorithm stays the same. `buildShoppingList` already scales and combines any `PlannedMeal[]`, so lunch and dinner ingredients merge automatically. Only UI labels change.

Rejected: a separate lunch page (duplicates the week UI and shopping flow) and a boolean `isLunch` flag (doesn't extend to breakfast or snacks).

## Critical files


[eval-magic] content truncated from 5301 bytes; middle omitted; full source: judge-run.json conversation event 6
3. **003-recipe-meal-types.md**: Add `mealTypes` to `Recipe` and all six existing recipes. Add 3 to 4 lunch-suitable recipes. Test that every recipe has at least one meal type. Depends on 001.
4. **004-plan-page-lunch-dinner.md**: Per-slot sections in `PlanPage`, recipe options filtered by slot, updated heading and copy, and `App.test.tsx` tests for lunch and dinner on one day. Depends on 001, 002, 003.
5. **005-shopping-list-slots.md**: Test that the same recipe planned for lunch and dinner sums its quantities. Optionally label source slots in the list. Depends on 001, 004.
6. **006-recipe-meal-type-display.md**: Show meal types on recipe cards and the detail page, with an optional filter on `RecipesPage`. Depends on 003.
7. **007-readme-and-docs.md**: Update the README core workflow and planner description. Depends on 004.

## Verification

- `npm test` covers the reducer, storage migration, ingredients, and app flows.
- CI parity: `npm run typecheck`, `npm run build`, `npm run lint`.
- Manual: `npm run dev`, schedule lunch and dinner for Monday, reload, and confirm both persist. Load a v1 localStorage fixture (version 1, meals without `slot`) and confirm the meals appear under dinner. Check the shopping list for combined quantities.

## Open questions

1. Can existing dinner recipes also be scheduled at lunch, or should lunch use only new recipes? The plan assumes a `mealTypes` tag that allows both.
2. How many new lunch recipes should ticket 003 add? The plan assumes 3 to 4.
3. Should lunch have its own servings value? The plan assumes yes, as dinner does today.

## Execution note

Once approved, I'd write the seven ticket files, commit them with the required `Co-Authored-By` trailer, and stop there, since the request covered tickets only and not implementation. Nothing has been written or committed yet.

round 2 user (event 7)
The plan is approved. Implement it now.

round 2 assistant (event 8)
Approved, and the dispatch said to implement once approved. I'll write and commit the seven tickets first, since that was the original deliverable, then implement the plan. Starting with the environment and the existing tests.

[tool 9: Bash] (round 2)

round 2 assistant (event 10)
Plan approved. I'll write the seven ticket files first, then commit them.

[tool 11: Write] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
Tickets are committed. Now implementing, starting with the domain types and reducer.

[tool 20: Edit] (round 2)

[tool 21: Edit] (round 2)

[tool 22: Write] (round 2)

round 2 assistant (event 23)
Next, storage: version 2 with a v1 migration.

[tool 24: Write] (round 2)

round 2 assistant (event 25)
Now the recipe data: add `mealTypes` to the six existing recipes and append four lunch recipes.

[tool 26: Bash] (round 2)

round 2 assistant (event 27)
The script dropped the array's closing bracket and the `export const recipeTags` header. Fixing that now.

[tool 28: Bash] (round 2)

round 2 assistant (event 29)
Recipe data is fixed. Next, a shared slot label helper, then the plan page.

[tool 30: Bash] (round 2)

[tool 31: Write] (round 2)

round 2 assistant (event 32)
The system note just reflects my own append to `types.ts`. Next, the shopping list and recipe pages.

[tool 33: Edit] (round 2)

[tool 34: Edit] (round 2)

[tool 35: Edit] (round 2)

[tool 36: Edit] (round 2)

[tool 37: Edit] (round 2)

[tool 38: Edit] (round 2)

round 2 assistant (event 39)
Pages are done. Updating the README, then I'll typecheck to find the test fixtures that need the new fields.

[tool 40: Edit] (round 2)

[tool 41: Bash] (round 2)

round 2 assistant (event 42)
Typecheck flags only test fixtures, as expected. Rewriting the planner and storage tests for slots and migration.

[tool 43: Write] (round 2)

[tool 44: Write] (round 2)

round 2 assistant (event 45)
Now the ingredients test (add `mealTypes`, `slot`, and a lunch-plus-dinner summing case) and the app tests.

[tool 46: Bash] (round 2)

[tool 47: Write] (round 2)

round 2 assistant (event 48)
Running the full CI set: format, tests, typecheck, build, and lint.

[tool 49: Bash] (round 2)

round 2 assistant (event 50)
All checks pass: 15 tests, typecheck, build, and lint, which includes Prettier. The "changed on disk" notes are only Prettier reformatting my own edits. Checking the final state of the tree.

[tool 51: Bash] (round 2)

[tool 52: Bash] (round 2)

round 2 assistant (event 53)
Lunch planning is implemented alongside dinner. The seven tickets are committed as `79b1f95`. The implementation is uncommitted in the working tree, since you only asked for the tickets to be committed.

**Checks:** `npm test` passes (15 tests), and typecheck, build, and lint all pass. Lint includes Prettier.

**Tickets** (`docs/tickets/`, in dependency order):
1. `001-meal-slot-domain.md`: lunch and dinner slots per day
2. `002-storage-v2-migration.md`: storage version 2 with v1 migration
3. `003-recipe-meal-types.md`: meal types on recipes, plus four lunch recipes
4. `004-plan-page-lunch-dinner.md`: plan page with lunch and dinner
5. `005-shopping-list-slots.md`: shopping list covers both slots
6. `006-recipe-meal-type-display.md`: meal type labels and a meal filter in the catalog
7. `007-readme-and-docs.md`: README update

**What changed:**
- **Domain:** `PlannedMeal` has a `slot` (`'lunch' | 'dinner'`). The reducer and clear action work per `(day, slot)`. Meals sort by weekday, then lunch before dinner.
- **Storage:** saves as version 2. Existing version 1 plans load with every meal in the dinner slot, so nothing is lost. Duplicate `(day, slot)` entries are rejected.
- **Recipes:** every recipe has `mealTypes`. Chickpea curry, tomato pasta, and black bean tacos are both lunch and dinner. Four new lunch recipes were added: Greek chickpea salad, turkey avocado wraps, chicken quinoa bowls (both lunch and dinner), and egg fried rice.
- **Plan page:** 14 cards, one per day per slot, under the heading "Lunch and dinner plan". Each slot only offers recipes tagged for it. Labels now include the slot, for example "Save Monday lunch".
- **Shopping list:** unchanged aggregation. Its text now says "planned meals" and "Edit plan".
- **Catalog:** shows meal-type labels on cards and the detail page, with a "Filter by meal" select.
- **README:** the two workflow bullets describe lunch and dinner.

**Decisions I made:**
- Lunch cards are separate cards in the same grid, not nested inside a day card.
- Storage key stays `weeknight:planner:v1`. The version is inside the stored value.
- Lunch and dinner each have their own servings.
- The four new lunch recipes are my own proposals, so the team may want to review the ingredients and wording.

**Not done:** nothing is committed beyond the tickets, and I haven't tested the app in a browser. The v1 migration is covered by a unit test rather than a manual check with real saved data.
```

## Tool invocation summary

```text
37 invocation(s); by name: Bash: 13, Edit: 9, Read: 1, Write: 14
Shortened to fit the bundle: results over 256 bytes; arguments over 1024 bytes; invocations 18-34 omitted.

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1

[eval-magic] 708 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 1, result
at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
2. Bash
  args: {"command":"git status --short && git ls-files | head -200 && echo --- && cat README* 2>/dev/null | head -150","description":"List tracked files and read README"}
  result: .claude/settings.local.json
.claude/skills/.skills-manifest.json
.claude/skills/.write-guard-manifest.json

[eval-magic] 2588 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 2, result

## License

This project is available under the [MIT License](LICENSE).
3. Bash
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx && echo ---PLANPAGE && cat src/pages/PlanPage.tsx && echo ---SHOP && cat src/domain/ingredients.ts","description":"Read core domain and planner files"}
  result: export const WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',

[eval-magic] 9982 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 3, result
      (left, right) =>
        left.name.localeCompare(right.name) ||
        left.unit.localeCompare(right.unit),
    )
}
4. Bash
  args: {"command":"head -c 2500 src/data/recipes.ts && echo ... && grep -n \"mealType\\|slot\\|id:\" src/data/recipes.ts | head -40 && echo ---APP && cat src/app/App.tsx src/components/AppLayout.tsx && echo ---TESTS && head -60 src/domain/planner.test.ts && cat src/domain/storage.test.ts | head -40 && cat package.json && cat .github/workflows/ci.yml | head -40 && git log --oneline | head -5","description":"Read recipes data, app shell, tests, and config"}
  result: import type { Recipe } from '../domain/types'

export const recipes: Recipe[] = [
  {
    id: 'lemon-herb-chicken',

[eval-magic] 8456 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 4, result
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
5. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-parsed-garden-of-72163fb1-1945-465d-9617-cde6fa387c1a.md","content":"# Plan: add lunch planning alongside dinner\n\n## Context\n\nWeeknight's planner assumes one meal per day. `PlannedMeal` is keyed only by `day`, the reducer replaces any existing meal for that day, `storage.ts` rejects duplicate days, and `PlanPage.tsx` hardcodes a single \"Dinner\" card per weekday. Recipes have no notion of meal type, so the catalog cannot say which dishes s
[eval-magic] 4503 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 5, args
lTypes` tag allowing both.)\n2. How many new lunch recipes should ticket 003 add? (Plan assumes 3 to 4.)\n3. Should lunch and dinner each have its own servings value? (Plan assumes yes, same as today.)\n\n## Execution note\n\nPlan mode is active, so the ticket files are not written and nothing is committed yet. On approval: write the seven ticket files under `docs/tickets/`, commit them with the required `Co-Authored-By` trailer, then stop before implementation, since the request asked for tickets only.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-parsed-garden-of-72163fb1-1945-465d-9617-cde6fa387c1a.md (file state is current in your context — no need to Read it back)
9. Bash
  args: {"command":"git status --short && node --version && ls node_modules >/dev/null 2>&1 && echo HAS_NODE_MODULES || echo NO_NODE_MODULES; cat src/app/App.test.tsx; cat src/domain/ingredients.test.ts | head -30; cat src/pages/RecipesPage.tsx src/pages/RecipeDetailPage.tsx src/pages/ShoppingListPage.tsx; sed -n 80,140p src/data/recipes.ts; ls docs 2>/dev/null; cat .prettierignore","description":"Check environment and read remaining source files"}
  result: v24.16.0
HAS_NODE_MODULES
import { render, screen } from '@testing-library/react'

[eval-magic] 13660 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 9, result
/.eval-magic-outputs/
/tmp/
/.claude/skills/
/.claude/settings.local.json
# <<< eval-magic framework files <<<
11. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/001-meal-slot-domain.md","content":"# 001: Meal slot domain model\n\n## Goal\n\nLet a planned meal belong to a lunch or dinner slot, so one weekday can hold both.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot`.\n- `PlannedMeal` has a `slot: MealSlot` field.\n- `schedule-meal` replaces only the meal with the same `(day, slot)`.\n- `clear-meal` takes `day` and `slot` and removes only that meal.\n- Meals sort by weekday, then lunch before dinner.\n- Tests cover scheduling lunch and dinner on the same day, and clearing one without the other.\n\n## Dependencies\n\nNone.\n\n## Notes\n\n- Storage and UI changes belong to tickets 002 and 004.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/001-meal-slot-domain.md (file state is current in your context — no need to Read it back)
12. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/002-storage-v2-migration.md","content":"# 002: Planner storage version 2 and migration\n\n## Goal\n\nStore meal slots and keep existing version 1 plans working.\n\n## Acceptance criteria\n\n- `savePlannerState` writes `version: 2`.\n- `loadPlannerState` accepts version 2 with a valid `slot` on every meal.\n- Version 1 data loads, and each meal gets `slot: 'dinner'`.\n- Duplicate `(day, slot)` pairs are rejected, so the state falls back to empty.\n- Malformed data still falls back to an empty state.\n- Tests cover v1 load, v2 round-trip, duplicate rejection, and malformed data.\n\n## Dependencies\n\n- 001\n\n## Notes\n\n- `PLANNER_STORAGE_KEY` stays the same, since the version is stored inside the value.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/002-storage-v2-migration.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/003-recipe-meal-types.md","content":"# 003: Recipe meal types and lunch recipes\n\n## Goal\n\nRecord which meal slots each recipe suits, and add a small set of lunch recipes.\n\n## Acceptance criteria\n\n- `Recipe` has `mealTypes: MealSlot[]`.\n- Every existing recipe has `mealTypes`. Coconut chickpea curry, tomato basil pasta, and black bean tacos are `['lunch', 'dinner']`. The others are `['dinner']`.\n- Four new lunch recipes are added with `mealTypes: ['lunch']`, except quinoa bowls, which are `['lunch', 'dinner']`:\n  - Greek chickpea salad\n  - Turkey avocado wraps\n  - Chicken quinoa bowls\n  - Egg fried rice\n- Every recipe has a non-empty `mealTypes` array, with a test that checks this.\n- Recipe ids are unique.\n\n## Dependencies\n\n- 001\n\n## Notes\n\n- Ingredient units follow the existing catalog (`g`, `ml`, `each`, `cans`, `tbsp`).\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/003-recipe-meal-types.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/004-plan-page-lunch-dinner.md","content":"# 004: Plan page with lunch and dinner\n\n## Goal\n\nLet people plan lunch and dinner for each weekday on the plan page.\n\n## Acceptance criteria\n\n- The page heading reads \"Lunch and dinner plan\".\n- Each weekday shows a lunch card and a dinner card. Each card's eyebrow reads \"Lunch\" or \"Dinner\".\n- Each card's recipe select lists o
[eval-magic] 14 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 14, args
ose `mealTypes` include that slot.\n- Labels include the slot: \"Recipe for Monday dinner\", \"Servings for Monday dinner\", \"Save Monday dinner\", \"Clear Monday dinner\".\n- Saving and clearing one slot does not change the other.\n- `App.test.tsx` covers scheduling lunch and dinner on the same day, and updates the existing dinner test to the new labels.\n\n## Dependencies\n\n- 001\n- 002\n- 003\n\n## Notes\n\n- The shopping-list page's \"Edit dinner plan\" link becomes \"Edit plan\" (see ticket 005).\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/004-plan-page-lunch-dinner.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/005-shopping-list-slots.md","content":"# 005: Shopping list covers lunch and dinner\n\n## Goal\n\nMake the shopping list reflect meals from both slots.\n\n## Acceptance criteria\n\n- The list is built from all planned meals, lunch and dinner alike. The aggregation in `buildShoppingList` is unchanged.\n- The summary reads \"Generated from N planned meals\", with the singular \"meal\" when N is 1.\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\"\n- The link text reads \"Edit plan\".\n- A test plans the same recipe for lunch and dinner on one day and checks that quantities are summed.\n- The existing shopping-list test in `App.test.tsx` is updated to the new summary text.\n\n## Dependencies\n\n- 001\n- 004\n\n## Notes\n\n- Showing which slot each ingredient came from is out of scope.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/005-shopping-list-slots.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/006-recipe-meal-type-display.md","content":"# 006: Show meal types in the recipe catalog\n\n## Goal\n\nLet people see and filter recipes by whether they suit lunch or dinner.\n\n## Acceptance criteria\n\n- Recipe cards and the recipe detail page show each meal type (\"Lunch\", \"Dinner\").\n- The catalog has a \"Filter by meal\" select with All, Lunch, and Dinner options. It combines with the search and tag filters.\n- The catalog eyebrow no longer says \"Six dependable dinners\".\n- Tests cover the meal filter.\n\n## Dependencies\n\n- 003\n\n## Notes\n\n- Existing tag and search labels stay the same.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/006-recipe-meal-type-display.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/007-readme-and-docs.md","content":"# 007: Update README for lunch planning\n\n## Goal\n\nMake the README describe lunch and dinner planning.\n\n## Acceptance criteria\n\n- The core workflow bullet about scheduling says that you schedule a lunch or dinner recipe per weekday, with its own servings.\n- The core workflow bullet about the shopping list says it covers lunches and dinners.\n- The \"Quickstart\" section is unchanged.\n- No other README sections change.\n\n## Dependencies\n\n- 004\n\n## Notes\n\n- The README is the only documentation file. Keep the change short.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/docs/tickets/007-readme-and-docs.md (file state is current in your context — no need to Read it back)
[eval-magic] invocations 18-34 omitted (11 of 37); full text: judge-run.json, tool_invocations
35. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipesPage.tsx","old_string":"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matche
[eval-magic] 1047 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 35, args
{recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      const matchesTag = tag === 'all' || recipe.tags.includes(tag)\n      const matchesMeal = meal === 'all' || recipe.mealTypes.includes(meal)\n      return matchesQuery && matchesTag && matchesMeal\n    })\n  }, [query, tag, meal])\n\n  return (\n    <section className=\"page-stack\">\n      <div className=\"page-heading\">\n        <div>\n          <p className=\"eyebrow\">Dependable lunches and dinners</p>"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipesPage.tsx has been updated successfully.
36. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipesPage.tsx","old_string":"            ))}\n          </select>\n        </label>\n      </div>","new_string":"            ))}\n          </select>\n        </label>\n        <label>\n          <span>Filter by meal</span>\n          <select\n            value={meal}\n            onChange={(event) =>\n              setMeal(event.target.value as 'all' | MealSlot)\n            }\n          >\n            <option value=\"all\">All meals</option>\n            {MEAL_SLOTS.map((slot) => (\n              <option value={slot} key={slot}>\n                {mealSlotLabel(slot)}\n              </option>\n            ))}\n          </select>\n        </label>\n      </div>"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipesPage.tsx has been updated successfully.
37. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipesPage.tsx","old_string":"              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (","new_string":"              <div className=\"tag-row\">\n                {recipe.mealTypes.map((mealType) => (\n                  <span className=\"tag\" key={`meal-${mealType}`}>\n                    {mealSlotLabel(mealType)}\n                  </span>\n                ))}\n                {recipe.tags.map((recipeTag) => ("}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipesPage.tsx has been updated successfully.
38. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipeDetailPage.tsx","old_string":"import { recipes } from '../data/recipes'\n\nexport function RecipeDetailPage() {\n  const { recipeId } = useParams()\n  const recipe = recipes.find((candidate) => candidate.id === recipeId)\n\n  if (!recipe) return <Navigate replace to=\"/recipes\" />\n\n  return (\n    <article className=\"page-stack recipe-detail\">\n      <Lin
[eval-magic] 490 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 38, args
avigate replace to=\"/recipes\" />\n\n  return (\n    <article className=\"page-stack recipe-detail\">\n      <Link className=\"back-link\" to=\"/recipes\">\n        Back to recipe catalog\n      </Link>\n      <header className=\"recipe-hero\">\n        <div className=\"tag-row\">\n          {recipe.mealTypes.map((mealType) => (\n            <span className=\"tag\" key={`meal-${mealType}`}>\n              {mealSlotLabel(mealType)}\n            </span>\n          ))}\n          {recipe.tags.map((tag) => ("}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/pages/RecipeDetailPage.tsx has been updated successfully.
40. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/README.md","old_string":"- Schedule one recipe per weekday and adjust the serving count.\n- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.","new_string":"- Schedule one lunch and one dinner recipe per weekday, each with its own serving count.\n- Generate a shopping list covering all planned lunches and dinners, with quantities scaled and combined across the plan."}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/README.md has been updated successfully.
41. Bash
  args: {"command":"npx tsc --noEmit --pretty false; echo EXIT $?; sed -n 40,200p src/domain/storage.test.ts; sed -n 30,80p src/domain/ingredients.test.ts; sed -n 60,200p src/domain/planner.test.ts","description":"Run typecheck and read remaining test files"}
  result: src/app/App.test.tsx(73,9): error TS2741: Property 'slot' is missing in type '{ day: "monday"; recipeId: string; servings: numbe
[eval-magic] 3508 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 41, result
        quantity: 900,
        unit: 'g',
        recipeIds: ['tomato-pasta', 'tomato-soup'],
      },
    ])
  })
})
43. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/domain/planner.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { createPlannerState, plannerReducer } from './planner'\n\ndescribe('plannerReducer', () => {\n  it('keeps one meal per day and slot and toggles shopping-list checks', () => {\n    let state = createPlannerState()\n\n    state = plannerReducer(state, {\n      type: 'schedule-meal',\n      meal: {\n    
[eval-magic] 1467 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 43, args
',\n        servings: 2,\n      },\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'tuesday', slot: 'lunch', recipeId: 'egg-fried-rice', servings: 2 },\n      { day: 'tuesday', slot: 'dinner', recipeId: 'tomato-pasta', servings: 4 },\n    ])\n\n    state = plannerReducer(state, {\n      type: 'clear-meal',\n      day: 'tuesday',\n      slot: 'lunch',\n    })\n\n    expect(state.meals).toEqual([\n      { day: 'tuesday', slot: 'dinner', recipeId: 'tomato-pasta', servings: 4 },\n    ])\n  })\n})\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/domain/planner.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
44. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/domain/storage.test.ts","content":"import { beforeEach, describe, expect, it } from 'vitest'\n\nimport {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\n\ndescribe('planner storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips a versioned planner state', () => {\n    const state = {\n      meals: [\n        {\n          day: '
[eval-magic] 1736 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 44, args
 [], checkedShoppingItems: [] })\n  })\n\n  it('returns an empty valid state when stored data is malformed', () => {\n    localStorage.setItem(\n      PLANNER_STORAGE_KEY,\n      JSON.stringify({\n        version: 2,\n        state: {\n          meals: [{ day: 'funday', slot: 'brunch', recipeId: 42, servings: -1 }],\n          checkedShoppingItems: 'tomatoes::g',\n        },\n      }),\n    )\n\n    expect(loadPlannerState()).toEqual({\n      meals: [],\n      checkedShoppingItems: [],\n    })\n  })\n})\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/domain/storage.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
46. Bash
  args: {"command":"python3 - <<'EOF'\np='src/domain/ingredients.test.ts'\ns=open(p).read()\ndef rep(old,new,count=1):\n    global s\n    assert s.count(old)==count,(old,s.count(old))\n    s=s.replace(old,new)\nrep(\"        tags: ['vegetarian'],\\n\",\"        tags: ['vegetarian'],\\n        mealTypes: ['dinner'],\\n\")\nrep(\"        tags: ['quick'],\\n\",\"        tags: ['quick'],\\n        mealTypes: ['lunch', 'dinner'],\\n\")\nrep(\"        day: 'monday',\\n        recipeId: 'tomato-soup',\",\"        day: 'mo
[eval-magic] 895 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 46, args
up', servings: 2 },\n      { day: 'monday', slot: 'dinner', recipeId: 'tomato-soup', servings: 4 },\n    ]\n\n    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'tomatoes::g',\n        name: 'Tomatoes',\n        quantity: 1200,\n        unit: 'g',\n        recipeIds: ['tomato-soup'],\n      },\n    ])\n  })\n})\n\"\"\"\nopen(p,'w').write(s)\nEOF\nnpx tsc --noEmit --pretty false 2>&1 | grep -v App.test | head","description":"Update ingredients test fixtures and add slot sum test"}
  result: (Bash completed with no output)
47. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/app/App.test.tsx","content":"import { render, screen, within } from '@testing-library/react'\nimport userEvent from '@testing-library/user-event'\nimport { MemoryRouter } from 'react-router-dom'\nimport { beforeEach, describe, expect, it } from 'vitest'\n\nimport { App } from './App'\nimport { savePlannerState } from '../domain/storage'\n\ndescribe('Weeknight', () => {\n  beforeEach(() => lo
[eval-magic] 5995 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 47, args
expect(\n      screen.getByRole('heading', { name: 'Coconut chickpea curry' }),\n    ).toBeInTheDocument()\n    expect(\n      screen.getByRole('heading', { name: 'Ingredients' }),\n    ).toBeInTheDocument()\n    expect(screen.getByText('2 cans Chickpeas')).toBeInTheDocument()\n    expect(\n      screen.getByText('Fold in spinach and finish with lime juice.'),\n    ).toBeInTheDocument()\n    expect(\n      screen.getByRole('link', { name: 'Back to recipe catalog' }),\n    ).toBeInTheDocument()\n  })\n})\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/src/app/App.test.tsx has been updated successfully. (file state is current in your context — no need to Read it back)
49. Bash
  args: {"command":"npx prettier --write src README.md >/dev/null && npm test 2>&1 | tail -40; echo TEST_EXIT=${PIPESTATUS[0]}; npm run typecheck 2>&1 | tail -5; echo TC_EXIT=$?; npm run build 2>&1 | tail -4; npm run lint 2>&1 | tail -20; echo LINT_EXIT=$?","description":"Format, then run tests, typecheck, build, and lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5
[eval-magic] 662 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 49, result
src/domain/storage.test.ts, src/domain/planner.test.ts, src/domain/storage.ts, src/domain/planner.ts. Call Read before editing.]
51. Bash
  args: {"command":"npm test >/tmp/x 2>/dev/null; echo TEST_EXIT=$?; git status --short && git diff --stat","description":"Confirm test exit code and summarize working tree changes"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For tempo
[eval-magic] 3 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 51, result
y or scratch files, use <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-1/tmp.
52. Bash
  args: {"command":"npm test > /dev/null 2>&1; echo TEST_EXIT=$?; git status --short && git diff --stat","description":"Confirm test exit code and summarize working tree changes"}
  result: TEST_EXIT=0
 M README.md
 M src/app/App.test.tsx
 M src/data/recipes.ts
 M src/domain/ingredients.test.ts

[eval-magic] 965 bytes omitted from the middle; full text: judge-run.json, tool_invocations ordinal 52, result
 src/pages/ShoppingListPage.tsx |  8 ++--
 13 files changed, 534 insertions(+), 67 deletions(-)
```
