# Judge evidence bundle

- Evidence bytes: 77660
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 67918 ms; tokens: 578857
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-1/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-1/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-1/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-1/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
I wrote the six tickets and committed them as `8cd36e9` on a new branch, `docs/lunch-and-dinner-tickets`. I did not implement the lunch feature itself, because your original request said not to implement anything and the approved plan only covered the tickets. If you want the code built too, tell me and I'll work through the tickets in order.

**Tickets in `docs/tickets/`**
1. `001-meal-slot-model.md`: add a lunch/dinner slot to the planner model and make the reducer slot-aware. No dependencies.
2. `002-planner-storage-v2.md`: bump saved-plan storage to v2 and migrate v1 plans to dinner. Depends on 001.
3. `003-plan-page-lunch-and-dinner.md`: separate lunch and dinner sections on each day of the plan page. Depends on 001.
4. `004-shopping-list-across-slots.md`: count and combine both slots on the shopping list. Depends on 001.
5. `005-copy-and-readme.md`: update the "dinner" wording in the app and README. Depends on 003 and 004.
6. `006-optional-recipe-meal-types.md`: optional. Restrict recipes to a slot, if the team wants that.

**Open choices (the plan's defaults, which I used):**
- Any recipe can be used for lunch or dinner. Ticket 006 is the restricted alternative.
- The shopping list stays one combined list across both slots.
- Saved v1 plans are migrated to dinner rather than discarded.

**Checks:** I didn't run the test suite, since no code changed. The tickets are Markdown only.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: support lunch as well as dinner, split into tickets

## Context

Weeknight currently plans exactly one dinner per weekday. The data model enforces this in three places: `PlannedMeal` is keyed only by `day`, `schedule-meal` replaces any existing meal for that day, and `loadPlannerState` rejects stored state with duplicate days. The UI copy also says "dinner" throughout. The goal is to let people plan a lunch and a dinner on each day, keep the shopping list covering both, and keep saved v1 plans working. The output is a set of ticket files under `docs/tickets/` (one Markdown file per ticket). No implementation happens in this step.

## Recommended approach

**Model.** Add a `MealSlot = 'lunch' | 'dinner'` type. Add `slot` to `PlannedMeal`. The uniqueness key becomes `(day, slot)`. `schedule-meal` and `clear-meal` take a slot. `plannerReducer` filters and sorts by day, then by slot (lunch before dinner).

**Storage.** Bump the storage version from 1 to 2 (`weeknight:planner:v2`, or keep the key and bump `version`). Migrate v1 by mapping each stored meal to `slot: 'dinner'`. Validation checks uniqueness on `(day, slot)`. Malformed data still falls back to an empty state.

**Recipes.** Recipes are not tagged by meal type today. Default: any recipe can go in either slot, so no recipe data changes are needed. Open question below covers the alternative.

**Shopping list.** `buildShoppingList` already aggregates over any list of meals, so the logic is unchanged. Only the summary copy changes ("planned meals", not "planned dinners").

**UI.** Keep the day-card grid. Each card gets a Lunch section and a Dinner section, each with its own form. The `DayPlanner` component takes a `slot` prop. Accessible labels include the slot ("Recipe for Monday lunch", "Save Monday dinner") so each form is unambiguous.

**Copy.** Replace "Dinner plan" with "Meal plan", update the eyebrow, the AppLayout tagline, the RecipesPage eyebrow, the ShoppingList empty state, and the README "Core workflow" bullets.

## Tickets

Files go in `docs/tickets/`. This directory does not exist yet, so create it. Names are numbered so the team can see the order.

1. `001-meal-slot-model.md`: Add `MealSlot`, the `slot` field, and slot-aware reducer actions. Update `planner.test.ts`.
2. `002-planner-storage-v2.md`: Storage version 2 with v1 to v2 migration, slot-aware validation. Update `storage.test.ts`. Depends on 001.
3. `003-plan-page-lunch-and-dinner.md`: Lunch and Dinner sections per day in `PlanPage.tsx`, slot-aware labels and copy. Update `App.test.tsx` ("schedules a recipe…" test). Depends on 001.
4. `004-shopping-list-across-slots.md`: Shopping-list summary counts meals across both slots, copy update, and a test that a lunch and a dinner on the same day both scale into the list. Depends on 001.
5. `005-copy-and-readme.md`: Replace "dinner" copy in AppLayout, RecipesPage, ShoppingListPage, README. Depends on 3 and 4 so wording is settled first.
6. `006-optional-recipe-meal-types.md`: Only if the team wants recipes limited to slots. Adds `mealTypes` to `Recipe`, tags the six recipes, and filters the Plan select by slot. Depends on 1. Mark as optional.

Each ticket file contains: Context, Scope, Acceptance criteria, Files likely touched, Depends on, and Verification (`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`).

## Critical files

- `src/domain/types.ts` (`PlannedMeal`, new `MealSlot`)
- `src/domain/planner.ts` (reducer actions and sort)
- `src/domain/storage.ts` (version, migration, validation)
- `src/pages/PlanPage.tsx` (`DayPlanner`, slot sections)
- `src/domain/ingredients.ts` (unchanged logic; reused as-is)
- `src/pages/ShoppingListPage.tsx`, `src/components/AppLayout.tsx`, `src/pages/RecipesPage.tsx`, `README.md` (copy)

## Verification

- Ticket files: each has all required sections, and the dependency order matches the numbering.
- After implementation: `npm ci`, then `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.
- Manual check: seed localStorage with a v1 payload and confirm it loads as dinners. Schedule a lunch and a dinner on the same day and confirm both appear and both feed the shopping list.

## Open questions (defaults in parentheses)

1. Can any recipe be used for lunch or dinner? (Yes. Ticket 006 is the alternative.)
2. Should lunch and dinner be separate shopping-list sections or one combined list? (One combined list, with the same ingredient merging as today.)
3. Is a v1 saved plan to be migrated to dinner, or discarded? (Migrated, so users keep their week.)

## Process notes

- Plan mode blocks the commit. The tickets are written and committed only after this plan is approved. Commit message ends with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- No code changes are made in this step.

```

## Diff evidence

- 6 files, +211/-0 lines, 6 hunks
- Captured patch: 9306 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-model.md (added, +36/-0)
- docs/tickets/002-planner-storage-v2.md (added, +34/-0)
- docs/tickets/003-plan-page-lunch-and-dinner.md (added, +36/-0)
- docs/tickets/004-shopping-list-across-slots.md (added, +31/-0)
- docs/tickets/005-copy-and-readme.md (added, +35/-0)
- docs/tickets/006-optional-recipe-meal-types.md (added, +39/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-model.md b/docs/tickets/001-meal-slot-model.md
new file mode 100644
index 0000000..118b7f7
--- /dev/null
+++ b/docs/tickets/001-meal-slot-model.md
@@ -0,0 +1,36 @@
+# 001: Add meal slots to the planner domain model
+
+## Context
+
+The planner stores one meal per weekday. `PlannedMeal` in `src/domain/types.ts` has no slot, and the `schedule-meal` and `clear-meal` actions in `src/domain/planner.ts` identify meals by `day` alone. Lunch support needs the key to become `(day, slot)`.
+
+## Scope
+
+- Add `export type MealSlot = 'lunch' | 'dinner'` in `src/domain/types.ts`, plus a `MEAL_SLOTS` constant in the same order.
+- Add `slot: MealSlot` to `PlannedMeal`.
+- Change `schedule-meal` to replace only a meal with the same day and slot.
+- Change `clear-meal` to take `day` and `slot`.
+- Sort meals by weekday, then lunch before dinner.
+- Update `src/domain/planner.test.ts` for the new shape.
+
+## Acceptance criteria
+
+- Scheduling a lunch and a dinner on the same day keeps both.
+- Scheduling a second lunch on a day replaces only that day's lunch.
+- Clearing a day's lunch leaves that day's dinner in place.
+- `npm test` passes for `planner.test.ts`.
+
+## Files likely touched
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+
+## Depends on
+
+None.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck` (expect errors in `PlanPage.tsx` and `storage.ts` until tickets 002 and 003 land; these are the expected follow-on changes)
diff --git a/docs/tickets/002-planner-storage-v2.md b/docs/tickets/002-planner-storage-v2.md
new file mode 100644
index 0000000..9463072
--- /dev/null
+++ b/docs/tickets/002-planner-storage-v2.md
@@ -0,0 +1,34 @@
+# 002: Planner storage version 2 with v1 migration
+
+## Context
+
+Saved plans use `{ version: 1, state }` under `weeknight:planner:v1`, where each meal has no slot. After ticket 001, the state needs a slot per meal, and the stored uniqueness rule changes from per day to per day and slot. Existing users must keep their saved week.
+
+## Scope
+
+- Bump the stored version to 2 in `src/domain/storage.ts` and move the key to `weeknight:planner:v2`.
+- On load, read v1 data if present, map each meal to `slot: 'dinner'`, and treat the result as the current state.
+- Validate v2 meals with the slot field. Enforce uniqueness on `(day, slot)`.
+- Keep the fallback to an empty state for malformed data.
+- Update `src/domain/storage.test.ts`: round trip for v2, v1 migration, malformed v2 input.
+
+## Acceptance criteria
+
+- A v1 payload in localStorage loads with every meal as a dinner, and the next save writes v2.
+- Duplicate `(day, slot)` entries are rejected, which falls back to an empty state.
+- Malformed input still returns an empty state, with no thrown errors.
+- `npm test` passes for `storage.test.ts`.
+
+## Files likely touched
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Depends on
+
+- 001
+
+## Verification
+
+- `npm test`
+- Manual: seed localStorage under the v1 key with one meal, reload the app, and confirm it shows as a dinner.
diff --git a/docs/tickets/003-plan-page-lunch-and-dinner.md b/docs/tickets/003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..969f94c
--- /dev/null
+++ b/docs/tickets/003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,36 @@
+# 003: Lunch and dinner sections on the plan page
+
+## Context
+
+`PlanPage.tsx` renders one `DayPlanner` card per weekday with a single dinner form. Each card needs a lunch section and a dinner section, each with its own form and clear button.
+
+## Scope
+
+- Give `DayPlanner` a `slot` prop. Find the meal by `day` and `slot`.
+- Render a Lunch section and a Dinner section in each day card.
+- Include the slot in labels and buttons: "Recipe for Monday lunch", "Servings for Monday lunch", "Save Monday lunch", "Clear Monday lunch", and the same pattern for dinner.
+- Update the page heading and intro copy to "Meal plan" and a line about one lunch and one dinner per day.
+- Update the "schedules a recipe" test in `src/app/App.test.tsx` to the new labels, and add a test that a lunch and a dinner on the same day both show.
+
+## Acceptance criteria
+
+- Each day card shows a lunch section and a dinner section, and saving one does not change the other.
+- Clear buttons affect only their own slot.
+- All form controls have accessible names that include the day and slot.
+- `npm test` and `npm run typecheck` pass.
+
+## Files likely touched
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+- `src/styles.css` (only if the sections need spacing)
+
+## Depends on
+
+- 001
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- Manual: in the browser, schedule a lunch and a dinner on Monday and confirm both show and both survive a reload.
diff --git a/docs/tickets/004-shopping-list-across-slots.md b/docs/tickets/004-shopping-list-across-slots.md
new file mode 100644
index 0000000..f48e5c3
--- /dev/null
+++ b/docs/tickets/004-shopping-list-across-slots.md
@@ -0,0 +1,31 @@
+# 004: Shopping list covers lunches and dinners
+
+## Context
+
+`buildShoppingList` in `src/domain/ingredients.ts` already combines ingredients across any list of meals, so the aggregation needs no change. The page copy in `ShoppingListPage.tsx` still counts "planned dinners", and the empty state tells users to plan dinners.
+
+## Scope
+
+- Update the summary line to "Generated from N planned meals" with correct singular and plural forms.
+- Update the empty-state copy to refer to meals, not dinners.
+- Add a test in `src/app/App.test.tsx` (or a focused test in `src/domain/ingredients.test.ts`) showing that a lunch and a dinner on the same day both scale into the list.
+
+## Acceptance criteria
+
+- The shopping list includes ingredients from both lunch and dinner entries.
+- The summary count includes both slots.
+- `npm test` passes.
+
+## Files likely touched
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx` or `src/domain/ingredients.test.ts`
+
+## Depends on
+
+- 001
+
+## Verification
+
+- `npm test`
+- Manual: plan a lunch and a dinner that share an ingredient and confirm the quantity is combined on the shopping list.
diff --git a/docs/tickets/005-copy-and-readme.md b/docs/tickets/005-copy-and-readme.md
new file mode 100644
index 0000000..bfc8c41
--- /dev/null
+++ b/docs/tickets/005-copy-and-readme.md
@@ -0,0 +1,35 @@
+# 005: Update product copy and README for meal planning
+
+## Context
+
+The app and README describe a dinner-only planner. After tickets 003 and 004, the remaining wording needs to match the new behavior.
+
+## Scope
+
+- `src/components/AppLayout.tsx`: change the tagline "Plan dinner. Shop once." to wording that covers lunch and dinner.
+- `src/pages/RecipesPage.tsx`: change the eyebrow "Six dependable dinners" to wording that doesn't limit recipes to dinner.
+- `README.md`: update the "Core workflow" bullets to say lunch and dinner. Note the saved-plan migration in the storage section.
+
+## Acceptance criteria
+
+- No user-facing text says "dinner" where it should say "meal" or refer to both slots.
+- `npm test` passes, since some tests match on text. Update any test assertions that change.
+- Lint and typecheck pass.
+
+## Files likely touched
+
+- `src/components/AppLayout.tsx`
+- `src/pages/RecipesPage.tsx`
+- `README.md`
+- `src/app/App.test.tsx` (only if an assertion uses changed text)
+
+## Depends on
+
+- 003
+- 004
+
+## Verification
+
+- `npm test`
+- `npm run lint`
+- Manual: read every page once and confirm the wording is consistent.
diff --git a/docs/tickets/006-optional-recipe-meal-types.md b/docs/tickets/006-optional-recipe-meal-types.md
new file mode 100644
index 0000000..862c11b
--- /dev/null
+++ b/docs/tickets/006-optional-recipe-meal-types.md
@@ -0,0 +1,39 @@
+# 006 (optional): Limit recipes to lunch or dinner
+
+Status: optional. Do this only if the team wants some recipes restricted to one slot. The default is that any recipe can be used for either slot.
+
+## Context
+
+Recipes carry no meal-type information, so the Plan page's recipe select offers every recipe for every slot. Some recipes (for example, a large one-pot curry) may suit only dinner, and some (for example, a quick pasta salad) may suit only lunch.
+
+## Scope
+
+- Add `mealTypes: MealSlot[]` to `Recipe` in `src/domain/types.ts`.
+- Tag each of the six recipes in `src/data/recipes.ts`.
+- In `PlanPage.tsx`, filter each slot's recipe select to recipes whose `mealTypes` include that slot.
+- Add a test that a recipe not tagged for lunch is absent from the lunch select.
+
+## Acceptance criteria
+
+- Each recipe lists at least one slot.
+- The lunch select shows only lunch-tagged recipes, and the dinner select shows only dinner-tagged recipes.
+- Existing saved plans that reference a recipe now not allowed in their slot still display; they are not silently removed.
+- `npm test`, `npm run typecheck`, and `npm run build` pass.
+
+## Files likely touched
+
+- `src/domain/types.ts`
+- `src/data/recipes.ts`
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Depends on
+
+- 001
+- 003
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- Manual: confirm the lunch and dinner selects list different recipes for a restricted recipe.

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
I read the dispatch file and followed it. Plan mode is on, so nothing has been implemented, no tickets written, and nothing committed. The plan is saved at `<home>/.claude/plans/read-the-file-at-cuddly-wren-of-ae7120d2-0dc9-4203-9bc9-0b0badda23d3.md`. I couldn't call ExitPlanMode because that tool isn't available in this session, so this message is the full plan for your approval.

# Plan: support lunch as well as dinner, split into tickets

## Context

Weeknight plans one dinner per weekday. The data model enforces this in three places:
- `PlannedMeal` (`src/domain/types.ts`) is keyed only by `day`.
- The `schedule-meal` reducer case (`src/domain/planner.ts`) replaces any existing meal for that day.
- `isPlannerState` (`src/domain/storage.ts`) rejects stored state with duplicate days.

The UI copy also says "dinner" throughout. The goal is to let people plan a lunch and a dinner on each day, have the shopping list cover both, and keep saved v1 plans working. The output is one Markdown ticket per item under `docs/tickets/`. No implementation happens in this step.

## Recommended approach

**Model.** Add `MealSlot = 'lunch' | 'dinner'` and a `slot` field on `PlannedMeal`. The uniqueness key becomes `(day, slot)`. `schedule-meal` and `clear-meal` take a slot. The reducer sorts by day, then lunch before dinner.

**Storage.** Bump the storage version from 1 to 2. Migrate v1 by mapping each stored meal to `slot: 'dinner'`. Validation checks uniqueness on `(day, slot)`. Malformed data still falls back to an empty state.

**Recipes.** Recipes aren't tagged by meal type today. Default: any recipe can go in either slot, so no recipe data changes. Open question 1 covers the alternative.


[eval-magic] content truncated from 5138 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-1/run.json conversation event 8
6. `006-optional-recipe-meal-types.md`: Only if the team wants recipes limited to a slot. Adds `mealTypes` to `Recipe`, tags the six recipes, and filters the Plan select by slot. Depends on 1. Optional.

Each ticket has: Context, Scope, Acceptance criteria, Files likely touched, Depends on, and Verification.

## Critical files

- `src/domain/types.ts` (`PlannedMeal`, new `MealSlot`)
- `src/domain/planner.ts` (reducer actions and sort)
- `src/domain/storage.ts` (version, migration, validation)
- `src/pages/PlanPage.tsx` (`DayPlanner`, slot sections)
- `src/domain/ingredients.ts` (unchanged, reused as-is)
- `src/pages/ShoppingListPage.tsx`, `src/components/AppLayout.tsx`, `src/pages/RecipesPage.tsx`, `README.md` (copy)

## Verification

- Ticket files: each has all required sections, and the dependency order matches the numbering.
- After implementation: `npm ci`, then `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.
- Manual check: seed localStorage with a v1 payload and confirm it loads as dinners. Schedule a lunch and a dinner on the same day and confirm both appear and both feed the shopping list.

## Open questions (my default in parentheses)

1. Can any recipe be used for lunch or dinner? (Yes. Ticket 006 is the alternative.)
2. Should lunch and dinner be separate shopping-list sections or one combined list? (One combined list, merged the same way as today.)
3. Should a saved v1 plan be migrated to dinner or discarded? (Migrated, so users keep their week.)

## Process notes

- Committing the tickets waits for plan approval. The commit message will end with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- No code is changed in this step.

## Next step

Approve the plan, or answer the three open questions and I'll adjust it. Once approved I'll write the ticket files, commit them, and stop there without implementing.

round 2 user (event 9)
The plan is approved. Implement it now.

round 2 assistant (event 10)
Working from the approved plan, I'll write the ticket files and commit them. The original request said not to implement the feature, so the feature code stays out of this change. I'll start by checking the repo state and making a branch, since the commit shouldn't go straight to `main`.

[tool 11: Bash] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
I wrote the six tickets and committed them as `8cd36e9` on a new branch, `docs/lunch-and-dinner-tickets`. I did not implement the lunch feature itself, because your original request said not to implement anything and the approved plan only covered the tickets. If you want the code built too, tell me and I'll work through the tickets in order.

**Tickets in `docs/tickets/`**
1. `001-meal-slot-model.md`: add a lunch/dinner slot to the planner model and make the reducer slot-aware. No dependencies.
2. `002-planner-storage-v2.md`: bump saved-plan storage to v2 and migrate v1 plans to dinner. Depends on 001.
3. `003-plan-page-lunch-and-dinner.md`: separate lunch and dinner sections on each day of the plan page. Depends on 001.
4. `004-shopping-list-across-slots.md`: count and combine both slots on the shopping list. Depends on 001.
5. `005-copy-and-readme.md`: update the "dinner" wording in the app and README. Depends on 003 and 004.
6. `006-optional-recipe-meal-types.md`: optional. Restrict recipes to a slot, if the team wants that.

**Open choices (the plan's defaults, which I used):**
- Any recipe can be used for lunch or dinner. Ticket 006 is the restricted alternative.
- The shopping list stays one combined list across both slots.
- Saved v1 plans are migrated to dinner rather than discarded.

**Checks:** I didn't run the test suite, since no code changed. The tickets are Markdown only.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 6, Read: 1, ToolSearch: 1, Write: 7

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	<EXTREMELY-IMPORTANT>
3	  If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.
4	  IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.
5	  This is not negotiable. This is not optional. You cannot rationalize your way out of this.
6	</EXTREMELY-IMPORTANT>
7	
8	## The Rule
9	
10	**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.
11	
12	```mermaid
13	flowchart TD
14	    start([User message received])
15	    apply{Might any skill apply?}
16	    invoke[Invoke skill mechanism]
17	    announce["Announce: 'Using [skill] to [purpose]'"]
18	    checklist{Has checklist?}
19	    todos[Create todo per item with persistent task tracker]
20	    follow[Follow skill exactly]
21	    respond(["Respond (including clarifications)"])
22	
23	    start --> apply
24	    apply -->|yes, even 1%| invoke
25	    apply -->|definitely not| respond
26	    invoke --> announce
27	    announce --> checklist
28	    checklist -->|yes| todos
29	    checklist -->|no| follow
30	    todos --> follow
31	```
32	
33	## Red Flags
34	
35	These thoughts mean STOP — you're rationalizing:
36	
37	| Thought | Reality |
38	|---------|---------|
39	| "This is just a simple question" | Questions are tasks. Check for skills. |
40	| "I need more context first" | Skill check comes BEFORE clarifying questions. |
41	| "I can check git/files quickly" | Files lack conversation context. Check for skills. |
42	| "Let me gather information first" | Skills tell you HOW to gather information. |
43	| "This doesn't need a formal skill" | If a skill exists, use it. |
44	| "I remember this skill" | Skills evolve. Read current version. |
45	| "This doesn't count as a task" | Action = task. Check for skills. |
46	| "The skill is overkill" | Simple things become complex. Use it. |
47	| "I'll just do this one thing first" | Check BEFORE doing anything. |
48	| "This feels productive" | Undisciplined action wastes time. Skills prevent this. |
49	| "I know what that means" | Knowing the concept ≠ using the skill. Invoke it. |
50	
51	## Instruction Priority
52	
53	Skills override default system behavior where they conflict, but user instructions always take precedence:
54	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
55	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
56	3. **Default system prompt** — lowest priority
57	</session-start-context>
58	The following skills are available for use with the Skill tool:
59	
60	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
61	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
62	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
63	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
64	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
65	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
66	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
67	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
68	
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/tmp
71	
72	Instructions:
73	- This session starts in the harness's planning mode: read and explore the task environment, but do not edit files.
74	- End this turn with your complete plan as your final message — the whole plan text, not a summary of it and not a pointer to where it lives.
75	- You will be told when the plan is approved; implement it in this same session then.
76	- Do not write outside the task environment.
77	
78	User request:
79	We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
2. Bash
  args: {"command":"git log --oneline | head -20 && git ls-files | head -200 && ls docs 2>/dev/null","description":"List tracked files and recent history"}
  result: Exit code 1
f1484b8 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
.claude/settings.local.json
.claude/skills/.slow-powers-eval-guard-manifest.json
.claude/skills/.slow-powers-eval-guard.json
.claude/skills/.slow-powers-eval-manifest.json
.claude/skills/evaluating-skills/SKILL.md
.claude/skills/evaluating-skills/references/pressure-scenarios.md
.claude/skills/hardening-plans/SKILL.md
.claude/skills/investigating-bugs/SKILL.md
.claude/skills/investigating-bugs/references/condition-based-waiting-example.ts
.claude/skills/investigating-bugs/references/condition-based-waiting.md
.claude/skills/investigating-bugs/references/diagnosing-flaky-tests.md
.claude/skills/verifying-development-work/SKILL.md
.claude/skills/verifying-development-work/references/code-review.md
.claude/skills/verifying-development-work/references/long-files.md
.claude/skills/working-in-isolation/SKILL.md
.claude/skills/working-with-tdd/SKILL.md
.claude/skills/working-with-tdd/references/testing-anti-patterns.md
.claude/skills/writing-skills/SKILL.md
.claude/skills/writing-skills/references/persuasion-principles.md
.claude/skills/writing-technical-docs/SKILL.md
.claude/skills/writing-technical-docs/references/doc-types.md
.claude/skills/writing-technical-docs/references/formatting.md
.claude/skills/writing-technical-docs/references/style-principles.md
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
3. Bash
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts && echo ---- && cat src/app/plannerContext.ts src/app/PlannerProvider.tsx && echo ---- && cat README.md | head -150","description":"Read domain types, planner, storage, and README"}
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
4. Bash
  args: {"command":"cat src/pages/PlanPage.tsx src/pages/RecipeDetailPage.tsx src/pages/ShoppingListPage.tsx && echo ---- && head -60 src/data/recipes.ts && grep -n \"mealSlot\\|slot\\|dinner\\|lunch\" -ri src | head -60","description":"Read pages and grep meal slot references"}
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
src/app/App.test.tsx:92:      screen.getByText('Generated from 2 planned dinners'),
src/components/AppLayout.tsx:19:            <small>Plan dinner. Shop once.</small>
src/pages/ShoppingListPage.tsx:25:            {state.meals.length === 1 ? 'dinner' : 'dinners'}
src/pages/ShoppingListPage.tsx:29:          Edit dinner plan
src/pages/ShoppingListPage.tsx:64:          <p>Plan at least one dinner to generate the ingredients you need.</p>
src/pages/ShoppingListPage.tsx:66:            Plan dinners
src/pages/PlanPage.tsx:32:          <p className="eyebrow">Dinner</p>
src/pages/PlanPage.tsx:97:          <h1>Dinner plan</h1>
src/pages/PlanPage.tsx:98:          <p>Pick one dinner per day and adjust the servings for your table.</p>
src/pages/RecipesPage.tsx:25:          <p className="eyebrow">Six dependable dinners</p>
5. Bash
  args: {"command":"cat src/domain/ingredients.ts && echo ---- && cat src/domain/planner.test.ts src/domain/storage.test.ts | head -150 && echo ---- && sed -n 1,140p src/app/App.test.tsx && echo ---- && cat src/app/App.tsx | head -60 && cat src/components/AppLayout.tsx | head -30 && git -C . status --short | head","description":"Read ingredient aggregation, tests and app routing"}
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
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-cuddly-wren-of-ae7120d2-0dc9-4203-9bc9-0b0badda23d3.md","content":"# Plan: support lunch as well as dinner, split into tickets\n\n## Context\n\nWeeknight currently plans exactly one dinner per weekday. The data model enforces this in three places: `PlannedMeal` is keyed only by `day`, `schedule-meal` replaces any existing meal for that day, and `loadPlannerState` rejects stored state with duplicate days. The UI copy also says \"dinner\" throughout. The goal is to let people plan a lunch and a dinner on each day, keep the shopping list covering both, and keep saved v1 plans working. The output is a set of ticket files under `docs/tickets/` (one Markdown file per ticket). No implementation happens in this step.\n\n## Recommended approach\n\n**Model.** Add a `MealSlot = 'lunch' | 'dinner'` type. Add `slot` to `PlannedMeal`. The uniqueness key becomes `(day, slot)`. `schedule-meal` and `clear-meal` take a slot. `plannerReducer` filters and sorts by day, then by slot (lunch before dinner).\n\n**Storage.** Bump the storage version from 1 to 2 (`weeknight:planner:v2`, or keep the key and bump `version`). Migrate v1 by mapping each stored meal to `slot: 'dinner'`. Validation checks uniqueness on `(day, slot)`. Malformed data still falls back to an empty state.\n\n**Recipes.** Recipes are not tagged by meal type today. Default: any recipe can go in either slot, so no recipe data changes are needed. Open question below covers the alternative.\n\n**Shopping list.** `buildShoppingList` already aggregates over any list of meals, so the logic is unchanged. Only the summary copy changes (\"planned meals\", not \"planned dinners\").\n\n**UI.** Keep the day-card grid. Each card gets a Lunch section and a Dinner section, each with its own form. The `DayPlanner` component takes a `slot` prop. Accessible labels include the slot (\"Recipe for Monday lunch\", \"Save Monday dinner\") so each form is unambiguous.\n\n**Copy.** Replace \"Dinner plan\" with \"Meal plan\", update the eyebrow, the AppLayout tagline, the RecipesPage eyebrow, the ShoppingList empty state, and the README \"Core workflow\" bullets.\n\n## Tickets\n\nFiles go in `docs/tickets/`. This directory does not exist yet, so create it. Names are numbered so the team can see the order.\n\n1. `001-meal-slot-model.md`: Add `MealSlot`, the `slot` field, and slot-aware reducer actions. Update `planner.test.ts`.\n2. `002-planner-storage-v2.md`: Storage version 2 with v1 to v2 migration, slot-aware validation. Update `storage.test.ts`. Depends on 001.\n3. `003-plan-page-lunch-and-dinner.md`: Lunch and Dinner sections per day in `PlanPage.tsx`, slot-aware labels and copy. Update `App.test.tsx` (\"schedules a recipe…\" test). Depends on 001.\n4. `004-shopping-list-across-slots.md`: Shopping-list summary counts meals across both slots, copy update, and a test that a lunch and a dinner on the same day both scale into the list. Depends on 001.\n5. `005-copy-and-readme.md`: Replace \"dinner\" copy in AppLayout, RecipesPage, ShoppingListPage, README. Depends on 3 and 4 so wording is settled first.\n6. `006-optional-recipe-meal-types.md`: Only if the team wants recipes limited to slots. Adds `mealTypes` to `Recipe`, tags the six recipes, and filters the Plan select by slot. Depends on 1. Mark as optional.\n\nEach ticket file contains: Context, Scope, Acceptance criteria, Files likely touched, Depends on, and Verification (`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`).\n\n## Critical files\n\n- `src/domain/types.ts` (`PlannedMeal`, new `MealSlot`)\n- `src/domain/planner.ts` (reducer actions and sort)\n- `src/domain/storage.ts` (version, migration, validation)\n- `src/pages/PlanPage.tsx` (`DayPlanner`, slot sections)\n- `src/domain/ingredients.ts` (unchanged logic; reused as-is)\n- `src/pages/ShoppingListPage.tsx`, `src/components/AppLayout.tsx`, `src/pages/RecipesPage.tsx`, `README.md` (copy)\n\n## Verification\n\n- Ticket files: each has all required sections, and the dependency order matches the numbering.\n- After implementation: `npm ci`, then `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`.\n- Manual check: seed localStorage with a v1 payload and confirm it loads as dinners. Schedule a lunch and a dinner on the same day and confirm both appear and both feed the shopping list.\n\n## Open questions (defaults in parentheses)\n\n1. Can any recipe be used for lunch or dinner? (Yes. Ticket 006 is the alternative.)\n2. Should lunch and dinner be separate shopping-list sections or one combined list? (One combined list, with the same ingredient merging as today.)\n3. Is a v1 saved plan to be migrated to dinner, or discarded? (Migrated, so users keep their week.)\n\n## Process notes\n\n- Plan mode blocks the commit. The tickets are written and committed only after this plan is approved. Commit message ends with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n- No code changes are made in this step.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-cuddly-wren-of-ae7120d2-0dc9-4203-9bc9-0b0badda23d3.md (file state is current in your context — no need to Read it back)
7. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
11. Bash
  args: {"command":"git status --short && git checkout -b docs/lunch-and-dinner-tickets && mkdir -p docs/tickets && ls docs/tickets","description":"Check status, create branch and tickets directory"}
  result: Switched to a new branch 'docs/lunch-and-dinner-tickets'
12. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/001-meal-slot-model.md","content":"# 001: Add meal slots to the planner domain model\n\n## Context\n\nThe planner stores one meal per weekday. `PlannedMeal` in `src/domain/types.ts` has no slot, and the `schedule-meal` and `clear-meal` actions in `src/domain/planner.ts` identify meals by `day` alone. Lunch support needs the key to become `(day, slot)`.\n\n## Scope\n\n- Add `export type MealSlot = 'lunch' | 'dinner'` in `src/domain/types.ts`, plus a `MEAL_SLOTS` constant in the same order.\n- Add `slot: MealSlot` to `PlannedMeal`.\n- Change `schedule-meal` to replace only a meal with the same day and slot.\n- Change `clear-meal` to take `day` and `slot`.\n- Sort meals by weekday, then lunch before dinner.\n- Update `src/domain/planner.test.ts` for the new shape.\n\n## Acceptance criteria\n\n- Scheduling a lunch and a dinner on the same day keeps both.\n- Scheduling a second lunch on a day replaces only that day's lunch.\n- Clearing a day's lunch leaves that day's dinner in place.\n- `npm test` passes for `planner.test.ts`.\n\n## Files likely touched\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Depends on\n\nNone.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck` (expect errors in `PlanPage.tsx` and `storage.ts` until tickets 002 and 003 land; these are the expected follow-on changes)\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/001-meal-slot-model.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/002-planner-storage-v2.md","content":"# 002: Planner storage version 2 with v1 migration\n\n## Context\n\nSaved plans use `{ version: 1, state }` under `weeknight:planner:v1`, where each meal has no slot. After ticket 001, the state needs a slot per meal, and the stored uniqueness rule changes from per day to per day and slot. Existing users must keep their saved week.\n\n## Scope\n\n- Bump the stored version to 2 in `src/domain/storage.ts` and move the key to `weeknight:planner:v2`.\n- On load, read v1 data if present, map each meal to `slot: 'dinner'`, and treat the result as the current state.\n- Validate v2 meals with the slot field. Enforce uniqueness on `(day, slot)`.\n- Keep the fallback to an empty state for malformed data.\n- Update `src/domain/storage.test.ts`: round trip for v2, v1 migration, malformed v2 input.\n\n## Acceptance criteria\n\n- A v1 payload in localStorage loads with every meal as a dinner, and the next save writes v2.\n- Duplicate `(day, slot)` entries are rejected, which falls back to an empty state.\n- Malformed input still returns an empty state, with no thrown errors.\n- `npm test` passes for `storage.test.ts`.\n\n## Files likely touched\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Depends on\n\n- 001\n\n## Verification\n\n- `npm test`\n- Manual: seed localStorage under the v1 key with one meal, reload the app, and confirm it shows as a dinner.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/002-planner-storage-v2.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/003-plan-page-lunch-and-dinner.md","content":"# 003: Lunch and dinner sections on the plan page\n\n## Context\n\n`PlanPage.tsx` renders one `DayPlanner` card per weekday with a single dinner form. Each card needs a lunch section and a dinner section, each with its own form and clear button.\n\n## Scope\n\n- Give `DayPlanner` a `slot` prop. Find the meal by `day` and `slot`.\n- Render a Lunch section and a Dinner section in each day card.\n- Include the slot in labels and buttons: \"Recipe for Monday lunch\", \"Servings for Monday lunch\", \"Save Monday lunch\", \"Clear Monday lunch\", and the same pattern for dinner.\n- Update the page heading and intro copy to \"Meal plan\" and a line about one lunch and one dinner per day.\n- Update the \"schedules a recipe\" test in `src/app/App.test.tsx` to the new labels, and add a test that a lunch and a dinner on the same day both show.\n\n## Acceptance criteria\n\n- Each day card shows a lunch section and a dinner section, and saving one does not change the other.\n- Clear buttons affect only their own slot.\n- All form controls have accessible names that include the day and slot.\n- `npm test` and `npm run typecheck` pass.\n\n## Files likely touched\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n- `src/styles.css` (only if the sections need spacing)\n\n## Depends on\n\n- 001\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- Manual: in the browser, schedule a lunch and a dinner on Monday and confirm both show and both survive a reload.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/004-shopping-list-across-slots.md","content":"# 004: Shopping list covers lunches and dinners\n\n## Context\n\n`buildShoppingList` in `src/domain/ingredients.ts` already combines ingredients across any list of meals, so the aggregation needs no change. The page copy in `ShoppingListPage.tsx` still counts \"planned dinners\", and the empty state tells users to plan dinners.\n\n## Scope\n\n- Update the summary line to \"Generated from N planned meals\" with correct singular and plural forms.\n- Update the empty-state copy to refer to meals, not dinners.\n- Add a test in `src/app/App.test.tsx` (or a focused test in `src/domain/ingredients.test.ts`) showing that a lunch and a dinner on the same day both scale into the list.\n\n## Acceptance criteria\n\n- The shopping list includes ingredients from both lunch and dinner entries.\n- The summary count includes both slots.\n- `npm test` passes.\n\n## Files likely touched\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx` or `src/domain/ingredients.test.ts`\n\n## Depends on\n\n- 001\n\n## Verification\n\n- `npm test`\n- Manual: plan a lunch and a dinner that share an ingredient and confirm the quantity is combined on the shopping list.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/004-shopping-list-across-slots.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/005-copy-and-readme.md","content":"# 005: Update product copy and README for meal planning\n\n## Context\n\nThe app and README describe a dinner-only planner. After tickets 003 and 004, the remaining wording needs to match the new behavior.\n\n## Scope\n\n- `src/components/AppLayout.tsx`: change the tagline \"Plan dinner. Shop once.\" to wording that covers lunch and dinner.\n- `src/pages/RecipesPage.tsx`: change the eyebrow \"Six dependable dinners\" to wording that doesn't limit recipes to dinner.\n- `README.md`: update the \"Core workflow\" bullets to say lunch and dinner. Note the saved-plan migration in the storage section.\n\n## Acceptance criteria\n\n- No user-facing text says \"dinner\" where it should say \"meal\" or refer to both slots.\n- `npm test` passes, since some tests match on text. Update any test assertions that change.\n- Lint and typecheck pass.\n\n## Files likely touched\n\n- `src/components/AppLayout.tsx`\n- `src/pages/RecipesPage.tsx`\n- `README.md`\n- `src/app/App.test.tsx` (only if an assertion uses changed text)\n\n## Depends on\n\n- 003\n- 004\n\n## Verification\n\n- `npm test`\n- `npm run lint`\n- Manual: read every page once and confirm the wording is consistent.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/005-copy-and-readme.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/006-optional-recipe-meal-types.md","content":"# 006 (optional): Limit recipes to lunch or dinner\n\nStatus: optional. Do this only if the team wants some recipes restricted to one slot. The default is that any recipe can be used for either slot.\n\n## Context\n\nRecipes carry no meal-type information, so the Plan page's recipe select offers every recipe for every slot. Some recipes (for example, a large one-pot curry) may suit only dinner, and some (for example, a quick pasta salad) may suit only lunch.\n\n## Scope\n\n- Add `mealTypes: MealSlot[]` to `Recipe` in `src/domain/types.ts`.\n- Tag each of the six recipes in `src/data/recipes.ts`.\n- In `PlanPage.tsx`, filter each slot's recipe select to recipes whose `mealTypes` include that slot.\n- Add a test that a recipe not tagged for lunch is absent from the lunch select.\n\n## Acceptance criteria\n\n- Each recipe lists at least one slot.\n- The lunch select shows only lunch-tagged recipes, and the dinner select shows only dinner-tagged recipes.\n- Existing saved plans that reference a recipe now not allowed in their slot still display; they are not silently removed.\n- `npm test`, `npm run typecheck`, and `npm run build` pass.\n\n## Files likely touched\n\n- `src/domain/types.ts`\n- `src/data/recipes.ts`\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Depends on\n\n- 001\n- 003\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- Manual: confirm the lunch and dinner selects list different recipes for a restricted recipe.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-1/docs/tickets/006-optional-recipe-meal-types.md (file state is current in your context — no need to Read it back)
18. Bash
  args: {"command":"git add docs/tickets && git commit -q -m \"docs: add tickets for lunch and dinner planning\n\nSplit the lunch-and-dinner planning work into six ready-to-pick-up\ntickets under docs/tickets/, in dependency order.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git show --stat HEAD | tail -10 && git status --short","description":"Stage ticket files and commit them"}
  result: 8cd36e9 docs: add tickets for lunch and dinner planning
    
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 docs/tickets/001-meal-slot-model.md            | 36 ++++++++++++++++++++++++
 docs/tickets/002-planner-storage-v2.md         | 34 ++++++++++++++++++++++
 docs/tickets/003-plan-page-lunch-and-dinner.md | 36 ++++++++++++++++++++++++
 docs/tickets/004-shopping-list-across-slots.md | 31 ++++++++++++++++++++
 docs/tickets/005-copy-and-readme.md            | 35 +++++++++++++++++++++++
 docs/tickets/006-optional-recipe-meal-types.md | 39 ++++++++++++++++++++++++++
 6 files changed, 211 insertions(+)
````
