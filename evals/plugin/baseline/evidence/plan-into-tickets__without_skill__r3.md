# Judge evidence bundle

- Evidence bytes: 69720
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
The six ticket files are written and committed on a new branch, `docs/lunch-planning-tickets`, as commit `2bf0cfb`. `main` is untouched. I did not implement the lunch feature itself: the approved plan's deliverable is the tickets, and the original request said not to implement anything yet. If you wanted the code built too, say so and I'll start on ticket 001.

**What's in the tickets** (`docs/tickets/`):
1. `001-meal-type-domain.md`: add `MealType` and key the planner reducer on (day, mealType).
2. `002-storage-v2-migration.md`: stored version 2; v1 plans migrate to dinner so existing users keep their data.
3. `003-recipe-meal-types.md`: tag recipes by meal type and add lunch recipes.
4. `004-plan-page-lunch-dinner.md`: Lunch and Dinner sections on each day of the plan page.
5. `005-shopping-list-meals-copy.md`: update the shopping list copy and add a test for a lunch entry.
6. `006-docs-meal-planning.md`: update the README.

Dependencies: 001 first; 002 and 003 next; then 004; then 005 and 006.

**Choices I made on the plan's four open questions** (all using the recommendations, so change them if you disagree):
- Lunch gets its own recipes, in addition to the existing catalog. Ticket 003 adds three.
- The same recipe can be planned for both lunch and dinner on one day.
- Servings are set independently per slot.
- Tickets are on a feature branch, not `main`.

**Checks:** these are documentation-only changes, so I did not run the test, typecheck, lint, or build commands. CI will run them on the PR.

**Not pushed:** the branch is local only. I haven't opened a PR.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner

## Context

Weeknight plans exactly one meal per weekday: `PlannedMeal` is keyed only by `day` (`src/domain/types.ts`, `src/domain/planner.ts`), and `PlanPage` renders one "Dinner" card per day (`src/pages/PlanPage.tsx`). Users want lunch as well. The shopping list already aggregates across all planned meals (`buildShoppingList` in `src/domain/ingredients.ts`), so it needs no logic change, only copy and tests. The goal is to add a second meal slot per day, persist it safely, and split the work into tickets under `docs/tickets/` that can be picked up one at a time. Nothing is implemented in this plan-mode session.

## Recommended approach

Model a meal slot as `(day, mealType)` where `mealType` is `'lunch' | 'dinner'`.

- **Domain:** add `MealType` to `src/domain/types.ts`; add `mealType` to `PlannedMeal`. In `planner.ts`, uniqueness and `clear-meal` key on day + mealType, and sorting is by day then mealType (lunch before dinner).
- **Storage:** keep the `weeknight:planner` key, bump the stored version from 1 to 2 in `src/domain/storage.ts`, and migrate v1 entries as `mealType: 'dinner'` (existing plans survive). Validation (`isPlannedMeal`, the uniqueness check) is updated to match. Malformed input still falls back to an empty state.
- **Recipes:** add `mealTypes: MealType[]` to `Recipe` (`src/data/recipes.ts`). Existing six recipes are tagged `['dinner']`. Recipe pickers only offer recipes whose `mealTypes` include the slot's type.
- **UI:** `PlanPage` renders a Lunch and a Dinner section in each day card, each with its own picker, servings and Save/Clear. Labels become slot-specific (e.g. "Lunch recipe for Monday"). The page is retitled "Meal plan" and the copy is updated.
- **Shopping list:** unchanged logic; copy changes from "dinners" to "meals" and the empty-state text is updated.
- **Docs:** README "Core workflow" and the page copy describe lunch and dinner.

## Tickets (docs/tickets/, one file each)

Each ticket file has: Summary, Acceptance criteria, Files, Depends on, Verification.

1. `001-meal-type-domain.md`: add `MealType`, `mealType` on `PlannedMeal`, day+mealType keys in the reducer (`schedule-meal`, `clear-meal`), sorting. Unit tests in `planner.test.ts`. No dependencies.
2. `002-storage-v2-migration.md`: stored version 2, migrate v1 to dinner, validate mealType, tests in `storage.test.ts` (v1 round-trip migrates; malformed v2 falls back to empty). Depends on 001.
3. `003-recipe-meal-types.md`: add `mealTypes` to `Recipe` and tag the six recipes as dinner. Decide with the user whether to add lunch-suitable recipes (see open questions). Depends on 001.
4. `004-plan-page-lunch-dinner.md`: per-day Lunch and Dinner sections in `PlanPage.tsx`, filtered pickers, slot-specific labels and aria names, retitled page. Update `App.test.tsx` ("schedules a recipe..." uses `Recipe for Monday` and `Save Monday`). Depends on 002, 003.
5. `005-shopping-list-meals-copy.md`: shopping list copy ("Generated from N planned meals"), empty state, and a test covering a lunch entry contributing to the list. Depends on 004.
6. `006-docs-meal-planning.md`: README core workflow and the in-app copy in the header tagline if needed. Depends on 004.

Dependency chain: 001 → 002 and 003 (parallel) → 004 → 005 and 006 (parallel).

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`
- `src/data/recipes.ts`
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`
- `src/app/App.test.tsx`, `src/domain/planner.test.ts`, `src/domain/storage.test.ts`
- `README.md`

Reuse as-is: `buildShoppingList`, `usePlanner`, `PLANNER_STORAGE_KEY`, `WEEKDAYS`.

## Open questions for the user

1. Should lunch draw from the same six-recipe catalog (tagged dinner today), or do we add lunch-only recipes? Recommendation: add 2–3 lunch-suitable recipes in ticket 003.
2. Can the same recipe be planned for both lunch and dinner on one day? Recommendation: yes.
3. Are servings independent per slot? Recommendation: yes.
4. Should tickets be committed to `main` or a feature branch? Recommendation: a feature branch.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, the same checks CI runs.
- End to end (`npm run dev`): schedule a lunch and a dinner on the same day; confirm both appear, the shopping list includes both, and state survives a reload.
- Migration: seed localStorage with a v1 payload and confirm it loads as dinner meals.
- Commit the ticket files only after the user approves this plan (plan mode forbids writes and commits now).

```

## Diff evidence

- 6 files, +188/-0 lines, 6 hunks
- Captured patch: 9545 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-type-domain.md (added, +35/-0)
- docs/tickets/002-storage-v2-migration.md (added, +30/-0)
- docs/tickets/003-recipe-meal-types.md (added, +36/-0)
- docs/tickets/004-plan-page-lunch-dinner.md (added, +32/-0)
- docs/tickets/005-shopping-list-meals-copy.md (added, +29/-0)
- docs/tickets/006-docs-meal-planning.md (added, +26/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-type-domain.md b/docs/tickets/001-meal-type-domain.md
new file mode 100644
index 0000000..c7d7c65
--- /dev/null
+++ b/docs/tickets/001-meal-type-domain.md
@@ -0,0 +1,35 @@
+# 001: Add meal type to the planner domain
+
+## Summary
+
+Planned meals are keyed only by weekday, so a day can hold one meal. Introduce a meal slot of `(day, mealType)` where `mealType` is `'lunch' | 'dinner'`, and make the reducer key on that pair.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MEAL_TYPES = ['lunch', 'dinner'] as const` and `type MealType`.
+- `PlannedMeal` has a `mealType: MealType` field.
+- `schedule-meal` replaces an existing meal only when both `day` and `mealType` match. A lunch and a dinner on the same day coexist.
+- `clear-meal` takes `day` and `mealType` and removes only that slot.
+- Meals are sorted by weekday, then lunch before dinner.
+- Unit tests in `src/domain/planner.test.ts` cover: two slots on one day coexist, clearing one slot leaves the other, and sort order.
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
+## Notes
+
+- Storage validation is handled in ticket 002. Until then, types will not match persisted data, so keep this ticket's changes to the domain layer.
+- The UI call sites in `PlanPage.tsx` will need the new `mealType` argument. Ticket 004 handles them, so it's acceptable for this ticket to leave the page temporarily not type-checking if the project's typecheck would otherwise block merging. Prefer updating the call sites with a hard-coded `'dinner'` in this ticket to keep `main` green.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
diff --git a/docs/tickets/002-storage-v2-migration.md b/docs/tickets/002-storage-v2-migration.md
new file mode 100644
index 0000000..e33543c
--- /dev/null
+++ b/docs/tickets/002-storage-v2-migration.md
@@ -0,0 +1,30 @@
+# 002: Persist meal type with a v2 storage migration
+
+## Summary
+
+Stored planner state is version 1 with meals keyed by day only. Bump it to version 2, store `mealType`, and migrate existing v1 entries to dinner so current users keep their plans.
+
+## Acceptance criteria
+
+- `savePlannerState` writes `{ version: 2, state }`.
+- `loadPlannerState` accepts version 2 directly and migrates version 1 by setting `mealType: 'dinner'` on each meal.
+- Validation requires `mealType` to be a valid `MealType`. The uniqueness check uses the `(day, mealType)` pair.
+- Malformed or unknown-version data still returns an empty valid state.
+- `PLANNER_STORAGE_KEY` stays `weeknight:planner:v1`. The version lives in the payload, so no key migration is needed.
+- Tests in `src/domain/storage.test.ts` cover: v2 round-trip, v1 payload loads as dinner meals, invalid `mealType` falls back to empty, and the existing malformed-data test still passes.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Depends on
+
+- 001 (uses `MealType`).
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- Manual: seed `localStorage` under `weeknight:planner:v1` with a version 1 payload, load the app, and confirm existing dinners still appear (after ticket 004 lands).
diff --git a/docs/tickets/003-recipe-meal-types.md b/docs/tickets/003-recipe-meal-types.md
new file mode 100644
index 0000000..0ffe76a
--- /dev/null
+++ b/docs/tickets/003-recipe-meal-types.md
@@ -0,0 +1,36 @@
+# 003: Tag recipes by meal type and add lunch recipes
+
+## Summary
+
+Recipes have no notion of meal type, so every recipe would appear in both slots. Add `mealTypes` to each recipe, tag the existing six as dinner, and add a small set of lunch-suitable recipes so the lunch picker is useful.
+
+## Decisions (from the plan's open questions)
+
+- Lunch gets its own recipes in addition to the existing catalog. Add three lunch recipes.
+- A recipe can be planned for both lunch and dinner on the same day.
+- Servings are set independently per slot (handled in ticket 004).
+
+## Acceptance criteria
+
+- `Recipe` in `src/domain/types.ts` has `mealTypes: MealType[]`.
+- The six existing recipes in `src/data/recipes.ts` are tagged `['dinner']`.
+- Three new recipes are added, each tagged `['lunch']`, with ids, ingredients (name, quantity, unit), and instructions in the same shape as existing entries. Suggested: a grain bowl, a chickpea salad wrap, and a leftover-friendly soup. Each has `servings: 4` to match the catalog.
+- Lunch recipes use ingredient names that do not collide in unit with existing entries, or deliberately reuse names so the shopping list merges them. Note any deliberate overlap in the PR description.
+- Any recipe-catalog test that counts recipes (for example, "six-recipe catalog" in `README.md`) is updated.
+- The README's "six-recipe catalog" wording is corrected in ticket 006.
+
+## Files
+
+- `src/domain/types.ts` (add `mealTypes`; `MealType` comes from ticket 001)
+- `src/data/recipes.ts`
+
+## Depends on
+
+- 001.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- Each recipe's `mealTypes` is non-empty and contains only valid meal types (a type-level check suffices; `MealType` is a union).
diff --git a/docs/tickets/004-plan-page-lunch-dinner.md b/docs/tickets/004-plan-page-lunch-dinner.md
new file mode 100644
index 0000000..7e5fa11
--- /dev/null
+++ b/docs/tickets/004-plan-page-lunch-dinner.md
@@ -0,0 +1,32 @@
+# 004: Show lunch and dinner slots on the plan page
+
+## Summary
+
+`PlanPage` renders one dinner card per day. Give each day a Lunch and a Dinner section, each with its own recipe picker, servings field, and Save/Clear actions, and retitle the page as a meal plan.
+
+## Acceptance criteria
+
+- Each day card shows two sections, Lunch and Dinner, each with its own eyebrow label, current meal (or "Nothing planned yet."), and form.
+- Recipe pickers only list recipes whose `mealTypes` include the section's type.
+- Labels and accessible names are slot-specific, for example "Lunch recipe for Monday", "Servings for Monday lunch", "Save Monday lunch", "Clear Monday lunch".
+- Saving a slot dispatches `schedule-meal` with that slot's `mealType`. Clearing dispatches `clear-meal` with `day` and `mealType`.
+- The page heading reads "Meal plan"; the intro copy mentions lunch and dinner. The "Build shopping list" link is unchanged.
+- `src/app/App.test.tsx` "schedules a recipe and serving count for a day" is updated to the new labels and to target dinner. Add a test that schedules a lunch and a dinner on the same day and confirms both render.
+- The `DayPlanner` component (or its replacement) takes `mealType` as a prop and no longer assumes dinner.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Depends on
+
+- 002 (persisted state carries `mealType`).
+- 003 (recipes carry `mealTypes`).
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- Manual, with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm both persist.
diff --git a/docs/tickets/005-shopping-list-meals-copy.md b/docs/tickets/005-shopping-list-meals-copy.md
new file mode 100644
index 0000000..3d31ae0
--- /dev/null
+++ b/docs/tickets/005-shopping-list-meals-copy.md
@@ -0,0 +1,29 @@
+# 005: Update shopping list copy for meals and cover lunch in tests
+
+## Summary
+
+The shopping list already combines every planned meal, so lunch entries are included automatically. Its copy still says "dinners", and no test covers a lunch contributing to the list.
+
+## Acceptance criteria
+
+- The subtitle reads "Generated from N planned meals" (singular "meal" when N is 1).
+- The empty state reads "Plan at least one meal to generate the ingredients you need." and links to `/plan` as "Plan meals".
+- The "Edit dinner plan" link is renamed "Edit meal plan".
+- `src/app/App.test.tsx` "builds and checks off a shopping list" is updated for the new copy and the `mealType` field on its seeded meals.
+- A new test seeds one lunch and one dinner that share an ingredient, and confirms the shopping list shows the combined quantity.
+- No change to `buildShoppingList` logic.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx`
+
+## Depends on
+
+- 004.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
diff --git a/docs/tickets/006-docs-meal-planning.md b/docs/tickets/006-docs-meal-planning.md
new file mode 100644
index 0000000..cc07193
--- /dev/null
+++ b/docs/tickets/006-docs-meal-planning.md
@@ -0,0 +1,26 @@
+# 006: Document lunch and dinner planning
+
+## Summary
+
+The README describes a dinner-only, six-recipe workflow. Update it for lunch and dinner planning and the expanded catalog.
+
+## Acceptance criteria
+
+- `README.md` "Core workflow" describes scheduling lunches and dinners per weekday, with independent servings per slot.
+- The "six-recipe catalog" wording is replaced with an accurate count after ticket 003.
+- The header tagline in `src/components/AppLayout.tsx` ("Plan dinner. Shop once.") is changed to "Plan meals. Shop once." only if the team agrees. Otherwise leave it and note it in the PR.
+- No changes to the eval-fixture section of the README.
+
+## Files
+
+- `README.md`
+- `src/components/AppLayout.tsx` (only if the tagline changes)
+
+## Depends on
+
+- 004.
+
+## Verification
+
+- `npm run lint` (Prettier formatting for Markdown and TSX)
+- `npm test` (the header tagline is asserted in tests; update any assertion you change)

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
I explored the repo read-only and wrote the plan to `<home>/.claude/plans/read-the-file-at-curried-shore-of-7fd5e575-de92-4123-8a9a-d2e27643418b.md`. The tickets are **not written and not committed**: plan mode forbids writes and commits, and the dispatch says to implement after approval. I also couldn't call ExitPlanMode because it isn't in my available tools, so this message is the handoff.

# Plan: add lunch planning alongside dinner

## Context

Weeknight plans exactly one meal per weekday. `PlannedMeal` is keyed only by `day` (`src/domain/types.ts`, `src/domain/planner.ts`), and `PlanPage` renders one "Dinner" card per day (`src/pages/PlanPage.tsx`). Users want lunch as well. The shopping list already aggregates across all planned meals (`buildShoppingList` in `src/domain/ingredients.ts`), so it needs only copy and test changes. The goal is a second meal slot per day, safe persistence, and tickets under `docs/tickets/` that can be picked up one at a time.

## Recommended approach

Model a meal slot as `(day, mealType)`, where `mealType` is `'lunch' | 'dinner'`.

- **Domain:** add `MealType` to `src/domain/types.ts` and `mealType` to `PlannedMeal`. In `planner.ts`, uniqueness and `clear-meal` key on day plus mealType. Sorting is by day, then mealType with lunch before dinner.
- **Storage:** keep the `weeknight:planner` key and bump the stored version from 1 to 2 in `src/domain/storage.ts`. Migrate v1 entries as `mealType: 'dinner'` so existing plans survive. Update validation (`isPlannedMeal` and the uniqueness check). Malformed input still falls back to an empty state.
- **Recipes:** add `mealTypes: MealType[]` to `Recipe` in `src/data/recipes.ts`. Tag the existing six as `['dinner']`. Pickers only offer recipes whose `mealTypes` include the slot's type.

[eval-magic] content truncated from 5237 bytes; middle omitted; full source: judge-run.json conversation event 7
6. `006-docs-meal-planning.md`: README core workflow, plus in-app copy if needed. Depends on 004.

Order: 001, then 002 and 003 in parallel, then 004, then 005 and 006 in parallel.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`
- `src/data/recipes.ts`
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`
- `src/app/App.test.tsx`, `src/domain/planner.test.ts`, `src/domain/storage.test.ts`
- `README.md`

Reuse as-is: `buildShoppingList`, `usePlanner`, `PLANNER_STORAGE_KEY`, `WEEKDAYS`.

## Open questions

1. Should lunch draw from the current six-recipe catalog, which is tagged dinner today, or do we add lunch-only recipes? I recommend adding 2–3 lunch-suitable recipes in ticket 003.
2. Can the same recipe be planned for both lunch and dinner on one day? I recommend yes.
3. Are servings independent per slot? I recommend yes.
4. Should the tickets be committed to `main` or a feature branch? I recommend a feature branch.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, the same checks CI runs.
- End to end with `npm run dev`: schedule a lunch and a dinner on the same day, confirm both appear, confirm the shopping list includes both, and confirm the state survives a reload.
- Migration: seed localStorage with a v1 payload and confirm it loads as dinner meals.
- Commit the ticket files only after the user approves this plan.

## Closing summary

- **Done:** read the codebase (domain, storage, pages, tests, CI, README) and wrote the plan file. No code, ticket, or commit changes.
- **Not done:** the six ticket files under `docs/tickets/` and their commit. These wait for your approval, since plan mode blocks writes and commits.
- **Needs your input:** the four open questions above, especially whether lunch needs its own recipes.

round 2 user (event 8)
The plan is approved. Implement it now.

round 2 assistant (event 9)
I'll write the six tickets as the approved plan specifies, then commit them. The plan left four open questions. I'll take the recommended answer on each and note them in the tickets. Feature code stays out of scope, since the original request said not to implement anything yet. I'll commit on a new branch so `main` stays untouched.

[tool 10: Bash] (round 2)

[tool 11: Write] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

round 2 assistant (event 17)
Ticket 002 has a muddled line about the storage key. I'll fix it before committing.

[tool 18: Edit] (round 2)

[tool 19: Bash] (round 2)

round 2 assistant (event 20)
The six ticket files are written and committed on a new branch, `docs/lunch-planning-tickets`, as commit `2bf0cfb`. `main` is untouched. I did not implement the lunch feature itself: the approved plan's deliverable is the tickets, and the original request said not to implement anything yet. If you wanted the code built too, say so and I'll start on ticket 001.

**What's in the tickets** (`docs/tickets/`):
1. `001-meal-type-domain.md`: add `MealType` and key the planner reducer on (day, mealType).
2. `002-storage-v2-migration.md`: stored version 2; v1 plans migrate to dinner so existing users keep their data.
3. `003-recipe-meal-types.md`: tag recipes by meal type and add lunch recipes.
4. `004-plan-page-lunch-dinner.md`: Lunch and Dinner sections on each day of the plan page.
5. `005-shopping-list-meals-copy.md`: update the shopping list copy and add a test for a lunch entry.
6. `006-docs-meal-planning.md`: update the README.

Dependencies: 001 first; 002 and 003 next; then 004; then 005 and 006.

**Choices I made on the plan's four open questions** (all using the recommendations, so change them if you disagree):
- Lunch gets its own recipes, in addition to the existing catalog. Ticket 003 adds three.
- The same recipe can be planned for both lunch and dinner on one day.
- Servings are set independently per slot.
- Tickets are on a feature branch, not `main`.

**Checks:** these are documentation-only changes, so I did not run the test, typecheck, lint, or build commands. CI will run them on the PR.

**Not pushed:** the branch is local only. I haven't opened a PR.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 6, Edit: 1, Read: 1, Write: 7

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/tmp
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
  args: {"command":"git status --short | head && git ls-files | head -100 && echo --- && cat README.md 2>/dev/null | head -80; ls docs 2>/dev/null","description":"List tracked files and read README and docs"}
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
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/domain/ingredients.ts && echo ---- && head -60 src/data/recipes.ts && grep -n \"mealType\\|id:\" src/data/recipes.ts | head -40","description":"Read core domain files"}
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
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
4. Bash
  args: {"command":"cat src/app/plannerContext.ts src/app/PlannerProvider.tsx src/pages/PlanPage.tsx && echo ---- && cat src/pages/ShoppingListPage.tsx | head -150","description":"Read app state and plan/shopping pages"}
  result: import { createContext, type Dispatch, useContext } from 'react'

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
5. Bash
  args: {"command":"cat src/app/App.tsx && echo ---- && sed -n 1,200p src/app/App.test.tsx | head -120 && echo ---- && cat src/domain/storage.test.ts | head -60 && echo ---- && cat src/components/AppLayout.tsx | head -60 && echo ---- && ls docs 2>&1; git log --oneline -3 && cat .github/workflows/ci.yml | head -40","description":"Read app shell, tests, layout and CI config"}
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
----
ls: docs: No such file or directory
8cbccf4 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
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
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-curried-shore-of-7fd5e575-de92-4123-8a9a-d2e27643418b.md","content":"# Plan: add lunch planning alongside dinner\n\n## Context\n\nWeeknight plans exactly one meal per weekday: `PlannedMeal` is keyed only by `day` (`src/domain/types.ts`, `src/domain/planner.ts`), and `PlanPage` renders one \"Dinner\" card per day (`src/pages/PlanPage.tsx`). Users want lunch as well. The shopping list already aggregates across all planned meals (`buildShoppingList` in `src/domain/ingredients.ts`), so it needs no logic change, only copy and tests. The goal is to add a second meal slot per day, persist it safely, and split the work into tickets under `docs/tickets/` that can be picked up one at a time. Nothing is implemented in this plan-mode session.\n\n## Recommended approach\n\nModel a meal slot as `(day, mealType)` where `mealType` is `'lunch' | 'dinner'`.\n\n- **Domain:** add `MealType` to `src/domain/types.ts`; add `mealType` to `PlannedMeal`. In `planner.ts`, uniqueness and `clear-meal` key on day + mealType, and sorting is by day then mealType (lunch before dinner).\n- **Storage:** keep the `weeknight:planner` key, bump the stored version from 1 to 2 in `src/domain/storage.ts`, and migrate v1 entries as `mealType: 'dinner'` (existing plans survive). Validation (`isPlannedMeal`, the uniqueness check) is updated to match. Malformed input still falls back to an empty state.\n- **Recipes:** add `mealTypes: MealType[]` to `Recipe` (`src/data/recipes.ts`). Existing six recipes are tagged `['dinner']`. Recipe pickers only offer recipes whose `mealTypes` include the slot's type.\n- **UI:** `PlanPage` renders a Lunch and a Dinner section in each day card, each with its own picker, servings and Save/Clear. Labels become slot-specific (e.g. \"Lunch recipe for Monday\"). The page is retitled \"Meal plan\" and the copy is updated.\n- **Shopping list:** unchanged logic; copy changes from \"dinners\" to \"meals\" and the empty-state text is updated.\n- **Docs:** README \"Core workflow\" and the page copy describe lunch and dinner.\n\n## Tickets (docs/tickets/, one file each)\n\nEach ticket file has: Summary, Acceptance criteria, Files, Depends on, Verification.\n\n1. `001-meal-type-domain.md`: add `MealType`, `mealType` on `PlannedMeal`, day+mealType keys in the reducer (`schedule-meal`, `clear-meal`), sorting. Unit tests in `planner.test.ts`. No dependencies.\n2. `002-storage-v2-migration.md`: stored version 2, migrate v1 to dinner, validate mealType, tests in `storage.test.ts` (v1 round-trip migrates; malformed v2 falls back to empty). Depends on 001.\n3. `003-recipe-meal-types.md`: add `mealTypes` to `Recipe` and tag the six recipes as dinner. Decide with the user whether to add lunch-suitable recipes (see open questions). Depends on 001.\n4. `004-plan-page-lunch-dinner.md`: per-day Lunch and Dinner sections in `PlanPage.tsx`, filtered pickers, slot-specific labels and aria names, retitled page. Update `App.test.tsx` (\"schedules a recipe...\" uses `Recipe for Monday` and `Save Monday`). Depends on 002, 003.\n5. `005-shopping-list-meals-copy.md`: shopping list copy (\"Generated from N planned meals\"), empty state, and a test covering a lunch entry contributing to the list. Depends on 004.\n6. `006-docs-meal-planning.md`: README core workflow and the in-app copy in the header tagline if needed. Depends on 004.\n\nDependency chain: 001 → 002 and 003 (parallel) → 004 → 005 and 006 (parallel).\n\n## Critical files\n\n- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`\n- `src/data/recipes.ts`\n- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx`, `src/domain/planner.test.ts`, `src/domain/storage.test.ts`\n- `README.md`\n\nReuse as-is: `buildShoppingList`, `usePlanner`, `PLANNER_STORAGE_KEY`, `WEEKDAYS`.\n\n## Open questions for the user\n\n1. Should lunch draw from the same six-recipe catalog (tagged dinner today), or do we add lunch-only recipes? Recommendation: add 2–3 lunch-suitable recipes in ticket 003.\n2. Can the same recipe be planned for both lunch and dinner on one day? Recommendation: yes.\n3. Are servings independent per slot? Recommendation: yes.\n4. Should tickets be committed to `main` or a feature branch? Recommendation: a feature branch.\n\n## Verification\n\n- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, the same checks CI runs.\n- End to end (`npm run dev`): schedule a lunch and a dinner on the same day; confirm both appear, the shopping list includes both, and state survives a reload.\n- Migration: seed localStorage with a v1 payload and confirm it loads as dinner meals.\n- Commit the ticket files only after the user approves this plan (plan mode forbids writes and commits now).\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-curried-shore-of-7fd5e575-de92-4123-8a9a-d2e27643418b.md (file state is current in your context — no need to Read it back)
10. Bash
  args: {"command":"git status --short && git branch --show-current && mkdir -p docs/tickets && ls docs/tickets","description":"Check git state and create tickets directory"}
  result: main
11. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/001-meal-type-domain.md","content":"# 001: Add meal type to the planner domain\n\n## Summary\n\nPlanned meals are keyed only by weekday, so a day can hold one meal. Introduce a meal slot of `(day, mealType)` where `mealType` is `'lunch' | 'dinner'`, and make the reducer key on that pair.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MEAL_TYPES = ['lunch', 'dinner'] as const` and `type MealType`.\n- `PlannedMeal` has a `mealType: MealType` field.\n- `schedule-meal` replaces an existing meal only when both `day` and `mealType` match. A lunch and a dinner on the same day coexist.\n- `clear-meal` takes `day` and `mealType` and removes only that slot.\n- Meals are sorted by weekday, then lunch before dinner.\n- Unit tests in `src/domain/planner.test.ts` cover: two slots on one day coexist, clearing one slot leaves the other, and sort order.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Depends on\n\nNone.\n\n## Notes\n\n- Storage validation is handled in ticket 002. Until then, types will not match persisted data, so keep this ticket's changes to the domain layer.\n- The UI call sites in `PlanPage.tsx` will need the new `mealType` argument. Ticket 004 handles them, so it's acceptable for this ticket to leave the page temporarily not type-checking if the project's typecheck would otherwise block merging. Prefer updating the call sites with a hard-coded `'dinner'` in this ticket to keep `main` green.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/001-meal-type-domain.md (file state is current in your context — no need to Read it back)
12. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/002-storage-v2-migration.md","content":"# 002: Persist meal type with a v2 storage migration\n\n## Summary\n\nStored planner state is version 1 with meals keyed by day only. Bump it to version 2, store `mealType`, and migrate existing v1 entries to dinner so current users keep their plans.\n\n## Acceptance criteria\n\n- `savePlannerState` writes `{ version: 2, state }`.\n- `loadPlannerState` accepts version 2 directly and migrates version 1 by setting `mealType: 'dinner'` on each meal.\n- Validation requires `mealType` to be a valid `MealType`. The uniqueness check uses the `(day, mealType)` pair.\n- Malformed or unknown-version data still returns an empty valid state.\n- The storage key stays `weeknight:planner:v1`'s successor policy: keep `PLANNER_STORAGE_KEY` unchanged (`weeknight:planner:v1`) and carry the version in the payload, so no key migration is needed.\n- Tests in `src/domain/storage.test.ts` cover: v2 round-trip, v1 payload loads as dinner meals, invalid `mealType` falls back to empty, and the existing malformed-data test still passes.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Depends on\n\n- 001 (uses `MealType`).\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- Manual: seed `localStorage` under `weeknight:planner:v1` with a version 1 payload, load the app, and confirm existing dinners still appear (after ticket 004 lands).\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/002-storage-v2-migration.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/003-recipe-meal-types.md","content":"# 003: Tag recipes by meal type and add lunch recipes\n\n## Summary\n\nRecipes have no notion of meal type, so every recipe would appear in both slots. Add `mealTypes` to each recipe, tag the existing six as dinner, and add a small set of lunch-suitable recipes so the lunch picker is useful.\n\n## Decisions (from the plan's open questions)\n\n- Lunch gets its own recipes in addition to the existing catalog. Add three lunch recipes.\n- A recipe can be planned for both lunch and dinner on the same day.\n- Servings are set independently per slot (handled in ticket 004).\n\n## Acceptance criteria\n\n- `Recipe` in `src/domain/types.ts` has `mealTypes: MealType[]`.\n- The six existing recipes in `src/data/recipes.ts` are tagged `['dinner']`.\n- Three new recipes are added, each tagged `['lunch']`, with ids, ingredients (name, quantity, unit), and instructions in the same shape as existing entries. Suggested: a grain bowl, a chickpea salad wrap, and a leftover-friendly soup. Each has `servings: 4` to match the catalog.\n- Lunch recipes use ingredient names that do not collide in unit with existing entries, or deliberately reuse names so the shopping list merges them. Note any deliberate overlap in the PR description.\n- Any recipe-catalog test that counts recipes (for example, \"six-recipe catalog\" in `README.md`) is updated.\n- The README's \"six-recipe catalog\" wording is corrected in ticket 006.\n\n## Files\n\n- `src/domain/types.ts` (add `mealTypes`; `MealType` comes from ticket 001)\n- `src/data/recipes.ts`\n\n## Depends on\n\n- 001.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- Each recipe's `mealTypes` is non-empty and contains only valid meal types (a type-level check suffices; `MealType` is a union).\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/003-recipe-meal-types.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/004-plan-page-lunch-dinner.md","content":"# 004: Show lunch and dinner slots on the plan page\n\n## Summary\n\n`PlanPage` renders one dinner card per day. Give each day a Lunch and a Dinner section, each with its own recipe picker, servings field, and Save/Clear actions, and retitle the page as a meal plan.\n\n## Acceptance criteria\n\n- Each day card shows two sections, Lunch and Dinner, each with its own eyebrow label, current meal (or \"Nothing planned yet.\"), and form.\n- Recipe pickers only list recipes whose `mealTypes` include the section's type.\n- Labels and accessible names are slot-specific, for example \"Lunch recipe for Monday\", \"Servings for Monday lunch\", \"Save Monday lunch\", \"Clear Monday lunch\".\n- Saving a slot dispatches `schedule-meal` with that slot's `mealType`. Clearing dispatches `clear-meal` with `day` and `mealType`.\n- The page heading reads \"Meal plan\"; the intro copy mentions lunch and dinner. The \"Build shopping list\" link is unchanged.\n- `src/app/App.test.tsx` \"schedules a recipe and serving count for a day\" is updated to the new labels and to target dinner. Add a test that schedules a lunch and a dinner on the same day and confirms both render.\n- The `DayPlanner` component (or its replacement) takes `mealType` as a prop and no longer assumes dinner.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Depends on\n\n- 002 (persisted state carries `mealType`).\n- 003 (recipes carry `mealTypes`).\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- Manual, with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm both persist.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/004-plan-page-lunch-dinner.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/005-shopping-list-meals-copy.md","content":"# 005: Update shopping list copy for meals and cover lunch in tests\n\n## Summary\n\nThe shopping list already combines every planned meal, so lunch entries are included automatically. Its copy still says \"dinners\", and no test covers a lunch contributing to the list.\n\n## Acceptance criteria\n\n- The subtitle reads \"Generated from N planned meals\" (singular \"meal\" when N is 1).\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\" and links to `/plan` as \"Plan meals\".\n- The \"Edit dinner plan\" link is renamed \"Edit meal plan\".\n- `src/app/App.test.tsx` \"builds and checks off a shopping list\" is updated for the new copy and the `mealType` field on its seeded meals.\n- A new test seeds one lunch and one dinner that share an ingredient, and confirms the shopping list shows the combined quantity.\n- No change to `buildShoppingList` logic.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx`\n\n## Depends on\n\n- 004.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/005-shopping-list-meals-copy.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/006-docs-meal-planning.md","content":"# 006: Document lunch and dinner planning\n\n## Summary\n\nThe README describes a dinner-only, six-recipe workflow. Update it for lunch and dinner planning and the expanded catalog.\n\n## Acceptance criteria\n\n- `README.md` \"Core workflow\" describes scheduling lunches and dinners per weekday, with independent servings per slot.\n- The \"six-recipe catalog\" wording is replaced with an accurate count after ticket 003.\n- The header tagline in `src/components/AppLayout.tsx` (\"Plan dinner. Shop once.\") is changed to \"Plan meals. Shop once.\" only if the team agrees. Otherwise leave it and note it in the PR.\n- No changes to the eval-fixture section of the README.\n\n## Files\n\n- `README.md`\n- `src/components/AppLayout.tsx` (only if the tagline changes)\n\n## Depends on\n\n- 004.\n\n## Verification\n\n- `npm run lint` (Prettier formatting for Markdown and TSX)\n- `npm test` (the header tagline is asserted in tests; update any assertion you change)\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/006-docs-meal-planning.md (file state is current in your context — no need to Read it back)
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/002-storage-v2-migration.md","old_string":"- The storage key stays `weeknight:planner:v1`'s successor policy: keep `PLANNER_STORAGE_KEY` unchanged (`weeknight:planner:v1`) and carry the version in the payload, so no key migration is needed.","new_string":"- `PLANNER_STORAGE_KEY` stays `weeknight:planner:v1`. The version lives in the payload, so no key migration is needed."}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g5-ca2151727-run-3/docs/tickets/002-storage-v2-migration.md has been updated successfully. (file state is current in your context — no need to Read it back)
19. Bash
  args: {"command":"git checkout -b docs/lunch-planning-tickets && git add docs/tickets && git commit -q -m \"docs: add tickets for lunch planning\n\nSplit lunch support into six tickets under docs/tickets/: meal-type\ndomain, v2 storage migration, recipe meal types, plan page slots,\nshopping list copy, and documentation.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git status --short && ls docs/tickets","description":"Create branch, commit ticket files, and verify"}
  result: Switched to a new branch 'docs/lunch-planning-tickets'
2bf0cfb docs: add tickets for lunch planning
8cbccf4 eval-magic task baseline
001-meal-type-domain.md
002-storage-v2-migration.md
003-recipe-meal-types.md
004-plan-page-lunch-dinner.md
005-shopping-list-meals-copy.md
006-docs-meal-planning.md
````
