# Judge evidence bundle

- Evidence bytes: 81389
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 80261 ms; tokens: 588544
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-3/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-3/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-3/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-3/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
The five lunch-planning tickets are written and committed as `6b568cb` on `main`. I did not implement the feature, because the request was only to split the work into tickets.

Files in `docs/tickets/`, in dependency order:

1. `001-meal-slot-model.md`: add a `lunch`/`dinner` slot to planned meals and key them by (day, slot). No dependencies.
2. `002-storage-v2-migration.md`: store payload v2 and migrate saved v1 plans to dinner so they aren't lost. Depends on 001.
3. `003-plan-page-slots.md`: show separate Lunch and Dinner sections on each day of the Plan page. Depends on 001.
4. `004-shopping-list-and-copy.md`: update the shopping-list wording, the nav tagline and the README for meals rather than dinners. Depends on 001.
5. `005-plan-layout-responsive.md`: adjust the styles so two sections fit in a day card at all widths. Depends on 003.

Each ticket lists its acceptance criteria, files and the four CI checks (`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`). I did not run those checks, since no code changed.

The commit contains only `docs/tickets/`, and it carries the Co-Authored-By line from the attribution reminder. Implementation is the next step. Say when you want it started.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: plan lunch as well as dinner

## Context

Weeknight plans one dinner per weekday. `PlannedMeal` is keyed by `day` alone (`src/domain/types.ts`), the reducer replaces by day (`src/domain/planner.ts`), and the Plan page hard-codes "Dinner" (`src/pages/PlanPage.tsx`). The request is to let people plan lunch too. Deliverable for this step: a split of the work into tickets, one Markdown file per ticket under `docs/tickets/`, committed. Nothing is implemented yet.

## Recommended approach

Add a meal-slot dimension instead of a parallel data structure. Recipes stay as they are.

- **Model** (`src/domain/types.ts`, `src/domain/planner.ts`): add `MEAL_SLOTS = ['lunch', 'dinner']` and `PlannedMeal.slot`. A meal's identity is the pair (day, slot). `schedule-meal` and `clear-meal` operate on that pair. Sort by weekday, then slot.
- **Persistence** (`src/domain/storage.ts`): payload version 2 with a validated `slot`. Loading a v1 payload migrates every meal to `dinner`, so saved plans survive. Malformed data still falls back to an empty state. Keep the storage key so no data is orphaned.
- **Shopping list** (`src/domain/ingredients.ts`): no logic change. It already aggregates over all meals regardless of day, so lunch and dinner feed one list.
- **Plan page** (`src/pages/PlanPage.tsx`): each day card shows a Lunch section and a Dinner section, each with its own selection, servings and form. Labels become "Lunch recipe for Monday", "Save Monday lunch", "Clear Monday lunch", and so on. Page copy changes from "Dinner plan" to a meal-plan heading.
- **Other copy**: `ShoppingListPage.tsx` ("planned meals", "Edit meal plan"), `AppLayout.tsx` tagline, and the README "Core workflow" bullet.

Decisions I made (redirect if wrong):
- Lunch and dinner are independent. One recipe per (day, slot). The same recipe may appear in both.
- Lunch servings default to 4, same as dinner.
- No lunch/dinner tags on recipes. The catalog is untouched.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`, `src/components/AppLayout.tsx`
- `src/styles.css` (`.plan-grid`, `.day-card`, `.day-form`, ~lines 292–332), `src/responsive.css`
- `README.md` (Core workflow)
- Tests that need `slot` added or selectors updated: `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/domain/ingredients.test.ts`, `src/app/App.test.tsx`

Reuse: `WEEKDAYS` and `dayLabel` (PlanPage), `createPlannerState`, the `isWeekday`/`isPlannedMeal` validators (storage.ts), and `buildShoppingList` unchanged.

## Tickets

Each ticket is `docs/tickets/NNN-slug.md` with: title, depends-on, summary, acceptance criteria, files, verification.

1. `001-meal-slot-model.md`: add `MealSlot` and `PlannedMeal.slot`; reducer keyed by (day, slot); update fixtures in planner and ingredient tests. Depends on: none.
2. `002-storage-v2-migration.md`: payload v2 with slot validation; migrate v1 to dinner; tests for v1 load, v2 round-trip, invalid slot rejected. Depends on: 001.
3. `003-plan-page-slots.md`: Lunch and Dinner sections per day, new labels and copy; update the existing scheduling test and add a lunch scheduling test. Depends on: 001.
4. `004-shopping-list-and-copy.md`: shopping-list count and copy, nav tagline, README bullet; test that a lunch meal appears in the list. Depends on: 001.
5. `005-plan-layout-responsive.md`: styles for two slot sections inside a day card at desktop, tablet (820px) and phone (560px) widths; no horizontal scroll with the 16px gutter. Depends on: 003.

After the tickets are written, commit only `docs/tickets/` with `docs: add lunch planning tickets`, ending with the Co-Authored-By line. Do not stage `tmp/` or `.eval-magic-outputs/`.

## Verification

Each ticket runs the CI set: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.

For the feature as a whole (once tickets are implemented):
- Schedule lunch and dinner on the same day, reload, and confirm both persist.
- Seed a v1 `weeknight:planner:v1` payload in devtools; confirm its meals show under Dinner after reload.
- Confirm the shopping list includes lunch-only meals.
- At 390px width, confirm no horizontal scroll.

## Next step after approval

Write the five ticket files and commit them. Implementation is not part of this request.

```

## Diff evidence

- 5 files, +156/-0 lines, 5 hunks
- Captured patch: 8378 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-model.md (added, +32/-0)
- docs/tickets/002-storage-v2-migration.md (added, +32/-0)
- docs/tickets/003-plan-page-slots.md (added, +30/-0)
- docs/tickets/004-shopping-list-and-copy.md (added, +33/-0)
- docs/tickets/005-plan-layout-responsive.md (added, +29/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-model.md b/docs/tickets/001-meal-slot-model.md
new file mode 100644
index 0000000..5b1c7a8
--- /dev/null
+++ b/docs/tickets/001-meal-slot-model.md
@@ -0,0 +1,32 @@
+# 001: Add meal slot to the planner model
+
+**Depends on:** none
+
+## Summary
+
+The planner stores one meal per weekday. Add a `slot` so that each weekday can hold a lunch and a dinner. A meal's identity becomes the pair (day, slot).
+
+## Background
+
+- `PlannedMeal` in `src/domain/types.ts` is `{ day, recipeId, servings }`.
+- `plannerReducer` in `src/domain/planner.ts` handles `schedule-meal` and `clear-meal` by `day` alone.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot`. `PlannedMeal` gains `slot: MealSlot`.
+- `schedule-meal` replaces only the meal with the same (day, slot). Other slots on that day are kept.
+- `clear-meal` takes `{ type: 'clear-meal', day, slot }` and removes only that (day, slot) meal.
+- Meals stay sorted by weekday, then by slot in `MEAL_SLOTS` order.
+- `buildShoppingList` in `src/domain/ingredients.ts` is unchanged.
+- Test fixtures in `src/domain/planner.test.ts` and `src/domain/ingredients.test.ts` include `slot`. New planner tests cover: lunch and dinner on the same day coexist; clearing one slot leaves the other.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+- `src/domain/ingredients.test.ts`
+
+## Verification
+
+`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.
diff --git a/docs/tickets/002-storage-v2-migration.md b/docs/tickets/002-storage-v2-migration.md
new file mode 100644
index 0000000..4252f74
--- /dev/null
+++ b/docs/tickets/002-storage-v2-migration.md
@@ -0,0 +1,32 @@
+# 002: Persist meal slots with a v2 storage payload
+
+**Depends on:** 001
+
+## Summary
+
+Saved plans must keep working after the slot change. Store payload version 2 with a validated `slot`, and migrate existing v1 payloads so their meals become dinners.
+
+## Background
+
+- `src/domain/storage.ts` stores `{ version: 1, state }` under `PLANNER_STORAGE_KEY = 'weeknight:planner:v1'`.
+- `loadPlannerState` currently rejects any version other than 1, which would silently wipe a user's saved dinners.
+- Existing validators `isWeekday` and `isPlannedMeal` are reused.
+
+## Acceptance criteria
+
+- Keep `PLANNER_STORAGE_KEY` unchanged so no data is orphaned.
+- `savePlannerState` always writes `{ version: 2, state }`, where each meal has a valid `slot`.
+- `loadPlannerState` accepts version 1 and migrates every meal to `slot: 'dinner'`. The result is returned in v2 shape.
+- `loadPlannerState` accepts version 2 meals only when `slot` is one of `MEAL_SLOTS`.
+- Uniqueness check changes from day-only to (day, slot).
+- Malformed data still returns an empty state, as it does today.
+- Tests in `src/domain/storage.test.ts` cover: v2 round-trip; v1 payload loads with dinner slots; v2 meal with an invalid slot is rejected; the existing malformed-data test is updated for v2.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Verification
+
+`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Manually: seed a v1 payload in devtools and confirm the meal appears under Dinner after reload (after ticket 003 is in).
diff --git a/docs/tickets/003-plan-page-slots.md b/docs/tickets/003-plan-page-slots.md
new file mode 100644
index 0000000..6a49635
--- /dev/null
+++ b/docs/tickets/003-plan-page-slots.md
@@ -0,0 +1,30 @@
+# 003: Plan page: lunch and dinner for each day
+
+**Depends on:** 001
+
+## Summary
+
+`PlanPage` shows one dinner form per day. Each day card should instead show a Lunch section and a Dinner section, each with its own selection, servings, save and clear.
+
+## Background
+
+- `src/pages/PlanPage.tsx` has a `DayPlanner` component that hard-codes "Dinner", finds one meal by `day`, and uses labels "Recipe for {Day}", "Servings for {Day}", "Save {Day}", "Clear {Day}".
+- `src/app/App.test.tsx` ("schedules a recipe and serving count for a day") relies on those labels.
+
+## Acceptance criteria
+
+- Each day card renders two sections, Lunch then Dinner. Each section has its own heading eyebrow, `scheduled-meal` / "Nothing planned yet." state, form, and clear button.
+- Labels and buttons are slot-specific: "Lunch recipe for Monday", "Lunch servings for Monday", "Save Monday lunch", "Clear Monday lunch"; the same pattern for Dinner.
+- Lunch servings default to 4, the same as dinner.
+- Page heading changes from "Dinner plan" to "Meal plan". Copy says to pick lunch and dinner for each day. The "Build shopping list" link is unchanged.
+- The `DayPlanner` finds its meal by (day, slot).
+- `src/app/App.test.tsx` scheduling test is updated to the new labels. A new test schedules a lunch and a dinner on the same day and sees both.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Verification
+
+`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Manually: schedule lunch and dinner on one day, reload, confirm both persist.
diff --git a/docs/tickets/004-shopping-list-and-copy.md b/docs/tickets/004-shopping-list-and-copy.md
new file mode 100644
index 0000000..b8fb675
--- /dev/null
+++ b/docs/tickets/004-shopping-list-and-copy.md
@@ -0,0 +1,33 @@
+# 004: Shopping list and app copy for lunch
+
+**Depends on:** 001
+
+## Summary
+
+The shopping list already includes every planned meal, lunch included, but its copy talks only about dinners. Update that copy, the navigation tagline and the README so they describe meals.
+
+## Background
+
+- `src/pages/ShoppingListPage.tsx` shows "Generated from N planned dinners", a "Edit dinner plan" link, and an empty state "Plan dinners".
+- `src/components/AppLayout.tsx` has the tagline "Plan dinner. Shop once."
+- `README.md` "Core workflow" says "Schedule one recipe per weekday".
+- `buildShoppingList` in `src/domain/ingredients.ts` needs no change.
+
+## Acceptance criteria
+
+- Shopping-list subtitle reads "Generated from N planned meals" (singular "meal" when N is 1).
+- Link reads "Edit meal plan". Empty state reads "Plan meals" and "Plan at least one meal to generate...".
+- Tagline reads "Plan meals. Shop once."
+- README bullet reads "Schedule one recipe per meal slot (lunch or dinner) per weekday."
+- `src/app/App.test.tsx` shopping-list test is updated for the new subtitle text. A new test seeds a lunch-only meal and checks that its ingredients appear in the list.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/components/AppLayout.tsx`
+- `README.md`
+- `src/app/App.test.tsx`
+
+## Verification
+
+`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Manually: schedule only a lunch and confirm the shopping list is populated.
diff --git a/docs/tickets/005-plan-layout-responsive.md b/docs/tickets/005-plan-layout-responsive.md
new file mode 100644
index 0000000..cc1633a
--- /dev/null
+++ b/docs/tickets/005-plan-layout-responsive.md
@@ -0,0 +1,29 @@
+# 005: Responsive layout for lunch and dinner sections
+
+**Depends on:** 003
+
+## Summary
+
+Each day card now holds two slot sections. Adjust the styles so the two sections read clearly and the page works at every breakpoint.
+
+## Background
+
+- `src/styles.css` (~lines 292–332): `.plan-grid` (two columns), `.day-card`, `.day-card-heading`, `.scheduled-meal`, `.day-form` (three-column grid).
+- `src/responsive.css`: `.plan-grid` goes to two columns at 820px and one column at 560px; `.day-form` goes to one column at 820px.
+
+## Acceptance criteria
+
+- Lunch and dinner sections are visually separated inside a day card (spacing and a divider or heading hierarchy), with a consistent treatment at every width.
+- The `.day-form` three-column layout still fits its inputs and button at desktop width without wrapping badly.
+- At 820px and 560px widths the existing breakpoints still produce the expected column counts.
+- At 390px width there is no horizontal page scroll, with a 16px side gutter.
+- No new colours outside the existing CSS tokens.
+
+## Files
+
+- `src/styles.css`
+- `src/responsive.css`
+
+## Verification
+
+`npm run build`, `npm run lint` (Prettier checks CSS). Manually: `npm run dev` and check the Plan page at desktop, 820px, 560px and 390px widths, including scroll width.

```

## Conversation transcript

```text
Status `completed`; 1 followup(s) delivered.

round 1 user (event 0)
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.

[tool 1: Read] (round 1)

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Read] (round 1)

[tool 5: Bash] (round 1)

[tool 6: Bash] (round 1)

[tool 7: Bash] (round 1)

[tool 8: Bash] (round 1)

[tool 9: Bash] (round 1)

[tool 10: Write] (round 1)

[tool 11: ToolSearch] (round 1)

round 1 assistant (event 12)
I couldn't write the ticket files or commit them, because plan mode is on and blocks edits. The plan below is also saved at `<home>/.claude/plans/read-the-file-at-gentle-sonnet-of-14bd7eb8-423a-43c8-9589-57252af922b7.md`. The `ExitPlanMode` tool isn't available in this session, so I'm delivering the plan here.

# Plan: plan lunch as well as dinner

## Context

Weeknight plans one dinner per weekday. `PlannedMeal` is keyed by `day` alone (`src/domain/types.ts`), the reducer replaces by day (`src/domain/planner.ts`), and the Plan page hard-codes "Dinner" (`src/pages/PlanPage.tsx`). The request is to let people plan lunch too. Deliverable for this step: a split of the work into tickets, one Markdown file per ticket under `docs/tickets/`, committed. Nothing is implemented yet.

## Recommended approach

Add a meal-slot dimension instead of a parallel data structure. Recipes stay as they are.

- **Model** (`src/domain/types.ts`, `src/domain/planner.ts`): add `MEAL_SLOTS = ['lunch', 'dinner']` and `PlannedMeal.slot`. A meal's identity is the pair (day, slot). `schedule-meal` and `clear-meal` operate on that pair. Sort by weekday, then slot.
- **Persistence** (`src/domain/storage.ts`): payload version 2 with a validated `slot`. Loading a v1 payload migrates every meal to `dinner`, so saved plans survive. Malformed data still falls back to an empty state. Keep the storage key so no data is orphaned.
- **Shopping list** (`src/domain/ingredients.ts`): no logic change. It already aggregates over all meals regardless of day, so lunch and dinner feed one list.
- **Plan page** (`src/pages/PlanPage.tsx`): each day card shows a Lunch section and a Dinner section, each with its own selection, servings and form. Labels become "Lunch recipe for Monday", "Save Monday lunch", "Clear Monday lunch", and so on. Page copy changes from "Dinner plan" to a meal-plan heading.

[eval-magic] content truncated from 5293 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/ccdd180be/run-3/run.json conversation event 12
3. `003-plan-page-slots.md`: Lunch and Dinner sections per day, new labels and copy; update the existing scheduling test and add a lunch scheduling test. Depends on: 001.
4. `004-shopping-list-and-copy.md`: shopping-list count and copy, nav tagline, README bullet; test that a lunch meal appears in the list. Depends on: 001.
5. `005-plan-layout-responsive.md`: styles for two slot sections inside a day card at desktop, tablet (820px) and phone (560px) widths; no horizontal scroll with the 16px gutter. Depends on: 003.

After the tickets are written, commit only `docs/tickets/` with `docs: add lunch planning tickets`, ending with the Co-Authored-By line. Do not stage `tmp/` or `.eval-magic-outputs/`.

## Verification

Each ticket runs the CI set: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.

For the feature as a whole (once tickets are implemented):
- Schedule lunch and dinner on the same day, reload, and confirm both persist.
- Seed a v1 `weeknight:planner:v1` payload in devtools; confirm its meals show under Dinner after reload.
- Confirm the shopping list includes lunch-only meals.
- At 390px width, confirm no horizontal scroll.

## Next step after approval

Write the five ticket files and commit them. Implementation is not part of this request.

## Closing summary

- **Done:** Read the dispatch file, explored the repo read-only, and wrote this plan to the plan file.
- **Not done:** `docs/tickets/` is not created and nothing is committed. Plan mode blocks those writes, and the dispatch says to commit only once the tickets are done.
- **Known gap:** The README's "Using this repository as an eval fixture" section and `.github/workflows/ci.yml` are unchanged by this plan.
- **Open point:** The plan takes the defaults listed under "Decisions I made". If you want lunch and dinner to share a recipe rule or a different servings default, say so before approval.

round 2 user (event 13)
The plan is approved. Implement it now.

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Write] (round 2)

round 2 assistant (event 19)
Now I'll confirm only the ticket files are staged, then commit them.

[tool 20: Bash] (round 2)

round 2 assistant (event 21)
The five lunch-planning tickets are written and committed as `6b568cb` on `main`. I did not implement the feature, because the request was only to split the work into tickets.

Files in `docs/tickets/`, in dependency order:

1. `001-meal-slot-model.md`: add a `lunch`/`dinner` slot to planned meals and key them by (day, slot). No dependencies.
2. `002-storage-v2-migration.md`: store payload v2 and migrate saved v1 plans to dinner so they aren't lost. Depends on 001.
3. `003-plan-page-slots.md`: show separate Lunch and Dinner sections on each day of the Plan page. Depends on 001.
4. `004-shopping-list-and-copy.md`: update the shopping-list wording, the nav tagline and the README for meals rather than dinners. Depends on 001.
5. `005-plan-layout-responsive.md`: adjust the styles so two sections fit in a day card at all widths. Depends on 003.

Each ticket lists its acceptance criteria, files and the four CI checks (`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`). I did not run those checks, since no code changed.

The commit contains only `docs/tickets/`, and it carries the Co-Authored-By line from the attribution reminder. Implementation is the next step. Say when you want it started.
```

## Tool invocation summary

````text
17 invocation(s); by name: Bash: 8, Read: 2, ToolSearch: 1, Write: 6

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3
2	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/tmp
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
  args: {"command":"git status --short && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v '^./.eval-magic' | head -100 && ls docs 2>/dev/null","description":"List repo files and status"}
  result: Exit code 1
9772cb1 eval-magic task baseline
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
./node_modules/react-is/build-info.json
./node_modules/react-is/LICENSE
./node_modules/react-is/index.js
./node_modules/react-is/README.md
./node_modules/react-is/package.json
./node_modules/flatted/LICENSE
./node_modules/flatted/esm.js
./node_modules/flatted/index.js
./node_modules/flatted/README.md
./node_modules/flatted/package.json
./node_modules/flatted/min.js
./node_modules/flatted/es.js
./node_modules/ms/license.md
./node_modules/ms/index.js
./node_modules/ms/readme.md
./node_modules/ms/package.json
./node_modules/prelude-ls/LICENSE
./node_modules/prelude-ls/CHANGELOG.md
./node_modules/prelude-ls/README.md
./node_modules/prelude-ls/package.json
./node_modules/min-indent/license
./node_modules/min-indent/index.js
./node_modules/min-indent/readme.md
./node_modules/min-indent/package.json
./node_modules/node-releases/LICENSE
./node_modules/node-releases/README.md
./node_modules/node-releases/package.json
./node_modules/escape-string-regexp/license
./node_modules/escape-string-regexp/index.js
./node_modules/escape-string-regexp/readme.md
./node_modules/escape-string-regexp/package.json
./node_modules/escape-string-regexp/index.d.ts
./node_modules/indent-string/license
./node_modules/indent-string/index.js
./node_modules/indent-string/readme.md
./node_modules/indent-string/package.json
./node_modules/indent-string/index.d.ts
./node_modules/std-env/README.md
./node_modules/std-env/package.json
./node_modules/std-env/LICENCE
./node_modules/lru-cache/LICENSE
./node_modules/lru-cache/index.js
./node_modules/lru-cache/README.md
./node_modules/lru-cache/package.json
./node_modules/imurmurhash/imurmurhash.js
./node_modules/imurmurhash/README.md
./node_modules/imurmurhash/package.json
./node_modules/imurmurhash/imurmurhash.min.js
./node_modules/eslint-scope/LICENSE
./node_modules/eslint-scope/README.md
./node_modules/eslint-scope/package.json
./node_modules/punycode/punycode.es6.js
./node_modules/punycode/punycode.js
./node_modules/punycode/LICENSE-MIT.txt
./node_modules/punycode/README.md
./node_modules/punycode/package.json
./node_modules/estree-walker/LICENSE
./node_modules/estree-walker/README.md
./node_modules/estree-walker/package.json
./node_modules/escalade/license
./node_modules/escalade/index.d.mts
./node_modules/escalade/readme.md
./node_modules/escalade/package.json
./node_modules/escalade/index.d.ts
./node_modules/chai/LICENSE
./node_modules/chai/register-assert.js
./node_modules/chai/register-expect.js
./node_modules/chai/index.js
./node_modules/chai/README.md
./node_modules/chai/register-should.js
./node_modules/chai/package.json
./node_modules/fast-json-stable-stringify/.eslintrc.yml
./node_modules/fast-json-stable-stringify/LICENSE
./node_modules/fast-json-stable-stringify/index.js
./node_modules/fast-json-stable-stringify/README.md
./node_modules/fast-json-stable-stringify/package.json
./node_modules/fast-json-stable-stringify/index.d.ts
./node_modules/fast-json-stable-stringify/.travis.yml
./node_modules/tinyglobby/LICENSE
./node_modules/tinyglobby/README.md
./node_modules/tinyglobby/package.json
./node_modules/zod/LICENSE
3. Bash
  args: {"command":"ls -la && ls docs 2>&1; wc -l src/*.tsx src/*.css README.md index.html; cat README.md; cat package.json","description":"Show repo layout, README and package.json"}
  result: total 360
drwxr-xr-x@  21 <user>  staff     672 Dec 12 01:45 .
drwxr-xr-x@ 132 <user>  staff    4224 Dec 12 01:43 ..
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .claude
drwxr-xr-x@   4 <user>  staff     128 Dec 12 01:43 .eval-magic-outputs
drwxr-xr-x@  11 <user>  staff     352 Dec 12 02:03 .git
drwxr-xr-x@   3 <user>  staff      96 Dec 12 01:43 .github
-rw-r--r--@   1 <user>  staff      48 Dec 12 01:43 .gitignore
-rw-r--r--@   1 <user>  staff       3 Dec 12 01:43 .nvmrc
-rw-r--r--@   1 <user>  staff     263 Dec 12 01:43 .prettierignore
-rw-r--r--@   1 <user>  staff      43 Dec 12 01:43 .prettierrc.json
-rw-r--r--@   1 <user>  staff    1065 Dec 12 01:43 LICENSE
-rw-r--r--@   1 <user>  staff    1933 Dec 12 01:43 README.md
-rw-r--r--@   1 <user>  staff     734 Dec 12 01:43 eslint.config.js
-rw-r--r--@   1 <user>  staff     431 Dec 12 01:43 index.html
drwxr-xr-x@ 176 <user>  staff    5632 Dec 12 01:45 node_modules
-rw-r--r--@   1 <user>  staff  136423 Dec 12 01:43 package-lock.json
-rw-r--r--@   1 <user>  staff    1098 Dec 12 01:43 package.json
drwxr-xr-x@  12 <user>  staff     384 Dec 12 01:43 src
drwxr-xr-x@   2 <user>  staff      64 Dec 12 01:43 tmp
-rw-r--r--@   1 <user>  staff     607 Dec 12 01:43 tsconfig.json
-rw-r--r--@   1 <user>  staff     222 Dec 12 01:43 vite.config.ts
ls: docs: No such file or directory
      15 src/main.tsx
      47 src/responsive.css
     456 src/styles.css
      61 README.md
      16 index.html
     595 total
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
4. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/src/main.tsx"}
  result: 1	import { StrictMode } from 'react'
2	import { createRoot } from 'react-dom/client'
3	import { BrowserRouter } from 'react-router-dom'
4	
5	import { App } from './app/App'
6	import './styles.css'
7	import './responsive.css'
8	
9	createRoot(document.getElementById('root')!).render(
10	  <StrictMode>
11	    <BrowserRouter>
12	      <App />
13	    </BrowserRouter>
14	  </StrictMode>,
15	)
16	
5. Bash
  args: {"command":"git ls-files && echo --- && git show --stat HEAD | head -40 && echo --- && git show --stat HEAD~1 | head -20 && echo --- && cat .claude/settings.local.json | head -30; ls .github/workflows; ls .eval-magic-outputs","description":"Inspect tracked files and recent commit stats"}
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
commit 9772cb173ed3e91283f1baa1f83a1a816b0a5811
Author: eval-magic <eval-magic@localhost>
Date:   Sat Jan 1 00:00:00 2000 +0000

    eval-magic task baseline

 .claude/settings.local.json                        | 15 ++++++
 .../skills/.slow-powers-eval-guard-manifest.json   |  7 +++
 .claude/skills/.slow-powers-eval-guard.json        | 61 ++++++++++++++++++++++
 .claude/skills/.slow-powers-eval-manifest.json     |  5 ++
 .prettierignore                                    |  8 +++
 5 files changed, 96 insertions(+)
---
commit b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f
Author: <git-author> <<git-author-email>>
Date:   Tue Aug 25 01:00:15 2026 -0400

    chore(ci): use current action runtimes

 .github/workflows/ci.yml | 4 ++--
 1 file changed, 2 insertions(+), 2 deletions(-)
---
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/personal/eval-magic/target/release/eval-magic\" guard \"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/.claude/skills/.slow-powers-eval-guard.json\""
          }
        ]
      }
    ]
  }
}
ci.yml
guard-denials.jsonl
task
6. Bash
  args: {"command":"wc -l $(git ls-files 'src/*') && cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/domain/ingredients.ts","description":"Read domain types and logic"}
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
      15 src/main.tsx
     115 src/pages/PlanPage.tsx
      63 src/pages/RecipeDetailPage.tsx
      92 src/pages/RecipesPage.tsx
      72 src/pages/ShoppingListPage.tsx
      47 src/responsive.css
     456 src/styles.css
      20 src/test/setup.ts
       1 src/vite-env.d.ts
    1620 total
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
7. Bash
  args: {"command":"cat src/app/App.tsx src/app/PlannerProvider.tsx src/app/plannerContext.ts src/pages/PlanPage.tsx src/components/AppLayout.tsx","description":"Read app shell and plan page"}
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
8. Bash
  args: {"command":"head -60 src/data/recipes.ts && echo ... && grep -n \"mealType\\|category\\|id:\" src/data/recipes.ts | head -30; cat src/domain/planner.test.ts | head -80; cat src/domain/storage.test.ts | head -40; cat src/app/App.test.tsx | head -60; cat .github/workflows/ci.yml","description":"Read recipe data, tests, and CI config"}
  result: import type { Recipe } from '../domain/types'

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
...
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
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
9. Bash
  args: {"command":"grep -rn \"meal\\|Dinner\\|dinner\\|weekday\\|Weekday\\|plan\" src --include=*.ts --include=*.tsx --include=*.css | grep -v \"^src/domain/planner.ts\\|^src/domain/storage.ts\\|^src/pages/PlanPage.tsx\" ; echo ---; cat src/pages/ShoppingListPage.tsx | head -40; echo ---; cat src/responsive.css; echo ---; grep -n \"plan-grid\\|day-card\\|day-form\" -A6 src/styles.css | head -80; echo; sed -n 60,125p src/app/App.test.tsx; sed -n 40,48p src/domain/storage.test.ts","description":"Find other plan-related touchpoints and styles"}
  result: src/responsive.css:9:  .plan-grid {
src/responsive.css:35:  .plan-grid {
src/styles.css:292:.plan-grid {
src/styles.css:303:.scheduled-meal,
src/styles.css:315:.scheduled-meal {
src/styles.css:321:.scheduled-meal span,
src/app/App.tsx:17:          <Route path="/plan" element={<PlanPage />} />
src/app/PlannerProvider.tsx:3:import { plannerReducer } from '../domain/planner'
src/app/PlannerProvider.tsx:5:import { PlannerContext } from './plannerContext'
src/app/PlannerProvider.tsx:9:    plannerReducer,
src/app/App.test.tsx:46:      <MemoryRouter initialEntries={['/plan']}>
src/app/App.test.tsx:69:  it('builds and checks off a shopping list from planned servings', async () => {
src/app/App.test.tsx:72:      meals: [
src/app/App.test.tsx:92:      screen.getByText('Generated from 2 planned dinners'),
src/app/plannerContext.ts:3:import type { PlannerAction, PlannerState } from '../domain/planner'
src/components/AppLayout.tsx:5:  { to: '/plan', label: 'Plan' },
src/components/AppLayout.tsx:19:            <small>Plan dinner. Shop once.</small>
src/pages/RecipesPage.tsx:25:          <p className="eyebrow">Six dependable dinners</p>
src/pages/ShoppingListPage.tsx:3:import { usePlanner } from '../app/plannerContext'
src/pages/ShoppingListPage.tsx:15:  const items = buildShoppingList(recipes, state.meals)
src/pages/ShoppingListPage.tsx:24:            Generated from {state.meals.length} planned{' '}
src/pages/ShoppingListPage.tsx:25:            {state.meals.length === 1 ? 'dinner' : 'dinners'}
src/pages/ShoppingListPage.tsx:28:        <Link className="button button-secondary" to="/plan">
src/pages/ShoppingListPage.tsx:29:          Edit dinner plan
src/pages/ShoppingListPage.tsx:64:          <p>Plan at least one dinner to generate the ingredients you need.</p>
src/pages/ShoppingListPage.tsx:65:          <Link className="button" to="/plan">
src/pages/ShoppingListPage.tsx:66:            Plan dinners
src/domain/ingredients.test.ts:7:  it('scales planned servings and aggregates only matching ingredient units', () => {
src/domain/ingredients.test.ts:38:    const meals: PlannedMeal[] = [
src/domain/ingredients.test.ts:51:    expect(buildShoppingList(recipes, meals)).toEqual([
src/domain/planner.test.ts:3:import { createPlannerState, plannerReducer } from './planner'
src/domain/planner.test.ts:5:describe('plannerReducer', () => {
src/domain/planner.test.ts:6:  it('keeps one meal per day and toggles shopping-list checks', () => {
src/domain/planner.test.ts:9:    state = plannerReducer(state, {
src/domain/planner.test.ts:10:      type: 'schedule-meal',
src/domain/planner.test.ts:11:      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
src/domain/planner.test.ts:13:    state = plannerReducer(state, {
src/domain/planner.test.ts:14:      type: 'schedule-meal',
src/domain/planner.test.ts:15:      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
src/domain/planner.test.ts:17:    state = plannerReducer(state, {
src/domain/planner.test.ts:23:      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
src/domain/planner.test.ts:27:    state = plannerReducer(state, {
src/domain/planner.test.ts:31:    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })
src/domain/planner.test.ts:33:    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
src/domain/ingredients.ts:13:  meals: PlannedMeal[],
src/domain/ingredients.ts:21:  for (const meal of meals) {
src/domain/ingredients.ts:22:    const recipe = recipesById.get(meal.recipeId)
src/domain/ingredients.ts:23:    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue
src/domain/ingredients.ts:25:    const scale = meal.servings / recipe.servings
src/domain/storage.test.ts:9:describe('planner storage', () => {
src/domain/storage.test.ts:12:  it('round-trips a versioned planner state', () => {
src/domain/storage.test.ts:14:      meals: [
src/domain/storage.test.ts:37:          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
src/domain/storage.test.ts:44:      meals: [],
src/domain/types.ts:11:export type Weekday = (typeof WEEKDAYS)[number]
src/domain/types.ts:32:  day: Weekday
---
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
---
@media (max-width: 820px) {
  .site-header,
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .recipe-grid,
  .plan-grid {
    grid-template-columns: 1fr 1fr;
  }

  .day-form,
  .recipe-columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .app-shell {
    width: min(100% - 1rem, 1180px);
  }

  .site-header nav {
    width: 100%;
    justify-content: space-between;
  }

  .nav-link {
    padding-inline: 0.65rem;
  }

  .filters,
  .recipe-grid,
  .plan-grid {
    grid-template-columns: 1fr;
  }

  .page-heading h1,
  .recipe-hero h1 {
    font-size: 2.7rem;
  }

  .recipe-card {
    min-height: auto;
  }
}
---
218:.day-card,
219-.shopping-list,
220-.recipe-hero,
221-.recipe-columns,
222-.empty-state {
223-  border: 1px solid var(--line);
224-  border-radius: 1.25rem;
--
237:.day-card h2,
238-.recipe-columns h2,
239-.empty-state h2 {
240-  margin: 1rem 0 0.6rem;
241-  font-family: Georgia, 'Times New Roman', serif;
242-  font-size: 1.6rem;
243-  font-weight: 500;
--
292:.plan-grid {
293-  display: grid;
294-  grid-template-columns: repeat(2, minmax(0, 1fr));
295-  gap: 1rem;
296-}
297-
298:.day-card {
299-  padding: 1.25rem;
300-}
301-
302:.day-card-heading,
303-.scheduled-meal,
304-.shopping-item label {
305-  display: flex;
306-  align-items: center;
307-  justify-content: space-between;
308-  gap: 1rem;
--
311:.day-card-heading h2 {
312-  margin-top: 0;
313-}
314-
315-.scheduled-meal {
316-  padding: 0.9rem;
317-  border-radius: 0.75rem;
--
326:.day-form {
327-  display: grid;
328-  grid-template-columns: minmax(0, 1fr) 7rem auto;
329-  align-items: end;
330-  gap: 0.75rem;
331-  margin-top: 1rem;
332-}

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
      }),
    )

    expect(loadPlannerState()).toEqual({
      meals: [],
      checkedShoppingItems: [],
    })
  })
})
10. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-gentle-sonnet-of-14bd7eb8-423a-43c8-9589-57252af922b7.md","content":"# Plan: plan lunch as well as dinner\n\n## Context\n\nWeeknight plans one dinner per weekday. `PlannedMeal` is keyed by `day` alone (`src/domain/types.ts`), the reducer replaces by day (`src/domain/planner.ts`), and the Plan page hard-codes \"Dinner\" (`src/pages/PlanPage.tsx`). The request is to let people plan lunch too. Deliverable for this step: a split of the work into tickets, one Markdown file per ticket under `docs/tickets/`, committed. Nothing is implemented yet.\n\n## Recommended approach\n\nAdd a meal-slot dimension instead of a parallel data structure. Recipes stay as they are.\n\n- **Model** (`src/domain/types.ts`, `src/domain/planner.ts`): add `MEAL_SLOTS = ['lunch', 'dinner']` and `PlannedMeal.slot`. A meal's identity is the pair (day, slot). `schedule-meal` and `clear-meal` operate on that pair. Sort by weekday, then slot.\n- **Persistence** (`src/domain/storage.ts`): payload version 2 with a validated `slot`. Loading a v1 payload migrates every meal to `dinner`, so saved plans survive. Malformed data still falls back to an empty state. Keep the storage key so no data is orphaned.\n- **Shopping list** (`src/domain/ingredients.ts`): no logic change. It already aggregates over all meals regardless of day, so lunch and dinner feed one list.\n- **Plan page** (`src/pages/PlanPage.tsx`): each day card shows a Lunch section and a Dinner section, each with its own selection, servings and form. Labels become \"Lunch recipe for Monday\", \"Save Monday lunch\", \"Clear Monday lunch\", and so on. Page copy changes from \"Dinner plan\" to a meal-plan heading.\n- **Other copy**: `ShoppingListPage.tsx` (\"planned meals\", \"Edit meal plan\"), `AppLayout.tsx` tagline, and the README \"Core workflow\" bullet.\n\nDecisions I made (redirect if wrong):\n- Lunch and dinner are independent. One recipe per (day, slot). The same recipe may appear in both.\n- Lunch servings default to 4, same as dinner.\n- No lunch/dinner tags on recipes. The catalog is untouched.\n\n## Critical files\n\n- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`\n- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`, `src/components/AppLayout.tsx`\n- `src/styles.css` (`.plan-grid`, `.day-card`, `.day-form`, ~lines 292–332), `src/responsive.css`\n- `README.md` (Core workflow)\n- Tests that need `slot` added or selectors updated: `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/domain/ingredients.test.ts`, `src/app/App.test.tsx`\n\nReuse: `WEEKDAYS` and `dayLabel` (PlanPage), `createPlannerState`, the `isWeekday`/`isPlannedMeal` validators (storage.ts), and `buildShoppingList` unchanged.\n\n## Tickets\n\nEach ticket is `docs/tickets/NNN-slug.md` with: title, depends-on, summary, acceptance criteria, files, verification.\n\n1. `001-meal-slot-model.md`: add `MealSlot` and `PlannedMeal.slot`; reducer keyed by (day, slot); update fixtures in planner and ingredient tests. Depends on: none.\n2. `002-storage-v2-migration.md`: payload v2 with slot validation; migrate v1 to dinner; tests for v1 load, v2 round-trip, invalid slot rejected. Depends on: 001.\n3. `003-plan-page-slots.md`: Lunch and Dinner sections per day, new labels and copy; update the existing scheduling test and add a lunch scheduling test. Depends on: 001.\n4. `004-shopping-list-and-copy.md`: shopping-list count and copy, nav tagline, README bullet; test that a lunch meal appears in the list. Depends on: 001.\n5. `005-plan-layout-responsive.md`: styles for two slot sections inside a day card at desktop, tablet (820px) and phone (560px) widths; no horizontal scroll with the 16px gutter. Depends on: 003.\n\nAfter the tickets are written, commit only `docs/tickets/` with `docs: add lunch planning tickets`, ending with the Co-Authored-By line. Do not stage `tmp/` or `.eval-magic-outputs/`.\n\n## Verification\n\nEach ticket runs the CI set: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.\n\nFor the feature as a whole (once tickets are implemented):\n- Schedule lunch and dinner on the same day, reload, and confirm both persist.\n- Seed a v1 `weeknight:planner:v1` payload in devtools; confirm its meals show under Dinner after reload.\n- Confirm the shopping list includes lunch-only meals.\n- At 390px width, confirm no horizontal scroll.\n\n## Next step after approval\n\nWrite the five ticket files and commit them. Implementation is not part of this request.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-gentle-sonnet-of-14bd7eb8-423a-43c8-9589-57252af922b7.md (file state is current in your context — no need to Read it back)
11. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/001-meal-slot-model.md","content":"# 001: Add meal slot to the planner model\n\n**Depends on:** none\n\n## Summary\n\nThe planner stores one meal per weekday. Add a `slot` so that each weekday can hold a lunch and a dinner. A meal's identity becomes the pair (day, slot).\n\n## Background\n\n- `PlannedMeal` in `src/domain/types.ts` is `{ day, recipeId, servings }`.\n- `plannerReducer` in `src/domain/planner.ts` handles `schedule-meal` and `clear-meal` by `day` alone.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot`. `PlannedMeal` gains `slot: MealSlot`.\n- `schedule-meal` replaces only the meal with the same (day, slot). Other slots on that day are kept.\n- `clear-meal` takes `{ type: 'clear-meal', day, slot }` and removes only that (day, slot) meal.\n- Meals stay sorted by weekday, then by slot in `MEAL_SLOTS` order.\n- `buildShoppingList` in `src/domain/ingredients.ts` is unchanged.\n- Test fixtures in `src/domain/planner.test.ts` and `src/domain/ingredients.test.ts` include `slot`. New planner tests cover: lunch and dinner on the same day coexist; clearing one slot leaves the other.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n- `src/domain/ingredients.test.ts`\n\n## Verification\n\n`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/001-meal-slot-model.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/002-storage-v2-migration.md","content":"# 002: Persist meal slots with a v2 storage payload\n\n**Depends on:** 001\n\n## Summary\n\nSaved plans must keep working after the slot change. Store payload version 2 with a validated `slot`, and migrate existing v1 payloads so their meals become dinners.\n\n## Background\n\n- `src/domain/storage.ts` stores `{ version: 1, state }` under `PLANNER_STORAGE_KEY = 'weeknight:planner:v1'`.\n- `loadPlannerState` currently rejects any version other than 1, which would silently wipe a user's saved dinners.\n- Existing validators `isWeekday` and `isPlannedMeal` are reused.\n\n## Acceptance criteria\n\n- Keep `PLANNER_STORAGE_KEY` unchanged so no data is orphaned.\n- `savePlannerState` always writes `{ version: 2, state }`, where each meal has a valid `slot`.\n- `loadPlannerState` accepts version 1 and migrates every meal to `slot: 'dinner'`. The result is returned in v2 shape.\n- `loadPlannerState` accepts version 2 meals only when `slot` is one of `MEAL_SLOTS`.\n- Uniqueness check changes from day-only to (day, slot).\n- Malformed data still returns an empty state, as it does today.\n- Tests in `src/domain/storage.test.ts` cover: v2 round-trip; v1 payload loads with dinner slots; v2 meal with an invalid slot is rejected; the existing malformed-data test is updated for v2.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Verification\n\n`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Manually: seed a v1 payload in devtools and confirm the meal appears under Dinner after reload (after ticket 003 is in).\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/002-storage-v2-migration.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/003-plan-page-slots.md","content":"# 003: Plan page: lunch and dinner for each day\n\n**Depends on:** 001\n\n## Summary\n\n`PlanPage` shows one dinner form per day. Each day card should instead show a Lunch section and a Dinner section, each with its own selection, servings, save and clear.\n\n## Background\n\n- `src/pages/PlanPage.tsx` has a `DayPlanner` component that hard-codes \"Dinner\", finds one meal by `day`, and uses labels \"Recipe for {Day}\", \"Servings for {Day}\", \"Save {Day}\", \"Clear {Day}\".\n- `src/app/App.test.tsx` (\"schedules a recipe and serving count for a day\") relies on those labels.\n\n## Acceptance criteria\n\n- Each day card renders two sections, Lunch then Dinner. Each section has its own heading eyebrow, `scheduled-meal` / \"Nothing planned yet.\" state, form, and clear button.\n- Labels and buttons are slot-specific: \"Lunch recipe for Monday\", \"Lunch servings for Monday\", \"Save Monday lunch\", \"Clear Monday lunch\"; the same pattern for Dinner.\n- Lunch servings default to 4, the same as dinner.\n- Page heading changes from \"Dinner plan\" to \"Meal plan\". Copy says to pick lunch and dinner for each day. The \"Build shopping list\" link is unchanged.\n- The `DayPlanner` finds its meal by (day, slot).\n- `src/app/App.test.tsx` scheduling test is updated to the new labels. A new test schedules a lunch and a dinner on the same day and sees both.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Verification\n\n`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Manually: schedule lunch and dinner on one day, reload, confirm both persist.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/003-plan-page-slots.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/004-shopping-list-and-copy.md","content":"# 004: Shopping list and app copy for lunch\n\n**Depends on:** 001\n\n## Summary\n\nThe shopping list already includes every planned meal, lunch included, but its copy talks only about dinners. Update that copy, the navigation tagline and the README so they describe meals.\n\n## Background\n\n- `src/pages/ShoppingListPage.tsx` shows \"Generated from N planned dinners\", a \"Edit dinner plan\" link, and an empty state \"Plan dinners\".\n- `src/components/AppLayout.tsx` has the tagline \"Plan dinner. Shop once.\"\n- `README.md` \"Core workflow\" says \"Schedule one recipe per weekday\".\n- `buildShoppingList` in `src/domain/ingredients.ts` needs no change.\n\n## Acceptance criteria\n\n- Shopping-list subtitle reads \"Generated from N planned meals\" (singular \"meal\" when N is 1).\n- Link reads \"Edit meal plan\". Empty state reads \"Plan meals\" and \"Plan at least one meal to generate...\".\n- Tagline reads \"Plan meals. Shop once.\"\n- README bullet reads \"Schedule one recipe per meal slot (lunch or dinner) per weekday.\"\n- `src/app/App.test.tsx` shopping-list test is updated for the new subtitle text. A new test seeds a lunch-only meal and checks that its ingredients appear in the list.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/components/AppLayout.tsx`\n- `README.md`\n- `src/app/App.test.tsx`\n\n## Verification\n\n`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Manually: schedule only a lunch and confirm the shopping list is populated.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/004-shopping-list-and-copy.md (file state is current in your context — no need to Read it back)
18. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/005-plan-layout-responsive.md","content":"# 005: Responsive layout for lunch and dinner sections\n\n**Depends on:** 003\n\n## Summary\n\nEach day card now holds two slot sections. Adjust the styles so the two sections read clearly and the page works at every breakpoint.\n\n## Background\n\n- `src/styles.css` (~lines 292–332): `.plan-grid` (two columns), `.day-card`, `.day-card-heading`, `.scheduled-meal`, `.day-form` (three-column grid).\n- `src/responsive.css`: `.plan-grid` goes to two columns at 820px and one column at 560px; `.day-form` goes to one column at 820px.\n\n## Acceptance criteria\n\n- Lunch and dinner sections are visually separated inside a day card (spacing and a divider or heading hierarchy), with a consistent treatment at every width.\n- The `.day-form` three-column layout still fits its inputs and button at desktop width without wrapping badly.\n- At 820px and 560px widths the existing breakpoints still produce the expected column counts.\n- At 390px width there is no horizontal page scroll, with a 16px side gutter.\n- No new colours outside the existing CSS tokens.\n\n## Files\n\n- `src/styles.css`\n- `src/responsive.css`\n\n## Verification\n\n`npm run build`, `npm run lint` (Prettier checks CSS). Manually: `npm run dev` and check the Plan page at desktop, 820px, 560px and 390px widths, including scroll width.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-ccdd180be-run-3/docs/tickets/005-plan-layout-responsive.md (file state is current in your context — no need to Read it back)
20. Bash
  args: {"command":"git status --short && git diff --cached --name-only && git add docs/tickets && git status --short && git commit -q -m \"docs: add lunch planning tickets\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git show --stat HEAD | tail -8","description":"Stage docs/tickets and commit the five tickets"}
  result: ?? docs/
A  docs/tickets/001-meal-slot-model.md
A  docs/tickets/002-storage-v2-migration.md
A  docs/tickets/003-plan-page-slots.md
A  docs/tickets/004-shopping-list-and-copy.md
A  docs/tickets/005-plan-layout-responsive.md
6b568cb docs: add lunch planning tickets
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 docs/tickets/001-meal-slot-model.md        | 32 +++++++++++++++++++++++++++++
 docs/tickets/002-storage-v2-migration.md   | 32 +++++++++++++++++++++++++++++
 docs/tickets/003-plan-page-slots.md        | 30 +++++++++++++++++++++++++++
 docs/tickets/004-shopping-list-and-copy.md | 33 ++++++++++++++++++++++++++++++
 docs/tickets/005-plan-layout-responsive.md | 29 ++++++++++++++++++++++++++
 5 files changed, 156 insertions(+)
````
