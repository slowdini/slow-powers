# Judge evidence bundle

- Evidence bytes: 71951
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 59631 ms; tokens: 639172
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-5/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-5/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-5/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-5/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
The four tickets are written and committed as `34a4a5c` (`docs: add lunch planning tickets`) on `main`. No source code changed, because the request was to split the work into tickets, not to implement it.

Tickets, in dependency order:

1. **`docs/tickets/001-meal-slot-domain.md`**: add the `lunch`/`dinner` slot to planned meals and make the reducer key on `(day, slot)`.
2. **`docs/tickets/002-planner-storage-v2.md`**: save state as version 2 with slots, and migrate existing saved plans to dinner.
3. **`docs/tickets/003-plan-page-lunch-and-dinner.md`**: give each day separate Lunch and Dinner sections on the plan page.
4. **`docs/tickets/004-shopping-list-and-docs-copy.md`**: change the shopping list copy to "meals", add a test that lunch and dinner ingredients combine, and update the README.

Each ticket lists its goal, acceptance criteria, files, dependencies and verification steps.

Assumptions from the approved plan:
- Lunch and dinner are both optional on any day.
- The same recipe can be used for both slots on one day.
- Servings default to 4 for both slots.
- Existing saved dinners become dinners.

Nothing has been run yet. The test, typecheck, build and lint commands are listed as verification in each ticket for whoever picks it up.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: let people plan lunch as well as dinner

## Context

Weeknight plans exactly one meal per weekday, and that meal is always dinner. The plan page hard-codes the "Dinner" eyebrow and the "Dinner plan" heading, the shopping list says "planned dinners", and the stored state (`weeknight:planner:v1`) has no notion of a meal slot. We want users to plan lunch and dinner for each day. Each day gets at most one lunch and one dinner. The shopping list keeps combining ingredients across everything planned. Existing saved dinner plans must survive the change.

## Recommended approach

**Data model.** Add a meal slot to the domain.
- `src/domain/types.ts`: `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `export type MealSlot = (typeof MEAL_SLOTS)[number]`. Add `slot: MealSlot` to `PlannedMeal`.
- Uniqueness becomes `(day, slot)`, not `day`.

**Reducer.** `src/domain/planner.ts`
- `schedule-meal` replaces only the meal with the same day and slot. Sort by weekday, then by slot (lunch before dinner).
- `clear-meal` takes `{ day, slot }`.
- Toggle and replace behaviour is unchanged.

**Storage.** `src/domain/storage.ts`
- Keep the storage key. Bump the envelope to `version: 2`, which writes `slot` on every meal.
- On load, accept `version: 1` and migrate each meal to `slot: 'dinner'`. Those were the only meals that existed. Keep rejecting malformed data the way the current code does.
- The "one per day" validation becomes "one per day and slot".

**UI.** `src/pages/PlanPage.tsx`
- Each day card shows two sections, Lunch and Dinner. Each has its own form, its own clear button, and its own labels ("Recipe for Monday lunch", "Save Monday lunch", and so on).
- Extract `DayPlanner` into a `MealSlotPlanner` component that takes `slot`. Its eyebrow and labels come from the slot.
- Heading becomes "Meal plan". Copy changes from "Pick one dinner per day" to "Pick lunch or dinner for each day".

**Shopping list.** `src/pages/ShoppingListPage.tsx` and `src/domain/ingredients.ts`
- `buildShoppingList` needs no logic change. It already aggregates over whatever meals it gets, so lunch and dinner ingredients combine.
- Update the copy from "planned dinners" to "planned meals", and the empty-state text to match.

**Recipes.** No new recipe data. Any recipe can be scheduled for either slot. Tagging recipes as lunch-suitable is out of scope.

**Assumptions I made, so you can redirect:**
- Lunch and dinner are both optional per day.
- The same recipe may be used for both slots on one day.
- Servings default to 4 for both slots, as today.
- Existing saved dinners become dinners.

## Tickets

Create `docs/tickets/` (it does not exist yet). Write one Markdown file per ticket, named `NNN-slug.md`. Each file has: Goal, Background, Acceptance criteria, Files, Depends on, and Verification. Commit them in a single commit. Dependency order: 001 → 002 → 003 → 004.

1. **001-meal-slot-domain.md**: add `MealSlot`, `slot` on `PlannedMeal`, and the `(day, slot)` reducer semantics in `planner.ts`. Update `planner.test.ts`.
2. **002-planner-storage-v2.md**: write version 2 with `slot`, migrate v1 to dinner, validate slot. Update `storage.test.ts`, including a v1 → v2 migration test and a malformed-slot test.
3. **003-plan-page-lunch-and-dinner.md**: the per-day Lunch and Dinner sections on `PlanPage.tsx`, with the `MealSlotPlanner` extraction and new copy. Add an App test that schedules a lunch and checks it does not replace the dinner.
4. **004-shopping-list-and-docs-copy.md**: shopping list copy ("planned meals"), a test in `ingredients.test.ts` or the App test showing lunch and dinner quantities combine, and README "Core workflow" wording ("one recipe per weekday" → "one recipe per meal slot per weekday").

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`
- `src/domain/ingredients.ts` (reused unchanged)
- Tests: `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/app/App.test.tsx`, `src/domain/ingredients.test.ts`
- `README.md`, plus the new `docs/tickets/*.md`

## Verification

- Ticket files exist under `docs/tickets/`, follow the same structure, and reference the files above.
- Once the tickets are implemented (not part of this task): `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, as CI runs them.
- Manual check: `npm run dev`, schedule a lunch and a dinner on the same day, and confirm the shopping list combines both. Load a v1 localStorage payload and confirm the dinner appears under Dinner.

## Execution note

This task says not to implement anything yet. Approval covers writing the four ticket files and committing them (`docs: add lunch planning tickets`, with the Co-Authored-By line from the session attribution reminder). No source code changes.

```

## Diff evidence

- 4 files, +132/-0 lines, 4 hunks
- Captured patch: 6712 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-domain.md (added, +34/-0)
- docs/tickets/002-planner-storage-v2.md (added, +31/-0)
- docs/tickets/003-plan-page-lunch-and-dinner.md (added, +34/-0)
- docs/tickets/004-shopping-list-and-docs-copy.md (added, +33/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-domain.md b/docs/tickets/001-meal-slot-domain.md
new file mode 100644
index 0000000..205d9ef
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain.md
@@ -0,0 +1,34 @@
+# 001: Add meal slots to the planner domain
+
+## Goal
+
+Planned meals carry a slot (`lunch` or `dinner`). A day can hold one meal per slot.
+
+## Background
+
+Today `PlannedMeal` has only `day`, `recipeId` and `servings`, and the reducer allows one meal per weekday. Lunch planning needs the uniqueness key to become `(day, slot)`. This ticket changes the domain only. Storage and UI follow in tickets 002 and 003.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot`.
+- `PlannedMeal` has `slot: MealSlot`.
+- `schedule-meal` replaces only a meal with the same day and slot. Other slots on that day are kept.
+- `clear-meal` takes `{ type: 'clear-meal', day, slot }` and removes only that day and slot.
+- Meals are sorted by weekday, then with lunch before dinner.
+- `toggle-shopping-item` and `replace-state` behave as before.
+- `planner.test.ts` covers: lunch and dinner on the same day coexist; scheduling the same slot again replaces it; clearing one slot leaves the other; sort order.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+
+## Depends on
+
+Nothing.
+
+## Verification
+
+- `npm test -- src/domain/planner.test.ts` passes.
+- `npm run typecheck` reports no errors from the domain files. Expect errors in `PlanPage.tsx` and `storage.ts` until tickets 002 and 003 land, since they construct meals and call `clear-meal` without a slot.
diff --git a/docs/tickets/002-planner-storage-v2.md b/docs/tickets/002-planner-storage-v2.md
new file mode 100644
index 0000000..e687b45
--- /dev/null
+++ b/docs/tickets/002-planner-storage-v2.md
@@ -0,0 +1,31 @@
+# 002: Persist meal slots and migrate saved dinner plans
+
+## Goal
+
+Saved planner state records each meal's slot. Existing saved plans load without loss, and their meals become dinners.
+
+## Background
+
+`src/domain/storage.ts` writes `{ version: 1, state }` under `weeknight:planner:v1`. Every saved meal predates slots, so they are all dinners. Keep the storage key and bump the envelope to `version: 2`. Accept version 1 on read and migrate it.
+
+## Acceptance criteria
+
+- `savePlannerState` writes `{ version: 2, state }`, and every meal includes `slot`.
+- `loadPlannerState` accepts version 1 and maps each meal to `slot: 'dinner'`.
+- Version 2 payloads are validated with `slot` required and one meal per `(day, slot)`.
+- Malformed data still returns `createPlannerState()`. An unknown slot value, such as `brunch`, counts as malformed.
+- `storage.test.ts` covers: v2 round trip; v1 migration to dinner; malformed slot returns an empty state; duplicate `(day, slot)` is rejected.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Depends on
+
+- 001 (the `MealSlot` type and `PlannedMeal.slot`)
+
+## Verification
+
+- `npm test -- src/domain/storage.test.ts` passes.
+- Manual: put a v1 payload in localStorage under `weeknight:planner:v1`, load the app, and confirm the dinner still shows under Dinner after ticket 003 lands.
diff --git a/docs/tickets/003-plan-page-lunch-and-dinner.md b/docs/tickets/003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..c948c21
--- /dev/null
+++ b/docs/tickets/003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,34 @@
+# 003: Plan lunch and dinner on the plan page
+
+## Goal
+
+Each day on the plan page has separate Lunch and Dinner sections. Users can schedule, change and clear each one on its own.
+
+## Background
+
+`src/pages/PlanPage.tsx` renders one `DayPlanner` per weekday. It hard-codes the "Dinner" eyebrow, the "Dinner plan" heading and the single-meal form. Extract a `MealSlotPlanner` component that takes a `slot` and a `day`, and render two per day.
+
+## Acceptance criteria
+
+- Each day card shows two sections, Lunch and Dinner, each with its own form and clear button.
+- Labels include the slot: "Recipe for Monday lunch", "Servings for Monday dinner", "Save Monday lunch", "Clear Monday dinner". Labels are unique per slot.
+- The page heading reads "Meal plan". The intro reads "Pick lunch or dinner for each day and adjust the servings for your table."
+- The "Build shopping list" link is unchanged.
+- `src/app/App.test.tsx` gets a test that schedules a lunch on Monday and confirms the Monday dinner, if any, is unchanged.
+- The existing "schedules a recipe" test is updated for the new labels.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Depends on
+
+- 001 (the reducer takes a slot)
+- 002 (saved state carries slots)
+
+## Verification
+
+- `npm test` passes.
+- `npm run typecheck` and `npm run build` pass.
+- Manual: `npm run dev`, schedule a lunch and a dinner for the same day, reload, and confirm both persist.
diff --git a/docs/tickets/004-shopping-list-and-docs-copy.md b/docs/tickets/004-shopping-list-and-docs-copy.md
new file mode 100644
index 0000000..695257b
--- /dev/null
+++ b/docs/tickets/004-shopping-list-and-docs-copy.md
@@ -0,0 +1,33 @@
+# 004: Shopping list covers all meals; update copy and README
+
+## Goal
+
+The shopping list describes meals rather than dinners and combines lunch and dinner ingredients. README wording matches the new behaviour.
+
+## Background
+
+`buildShoppingList` in `src/domain/ingredients.ts` already sums across whatever meals it is given, so it needs no logic change. `src/pages/ShoppingListPage.tsx` still says "planned dinners" in the intro and the empty state. `README.md` says "Schedule one recipe per weekday".
+
+## Acceptance criteria
+
+- The shopping list intro reads "Generated from N planned meals" (singular "meal" when N is 1).
+- The empty state reads "Plan at least one meal to generate the ingredients you need." and its button reads "Plan meals".
+- The "Edit dinner plan" link reads "Edit meal plan".
+- A test shows a recipe scheduled for lunch and the same recipe for dinner on another day produce combined quantities. Put it in `src/domain/ingredients.test.ts` or `src/app/App.test.tsx`.
+- README "Core workflow" reads "Schedule one recipe per meal slot each weekday (lunch or dinner)".
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/domain/ingredients.test.ts` (or `src/app/App.test.tsx`)
+- `README.md`
+
+## Depends on
+
+- 001 (meals carry slots)
+- 003 (the plan page wording that links here is final)
+
+## Verification
+
+- `npm test`, `npm run lint` (which includes `prettier --check`) pass.
+- Manual: the shopping list header counts lunch and dinner together.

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
Plan mode is on, so I haven't written any ticket files or made a commit. The plan is below, and it's also saved at `<home>/.claude/plans/read-the-file-at-enumerated-cookie-of-222684c1-cc80-411b-beac-570b063c28e8.md`. I couldn't call ExitPlanMode because that tool isn't available in this session, so approval has to come from you in a reply. Once you approve, I'll write the four tickets and commit them.

# Plan: let people plan lunch as well as dinner

## Context

Weeknight plans exactly one meal per weekday, and that meal is always dinner. The plan page hard-codes the "Dinner" eyebrow and the "Dinner plan" heading. The shopping list says "planned dinners". The stored state (`weeknight:planner:v1`) has no notion of a meal slot. We want users to plan lunch and dinner for each day. Each day gets at most one lunch and one dinner. The shopping list keeps combining ingredients across everything planned. Existing saved dinner plans must survive the change.

## Recommended approach

**Data model.** Add a meal slot to the domain.
- `src/domain/types.ts`: `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `export type MealSlot = (typeof MEAL_SLOTS)[number]`. Add `slot: MealSlot` to `PlannedMeal`.
- Uniqueness becomes `(day, slot)`, not `day`.

**Reducer.** `src/domain/planner.ts`
- `schedule-meal` replaces only the meal with the same day and slot. Sort by weekday, then by slot (lunch before dinner).
- `clear-meal` takes `{ day, slot }`.
- Toggle and replace behaviour is unchanged.

**Storage.** `src/domain/storage.ts`
- Keep the storage key. Bump the envelope to `version: 2`, which writes `slot` on every meal.
- On load, accept `version: 1` and migrate each meal to `slot: 'dinner'`. Those were the only meals that existed. Keep rejecting malformed data the way the current code does.
- The "one per day" validation becomes "one per day and slot".

**UI.** `src/pages/PlanPage.tsx`

[eval-magic] content truncated from 5352 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-5/run.json conversation event 10
2. **002-planner-storage-v2.md**: write version 2 with `slot`, migrate v1 to dinner, validate slot. Update `storage.test.ts`, including a v1 → v2 migration test and a malformed-slot test.
3. **003-plan-page-lunch-and-dinner.md**: the per-day Lunch and Dinner sections on `PlanPage.tsx`, with the `MealSlotPlanner` extraction and new copy. Add an App test that schedules a lunch and checks it does not replace the dinner.
4. **004-shopping-list-and-docs-copy.md**: shopping list copy ("planned meals"), a test in `ingredients.test.ts` or the App test showing lunch and dinner quantities combine, and README "Core workflow" wording ("one recipe per weekday" → "one recipe per meal slot per weekday").

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`
- `src/domain/ingredients.ts` (reused unchanged)
- Tests: `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/app/App.test.tsx`, `src/domain/ingredients.test.ts`
- `README.md`, plus the new `docs/tickets/*.md`

## Verification

- Ticket files exist under `docs/tickets/`, follow the same structure, and reference the files above.
- Once the tickets are implemented (not part of this task): `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, as CI runs them.
- Manual check: `npm run dev`, schedule a lunch and a dinner on the same day, and confirm the shopping list combines both. Load a v1 localStorage payload and confirm the dinner appears under Dinner.

## Execution note

The request says not to implement anything yet. Approval covers writing the four ticket files and committing them (`docs: add lunch planning tickets`, with the Co-Authored-By line from the session attribution reminder). No source code changes.

**Next step:** reply to approve, and I'll write the tickets and commit them.

round 2 user (event 11)
The plan is approved. Implement it now.

[tool 12: Bash] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Bash] (round 2)

round 2 assistant (event 18)
The four tickets are written and committed as `34a4a5c` (`docs: add lunch planning tickets`) on `main`. No source code changed, because the request was to split the work into tickets, not to implement it.

Tickets, in dependency order:

1. **`docs/tickets/001-meal-slot-domain.md`**: add the `lunch`/`dinner` slot to planned meals and make the reducer key on `(day, slot)`.
2. **`docs/tickets/002-planner-storage-v2.md`**: save state as version 2 with slots, and migrate existing saved plans to dinner.
3. **`docs/tickets/003-plan-page-lunch-and-dinner.md`**: give each day separate Lunch and Dinner sections on the plan page.
4. **`docs/tickets/004-shopping-list-and-docs-copy.md`**: change the shopping list copy to "meals", add a test that lunch and dinner ingredients combine, and update the README.

Each ticket lists its goal, acceptance criteria, files, dependencies and verification steps.

Assumptions from the approved plan:
- Lunch and dinner are both optional on any day.
- The same recipe can be used for both slots on one day.
- Servings default to 4 for both slots.
- Existing saved dinners become dinners.

Nothing has been run yet. The test, typecheck, build and lint commands are listed as verification in each ticket for whoever picks it up.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 8, Read: 1, ToolSearch: 1, Write: 5

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/tmp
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
  args: {"command":"git status --short | head -20; git log --oneline | head -5; find . -path ./.git -prune -o -type f -print | grep -v '^./tmp' | head -100","description":"List repo files and git state"}
  result: 00afb96 eval-magic task baseline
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
./.eval-magic-outputs/guard-denials.jsonl
./node_modules/.package-lock.json
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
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
./node_modules/ignore/index.js
./node_modules/ignore/legacy.js
./node_modules/ignore/README.md
./node_modules/ignore/package.json
./node_modules/ignore/index.d.ts
./node_modules/ignore/LICENSE-MIT
./node_modules/vitest/globals.d.ts
./node_modules/vitest/LICENSE.md
./node_modules/vitest/mocker.d.ts
./node_modules/vitest/environments.d.ts
./node_modules/vitest/optional-runtime-types.d.ts
./node_modules/vitest/config.d.ts
./node_modules/vitest/index.d.cts
./node_modules/vitest/runners.d.ts
./node_modules/vitest/suppress-warnings.cjs
./node_modules/vitest/snapshot.d.ts
./node_modules/vitest/suite.d.ts
./node_modules/vitest/worker.d.ts
./node_modules/vitest/README.md
./node_modules/vitest/package.json
./node_modules/vitest/jsdom.d.ts
./node_modules/vitest/index.cjs
./node_modules/vitest/coverage.d.ts
./node_modules/vitest/vitest.mjs
./node_modules/vitest/importMeta.d.ts
./node_modules/vitest/node.d.ts
./node_modules/vitest/optional-types.d.ts
./node_modules/vitest/import-meta.d.ts
./node_modules/vitest/reporters.d.ts
./node_modules/assertion-error/LICENSE
./node_modules/assertion-error/index.js
./node_modules/assertion-error/README.md
./node_modules/assertion-error/package.json
./node_modules/assertion-error/index.d.ts
./node_modules/esrecurse/.babelrc
./node_modules/esrecurse/esrecurse.js
./node_modules/esrecurse/README.md
./node_modules/esrecurse/gulpfile.babel.js
./node_modules/esrecurse/package.json
./node_modules/magic-string/LICENSE
./node_modules/magic-string/README.md
./node_modules/magic-string/package.json
./node_modules/picomatch/LICENSE
./node_modules/picomatch/index.js
./node_modules/picomatch/README.md
./node_modules/picomatch/posix.js
./node_modules/picomatch/package.json
./node_modules/is-glob/LICENSE
./node_modules/is-glob/index.js
./node_modules/is-glob/README.md
./node_modules/is-glob/package.json
./node_modules/typescript/README.md
./node_modules/typescript/package.json
./node_modules/typescript/LICENSE.txt
./node_modules/typescript/ThirdPartyNoticeText.txt
./node_modules/typescript/SECURITY.md
./node_modules/flat-cache/LICENSE
./node_modules/flat-cache/changelog.md
./node_modules/flat-cache/README.md
3. Bash
  args: {"command":"cat README.md; echo ----; cat package.json; echo ----; wc -l src/*.tsx src/*.css index.html; echo ----; cat src/main.tsx","description":"Read README, package.json and main source"}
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
----
      15 src/main.tsx
      47 src/responsive.css
     456 src/styles.css
      16 index.html
     534 total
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
4. Bash
  args: {"command":"find . -path ./node_modules -prune -o -path ./.git -prune -o -type f -print; echo ----; cat .eval-magic-outputs/guard-denials.jsonl | head -20; echo ----; cat .claude/settings.local.json; echo ----; cat .gitignore; ls docs 2>&1","description":"List project files excluding dependencies"}
  result: Exit code 1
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
./.eval-magic-outputs/guard-denials.jsonl
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
./.eval-magic-outputs/task/dispatch-prompt.txt
./.claude/skills/.slow-powers-eval-guard.json
./.claude/skills/.slow-powers-eval-guard-manifest.json
./.claude/skills/.slow-powers-eval-manifest.json
./.github/workflows/ci.yml
./.eval-magic-outputs/task/turn-1/claude-events.jsonl
./.eval-magic-outputs/task/turn-1/claude-stderr.log
./src/app/App.tsx
./src/app/App.test.tsx
./src/app/PlannerProvider.tsx
./src/app/plannerContext.ts
./src/test/setup.ts
./src/components/AppLayout.tsx
./src/data/recipes.ts
./src/pages/ShoppingListPage.tsx
./src/pages/RecipesPage.tsx
./src/pages/PlanPage.tsx
./src/pages/RecipeDetailPage.tsx
./src/domain/ingredients.ts
./src/domain/ingredients.test.ts
./src/domain/planner.test.ts
./src/domain/storage.ts
./src/domain/types.ts
./src/domain/storage.test.ts
./src/domain/planner.ts
----
----
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/personal/eval-magic/target/release/eval-magic\" guard \"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/.claude/skills/.slow-powers-eval-guard.json\""
          }
        ]
      }
    ]
  }
}
----
node_modules/
dist/
coverage/
*.local
.DS_Store
ls: docs: No such file or directory
5. Bash
  args: {"command":"for f in src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx src/app/App.tsx; do echo \"=== $f\"; cat $f; done","description":"Read domain and app planner source files"}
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
6. Bash
  args: {"command":"for f in src/domain/ingredients.ts src/pages/PlanPage.tsx src/pages/ShoppingListPage.tsx src/pages/RecipeDetailPage.tsx src/components/AppLayout.tsx; do echo \"=== $f\"; cat $f; done; echo \"=== recipes (head)\"; head -60 src/data/recipes.ts; grep -n \"id:\\|tags\" src/data/recipes.ts","description":"Read pages, ingredients logic and recipe data"}
  result: === src/domain/ingredients.ts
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
=== src/pages/PlanPage.tsx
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
=== recipes (head)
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
11:    tags: ['gluten-free', 'one-pan'],
25:    id: 'coconut-chickpea-curry',
31:    tags: ['vegan', 'one-pot'],
45:    id: 'tomato-basil-pasta',
51:    tags: ['vegetarian', 'quick'],
65:    id: 'sheet-pan-salmon',
71:    tags: ['gluten-free', 'quick'],
85:    id: 'black-bean-tacos',
91:    tags: ['vegan', 'quick'],
106:    id: 'mushroom-risotto',
112:    tags: ['vegetarian', 'weekend'],
128:  ...new Set(recipes.flatMap((recipe) => recipe.tags)),
7. Bash
  args: {"command":"cat src/domain/storage.test.ts | head -60; echo ====; cat src/domain/planner.test.ts | head -50; echo ====; cat src/app/App.test.tsx | head -80; echo ====; sed -n 128,140p src/data/recipes.ts; echo ====; cat .github/workflows/ci.yml | head -40","description":"Read tests and CI config for conventions"}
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
====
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
====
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
====
  ...new Set(recipes.flatMap((recipe) => recipe.tags)),
].sort()
====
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
8. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-enumerated-cookie-of-222684c1-cc80-411b-beac-570b063c28e8.md","content":"# Plan: let people plan lunch as well as dinner\n\n## Context\n\nWeeknight plans exactly one meal per weekday, and that meal is always dinner. The plan page hard-codes the \"Dinner\" eyebrow and the \"Dinner plan\" heading, the shopping list says \"planned dinners\", and the stored state (`weeknight:planner:v1`) has no notion of a meal slot. We want users to plan lunch and dinner for each day. Each day gets at most one lunch and one dinner. The shopping list keeps combining ingredients across everything planned. Existing saved dinner plans must survive the change.\n\n## Recommended approach\n\n**Data model.** Add a meal slot to the domain.\n- `src/domain/types.ts`: `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `export type MealSlot = (typeof MEAL_SLOTS)[number]`. Add `slot: MealSlot` to `PlannedMeal`.\n- Uniqueness becomes `(day, slot)`, not `day`.\n\n**Reducer.** `src/domain/planner.ts`\n- `schedule-meal` replaces only the meal with the same day and slot. Sort by weekday, then by slot (lunch before dinner).\n- `clear-meal` takes `{ day, slot }`.\n- Toggle and replace behaviour is unchanged.\n\n**Storage.** `src/domain/storage.ts`\n- Keep the storage key. Bump the envelope to `version: 2`, which writes `slot` on every meal.\n- On load, accept `version: 1` and migrate each meal to `slot: 'dinner'`. Those were the only meals that existed. Keep rejecting malformed data the way the current code does.\n- The \"one per day\" validation becomes \"one per day and slot\".\n\n**UI.** `src/pages/PlanPage.tsx`\n- Each day card shows two sections, Lunch and Dinner. Each has its own form, its own clear button, and its own labels (\"Recipe for Monday lunch\", \"Save Monday lunch\", and so on).\n- Extract `DayPlanner` into a `MealSlotPlanner` component that takes `slot`. Its eyebrow and labels come from the slot.\n- Heading becomes \"Meal plan\". Copy changes from \"Pick one dinner per day\" to \"Pick lunch or dinner for each day\".\n\n**Shopping list.** `src/pages/ShoppingListPage.tsx` and `src/domain/ingredients.ts`\n- `buildShoppingList` needs no logic change. It already aggregates over whatever meals it gets, so lunch and dinner ingredients combine.\n- Update the copy from \"planned dinners\" to \"planned meals\", and the empty-state text to match.\n\n**Recipes.** No new recipe data. Any recipe can be scheduled for either slot. Tagging recipes as lunch-suitable is out of scope.\n\n**Assumptions I made, so you can redirect:**\n- Lunch and dinner are both optional per day.\n- The same recipe may be used for both slots on one day.\n- Servings default to 4 for both slots, as today.\n- Existing saved dinners become dinners.\n\n## Tickets\n\nCreate `docs/tickets/` (it does not exist yet). Write one Markdown file per ticket, named `NNN-slug.md`. Each file has: Goal, Background, Acceptance criteria, Files, Depends on, and Verification. Commit them in a single commit. Dependency order: 001 → 002 → 003 → 004.\n\n1. **001-meal-slot-domain.md**: add `MealSlot`, `slot` on `PlannedMeal`, and the `(day, slot)` reducer semantics in `planner.ts`. Update `planner.test.ts`.\n2. **002-planner-storage-v2.md**: write version 2 with `slot`, migrate v1 to dinner, validate slot. Update `storage.test.ts`, including a v1 → v2 migration test and a malformed-slot test.\n3. **003-plan-page-lunch-and-dinner.md**: the per-day Lunch and Dinner sections on `PlanPage.tsx`, with the `MealSlotPlanner` extraction and new copy. Add an App test that schedules a lunch and checks it does not replace the dinner.\n4. **004-shopping-list-and-docs-copy.md**: shopping list copy (\"planned meals\"), a test in `ingredients.test.ts` or the App test showing lunch and dinner quantities combine, and README \"Core workflow\" wording (\"one recipe per weekday\" → \"one recipe per meal slot per weekday\").\n\n## Critical files\n\n- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`\n- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`\n- `src/domain/ingredients.ts` (reused unchanged)\n- Tests: `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/app/App.test.tsx`, `src/domain/ingredients.test.ts`\n- `README.md`, plus the new `docs/tickets/*.md`\n\n## Verification\n\n- Ticket files exist under `docs/tickets/`, follow the same structure, and reference the files above.\n- Once the tickets are implemented (not part of this task): `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, as CI runs them.\n- Manual check: `npm run dev`, schedule a lunch and a dinner on the same day, and confirm the shopping list combines both. Load a v1 localStorage payload and confirm the dinner appears under Dinner.\n\n## Execution note\n\nThis task says not to implement anything yet. Approval covers writing the four ticket files and committing them (`docs: add lunch planning tickets`, with the Co-Authored-By line from the session attribution reminder). No source code changes.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-enumerated-cookie-of-222684c1-cc80-411b-beac-570b063c28e8.md (file state is current in your context — no need to Read it back)
9. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
12. Bash
  args: {"command":"mkdir -p docs/tickets && git status --short && git rev-parse --abbrev-ref HEAD","description":"Create tickets directory and check git state"}
  result: main
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/001-meal-slot-domain.md","content":"# 001: Add meal slots to the planner domain\n\n## Goal\n\nPlanned meals carry a slot (`lunch` or `dinner`). A day can hold one meal per slot.\n\n## Background\n\nToday `PlannedMeal` has only `day`, `recipeId` and `servings`, and the reducer allows one meal per weekday. Lunch planning needs the uniqueness key to become `(day, slot)`. This ticket changes the domain only. Storage and UI follow in tickets 002 and 003.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot`.\n- `PlannedMeal` has `slot: MealSlot`.\n- `schedule-meal` replaces only a meal with the same day and slot. Other slots on that day are kept.\n- `clear-meal` takes `{ type: 'clear-meal', day, slot }` and removes only that day and slot.\n- Meals are sorted by weekday, then with lunch before dinner.\n- `toggle-shopping-item` and `replace-state` behave as before.\n- `planner.test.ts` covers: lunch and dinner on the same day coexist; scheduling the same slot again replaces it; clearing one slot leaves the other; sort order.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Depends on\n\nNothing.\n\n## Verification\n\n- `npm test -- src/domain/planner.test.ts` passes.\n- `npm run typecheck` reports no errors from the domain files. Expect errors in `PlanPage.tsx` and `storage.ts` until tickets 002 and 003 land, since they construct meals and call `clear-meal` without a slot.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/001-meal-slot-domain.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/002-planner-storage-v2.md","content":"# 002: Persist meal slots and migrate saved dinner plans\n\n## Goal\n\nSaved planner state records each meal's slot. Existing saved plans load without loss, and their meals become dinners.\n\n## Background\n\n`src/domain/storage.ts` writes `{ version: 1, state }` under `weeknight:planner:v1`. Every saved meal predates slots, so they are all dinners. Keep the storage key and bump the envelope to `version: 2`. Accept version 1 on read and migrate it.\n\n## Acceptance criteria\n\n- `savePlannerState` writes `{ version: 2, state }`, and every meal includes `slot`.\n- `loadPlannerState` accepts version 1 and maps each meal to `slot: 'dinner'`.\n- Version 2 payloads are validated with `slot` required and one meal per `(day, slot)`.\n- Malformed data still returns `createPlannerState()`. An unknown slot value, such as `brunch`, counts as malformed.\n- `storage.test.ts` covers: v2 round trip; v1 migration to dinner; malformed slot returns an empty state; duplicate `(day, slot)` is rejected.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Depends on\n\n- 001 (the `MealSlot` type and `PlannedMeal.slot`)\n\n## Verification\n\n- `npm test -- src/domain/storage.test.ts` passes.\n- Manual: put a v1 payload in localStorage under `weeknight:planner:v1`, load the app, and confirm the dinner still shows under Dinner after ticket 003 lands.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/002-planner-storage-v2.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/003-plan-page-lunch-and-dinner.md","content":"# 003: Plan lunch and dinner on the plan page\n\n## Goal\n\nEach day on the plan page has separate Lunch and Dinner sections. Users can schedule, change and clear each one on its own.\n\n## Background\n\n`src/pages/PlanPage.tsx` renders one `DayPlanner` per weekday. It hard-codes the \"Dinner\" eyebrow, the \"Dinner plan\" heading and the single-meal form. Extract a `MealSlotPlanner` component that takes a `slot` and a `day`, and render two per day.\n\n## Acceptance criteria\n\n- Each day card shows two sections, Lunch and Dinner, each with its own form and clear button.\n- Labels include the slot: \"Recipe for Monday lunch\", \"Servings for Monday dinner\", \"Save Monday lunch\", \"Clear Monday dinner\". Labels are unique per slot.\n- The page heading reads \"Meal plan\". The intro reads \"Pick lunch or dinner for each day and adjust the servings for your table.\"\n- The \"Build shopping list\" link is unchanged.\n- `src/app/App.test.tsx` gets a test that schedules a lunch on Monday and confirms the Monday dinner, if any, is unchanged.\n- The existing \"schedules a recipe\" test is updated for the new labels.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Depends on\n\n- 001 (the reducer takes a slot)\n- 002 (saved state carries slots)\n\n## Verification\n\n- `npm test` passes.\n- `npm run typecheck` and `npm run build` pass.\n- Manual: `npm run dev`, schedule a lunch and a dinner for the same day, reload, and confirm both persist.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/004-shopping-list-and-docs-copy.md","content":"# 004: Shopping list covers all meals; update copy and README\n\n## Goal\n\nThe shopping list describes meals rather than dinners and combines lunch and dinner ingredients. README wording matches the new behaviour.\n\n## Background\n\n`buildShoppingList` in `src/domain/ingredients.ts` already sums across whatever meals it is given, so it needs no logic change. `src/pages/ShoppingListPage.tsx` still says \"planned dinners\" in the intro and the empty state. `README.md` says \"Schedule one recipe per weekday\".\n\n## Acceptance criteria\n\n- The shopping list intro reads \"Generated from N planned meals\" (singular \"meal\" when N is 1).\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\" and its button reads \"Plan meals\".\n- The \"Edit dinner plan\" link reads \"Edit meal plan\".\n- A test shows a recipe scheduled for lunch and the same recipe for dinner on another day produce combined quantities. Put it in `src/domain/ingredients.test.ts` or `src/app/App.test.tsx`.\n- README \"Core workflow\" reads \"Schedule one recipe per meal slot each weekday (lunch or dinner)\".\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/domain/ingredients.test.ts` (or `src/app/App.test.tsx`)\n- `README.md`\n\n## Depends on\n\n- 001 (meals carry slots)\n- 003 (the plan page wording that links here is final)\n\n## Verification\n\n- `npm test`, `npm run lint` (which includes `prettier --check`) pass.\n- Manual: the shopping list header counts lunch and dinner together.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-5/docs/tickets/004-shopping-list-and-docs-copy.md (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"git add docs/tickets && git status --short && git commit -q -m \"docs: add lunch planning tickets\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline | head -2 && git show --stat HEAD | tail -6","description":"Stage ticket files and commit them"}
  result: A  docs/tickets/001-meal-slot-domain.md
A  docs/tickets/002-planner-storage-v2.md
A  docs/tickets/003-plan-page-lunch-and-dinner.md
A  docs/tickets/004-shopping-list-and-docs-copy.md
34a4a5c docs: add lunch planning tickets
00afb96 eval-magic task baseline

 docs/tickets/001-meal-slot-domain.md            | 34 +++++++++++++++++++++++++
 docs/tickets/002-planner-storage-v2.md          | 31 ++++++++++++++++++++++
 docs/tickets/003-plan-page-lunch-and-dinner.md  | 34 +++++++++++++++++++++++++
 docs/tickets/004-shopping-list-and-docs-copy.md | 33 ++++++++++++++++++++++++
 4 files changed, 132 insertions(+)
````
