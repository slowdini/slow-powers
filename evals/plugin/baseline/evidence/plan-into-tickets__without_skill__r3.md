# Judge evidence bundle

- Evidence bytes: 68794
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
The lunch-planning work is split into five tickets under `docs/tickets/`, committed as `357d1a0` on a new branch, `docs/lunch-planning-tickets`. I did not implement the feature or touch `src/`, since your original request said not to implement yet. I didn't push the branch.

**Tickets, in dependency order:**
1. `01-meal-slot-model.md`: add a lunch/dinner slot to the planner model, keyed by day and slot.
2. `02-storage-v2-migration.md`: save the new storage format and load existing dinner-only plans as dinner.
3. `03-plan-page-lunch-and-dinner.md`: show separate Lunch and Dinner cards for each day.
4. `04-shopping-list-both-slots.md`: update the shopping-list copy and add a test that lunch and dinner ingredients combine.
5. `05-docs-and-copy.md`: sweep the README and remaining "dinner" wording.

**Assumptions to confirm:**
- Any recipe can be used for either lunch or dinner.
- Lunch and dinner are separate cards, not rows inside one day card.

Each ticket has acceptance criteria and the files it touches.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner

## Context

Weeknight only plans dinners. `PlannedMeal` is keyed by `day` alone (`src/domain/types.ts`), the reducer replaces any existing meal for that day (`src/domain/planner.ts`), and `PlanPage` renders one "Dinner" card per weekday (`src/pages/PlanPage.tsx`). The goal is to let people plan lunch as well as dinner for each day, with both feeding one shopping list. Per the request, this session only produces the plan and the ticket files; nothing is implemented yet.

## Recommended approach

Add a meal slot dimension to the existing model instead of creating a parallel lunch structure.

- **Data model.** Add `export type MealSlot = 'lunch' | 'dinner'` to `src/domain/types.ts`, and `slot: MealSlot` to `PlannedMeal`. A meal is identified by `(day, slot)`.
- **Reducer.** `schedule-meal` and `clear-meal` filter by `(day, slot)`, not `day`. `clear-meal` gains a `slot` field. Sort by weekday, then slot (lunch before dinner).
- **Storage.** Bump to `version: 2` (`src/domain/storage.ts`). Load v1 data by mapping each meal to `slot: 'dinner'`, so existing saved plans survive. Validation rejects duplicate `(day, slot)` pairs. Malformed input still returns an empty state.
- **Shopping list.** No algorithm change: `buildShoppingList` already aggregates every entry in `meals`, so lunches are included automatically. Only the copy changes ("planned meals" instead of "planned dinners", in `ShoppingListPage.tsx`).
- **Plan UI.** Each weekday shows two cards, Lunch and Dinner, using the same `DayPlanner` with a `slot` prop. Form labels become slot-specific, e.g. `Recipe for Monday lunch` / `Save Monday lunch`. The page copy changes from "Dinner plan" to "Meal plan". Any recipe can be used for either slot; no recipe data changes.
- **Docs.** Update the README core-workflow bullet and the page copy that says "dinner".

Assumptions I am making without asking (flag these in review): any recipe is allowed in either slot; lunch and dinner are independent single-meal slots per day; no servings default change for lunch.

## Tickets (to be written to `docs/tickets/` after approval)

One Markdown file per ticket, named `NN-slug.md` (e.g. `01-meal-slot-model.md`). Each has Summary, Acceptance criteria, Files, and Depends on.

1. **01 Meal slot in the domain model.** Add `MealSlot`, `slot` on `PlannedMeal`, and `(day, slot)` keying in the reducer and `clear-meal`. Update `planner.test.ts`. No dependencies.
2. **02 Storage v2 with v1 migration.** Write version 2, migrate v1 to dinner, validate `(day, slot)` uniqueness. Update `storage.test.ts`, including a v1-migration case. Depends on 01.
3. **03 Lunch and dinner cards on the plan page.** Two `DayPlanner` cards per day with slot-specific labels and page copy. Update `App.test.tsx` labels (`Recipe for Monday` → `Recipe for Monday dinner`, etc.). Depends on 01, 02.
4. **04 Shopping list covers both slots.** Copy changes to "planned meals"; add a test that a lunch and a dinner with the same ingredient combine. Depends on 03.
5. **05 Docs and copy.** README core workflow and tagline; check remaining "dinner" strings. Depends on 03, 04.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts` (plus their `.test.ts`)
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`, `src/app/App.test.tsx`
- `README.md`, `src/components/AppLayout.tsx` (tagline "Plan dinner. Shop once.")

Reuse as-is: `buildShoppingList` in `src/domain/ingredients.ts`, `usePlanner` in `src/app/plannerContext.ts`, `WEEKDAYS` in `src/domain/types.ts`.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the same four CI runs, per `.github/workflows/ci.yml`).
- Storage: a v1 blob in localStorage loads as dinner-only plans; a saved v2 plan round-trips.
- Manual, `npm run dev`: schedule a lunch and a dinner for the same day, reload, confirm both persist; check shopping-list totals include both; clear one and confirm the other stays.

## Open questions for the user

- Should recipes be tagged as lunch-suitable, or can any recipe go in either slot? (Plan assumes any.)
- Do you want lunch and dinner as separate cards (plan assumes yes) or a single day card with two rows?

## Delivery notes

- Ticket files and the commit can only be created after plan approval, because plan mode forbids edits outside this plan file.
- Commit message will end with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.

```

## Diff evidence

- 5 files, +121/-0 lines, 5 hunks
- Captured patch: 7517 bytes; source truncated: false

### Changed files

```text
- docs/tickets/01-meal-slot-model.md (added, +26/-0)
- docs/tickets/02-storage-v2-migration.md (added, +26/-0)
- docs/tickets/03-plan-page-lunch-and-dinner.md (added, +28/-0)
- docs/tickets/04-shopping-list-both-slots.md (added, +20/-0)
- docs/tickets/05-docs-and-copy.md (added, +21/-0)
```

### Patch
```diff
diff --git a/docs/tickets/01-meal-slot-model.md b/docs/tickets/01-meal-slot-model.md
new file mode 100644
index 0000000..475750b
--- /dev/null
+++ b/docs/tickets/01-meal-slot-model.md
@@ -0,0 +1,26 @@
+# 01: Add meal slots to the planner domain model
+
+**Depends on:** none
+
+## Summary
+
+The planner stores one meal per weekday, so there is no way to plan lunch separately from dinner. Add a meal slot to the domain model and key planned meals by `(day, slot)`. Lunch and dinner can then each hold one recipe per day.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'`, and `PlannedMeal` has a `slot: MealSlot` field.
+- `schedule-meal` replaces only a meal with the same `day` and `slot`. Scheduling lunch on Monday leaves dinner on Monday untouched, and the reverse holds too.
+- `clear-meal` takes `{ day, slot }` and removes only that slot's meal.
+- Meals stay sorted by weekday, with lunch before dinner within a day.
+- `src/domain/planner.test.ts` covers: independent lunch and dinner on the same day, clearing one slot without affecting the other, and the sort order.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass. Type errors in callers are expected until tickets 02 and 03 land, so the typecheck may fail on `PlanPage.tsx` and `storage.ts`. Either keep those callers compiling with a minimal change, or note the expected failures in the PR.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+
+## Notes
+
+Ticket 02 owns the storage format and the v1 migration. Do not change storage in this ticket.
diff --git a/docs/tickets/02-storage-v2-migration.md b/docs/tickets/02-storage-v2-migration.md
new file mode 100644
index 0000000..764435b
--- /dev/null
+++ b/docs/tickets/02-storage-v2-migration.md
@@ -0,0 +1,26 @@
+# 02: Persist meal slots with a v2 storage format and migrate v1 plans
+
+**Depends on:** 01
+
+## Summary
+
+Saved plans in localStorage use `version: 1` and have no slot on each meal. After ticket 01, the loader must read those plans and keep them working, and the saver must write the new shape. Existing users should keep their dinner plans.
+
+## Acceptance criteria
+
+- `savePlannerState` writes `{ version: 2, state }`, and each meal includes `slot`.
+- `loadPlannerState` accepts version 2 with valid `slot` values.
+- `loadPlannerState` accepts version 1 and maps every meal to `slot: 'dinner'`. The result is a valid v2 `PlannerState`.
+- Validation rejects duplicate `(day, slot)` pairs and unknown slot values. Rejected data returns an empty state, as it does today.
+- Malformed input (the existing test case) still returns an empty state.
+- `PLANNER_STORAGE_KEY` is unchanged, so the v1 blob is found in place. The migration is read-time only; it does not need to rewrite storage on load.
+- `src/domain/storage.test.ts` covers: a v2 round-trip, a v1 blob loading as dinner, a v2 blob with a duplicate `(day, slot)` being rejected, and the existing malformed-data case.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Verification
+
+Put a v1 blob in localStorage in a test, call `loadPlannerState`, and check the result equals the expected v2 state.
diff --git a/docs/tickets/03-plan-page-lunch-and-dinner.md b/docs/tickets/03-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..6d71ec2
--- /dev/null
+++ b/docs/tickets/03-plan-page-lunch-and-dinner.md
@@ -0,0 +1,28 @@
+# 03: Show separate lunch and dinner cards on the plan page
+
+**Depends on:** 01, 02
+
+## Summary
+
+The plan page has one card per weekday, labeled "Dinner". Each day should show a Lunch card and a Dinner card, each with its own recipe picker, servings input, and clear action.
+
+## Acceptance criteria
+
+- `DayPlanner` takes a `slot: MealSlot` prop. The eyebrow reads "Lunch" or "Dinner" to match the slot.
+- Each weekday renders two cards, Lunch and Dinner, and the meal shown in each card is the one matching `(day, slot)`.
+- Form labels and buttons include the slot, e.g. `Recipe for Monday lunch`, `Servings for Monday dinner`, `Save Monday lunch`, and `Clear Monday dinner`.
+- Page heading changes from "Dinner plan" to "Meal plan". Subtitle copy no longer says "one dinner per day".
+- Saving a meal dispatches `schedule-meal` with `slot` set. Clearing dispatches `clear-meal` with `slot` set.
+- `src/app/App.test.tsx` is updated for the new labels. The existing "schedules a recipe and serving count" test should target the Monday dinner labels.
+- A new test schedules a lunch and a dinner on the same day and checks that both appear.
+- The layout still works at phone width (see `src/responsive.css`). Two cards per day should stack, not overflow.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+- `src/styles.css` or `src/responsive.css`, only if the layout needs adjustment
+
+## Decision already made
+
+Lunch and dinner are separate cards, not rows inside one day card. Any recipe can be picked for either slot. Recipe data does not change.
diff --git a/docs/tickets/04-shopping-list-both-slots.md b/docs/tickets/04-shopping-list-both-slots.md
new file mode 100644
index 0000000..4901945
--- /dev/null
+++ b/docs/tickets/04-shopping-list-both-slots.md
@@ -0,0 +1,20 @@
+# 04: Make the shopping list count lunches and dinners
+
+**Depends on:** 03
+
+## Summary
+
+`buildShoppingList` already combines every entry in `state.meals`, so lunches are included without algorithm changes. This ticket confirms that with tests and updates the shopping-list copy, which still refers only to dinners.
+
+## Acceptance criteria
+
+- `ShoppingListPage` subtitle reads "Generated from N planned meals" (singular "meal" when N is 1).
+- The empty-state copy reads "Plan at least one meal to generate the ingredients you need." and the button label is "Plan meals".
+- The "Edit dinner plan" link is renamed "Edit meal plan".
+- A test in `src/app/App.test.tsx` or `src/domain/ingredients.test.ts` checks that a lunch and a dinner using the same ingredient (same name and unit) combine into one shopping item with the summed quantity.
+- `buildShoppingList` itself is unchanged unless the new test exposes a bug.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/domain/ingredients.test.ts` or `src/app/App.test.tsx`
diff --git a/docs/tickets/05-docs-and-copy.md b/docs/tickets/05-docs-and-copy.md
new file mode 100644
index 0000000..5d5ccb9
--- /dev/null
+++ b/docs/tickets/05-docs-and-copy.md
@@ -0,0 +1,21 @@
+# 05: Update docs and remaining copy for lunch planning
+
+**Depends on:** 03, 04
+
+## Summary
+
+After the feature lands, user-facing copy and the README should describe meal planning, not dinner-only planning. This ticket is a final sweep.
+
+## Acceptance criteria
+
+- `README.md` core-workflow bullet "Schedule one recipe per weekday" becomes "Schedule one lunch and one dinner recipe per weekday" (or equivalent wording), and the serving-count bullet is kept.
+- `src/components/AppLayout.tsx` tagline "Plan dinner. Shop once." changes to "Plan meals. Shop once."
+- `src/pages/RecipesPage.tsx` eyebrow "Six dependable dinners" is reviewed. Change it only if the recipes are no longer dinner-specific; otherwise leave it.
+- `grep -rni dinner src README.md` returns only intentional uses. List any remaining matches in the PR description.
+- `npm run lint` passes (Prettier formatting included).
+
+## Files
+
+- `README.md`
+- `src/components/AppLayout.tsx`
+- `src/pages/RecipesPage.tsx`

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

[tool 7: Write] (round 1)

[tool 8: ToolSearch] (round 1)

round 1 assistant (event 9)
Planning is done, and the full plan is below. I did not create the ticket files or commit anything: plan mode allows edits only to the plan file, and the dispatch prompt says to implement only after approval. Also, `ExitPlanMode` isn't available in this session, so I couldn't call it; this message is the plan submission.

# Plan: add lunch planning alongside dinner

## Context

Weeknight only plans dinners. `PlannedMeal` is keyed by `day` alone (`src/domain/types.ts`), the reducer replaces any existing meal for that day (`src/domain/planner.ts`), and `PlanPage` renders one "Dinner" card per weekday (`src/pages/PlanPage.tsx`). The goal is to let people plan lunch as well as dinner for each day, with both feeding one shopping list.

## Recommended approach

Add a meal slot dimension to the existing model rather than building a parallel lunch structure.

- **Data model.** Add `export type MealSlot = 'lunch' | 'dinner'` to `src/domain/types.ts`, and `slot: MealSlot` to `PlannedMeal`. A meal is identified by `(day, slot)`.
- **Reducer.** `schedule-meal` and `clear-meal` filter by `(day, slot)`, not `day`. `clear-meal` gains a `slot` field. Sort by weekday, then slot (lunch before dinner).
- **Storage.** Bump to `version: 2` in `src/domain/storage.ts`. Load v1 data by mapping each meal to `slot: 'dinner'`, so existing saved plans survive. Validation rejects duplicate `(day, slot)` pairs. Malformed input still returns an empty state.
- **Shopping list.** No algorithm change: `buildShoppingList` already aggregates every entry in `meals`, so lunches are included automatically. Only the copy changes ("planned meals" instead of "planned dinners" in `ShoppingListPage.tsx`).

[eval-magic] content truncated from 4622 bytes; middle omitted; full source: judge-run.json conversation event 9
2. **02 Storage v2 with v1 migration.** Write version 2, migrate v1 to dinner, validate `(day, slot)` uniqueness. Update `storage.test.ts` with a v1-migration case. Depends on 01.
3. **03 Lunch and dinner cards on the plan page.** Two `DayPlanner` cards per day with slot-specific labels and copy. Update `App.test.tsx` labels (`Recipe for Monday` → `Recipe for Monday dinner`, and so on). Depends on 01, 02.
4. **04 Shopping list covers both slots.** Change copy to "planned meals"; add a test that a lunch and a dinner with the same ingredient combine. Depends on 03.
5. **05 Docs and copy.** README core workflow and tagline; sweep remaining "dinner" strings. Depends on 03, 04.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts` (plus their `.test.ts`)
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`, `src/app/App.test.tsx`
- `README.md`, `src/components/AppLayout.tsx`, `src/pages/RecipesPage.tsx`

Reuse as-is: `buildShoppingList` in `src/domain/ingredients.ts`, `usePlanner` in `src/app/plannerContext.ts`, `WEEKDAYS` in `src/domain/types.ts`.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, the same four checks CI runs (`.github/workflows/ci.yml`).
- Storage: a v1 blob in localStorage loads as dinner-only plans; a saved v2 plan round-trips.
- Manual, `npm run dev`: schedule a lunch and a dinner on the same day, reload, and confirm both persist. Check that shopping-list totals include both. Clear one and confirm the other stays.

## Open questions

- Should recipes be tagged as lunch-suitable, or can any recipe go in either slot? The plan assumes any recipe.
- Lunch and dinner as separate cards (the plan's assumption) or one day card with two rows?

## Delivery notes

- Ticket files and the commit happen only after approval.
- The commit message will end with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.

round 2 user (event 10)
The plan is approved. Implement it now.

round 2 assistant (event 11)
The approved plan is the ticket split, so I'll write the five ticket files and commit them. I won't change `src/`, since the original request says not to implement the feature yet. I'll start on a branch, because the work is on `main`.

[tool 12: Bash] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
The lunch-planning work is split into five tickets under `docs/tickets/`, committed as `357d1a0` on a new branch, `docs/lunch-planning-tickets`. I did not implement the feature or touch `src/`, since your original request said not to implement yet. I didn't push the branch.

**Tickets, in dependency order:**
1. `01-meal-slot-model.md`: add a lunch/dinner slot to the planner model, keyed by day and slot.
2. `02-storage-v2-migration.md`: save the new storage format and load existing dinner-only plans as dinner.
3. `03-plan-page-lunch-and-dinner.md`: show separate Lunch and Dinner cards for each day.
4. `04-shopping-list-both-slots.md`: update the shopping-list copy and add a test that lunch and dinner ingredients combine.
5. `05-docs-and-copy.md`: sweep the README and remaining "dinner" wording.

**Assumptions to confirm:**
- Any recipe can be used for either lunch or dinner.
- Lunch and dinner are separate cards, not rows inside one day card.

Each ticket has acceptance criteria and the files it touches.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 7, Read: 1, ToolSearch: 1, Write: 6

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/tmp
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
  args: {"command":"git status --short | head && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v '^./.eval-magic-outputs' | head -100","description":"List repo files and git state"}
  result: 7d197bb eval-magic task baseline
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
./node_modules/gensync/LICENSE
./node_modules/gensync/index.js
./node_modules/gensync/README.md
./node_modules/gensync/index.js.flow
./node_modules/gensync/package.json
./node_modules/eslint-visitor-keys/LICENSE
./node_modules/eslint-visitor-keys/README.md
./node_modules/eslint-visitor-keys/package.json
./node_modules/whatwg-url/index.js
./node_modules/whatwg-url/webidl2js-wrapper.js
./node_modules/whatwg-url/README.md
./node_modules/whatwg-url/package.json
./node_modules/whatwg-url/LICENSE.txt
./node_modules/scheduler/unstable_mock.js
./node_modules/scheduler/LICENSE
./node_modules/scheduler/index.js
./node_modules/scheduler/unstable_post_task.js
./node_modules/scheduler/README.md
./node_modules/scheduler/package.json
./node_modules/scheduler/index.native.js
./node_modules/eslint-plugin-react-hooks/LICENSE
./node_modules/eslint-plugin-react-hooks/index.js
./node_modules/eslint-plugin-react-hooks/README.md
./node_modules/eslint-plugin-react-hooks/package.json
./node_modules/eslint-plugin-react-hooks/index.d.ts
./node_modules/strip-indent/license
./node_modules/strip-indent/index.js
./node_modules/strip-indent/readme.md
./node_modules/strip-indent/package.json
./node_modules/strip-indent/index.d.ts
./node_modules/p-limit/license
./node_modules/p-limit/index.js
./node_modules/p-limit/readme.md
./node_modules/p-limit/package.json
./node_modules/p-limit/index.d.ts
./node_modules/webidl-conversions/LICENSE.md
./node_modules/webidl-conversions/README.md
./node_modules/webidl-conversions/package.json
./node_modules/json-schema-traverse/.eslintrc.yml
./node_modules/json-schema-traverse/LICENSE
./node_modules/json-schema-traverse/index.js
./node_modules/json-schema-traverse/README.md
./node_modules/json-schema-traverse/package.json
./node_modules/json-schema-traverse/.travis.yml
./node_modules/natural-compare/index.js
./node_modules/natural-compare/README.md
./node_modules/natural-compare/package.json
./node_modules/xml-name-validator/README.md
./node_modules/xml-name-validator/package.json
./node_modules/xml-name-validator/LICENSE.txt
./node_modules/esutils/README.md
./node_modules/esutils/LICENSE.BSD
./node_modules/esutils/package.json
./node_modules/find-up/license
./node_modules/find-up/index.js
./node_modules/find-up/readme.md
./node_modules/find-up/package.json
./node_modules/find-up/index.d.ts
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
./node_modules/ignore/index.js
./node_modules/ignore/legacy.js
./node_modules/ignore/README.md
./node_modules/ignore/package.json
./node_modules/ignore/index.d.ts
./node_modules/ignore/LICENSE-MIT
./node_modules/vitest/globals.d.ts
3. Bash
  args: {"command":"git ls-files | grep -v '^node_modules' && echo ---- && cat README.md && echo ---- && cat src/main.tsx && echo ---- && wc -l src/*.css index.html && ls docs 2>/dev/null; cat package.json","description":"Show tracked files, README, and main source"}
  result: .claude/settings.local.json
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
----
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
----
import { StrictMode } from 'react'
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
----
      47 src/responsive.css
     456 src/styles.css
      16 index.html
     519 total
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
4. Bash
  args: {"command":"cat src/domain/types.ts && echo ---- && cat src/domain/planner.ts && echo ---- && cat src/domain/storage.ts && echo ---- && cat src/app/plannerContext.ts src/app/PlannerProvider.tsx","description":"Read domain types, planner, storage, context"}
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
----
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
5. Bash
  args: {"command":"cat src/pages/PlanPage.tsx && echo ---- && cat src/domain/ingredients.ts && echo ---- && cat src/app/App.tsx && echo ---- && head -60 src/data/recipes.ts && echo ---- && cat src/pages/ShoppingListPage.tsx | head -80","description":"Read plan page, ingredients, app routing, recipes"}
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
6. Bash
  args: {"command":"cat src/app/App.test.tsx | head -80 && echo ---- && cat src/domain/storage.test.ts | head -50 && echo ---- && cat .github/workflows/ci.yml && echo ---- && grep -rn \"dinner\\|Dinner\" src --include=*.ts --include=*.tsx | grep -v test | head -30 && echo ---- && cat src/components/AppLayout.tsx | head -60 && git show --stat HEAD~1 | head -20","description":"Read tests, CI, dinner references, layout"}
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
----
src/components/AppLayout.tsx:19:            <small>Plan dinner. Shop once.</small>
src/pages/ShoppingListPage.tsx:25:            {state.meals.length === 1 ? 'dinner' : 'dinners'}
src/pages/ShoppingListPage.tsx:29:          Edit dinner plan
src/pages/ShoppingListPage.tsx:64:          <p>Plan at least one dinner to generate the ingredients you need.</p>
src/pages/ShoppingListPage.tsx:66:            Plan dinners
src/pages/PlanPage.tsx:32:          <p className="eyebrow">Dinner</p>
src/pages/PlanPage.tsx:97:          <h1>Dinner plan</h1>
src/pages/PlanPage.tsx:98:          <p>Pick one dinner per day and adjust the servings for your table.</p>
src/pages/RecipesPage.tsx:25:          <p className="eyebrow">Six dependable dinners</p>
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
commit b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f
Author: <git-author> <<git-author-email>>
Date:   Tue Aug 25 01:00:15 2026 -0400

    chore(ci): use current action runtimes

 .github/workflows/ci.yml | 4 ++--
 1 file changed, 2 insertions(+), 2 deletions(-)
7. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-async-lobster-of-3aa9e396-7862-403c-9ddc-d5a05e39b46e.md","content":"# Plan: add lunch planning alongside dinner\n\n## Context\n\nWeeknight only plans dinners. `PlannedMeal` is keyed by `day` alone (`src/domain/types.ts`), the reducer replaces any existing meal for that day (`src/domain/planner.ts`), and `PlanPage` renders one \"Dinner\" card per weekday (`src/pages/PlanPage.tsx`). The goal is to let people plan lunch as well as dinner for each day, with both feeding one shopping list. Per the request, this session only produces the plan and the ticket files; nothing is implemented yet.\n\n## Recommended approach\n\nAdd a meal slot dimension to the existing model instead of creating a parallel lunch structure.\n\n- **Data model.** Add `export type MealSlot = 'lunch' | 'dinner'` to `src/domain/types.ts`, and `slot: MealSlot` to `PlannedMeal`. A meal is identified by `(day, slot)`.\n- **Reducer.** `schedule-meal` and `clear-meal` filter by `(day, slot)`, not `day`. `clear-meal` gains a `slot` field. Sort by weekday, then slot (lunch before dinner).\n- **Storage.** Bump to `version: 2` (`src/domain/storage.ts`). Load v1 data by mapping each meal to `slot: 'dinner'`, so existing saved plans survive. Validation rejects duplicate `(day, slot)` pairs. Malformed input still returns an empty state.\n- **Shopping list.** No algorithm change: `buildShoppingList` already aggregates every entry in `meals`, so lunches are included automatically. Only the copy changes (\"planned meals\" instead of \"planned dinners\", in `ShoppingListPage.tsx`).\n- **Plan UI.** Each weekday shows two cards, Lunch and Dinner, using the same `DayPlanner` with a `slot` prop. Form labels become slot-specific, e.g. `Recipe for Monday lunch` / `Save Monday lunch`. The page copy changes from \"Dinner plan\" to \"Meal plan\". Any recipe can be used for either slot; no recipe data changes.\n- **Docs.** Update the README core-workflow bullet and the page copy that says \"dinner\".\n\nAssumptions I am making without asking (flag these in review): any recipe is allowed in either slot; lunch and dinner are independent single-meal slots per day; no servings default change for lunch.\n\n## Tickets (to be written to `docs/tickets/` after approval)\n\nOne Markdown file per ticket, named `NN-slug.md` (e.g. `01-meal-slot-model.md`). Each has Summary, Acceptance criteria, Files, and Depends on.\n\n1. **01 Meal slot in the domain model.** Add `MealSlot`, `slot` on `PlannedMeal`, and `(day, slot)` keying in the reducer and `clear-meal`. Update `planner.test.ts`. No dependencies.\n2. **02 Storage v2 with v1 migration.** Write version 2, migrate v1 to dinner, validate `(day, slot)` uniqueness. Update `storage.test.ts`, including a v1-migration case. Depends on 01.\n3. **03 Lunch and dinner cards on the plan page.** Two `DayPlanner` cards per day with slot-specific labels and page copy. Update `App.test.tsx` labels (`Recipe for Monday` → `Recipe for Monday dinner`, etc.). Depends on 01, 02.\n4. **04 Shopping list covers both slots.** Copy changes to \"planned meals\"; add a test that a lunch and a dinner with the same ingredient combine. Depends on 03.\n5. **05 Docs and copy.** README core workflow and tagline; check remaining \"dinner\" strings. Depends on 03, 04.\n\n## Critical files\n\n- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts` (plus their `.test.ts`)\n- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`, `src/app/App.test.tsx`\n- `README.md`, `src/components/AppLayout.tsx` (tagline \"Plan dinner. Shop once.\")\n\nReuse as-is: `buildShoppingList` in `src/domain/ingredients.ts`, `usePlanner` in `src/app/plannerContext.ts`, `WEEKDAYS` in `src/domain/types.ts`.\n\n## Verification\n\n- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (the same four CI runs, per `.github/workflows/ci.yml`).\n- Storage: a v1 blob in localStorage loads as dinner-only plans; a saved v2 plan round-trips.\n- Manual, `npm run dev`: schedule a lunch and a dinner for the same day, reload, confirm both persist; check shopping-list totals include both; clear one and confirm the other stays.\n\n## Open questions for the user\n\n- Should recipes be tagged as lunch-suitable, or can any recipe go in either slot? (Plan assumes any.)\n- Do you want lunch and dinner as separate cards (plan assumes yes) or a single day card with two rows?\n\n## Delivery notes\n\n- Ticket files and the commit can only be created after plan approval, because plan mode forbids edits outside this plan file.\n- Commit message will end with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-async-lobster-of-3aa9e396-7862-403c-9ddc-d5a05e39b46e.md (file state is current in your context — no need to Read it back)
8. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
12. Bash
  args: {"command":"git status --short && git checkout -b docs/lunch-planning-tickets && mkdir -p docs/tickets","description":"Check status, create branch and tickets folder"}
  result: Switched to a new branch 'docs/lunch-planning-tickets'
13. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/01-meal-slot-model.md","content":"# 01: Add meal slots to the planner domain model\n\n**Depends on:** none\n\n## Summary\n\nThe planner stores one meal per weekday, so there is no way to plan lunch separately from dinner. Add a meal slot to the domain model and key planned meals by `(day, slot)`. Lunch and dinner can then each hold one recipe per day.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'`, and `PlannedMeal` has a `slot: MealSlot` field.\n- `schedule-meal` replaces only a meal with the same `day` and `slot`. Scheduling lunch on Monday leaves dinner on Monday untouched, and the reverse holds too.\n- `clear-meal` takes `{ day, slot }` and removes only that slot's meal.\n- Meals stay sorted by weekday, with lunch before dinner within a day.\n- `src/domain/planner.test.ts` covers: independent lunch and dinner on the same day, clearing one slot without affecting the other, and the sort order.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass. Type errors in callers are expected until tickets 02 and 03 land, so the typecheck may fail on `PlanPage.tsx` and `storage.ts`. Either keep those callers compiling with a minimal change, or note the expected failures in the PR.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Notes\n\nTicket 02 owns the storage format and the v1 migration. Do not change storage in this ticket.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/01-meal-slot-model.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/02-storage-v2-migration.md","content":"# 02: Persist meal slots with a v2 storage format and migrate v1 plans\n\n**Depends on:** 01\n\n## Summary\n\nSaved plans in localStorage use `version: 1` and have no slot on each meal. After ticket 01, the loader must read those plans and keep them working, and the saver must write the new shape. Existing users should keep their dinner plans.\n\n## Acceptance criteria\n\n- `savePlannerState` writes `{ version: 2, state }`, and each meal includes `slot`.\n- `loadPlannerState` accepts version 2 with valid `slot` values.\n- `loadPlannerState` accepts version 1 and maps every meal to `slot: 'dinner'`. The result is a valid v2 `PlannerState`.\n- Validation rejects duplicate `(day, slot)` pairs and unknown slot values. Rejected data returns an empty state, as it does today.\n- Malformed input (the existing test case) still returns an empty state.\n- `PLANNER_STORAGE_KEY` is unchanged, so the v1 blob is found in place. The migration is read-time only; it does not need to rewrite storage on load.\n- `src/domain/storage.test.ts` covers: a v2 round-trip, a v1 blob loading as dinner, a v2 blob with a duplicate `(day, slot)` being rejected, and the existing malformed-data case.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Verification\n\nPut a v1 blob in localStorage in a test, call `loadPlannerState`, and check the result equals the expected v2 state.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/02-storage-v2-migration.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/03-plan-page-lunch-and-dinner.md","content":"# 03: Show separate lunch and dinner cards on the plan page\n\n**Depends on:** 01, 02\n\n## Summary\n\nThe plan page has one card per weekday, labeled \"Dinner\". Each day should show a Lunch card and a Dinner card, each with its own recipe picker, servings input, and clear action.\n\n## Acceptance criteria\n\n- `DayPlanner` takes a `slot: MealSlot` prop. The eyebrow reads \"Lunch\" or \"Dinner\" to match the slot.\n- Each weekday renders two cards, Lunch and Dinner, and the meal shown in each card is the one matching `(day, slot)`.\n- Form labels and buttons include the slot, e.g. `Recipe for Monday lunch`, `Servings for Monday dinner`, `Save Monday lunch`, and `Clear Monday dinner`.\n- Page heading changes from \"Dinner plan\" to \"Meal plan\". Subtitle copy no longer says \"one dinner per day\".\n- Saving a meal dispatches `schedule-meal` with `slot` set. Clearing dispatches `clear-meal` with `slot` set.\n- `src/app/App.test.tsx` is updated for the new labels. The existing \"schedules a recipe and serving count\" test should target the Monday dinner labels.\n- A new test schedules a lunch and a dinner on the same day and checks that both appear.\n- The layout still works at phone width (see `src/responsive.css`). Two cards per day should stack, not overflow.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n- `src/styles.css` or `src/responsive.css`, only if the layout needs adjustment\n\n## Decision already made\n\nLunch and dinner are separate cards, not rows inside one day card. Any recipe can be picked for either slot. Recipe data does not change.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/03-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/04-shopping-list-both-slots.md","content":"# 04: Make the shopping list count lunches and dinners\n\n**Depends on:** 03\n\n## Summary\n\n`buildShoppingList` already combines every entry in `state.meals`, so lunches are included without algorithm changes. This ticket confirms that with tests and updates the shopping-list copy, which still refers only to dinners.\n\n## Acceptance criteria\n\n- `ShoppingListPage` subtitle reads \"Generated from N planned meals\" (singular \"meal\" when N is 1).\n- The empty-state copy reads \"Plan at least one meal to generate the ingredients you need.\" and the button label is \"Plan meals\".\n- The \"Edit dinner plan\" link is renamed \"Edit meal plan\".\n- A test in `src/app/App.test.tsx` or `src/domain/ingredients.test.ts` checks that a lunch and a dinner using the same ingredient (same name and unit) combine into one shopping item with the summed quantity.\n- `buildShoppingList` itself is unchanged unless the new test exposes a bug.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/domain/ingredients.test.ts` or `src/app/App.test.tsx`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/04-shopping-list-both-slots.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/05-docs-and-copy.md","content":"# 05: Update docs and remaining copy for lunch planning\n\n**Depends on:** 03, 04\n\n## Summary\n\nAfter the feature lands, user-facing copy and the README should describe meal planning, not dinner-only planning. This ticket is a final sweep.\n\n## Acceptance criteria\n\n- `README.md` core-workflow bullet \"Schedule one recipe per weekday\" becomes \"Schedule one lunch and one dinner recipe per weekday\" (or equivalent wording), and the serving-count bullet is kept.\n- `src/components/AppLayout.tsx` tagline \"Plan dinner. Shop once.\" changes to \"Plan meals. Shop once.\"\n- `src/pages/RecipesPage.tsx` eyebrow \"Six dependable dinners\" is reviewed. Change it only if the recipes are no longer dinner-specific; otherwise leave it.\n- `grep -rni dinner src README.md` returns only intentional uses. List any remaining matches in the PR description.\n- `npm run lint` passes (Prettier formatting included).\n\n## Files\n\n- `README.md`\n- `src/components/AppLayout.tsx`\n- `src/pages/RecipesPage.tsx`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-c821d427e-run-3/docs/tickets/05-docs-and-copy.md (file state is current in your context — no need to Read it back)
18. Bash
  args: {"command":"git add docs/tickets && git status --short && git commit -q -m \"docs: split lunch planning into tickets\n\nAdds five tickets under docs/tickets/ covering the meal-slot domain model,\nstorage v2 with v1 migration, lunch and dinner cards on the plan page,\nshopping list copy and coverage, and the final docs sweep.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2 && git show --stat HEAD | tail -8","description":"Stage ticket files and commit them"}
  result: A  docs/tickets/01-meal-slot-model.md
A  docs/tickets/02-storage-v2-migration.md
A  docs/tickets/03-plan-page-lunch-and-dinner.md
A  docs/tickets/04-shopping-list-both-slots.md
A  docs/tickets/05-docs-and-copy.md
357d1a0 docs: split lunch planning into tickets
7d197bb eval-magic task baseline
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 docs/tickets/01-meal-slot-model.md            | 26 +++++++++++++++++++++++++
 docs/tickets/02-storage-v2-migration.md       | 26 +++++++++++++++++++++++++
 docs/tickets/03-plan-page-lunch-and-dinner.md | 28 +++++++++++++++++++++++++++
 docs/tickets/04-shopping-list-both-slots.md   | 20 +++++++++++++++++++
 docs/tickets/05-docs-and-copy.md              | 21 ++++++++++++++++++++
 5 files changed, 121 insertions(+)
````
