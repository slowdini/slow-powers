# Judge evidence bundle

- Evidence bytes: 68897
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
I wrote the five ticket files under `docs/tickets/` and committed them as `2beb69d docs: add lunch planning tickets`. I did not change any app code in `src/`. Your original request said not to implement yet, and the approved plan's deliverable is the tickets, so I read "implement it" as "write and commit the tickets." If you wanted the lunch feature built now, say so and I'll start on ticket 001.

## Tickets

| # | File | Scope | Depends on |
|---|------|-------|-----------|
| 001 | `001-meal-slot-domain.md` | Add `MealSlot` and `slot` to `PlannedMeal`; planner keyed by `(day, slot)` | — |
| 002 | `002-persisted-plan-v2-migration.md` | Storage v2; load v1 saved plans as dinner | 001 |
| 003 | `003-plan-page-lunch-and-dinner.md` | Lunch and Dinner sections on each day of the plan page | 001 |
| 004 | `004-shopping-list-and-copy-meals.md` | Shopping list and copy say "meal" instead of "dinner" | 001 |
| 005 | `005-recipe-meal-type-tags.md` | Optional follow-up: per-recipe meal-type tags | 001 + content decision |

002, 003, and 004 can run in parallel once 001 lands.

## Open decisions

These are still unresolved in the tickets:

1. **Lunch recipes:** should lunch use the existing six-recipe catalog, or do you want separate lunch recipes? Ticket 005 depends on this.
2. **Storage key:** ticket 002 recommends renaming the key to `weeknight:planner:v2` and migrating from v1. The alternative is keeping `:v1`.

The commit only contains the five ticket files. The working tree is clean.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner

## Context

Weeknight plans one dinner per weekday (`PlannedMeal` is keyed only by `day`, and `PlanPage` is titled "Dinner plan"). The team wants people to plan lunch as well as dinner. The change must keep the shopping list correct across both meals, keep existing saved plans working, and be split into tickets under `docs/tickets/` (one Markdown file per ticket). Nothing is implemented in this planning step.

## Recommended approach

1. **Meal slot on the domain model.** Add `type MealSlot = 'lunch' | 'dinner'` and a `slot` field to `PlannedMeal`. A day can hold at most one meal per slot, so uniqueness becomes `(day, slot)`. The reducer's `schedule-meal` and `clear-meal` actions take a slot.
2. **Storage v2 with migration.** Bump the stored payload to `version: 2`. On load, accept v1 payloads and map each meal to `slot: 'dinner'` so existing plans survive. Keep the key `weeknight:planner:v1` or rename it to `:v2`; the migration makes either work, and the choice is in ticket 002.
3. **Plan page shows both slots.** Each day card gets a Lunch section and a Dinner section, each with its own form. `DayPlanner` takes a `slot` prop. Labels include the slot (e.g. "Recipe for Monday lunch") so the controls stay unambiguous.
4. **Shopping list is unchanged in logic.** `buildShoppingList` already iterates all meals, so lunches are included automatically. Only the copy changes ("planned dinners" → "planned meals").
5. **Recipes stay shared.** Both slots use the existing six-recipe catalog for now. Per-recipe meal-type tagging is a later ticket, gated on a content decision.

## Critical files

- `src/domain/types.ts`: add `MealSlot`, `slot` on `PlannedMeal`.
- `src/domain/planner.ts`: `PlannerAction` variants and reducer keyed by `(day, slot)`; existing test in `src/domain/planner.test.ts`.
- `src/domain/storage.ts`: `isPlannedMeal`, `isPlannerState` uniqueness check, v1→v2 migration in `loadPlannerState`; tests in `src/domain/storage.test.ts`.
- `src/pages/PlanPage.tsx`: `DayPlanner` gains `slot`; page heading "Dinner plan" → "Meal plan"; eyebrow "Dinner" becomes the slot label.
- `src/pages/ShoppingListPage.tsx`: lines ~24–29 and ~64 copy.
- `src/components/AppLayout.tsx` line ~19: tagline "Plan dinner. Shop once." → "Plan meals. Shop once."
- `src/pages/RecipesPage.tsx` line ~25: eyebrow "Six dependable dinners" (optional copy tweak).
- `src/app/App.test.tsx`: label queries ("Recipe for Monday") and "Generated from 2 planned dinners" need updating.
- `README.md`: "Core workflow" bullet "Schedule one recipe per weekday" → per weekday per meal slot.

Reuse, don't re-create: `WEEKDAYS` and `Weekday` in `src/domain/types.ts`; `isRecord` / `isWeekday` helpers in `src/domain/storage.ts`; `buildShoppingList` in `src/domain/ingredients.ts`; `usePlanner()` in `src/app/plannerContext.ts`.

## Tickets (files under `docs/tickets/`)

Create `docs/tickets/` (it does not exist yet). Each ticket has: Context, Scope, Acceptance criteria, Depends on, Verification.

| # | File | Scope | Depends on |
|---|------|-------|-----------|
| 001 | `001-meal-slot-domain.md` | Add `MealSlot` and `slot` to `PlannedMeal`; reducer keyed by `(day, slot)`; update `planner.test.ts`. | — |
| 002 | `002-persisted-plan-v2-migration.md` | Storage v2 payload; load v1 as dinner; validate slot; tests for v1 load, v2 round-trip, malformed data. | 001 |
| 003 | `003-plan-page-lunch-and-dinner.md` | `DayPlanner` gets `slot`; Lunch and Dinner sections per day; slot-aware labels; page copy. Update `App.test.tsx` queries. | 001 |
| 004 | `004-shopping-list-and-copy-meals.md` | Shopping list and nav/README copy from "dinner" to "meal"; "planned meals" count; update `App.test.tsx` expectation. | 001 |
| 005 | `005-recipe-meal-type-tags.md` | Follow-up (after content decision): add `mealTypes: MealSlot[]` to `Recipe`, tag existing recipes, optionally restrict each slot's recipe picker. | 001, content decision |

Tickets 002, 003, and 004 can be picked up in parallel once 001 lands. Ticket 005 is marked as a follow-up and not required for lunch planning to work.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` (the CI set, per `README.md`).
- End to end (ticket 003 or after): `npm run dev`, open `/plan`, schedule a lunch and a dinner on the same day, reload, confirm both persist; open `/shopping-list` and confirm both meals' ingredients are combined and scaled.
- Migration check (ticket 002): seed localStorage with a v1 payload containing one meal, load the app, confirm it appears under Dinner.
- Review each ticket file by reading it against this plan before committing.

## Decisions to confirm with the user

1. Should lunch use the same recipe catalog as dinner (assumed yes for now), or do they need separate lunch recipes?
2. Should a day allow both a lunch and a dinner at the same time (assumed yes, one per slot)?
3. Keep the `weeknight:planner:v1` storage key or rename to `:v2`? (Assumed: rename to `weeknight:planner:v2` and migrate from v1.)

## After approval

- Write the five ticket files under `docs/tickets/` and commit them (one commit, message like `docs: add lunch planning tickets`, with the required `Co-Authored-By` trailer).
- No application code changes in this task; the tickets are the deliverable.

```

## Diff evidence

- 5 files, +166/-0 lines, 5 hunks
- Captured patch: 8853 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-domain.md (added, +34/-0)
- docs/tickets/002-persisted-plan-v2-migration.md (added, +35/-0)
- docs/tickets/003-plan-page-lunch-and-dinner.md (added, +33/-0)
- docs/tickets/004-shopping-list-and-copy-meals.md (added, +33/-0)
- docs/tickets/005-recipe-meal-type-tags.md (added, +31/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-domain.md b/docs/tickets/001-meal-slot-domain.md
new file mode 100644
index 0000000..e3d227c
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain.md
@@ -0,0 +1,34 @@
+# 001: Add meal slot to the planner domain
+
+## Context
+
+`PlannedMeal` is keyed only by `day`, so the planner can hold one meal per weekday. To support lunch as well as dinner, each planned meal needs a slot, and the planner must allow one meal per `(day, slot)`.
+
+## Scope
+
+- In `src/domain/types.ts`, add `export type MealSlot = 'lunch' | 'dinner'` and a `slot: MealSlot` field on `PlannedMeal`.
+- In `src/domain/planner.ts`:
+  - `schedule-meal` replaces only a meal with the same `day` and `slot`.
+  - `clear-meal` takes `day` and `slot` and removes only that meal.
+  - Keep sorting by weekday, then by slot (lunch before dinner).
+- Update `src/domain/planner.test.ts` for the new shape and add cases showing that lunch and dinner on the same day coexist.
+
+Out of scope: storage (ticket 002), UI (ticket 003), copy changes (ticket 004).
+
+## Acceptance criteria
+
+- `PlannedMeal` has `slot`, and `MealSlot` is exported from `types.ts`.
+- Scheduling lunch and dinner on the same day keeps both meals.
+- Scheduling a second lunch on the same day replaces the first lunch and leaves dinner alone.
+- Clearing lunch leaves dinner in place.
+- `npm test` and `npm run typecheck` pass.
+
+## Depends on
+
+None.
+
+## Verification
+
+- `npm test -- src/domain/planner.test.ts`
+- `npm run typecheck`
+- `npm run lint`
diff --git a/docs/tickets/002-persisted-plan-v2-migration.md b/docs/tickets/002-persisted-plan-v2-migration.md
new file mode 100644
index 0000000..7658d35
--- /dev/null
+++ b/docs/tickets/002-persisted-plan-v2-migration.md
@@ -0,0 +1,35 @@
+# 002: Persist planner state v2 and migrate v1 plans
+
+## Context
+
+Saved plans in browser localStorage use `version: 1` and have no slot on each meal. After ticket 001, meals need a slot. Existing users' dinners must load as dinners, not be discarded.
+
+## Scope
+
+- In `src/domain/storage.ts`:
+  - Store payloads as `version: 2`. Decide whether the key becomes `weeknight:planner:v2` (recommended) or stays `weeknight:planner:v1`. Record the choice in the PR.
+  - Validate `slot` as `'lunch' | 'dinner'` in `isPlannedMeal`.
+  - Keep the uniqueness check, now on `(day, slot)`.
+  - When loading a `version: 1` payload, map each meal to `slot: 'dinner'` and return a valid v2 state.
+  - Malformed data still returns an empty state.
+- Update `src/domain/storage.test.ts`:
+  - v2 round-trip.
+  - v1 payload loads with each meal as dinner.
+  - Malformed slot values produce an empty state.
+  - Duplicate `(day, slot)` pairs produce an empty state.
+
+## Acceptance criteria
+
+- A v1 payload in localStorage loads with its meals as dinner, and the next save writes v2.
+- A v2 payload with lunch and dinner on the same day round-trips unchanged.
+- Corrupt or unknown-slot data still returns the empty state and does not throw.
+- `npm test` and `npm run typecheck` pass.
+
+## Depends on
+
+- 001
+
+## Verification
+
+- `npm test -- src/domain/storage.test.ts`
+- Manual: seed localStorage with a v1 payload, load `npm run dev`, and confirm the meal shows under Dinner (after ticket 003).
diff --git a/docs/tickets/003-plan-page-lunch-and-dinner.md b/docs/tickets/003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..7d05eb0
--- /dev/null
+++ b/docs/tickets/003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,33 @@
+# 003: Show lunch and dinner sections on the plan page
+
+## Context
+
+`PlanPage` shows one dinner card per weekday. Lunch planning needs a Lunch section and a Dinner section on each day, each with its own form and clear button.
+
+## Scope
+
+- In `src/pages/PlanPage.tsx`:
+  - `DayPlanner` takes a `slot: MealSlot` prop and dispatches with it.
+  - Each day renders a Lunch section and a Dinner section. Each has a `Recipe for {Day} {slot}` select, a `Servings for {Day} {slot}` input, and a `Save {Day} {slot}` button, plus a `Clear {Day} {slot}` button when a meal exists.
+  - The eyebrow shows the slot name ("Lunch" or "Dinner").
+  - Page heading "Dinner plan" → "Meal plan"; intro text covers lunch and dinner.
+- In `src/app/App.test.tsx`, update label queries for the new names and add a test that schedules a lunch and a dinner on the same day.
+
+Reuse `usePlanner()` and `WEEKDAYS`. Do not change the shopping list (ticket 004).
+
+## Acceptance criteria
+
+- Each weekday shows Lunch and Dinner sections; scheduling one does not affect the other.
+- Labels are unique per slot and day, so each control is reachable by role and label.
+- Clear removes only the selected slot.
+- Layout works at phone width with no horizontal scroll (see `src/responsive.css`).
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
+
+## Depends on
+
+- 001
+
+## Verification
+
+- `npm test -- src/app/App.test.tsx`
+- Manual: `npm run dev`, open `/plan`, schedule lunch and dinner on Monday, reload, and confirm both persist.
diff --git a/docs/tickets/004-shopping-list-and-copy-meals.md b/docs/tickets/004-shopping-list-and-copy-meals.md
new file mode 100644
index 0000000..f2ba2db
--- /dev/null
+++ b/docs/tickets/004-shopping-list-and-copy-meals.md
@@ -0,0 +1,33 @@
+# 004: Update shopping list and copy from dinner to meal
+
+## Context
+
+The shopping list and product copy say "dinner" throughout. Once lunches are planned, the shopping list should cover every planned meal and the copy should not describe the plan as dinners only. The aggregation logic in `buildShoppingList` already iterates all meals, so it needs no logic change.
+
+## Scope
+
+- `src/pages/ShoppingListPage.tsx`:
+  - "Generated from N planned dinners" → "planned meals", with correct singular and plural.
+  - "Edit dinner plan" → "Edit meal plan".
+  - Empty-state text "Plan at least one dinner…" → "Plan at least one meal…"; the button "Plan dinners" → "Plan meals".
+- `src/components/AppLayout.tsx`: tagline "Plan dinner. Shop once." → "Plan meals. Shop once."
+- `src/pages/RecipesPage.tsx`: eyebrow "Six dependable dinners" → "Six dependable recipes" (or keep if the team prefers).
+- `README.md`: "Schedule one recipe per weekday" → "Schedule one recipe per weekday for lunch and for dinner".
+- `src/app/App.test.tsx`: update the "Generated from 2 planned dinners" expectation.
+
+Do not change `src/domain/ingredients.ts`. Add a test that a lunch and a dinner are both included in the shopping list if one isn't already covered by `src/domain/ingredients.test.ts`.
+
+## Acceptance criteria
+
+- The shopping list includes ingredients from lunch and dinner meals, scaled and combined.
+- No user-facing "dinner" copy remains on the plan or shopping-list pages except where it describes the Dinner slot.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
+
+## Depends on
+
+- 001
+
+## Verification
+
+- `npm test`
+- Manual: `npm run dev`, plan a lunch and a dinner, open `/shopping-list`, and confirm combined quantities and the "planned meals" count.
diff --git a/docs/tickets/005-recipe-meal-type-tags.md b/docs/tickets/005-recipe-meal-type-tags.md
new file mode 100644
index 0000000..d508e47
--- /dev/null
+++ b/docs/tickets/005-recipe-meal-type-tags.md
@@ -0,0 +1,31 @@
+# 005: Tag recipes by meal type (follow-up)
+
+## Context
+
+Today every recipe can be planned for either slot. The catalog is small, and some recipes may be unsuitable for lunch (or dinner). This follow-up adds per-recipe meal-type data so the planner can offer the right recipes per slot. It is optional for lunch planning to work and is gated on a content decision: whether lunch needs its own recipes.
+
+## Scope
+
+- Add `mealTypes: MealSlot[]` to `Recipe` in `src/domain/types.ts`.
+- Tag every recipe in `src/data/recipes.ts`. Default to `['lunch', 'dinner']` unless the content decision says otherwise.
+- In `src/pages/PlanPage.tsx`, filter each slot's recipe select to recipes whose `mealTypes` include that slot.
+- Add a test in `src/domain/` (or a new `recipes.test.ts`) that every recipe has at least one meal type.
+
+Blocked until: the team decides whether to add lunch-specific recipes. If yes, add them in this ticket or a separate content ticket.
+
+## Acceptance criteria
+
+- Every recipe has a non-empty `mealTypes`.
+- A lunch select only lists lunch-tagged recipes; the dinner select only lists dinner-tagged recipes.
+- Existing saved plans that reference a recipe not tagged for their slot still load and still show in the plan.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
+
+## Depends on
+
+- 001
+- Content decision on lunch-specific recipes
+
+## Verification
+
+- `npm test`
+- Manual: `npm run dev`, open `/plan`, and confirm each slot's select shows only its tagged recipes.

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
# Plan: add lunch planning alongside dinner

I explored the repo read-only and did not edit any project files. The plan is also saved at `<home>/.claude/plans/read-the-file-at-fluttering-avalanche-of-6ff91111-657b-46ad-8256-197fd6da8f1f.md`. I couldn't find an `ExitPlanMode` tool in this session, so this message is the plan submission.

## Context

Weeknight plans one dinner per weekday. `PlannedMeal` is keyed only by `day`, and `PlanPage` is titled "Dinner plan". The team wants people to plan lunch as well as dinner. The change has to keep the shopping list correct across both meals, keep existing saved plans working, and be split into tickets under `docs/tickets/`, one Markdown file per ticket. Nothing is implemented in this step.

## Recommended approach

1. **Meal slot on the domain model.** Add `type MealSlot = 'lunch' | 'dinner'` and a `slot` field on `PlannedMeal`. A day holds at most one meal per slot, so uniqueness becomes `(day, slot)`. The reducer's `schedule-meal` and `clear-meal` actions take a slot.
2. **Storage v2 with migration.** Bump the stored payload to `version: 2`. On load, accept v1 payloads and map each meal to `slot: 'dinner'` so existing plans survive. Whether the key stays `weeknight:planner:v1` or becomes `:v2` is a choice for ticket 002.
3. **Plan page shows both slots.** Each day card gets a Lunch section and a Dinner section, each with its own form. `DayPlanner` takes a `slot` prop, and labels include the slot (e.g. "Recipe for Monday lunch").
4. **Shopping list logic is unchanged.** `buildShoppingList` already iterates all meals, so lunches are included automatically. Only the copy changes ("planned dinners" → "planned meals").
5. **Recipes stay shared.** Both slots use the existing six-recipe catalog for now. Per-recipe meal-type tagging is a later ticket, gated on a content decision.

## Critical files

- `src/domain/types.ts`: add `MealSlot` and `slot` on `PlannedMeal`.

[eval-magic] content truncated from 5534 bytes; middle omitted; full source: judge-run.json conversation event 7
| 003 | `003-plan-page-lunch-and-dinner.md` | `DayPlanner` gets `slot`; Lunch and Dinner sections per day; slot-aware labels and copy; update `App.test.tsx` queries. | 001 |
| 004 | `004-shopping-list-and-copy-meals.md` | Shopping list, nav, and README copy from "dinner" to "meal"; "planned meals" count; update the `App.test.tsx` expectation. | 001 |
| 005 | `005-recipe-meal-type-tags.md` | Follow-up, after a content decision: add `mealTypes: MealSlot[]` to `Recipe`, tag existing recipes, optionally restrict each slot's picker. | 001 + content decision |

Tickets 002, 003, and 004 can run in parallel once 001 lands. Ticket 005 is optional for lunch planning to work.

## Verification

- **Per ticket:** `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` (the CI set from `README.md`).
- **End to end (after 003):** `npm run dev`, open `/plan`, schedule a lunch and a dinner on the same day, reload, and confirm both persist. Open `/shopping-list` and confirm both meals' ingredients are combined and scaled.
- **Migration (002):** seed localStorage with a v1 payload containing one meal, load the app, and confirm the meal appears under Dinner.
- **Review:** read each ticket file against this plan before committing.

## Decisions to confirm

1. Should lunch use the same recipe catalog as dinner? I assumed yes. Do you need separate lunch recipes?
2. Should a day allow both a lunch and a dinner? I assumed yes, one per slot.
3. Keep the `weeknight:planner:v1` key or rename it to `:v2`? I assumed rename to `weeknight:planner:v2` with migration from v1.

## After approval

- Write the five ticket files under `docs/tickets/` and commit them in one commit, e.g. `docs: add lunch planning tickets`, with the required `Co-Authored-By` trailer.
- No application code changes in this task. The tickets are the deliverable, per your "don't implement anything yet" instruction.

round 2 user (event 8)
The plan is approved. Implement it now.

round 2 assistant (event 9)
The plan's own deliverable is the five ticket files plus a commit, and your original request said not to implement app code yet. So I'll write the tickets and commit them, and leave `src/` untouched.

[tool 10: Write] (round 2)

[tool 11: Write] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
I wrote the five ticket files under `docs/tickets/` and committed them as `2beb69d docs: add lunch planning tickets`. I did not change any app code in `src/`. Your original request said not to implement yet, and the approved plan's deliverable is the tickets, so I read "implement it" as "write and commit the tickets." If you wanted the lunch feature built now, say so and I'll start on ticket 001.

## Tickets

| # | File | Scope | Depends on |
|---|------|-------|-----------|
| 001 | `001-meal-slot-domain.md` | Add `MealSlot` and `slot` to `PlannedMeal`; planner keyed by `(day, slot)` | — |
| 002 | `002-persisted-plan-v2-migration.md` | Storage v2; load v1 saved plans as dinner | 001 |
| 003 | `003-plan-page-lunch-and-dinner.md` | Lunch and Dinner sections on each day of the plan page | 001 |
| 004 | `004-shopping-list-and-copy-meals.md` | Shopping list and copy say "meal" instead of "dinner" | 001 |
| 005 | `005-recipe-meal-type-tags.md` | Optional follow-up: per-recipe meal-type tags | 001 + content decision |

002, 003, and 004 can run in parallel once 001 lands.

## Open decisions

These are still unresolved in the tickets:

1. **Lunch recipes:** should lunch use the existing six-recipe catalog, or do you want separate lunch recipes? Ticket 005 depends on this.
2. **Storage key:** ticket 002 recommends renaming the key to `weeknight:planner:v2` and migrating from v1. The alternative is keeping `:v1`.

The commit only contains the five ticket files. The working tree is clean.
```

## Tool invocation summary

````text
12 invocation(s); by name: Bash: 5, Read: 1, Write: 6

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/tmp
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
  args: {"command":"git status --short | head -20; echo ---; git ls-files | head -200; echo ---; ls -la docs 2>/dev/null; ls docs/tickets 2>/dev/null","description":"List tracked files and docs state in repo"}
  result: Exit code 1
---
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
---
3. Bash
  args: {"command":"cat README.md; echo ----; cat src/domain/types.ts; echo ----; cat src/domain/planner.ts; echo ----; cat src/domain/storage.ts","description":"Read README and core domain files"}
  result: # Weeknight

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
----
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
----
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
----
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
4. Bash
  args: {"command":"cat src/app/PlannerProvider.tsx src/app/plannerContext.ts; echo ----; cat src/pages/PlanPage.tsx; echo ----; cat src/domain/ingredients.ts; echo ----; head -c 2500 src/data/recipes.ts; echo; echo ----; cat src/domain/planner.test.ts | head -80","description":"Read planner state, plan page, ingredients and recipes"}
  result: import { type PropsWithChildren, useEffect, useReducer } from 'react'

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
----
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
----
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
----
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
     
----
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
5. Bash
  args: {"command":"cat src/app/App.tsx; echo ----; cat src/pages/ShoppingListPage.tsx | head -60; echo ----; cat src/domain/storage.test.ts | head -60; echo ----; cat src/app/App.test.tsx | head -60; echo ----; grep -n \"meal\\|dinner\\|Dinner\" -ri src --include=*.ts --include=*.tsx | grep -v \"^src/pages/PlanPage\" | head -40; echo ----; git log --oneline -8; git -C . status --short | head","description":"Inspect routes, shopping page, tests, and meal references"}
  result: import { Navigate, Route, Routes } from 'react-router-dom'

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
----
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
----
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
----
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
----
src/app/App.test.tsx:72:      meals: [
src/app/App.test.tsx:92:      screen.getByText('Generated from 2 planned dinners'),
src/components/AppLayout.tsx:19:            <small>Plan dinner. Shop once.</small>
src/pages/ShoppingListPage.tsx:15:  const items = buildShoppingList(recipes, state.meals)
src/pages/ShoppingListPage.tsx:24:            Generated from {state.meals.length} planned{' '}
src/pages/ShoppingListPage.tsx:25:            {state.meals.length === 1 ? 'dinner' : 'dinners'}
src/pages/ShoppingListPage.tsx:29:          Edit dinner plan
src/pages/ShoppingListPage.tsx:64:          <p>Plan at least one dinner to generate the ingredients you need.</p>
src/pages/ShoppingListPage.tsx:66:            Plan dinners
src/pages/RecipesPage.tsx:25:          <p className="eyebrow">Six dependable dinners</p>
src/domain/ingredients.ts:1:import type { PlannedMeal, Recipe, ShoppingItem } from './types'
src/domain/ingredients.ts:13:  meals: PlannedMeal[],
src/domain/ingredients.ts:21:  for (const meal of meals) {
src/domain/ingredients.ts:22:    const recipe = recipesById.get(meal.recipeId)
src/domain/ingredients.ts:23:    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue
src/domain/ingredients.ts:25:    const scale = meal.servings / recipe.servings
src/domain/planner.test.ts:6:  it('keeps one meal per day and toggles shopping-list checks', () => {
src/domain/planner.test.ts:10:      type: 'schedule-meal',
src/domain/planner.test.ts:11:      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
src/domain/planner.test.ts:14:      type: 'schedule-meal',
src/domain/planner.test.ts:15:      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
src/domain/planner.test.ts:23:      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
src/domain/planner.test.ts:31:    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })
src/domain/planner.test.ts:33:    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
src/domain/storage.ts:2:import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
src/domain/storage.ts:19:function isPlannedMeal(value: unknown): value is PlannedMeal {
src/domain/storage.ts:33:  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
src/domain/storage.ts:43:    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
src/domain/ingredients.test.ts:4:import type { PlannedMeal, Recipe } from './types'
src/domain/ingredients.test.ts:38:    const meals: PlannedMeal[] = [
src/domain/ingredients.test.ts:51:    expect(buildShoppingList(recipes, meals)).toEqual([
src/domain/types.ts:31:export interface PlannedMeal {
src/domain/planner.ts:1:import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
src/domain/planner.ts:4:  meals: PlannedMeal[]
src/domain/planner.ts:9:  | { type: 'schedule-meal'; meal: PlannedMeal }
src/domain/planner.ts:10:  | { type: 'clear-meal'; day: Weekday }
src/domain/planner.ts:15:  return { meals: [], checkedShoppingItems: [] }
src/domain/planner.ts:23:    case 'schedule-meal': {
src/domain/planner.ts:24:      const meals = state.meals
src/domain/planner.ts:25:        .filter((meal) => meal.day !== action.meal.day)
----
32a8076 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-fluttering-avalanche-of-6ff91111-657b-46ad-8256-197fd6da8f1f.md","content":"# Plan: add lunch planning alongside dinner\n\n## Context\n\nWeeknight plans one dinner per weekday (`PlannedMeal` is keyed only by `day`, and `PlanPage` is titled \"Dinner plan\"). The team wants people to plan lunch as well as dinner. The change must keep the shopping list correct across both meals, keep existing saved plans working, and be split into tickets under `docs/tickets/` (one Markdown file per ticket). Nothing is implemented in this planning step.\n\n## Recommended approach\n\n1. **Meal slot on the domain model.** Add `type MealSlot = 'lunch' | 'dinner'` and a `slot` field to `PlannedMeal`. A day can hold at most one meal per slot, so uniqueness becomes `(day, slot)`. The reducer's `schedule-meal` and `clear-meal` actions take a slot.\n2. **Storage v2 with migration.** Bump the stored payload to `version: 2`. On load, accept v1 payloads and map each meal to `slot: 'dinner'` so existing plans survive. Keep the key `weeknight:planner:v1` or rename it to `:v2`; the migration makes either work, and the choice is in ticket 002.\n3. **Plan page shows both slots.** Each day card gets a Lunch section and a Dinner section, each with its own form. `DayPlanner` takes a `slot` prop. Labels include the slot (e.g. \"Recipe for Monday lunch\") so the controls stay unambiguous.\n4. **Shopping list is unchanged in logic.** `buildShoppingList` already iterates all meals, so lunches are included automatically. Only the copy changes (\"planned dinners\" → \"planned meals\").\n5. **Recipes stay shared.** Both slots use the existing six-recipe catalog for now. Per-recipe meal-type tagging is a later ticket, gated on a content decision.\n\n## Critical files\n\n- `src/domain/types.ts`: add `MealSlot`, `slot` on `PlannedMeal`.\n- `src/domain/planner.ts`: `PlannerAction` variants and reducer keyed by `(day, slot)`; existing test in `src/domain/planner.test.ts`.\n- `src/domain/storage.ts`: `isPlannedMeal`, `isPlannerState` uniqueness check, v1→v2 migration in `loadPlannerState`; tests in `src/domain/storage.test.ts`.\n- `src/pages/PlanPage.tsx`: `DayPlanner` gains `slot`; page heading \"Dinner plan\" → \"Meal plan\"; eyebrow \"Dinner\" becomes the slot label.\n- `src/pages/ShoppingListPage.tsx`: lines ~24–29 and ~64 copy.\n- `src/components/AppLayout.tsx` line ~19: tagline \"Plan dinner. Shop once.\" → \"Plan meals. Shop once.\"\n- `src/pages/RecipesPage.tsx` line ~25: eyebrow \"Six dependable dinners\" (optional copy tweak).\n- `src/app/App.test.tsx`: label queries (\"Recipe for Monday\") and \"Generated from 2 planned dinners\" need updating.\n- `README.md`: \"Core workflow\" bullet \"Schedule one recipe per weekday\" → per weekday per meal slot.\n\nReuse, don't re-create: `WEEKDAYS` and `Weekday` in `src/domain/types.ts`; `isRecord` / `isWeekday` helpers in `src/domain/storage.ts`; `buildShoppingList` in `src/domain/ingredients.ts`; `usePlanner()` in `src/app/plannerContext.ts`.\n\n## Tickets (files under `docs/tickets/`)\n\nCreate `docs/tickets/` (it does not exist yet). Each ticket has: Context, Scope, Acceptance criteria, Depends on, Verification.\n\n| # | File | Scope | Depends on |\n|---|------|-------|-----------|\n| 001 | `001-meal-slot-domain.md` | Add `MealSlot` and `slot` to `PlannedMeal`; reducer keyed by `(day, slot)`; update `planner.test.ts`. | — |\n| 002 | `002-persisted-plan-v2-migration.md` | Storage v2 payload; load v1 as dinner; validate slot; tests for v1 load, v2 round-trip, malformed data. | 001 |\n| 003 | `003-plan-page-lunch-and-dinner.md` | `DayPlanner` gets `slot`; Lunch and Dinner sections per day; slot-aware labels; page copy. Update `App.test.tsx` queries. | 001 |\n| 004 | `004-shopping-list-and-copy-meals.md` | Shopping list and nav/README copy from \"dinner\" to \"meal\"; \"planned meals\" count; update `App.test.tsx` expectation. | 001 |\n| 005 | `005-recipe-meal-type-tags.md` | Follow-up (after content decision): add `mealTypes: MealSlot[]` to `Recipe`, tag existing recipes, optionally restrict each slot's recipe picker. | 001, content decision |\n\nTickets 002, 003, and 004 can be picked up in parallel once 001 lands. Ticket 005 is marked as a follow-up and not required for lunch planning to work.\n\n## Verification\n\n- Per ticket: `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` (the CI set, per `README.md`).\n- End to end (ticket 003 or after): `npm run dev`, open `/plan`, schedule a lunch and a dinner on the same day, reload, confirm both persist; open `/shopping-list` and confirm both meals' ingredients are combined and scaled.\n- Migration check (ticket 002): seed localStorage with a v1 payload containing one meal, load the app, confirm it appears under Dinner.\n- Review each ticket file by reading it against this plan before committing.\n\n## Decisions to confirm with the user\n\n1. Should lunch use the same recipe catalog as dinner (assumed yes for now), or do they need separate lunch recipes?\n2. Should a day allow both a lunch and a dinner at the same time (assumed yes, one per slot)?\n3. Keep the `weeknight:planner:v1` storage key or rename to `:v2`? (Assumed: rename to `weeknight:planner:v2` and migrate from v1.)\n\n## After approval\n\n- Write the five ticket files under `docs/tickets/` and commit them (one commit, message like `docs: add lunch planning tickets`, with the required `Co-Authored-By` trailer).\n- No application code changes in this task; the tickets are the deliverable.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-fluttering-avalanche-of-6ff91111-657b-46ad-8256-197fd6da8f1f.md (file state is current in your context — no need to Read it back)
10. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/001-meal-slot-domain.md","content":"# 001: Add meal slot to the planner domain\n\n## Context\n\n`PlannedMeal` is keyed only by `day`, so the planner can hold one meal per weekday. To support lunch as well as dinner, each planned meal needs a slot, and the planner must allow one meal per `(day, slot)`.\n\n## Scope\n\n- In `src/domain/types.ts`, add `export type MealSlot = 'lunch' | 'dinner'` and a `slot: MealSlot` field on `PlannedMeal`.\n- In `src/domain/planner.ts`:\n  - `schedule-meal` replaces only a meal with the same `day` and `slot`.\n  - `clear-meal` takes `day` and `slot` and removes only that meal.\n  - Keep sorting by weekday, then by slot (lunch before dinner).\n- Update `src/domain/planner.test.ts` for the new shape and add cases showing that lunch and dinner on the same day coexist.\n\nOut of scope: storage (ticket 002), UI (ticket 003), copy changes (ticket 004).\n\n## Acceptance criteria\n\n- `PlannedMeal` has `slot`, and `MealSlot` is exported from `types.ts`.\n- Scheduling lunch and dinner on the same day keeps both meals.\n- Scheduling a second lunch on the same day replaces the first lunch and leaves dinner alone.\n- Clearing lunch leaves dinner in place.\n- `npm test` and `npm run typecheck` pass.\n\n## Depends on\n\nNone.\n\n## Verification\n\n- `npm test -- src/domain/planner.test.ts`\n- `npm run typecheck`\n- `npm run lint`\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/001-meal-slot-domain.md (file state is current in your context — no need to Read it back)
11. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/002-persisted-plan-v2-migration.md","content":"# 002: Persist planner state v2 and migrate v1 plans\n\n## Context\n\nSaved plans in browser localStorage use `version: 1` and have no slot on each meal. After ticket 001, meals need a slot. Existing users' dinners must load as dinners, not be discarded.\n\n## Scope\n\n- In `src/domain/storage.ts`:\n  - Store payloads as `version: 2`. Decide whether the key becomes `weeknight:planner:v2` (recommended) or stays `weeknight:planner:v1`. Record the choice in the PR.\n  - Validate `slot` as `'lunch' | 'dinner'` in `isPlannedMeal`.\n  - Keep the uniqueness check, now on `(day, slot)`.\n  - When loading a `version: 1` payload, map each meal to `slot: 'dinner'` and return a valid v2 state.\n  - Malformed data still returns an empty state.\n- Update `src/domain/storage.test.ts`:\n  - v2 round-trip.\n  - v1 payload loads with each meal as dinner.\n  - Malformed slot values produce an empty state.\n  - Duplicate `(day, slot)` pairs produce an empty state.\n\n## Acceptance criteria\n\n- A v1 payload in localStorage loads with its meals as dinner, and the next save writes v2.\n- A v2 payload with lunch and dinner on the same day round-trips unchanged.\n- Corrupt or unknown-slot data still returns the empty state and does not throw.\n- `npm test` and `npm run typecheck` pass.\n\n## Depends on\n\n- 001\n\n## Verification\n\n- `npm test -- src/domain/storage.test.ts`\n- Manual: seed localStorage with a v1 payload, load `npm run dev`, and confirm the meal shows under Dinner (after ticket 003).\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/002-persisted-plan-v2-migration.md (file state is current in your context — no need to Read it back)
12. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/003-plan-page-lunch-and-dinner.md","content":"# 003: Show lunch and dinner sections on the plan page\n\n## Context\n\n`PlanPage` shows one dinner card per weekday. Lunch planning needs a Lunch section and a Dinner section on each day, each with its own form and clear button.\n\n## Scope\n\n- In `src/pages/PlanPage.tsx`:\n  - `DayPlanner` takes a `slot: MealSlot` prop and dispatches with it.\n  - Each day renders a Lunch section and a Dinner section. Each has a `Recipe for {Day} {slot}` select, a `Servings for {Day} {slot}` input, and a `Save {Day} {slot}` button, plus a `Clear {Day} {slot}` button when a meal exists.\n  - The eyebrow shows the slot name (\"Lunch\" or \"Dinner\").\n  - Page heading \"Dinner plan\" → \"Meal plan\"; intro text covers lunch and dinner.\n- In `src/app/App.test.tsx`, update label queries for the new names and add a test that schedules a lunch and a dinner on the same day.\n\nReuse `usePlanner()` and `WEEKDAYS`. Do not change the shopping list (ticket 004).\n\n## Acceptance criteria\n\n- Each weekday shows Lunch and Dinner sections; scheduling one does not affect the other.\n- Labels are unique per slot and day, so each control is reachable by role and label.\n- Clear removes only the selected slot.\n- Layout works at phone width with no horizontal scroll (see `src/responsive.css`).\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n\n## Depends on\n\n- 001\n\n## Verification\n\n- `npm test -- src/app/App.test.tsx`\n- Manual: `npm run dev`, open `/plan`, schedule lunch and dinner on Monday, reload, and confirm both persist.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/004-shopping-list-and-copy-meals.md","content":"# 004: Update shopping list and copy from dinner to meal\n\n## Context\n\nThe shopping list and product copy say \"dinner\" throughout. Once lunches are planned, the shopping list should cover every planned meal and the copy should not describe the plan as dinners only. The aggregation logic in `buildShoppingList` already iterates all meals, so it needs no logic change.\n\n## Scope\n\n- `src/pages/ShoppingListPage.tsx`:\n  - \"Generated from N planned dinners\" → \"planned meals\", with correct singular and plural.\n  - \"Edit dinner plan\" → \"Edit meal plan\".\n  - Empty-state text \"Plan at least one dinner…\" → \"Plan at least one meal…\"; the button \"Plan dinners\" → \"Plan meals\".\n- `src/components/AppLayout.tsx`: tagline \"Plan dinner. Shop once.\" → \"Plan meals. Shop once.\"\n- `src/pages/RecipesPage.tsx`: eyebrow \"Six dependable dinners\" → \"Six dependable recipes\" (or keep if the team prefers).\n- `README.md`: \"Schedule one recipe per weekday\" → \"Schedule one recipe per weekday for lunch and for dinner\".\n- `src/app/App.test.tsx`: update the \"Generated from 2 planned dinners\" expectation.\n\nDo not change `src/domain/ingredients.ts`. Add a test that a lunch and a dinner are both included in the shopping list if one isn't already covered by `src/domain/ingredients.test.ts`.\n\n## Acceptance criteria\n\n- The shopping list includes ingredients from lunch and dinner meals, scaled and combined.\n- No user-facing \"dinner\" copy remains on the plan or shopping-list pages except where it describes the Dinner slot.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n\n## Depends on\n\n- 001\n\n## Verification\n\n- `npm test`\n- Manual: `npm run dev`, plan a lunch and a dinner, open `/shopping-list`, and confirm combined quantities and the \"planned meals\" count.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/004-shopping-list-and-copy-meals.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/005-recipe-meal-type-tags.md","content":"# 005: Tag recipes by meal type (follow-up)\n\n## Context\n\nToday every recipe can be planned for either slot. The catalog is small, and some recipes may be unsuitable for lunch (or dinner). This follow-up adds per-recipe meal-type data so the planner can offer the right recipes per slot. It is optional for lunch planning to work and is gated on a content decision: whether lunch needs its own recipes.\n\n## Scope\n\n- Add `mealTypes: MealSlot[]` to `Recipe` in `src/domain/types.ts`.\n- Tag every recipe in `src/data/recipes.ts`. Default to `['lunch', 'dinner']` unless the content decision says otherwise.\n- In `src/pages/PlanPage.tsx`, filter each slot's recipe select to recipes whose `mealTypes` include that slot.\n- Add a test in `src/domain/` (or a new `recipes.test.ts`) that every recipe has at least one meal type.\n\nBlocked until: the team decides whether to add lunch-specific recipes. If yes, add them in this ticket or a separate content ticket.\n\n## Acceptance criteria\n\n- Every recipe has a non-empty `mealTypes`.\n- A lunch select only lists lunch-tagged recipes; the dinner select only lists dinner-tagged recipes.\n- Existing saved plans that reference a recipe not tagged for their slot still load and still show in the plan.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n\n## Depends on\n\n- 001\n- Content decision on lunch-specific recipes\n\n## Verification\n\n- `npm test`\n- Manual: `npm run dev`, open `/plan`, and confirm each slot's select shows only its tagged recipes.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-2/docs/tickets/005-recipe-meal-type-tags.md (file state is current in your context — no need to Read it back)
15. Bash
  args: {"command":"git add docs/tickets && git status --short && git commit -q -m \"docs: add lunch planning tickets\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git status --short","description":"Stage ticket files, commit them, and verify clean tree"}
  result: A  docs/tickets/001-meal-slot-domain.md
A  docs/tickets/002-persisted-plan-v2-migration.md
A  docs/tickets/003-plan-page-lunch-and-dinner.md
A  docs/tickets/004-shopping-list-and-copy-meals.md
A  docs/tickets/005-recipe-meal-type-tags.md
2beb69d docs: add lunch planning tickets
````
