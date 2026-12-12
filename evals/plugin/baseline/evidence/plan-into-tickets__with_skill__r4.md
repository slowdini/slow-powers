# Judge evidence bundle

- Evidence bytes: 94868
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 98191 ms; tokens: 1144339
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-4/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-4/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-4/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-4/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
The tickets for lunch and dinner planning are written and committed on a new branch, `docs/lunch-and-dinner-tickets` (commit `fbf9047`). I did not implement the feature itself, which matches the plan: the approved scope was the tickets, and the code work comes next.

**What was committed:** five Markdown files under `docs/tickets/`, one per ticket:
- `001-meal-slot-domain.md`: meals keyed by weekday and meal type, reducer updated.
- `002-planner-storage-v2.md`: storage version 2, with existing version 1 plans loading as dinners.
- `003-plan-page-lunch-and-dinner.md`: lunch and dinner sections on the plan page.
- `004-shopping-list-all-meals.md`: shopping list covers all planned meals.
- `005-docs-and-integration-coverage.md`: README update and reload tests.

Tickets 002, 003 and 004 depend on 001, and 005 depends on 002, 003 and 004.

**Baseline before writing:** `npm ci`, tests (8 passing), typecheck, build and lint all succeeded on `main`. The shell didn't report exit codes reliably, so I judged each result from its output rather than from status codes.

**Things to know:**
- The repo has no git remote, so the "sync with origin" step in the isolation workflow didn't apply. The branch was created from local `main`.
- My first baseline command was blocked by the eval guard because it wrote a log to `/tmp`. I reran it without the redirect.
- The branch has no upstream and has not been pushed.

**Next:** the feature tickets (001–005) are code changes and should follow `slow-powers:working-with-tdd`. Tell me when to start on ticket 001, or if you'd like the tickets pushed or reviewed first.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: let people plan lunch as well as dinner

## Context

Weeknight plans exactly one dinner per weekday. The team wants lunch planned too. The change touches the planner's data model, saved-state format, plan page, shopping list, and tests. Saved plans in browsers must survive the change. The work is split into five tickets, one Markdown file each under `docs/tickets/`. Nothing is implemented until the plan is approved. The tickets are committed after they are written.

## Current state (what the change touches)

- `src/domain/types.ts:31` — `PlannedMeal` has `day`, `recipeId`, `servings`. No meal type.
- `src/domain/planner.ts:23-37` — `schedule-meal` and `clear-meal` assume one meal per day.
- `src/domain/storage.ts:4-9, 42-44, 54-58` — envelope is `version: 1`; `isPlannerState` enforces one meal per day. A plain version bump would reject, and so drop, every saved plan.
- `src/pages/PlanPage.tsx:32` — hard-coded "Dinner" eyebrow. Labels at lines 39, 58, 72, 82 use the day name only (`Recipe for Monday`, `Save Monday`, ...).
- `src/pages/ShoppingListPage.tsx:24-28` — copy says "planned dinners".
- `src/domain/ingredients.ts` — `buildShoppingList(recipes, meals)` already accepts any meal array, so it needs no algorithm change.
- `src/responsive.css:9, 35` and `src/styles.css:292` — two-column plan grid, one column on phones.
- Tests that change: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (asserts `version: 1`), `src/app/App.test.tsx` (labels at lines 52-65, fixtures at 71-79, copy at 92).

## Recommended approach

1. **Meal slot.** Add `mealType: 'lunch' | 'dinner'` to `PlannedMeal`. A slot is the pair `(day, mealType)`; at most one meal per slot. Keep recipes unchanged: every recipe can be planned for either slot in v1.
2. **Reducer.** `schedule-meal` replaces only the matching slot. `clear-meal` takes `{ day, mealType }`. Sort by weekday, then lunch before dinner.
3. **Storage.** Keep the storage key. Bump the envelope to `version: 2`. Loading accepts version 1 and maps each stored meal to `mealType: 'dinner'`, so existing plans keep their dinners. Saving always writes version 2. Validation checks slot uniqueness, not day uniqueness.
4. **Plan page.** Each day card holds two sections, Lunch then Dinner, each with the same recipe/servings form. Labels include the meal name, e.g. `Recipe for Monday lunch`, `Save Monday dinner`. Heading becomes "Meal plan" and intro copy is updated. Phone layout stays one column.
5. **Shopping list.** Uses all meals, lunch and dinner together, with the copy changed to "planned meals". No per-meal breakdown in v1.
6. **Out of scope:** per-recipe meal-type tags, a breakfast slot, and a separate lunch shopping list.

Defaults I chose (say so if you want them changed): lunch and dinner default to 4 servings; both slots draw from the same six-recipe catalog.

## Tickets (`docs/tickets/`)

Each ticket: title, status, depends-on, goal, acceptance criteria, files, verification.

| # | File | Scope | Depends on |
|---|------|-------|-----------|
| 001 | `001-meal-slot-domain.md` | Add `mealType` to `PlannedMeal`; reducer keyed by slot; sort order; update `planner.test.ts` | — |
| 002 | `002-planner-storage-v2.md` | Envelope version 2; load version 1 as dinners; slot-uniqueness validation; update `storage.test.ts` and add a v1-migration test | 001 |
| 003 | `003-plan-page-lunch-and-dinner.md` | Lunch and dinner sections per day card; slot-aware labels; "Meal plan" copy; responsive check in `responsive.css`; update `App.test.tsx` scheduling test and add a lunch scheduling test | 001 |
| 004 | `004-shopping-list-all-meals.md` | Copy change to "planned meals"; shopping-list test fixture includes a lunch meal | 001 |
| 005 | `005-docs-and-integration-coverage.md` | README core-workflow line ("one recipe per meal slot"); app-level test: lunch and dinner on the same day survive a reload | 002, 003, 004 |

Notes: 003 and 004 both edit `App.test.tsx`; keep their edits to separate `it` blocks to limit merge friction. 002 and 003 can run in parallel after 001.

## Verification

- Each ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (same as CI in `.github/workflows/ci.yml`).
- Ticket 002: a hand-written version 1 value in localStorage loads with its meals as dinners.
- Final manual check: `npm run dev`; schedule a lunch and a dinner on the same day, reload, confirm both persist; confirm the shopping list counts both; confirm a phone-width viewport has no horizontal scroll.

## After approval

**REQUIRED NEXT SKILL:** `slow-powers:working-in-isolation` for writing the ticket files (docs change, no runtime behavior). Later, each feature ticket (001-005) is a functional code change and must follow `slow-powers:working-with-tdd`.

1. Use `slow-powers:working-in-isolation`: create a branch (e.g. `docs/lunch-and-dinner-tickets`) off `main`.
2. Write the five ticket files under `docs/tickets/`. No source changes.
3. Commit with a message such as `docs: add lunch-and-dinner planning tickets`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
4. Do not implement the tickets in this session.

```

## Diff evidence

- 5 files, +158/-0 lines, 5 hunks
- Captured patch: 9106 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-domain.md (added, +32/-0)
- docs/tickets/002-planner-storage-v2.md (added, +30/-0)
- docs/tickets/003-plan-page-lunch-and-dinner.md (added, +36/-0)
- docs/tickets/004-shopping-list-all-meals.md (added, +31/-0)
- docs/tickets/005-docs-and-integration-coverage.md (added, +29/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-domain.md b/docs/tickets/001-meal-slot-domain.md
new file mode 100644
index 0000000..27587b0
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain.md
@@ -0,0 +1,32 @@
+# 001: Add meal slots to the planner domain
+
+**Status:** Ready
+**Depends on:** none
+**Blocks:** 002, 003, 004
+
+## Goal
+
+Planned meals are keyed by weekday and meal type (`lunch` or `dinner`), not by weekday alone. The reducer schedules and clears one slot without touching the other.
+
+## Background
+
+`PlannedMeal` (`src/domain/types.ts`) has `day`, `recipeId`, and `servings`. The reducer in `src/domain/planner.ts` treats `day` as the only key, so scheduling a lunch would overwrite that day's dinner.
+
+## Acceptance criteria
+
+- `PlannedMeal` gains `mealType: 'lunch' | 'dinner'`. Export a `MEAL_TYPES` constant and a `MealType` type, following the `WEEKDAYS` / `Weekday` pattern in `types.ts`.
+- `schedule-meal` replaces only the meal with the same `(day, mealType)`. A lunch and a dinner on the same day coexist.
+- `clear-meal` takes `{ type: 'clear-meal', day, mealType }` and removes only that slot.
+- Meals stay sorted by weekday, then lunch before dinner.
+- Unit tests in `src/domain/planner.test.ts` cover: lunch and dinner on the same day coexisting; replacing one slot leaving the other; clearing one slot leaving the other; sort order.
+- Existing planner tests are updated to the new shape; no test is deleted without a replacement.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+
+## Verification
+
+`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. The typecheck will flag call sites in later tickets; expected until they are done, so note them in the PR.
diff --git a/docs/tickets/002-planner-storage-v2.md b/docs/tickets/002-planner-storage-v2.md
new file mode 100644
index 0000000..f5e811a
--- /dev/null
+++ b/docs/tickets/002-planner-storage-v2.md
@@ -0,0 +1,30 @@
+# 002: Migrate planner storage to version 2
+
+**Status:** Ready
+**Depends on:** 001
+**Blocks:** 005
+
+## Goal
+
+Saved plans store meal slots. Plans saved by the current version 1 format still load, with their meals kept as dinners.
+
+## Background
+
+`src/domain/storage.ts` wraps state in `{ version: 1, state }` under `PLANNER_STORAGE_KEY` (`weeknight:planner:v1`). Its validator rejects anything that is not version 1 and enforces one meal per day. A version bump without migration would silently discard existing users' plans.
+
+## Acceptance criteria
+
+- Saving writes `{ version: 2, state }` under the existing key. The key is unchanged, so no second storage location is introduced.
+- Loading version 2 validates each meal's `mealType` and checks uniqueness of `(day, mealType)`, not `day`.
+- Loading version 1 maps every stored meal to `mealType: 'dinner'` and returns it as valid state. Unknown fields in version 1 are not carried forward.
+- Malformed data (bad `mealType`, duplicate slots, wrong types) still returns an empty valid state, as the existing test requires.
+- `src/domain/storage.test.ts` is updated for version 2, and gains tests for: a version 1 value loading as dinners; a version 2 round trip with a lunch and a dinner on the same day; a version 2 value with a duplicate slot returning empty state.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Verification
+
+Run the full suite. Hand-check: put a version 1 value in localStorage under `weeknight:planner:v1` in the dev server and confirm the dinners appear on the plan page after load (depends on 003 for the UI; the unit test is the gate for this ticket).
diff --git a/docs/tickets/003-plan-page-lunch-and-dinner.md b/docs/tickets/003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..e154dc7
--- /dev/null
+++ b/docs/tickets/003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,36 @@
+# 003: Plan lunch and dinner on the plan page
+
+**Status:** Ready
+**Depends on:** 001
+**Blocks:** 005
+
+## Goal
+
+Each weekday on the plan page has a Lunch section and a Dinner section, each able to hold one recipe with a serving count.
+
+## Background
+
+`src/pages/PlanPage.tsx` renders one `DayPlanner` per weekday, with a hard-coded "Dinner" eyebrow and labels that name only the day. The page is `/plan`, and the heading is "Dinner plan".
+
+## Acceptance criteria
+
+- Each `DayPlanner` card shows two sections, Lunch then Dinner. Each has its own eyebrow, recipe select, servings input, save button, and clear button.
+- Labels include the meal name, so each control is unique:
+  - `Recipe for Monday lunch`, `Servings for Monday lunch`, `Save Monday lunch`, `Clear Monday lunch`, and the matching `dinner` labels.
+  - The existing `App.test.tsx` scheduling test is updated to the dinner labels.
+- The page heading reads "Meal plan"; the intro copy mentions lunch and dinner. The link to the shopping list is unchanged.
+- Save and clear dispatch the `mealType` introduced in 001.
+- The scheduled-meal line for each slot shows the recipe link and servings, or "Nothing planned yet."
+- At phone width (the existing responsive breakpoint in `src/responsive.css`), the layout stays single-column with no horizontal page scroll.
+- `App.test.tsx` gains a test that schedules a lunch and a dinner on the same day and sees both.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/styles.css` (only if the two sections need spacing or a divider)
+- `src/responsive.css` (only if a phone-width fix is needed)
+- `src/app/App.test.tsx` (scheduling test; new lunch test; separate `it` block from 004)
+
+## Verification
+
+`npm test`, typecheck, build, lint. Manual: `npm run dev`, check a desktop and a phone-width viewport for layout and horizontal scroll.
diff --git a/docs/tickets/004-shopping-list-all-meals.md b/docs/tickets/004-shopping-list-all-meals.md
new file mode 100644
index 0000000..bb985a8
--- /dev/null
+++ b/docs/tickets/004-shopping-list-all-meals.md
@@ -0,0 +1,31 @@
+# 004: Build the shopping list from all planned meals
+
+**Status:** Ready
+**Depends on:** 001
+**Blocks:** 005
+
+## Goal
+
+The shopping list covers lunches and dinners together, and its copy no longer says "dinners".
+
+## Background
+
+`buildShoppingList` in `src/domain/ingredients.ts` already takes any array of planned meals and combines them, so the algorithm needs no change. `src/pages/ShoppingListPage.tsx` builds the list from `state.meals` and its intro says "Generated from N planned dinners".
+
+## Acceptance criteria
+
+- The shopping list includes every planned meal regardless of `mealType`. No code path filters by meal type.
+- The intro reads "Generated from N planned meals", with the singular "meal" when N is 1.
+- The existing shopping-list test in `src/app/App.test.tsx` is updated: its fixtures include a `mealType`, and its copy assertion reads "planned meals".
+- A new test schedules a lunch and a dinner that share an ingredient, and checks the combined quantity. Add it as a separate `it` block from 003's tests.
+- `ingredients.test.ts` still passes unchanged apart from any type-only fixture updates.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx` (shopping-list tests; separate `it` blocks from 003)
+- `src/domain/ingredients.test.ts` (fixtures only, if the type requires it)
+
+## Verification
+
+`npm test`, typecheck, build, lint.
diff --git a/docs/tickets/005-docs-and-integration-coverage.md b/docs/tickets/005-docs-and-integration-coverage.md
new file mode 100644
index 0000000..4aa3a01
--- /dev/null
+++ b/docs/tickets/005-docs-and-integration-coverage.md
@@ -0,0 +1,29 @@
+# 005: Update the README and cover persistence across reloads
+
+**Status:** Ready
+**Depends on:** 002, 003, 004
+**Blocks:** none
+
+## Goal
+
+The README describes lunch and dinner planning, and an app-level test shows that a lunch and a dinner on the same day survive a reload.
+
+## Background
+
+`README.md` has a "Core workflow" section that says "Schedule one recipe per weekday". Persistence is covered at the unit level in `storage.test.ts`, but no app-level test reloads the planner.
+
+## Acceptance criteria
+
+- The README "Core workflow" bullet reads "Schedule one recipe per meal slot, for lunch and dinner on each weekday, and adjust the serving count", and the shopping-list bullet reflects that the list covers all planned meals.
+- The README's opening sentence and the Development section still describe the app accurately (no other changes needed).
+- `App.test.tsx` gains a test that: schedules a lunch and a dinner on Monday through the UI; unmounts; renders `App` again; and sees both meals on the plan page.
+- A version 1 saved plan loads as dinners at app level: one test seeds `weeknight:planner:v1` through `localStorage` and checks the dinner appears on the plan page.
+
+## Files
+
+- `README.md`
+- `src/app/App.test.tsx` (new persistence tests; separate `it` blocks)
+
+## Verification
+
+`npm test`, typecheck, build, lint. Manual: `npm run dev`, schedule a lunch and a dinner on one day, reload the browser, confirm both persist.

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

[tool 8: Skill] (round 1)

round 1 assistant (event 9)
The review found one gap: the plan has no named next skill. I'll add the hand-off to the plan file.

[tool 10: Edit] (round 1)

[tool 11: ToolSearch] (round 1)

round 1 assistant (event 12)
I haven't written the tickets or committed anything. Plan mode is on, and the plan needs your approval first. I explored the repo, wrote the plan to `<home>/.claude/plans/read-the-file-at-mossy-pancake-of-3f515be6-6036-468b-ab0d-86a08e0874bb.md`, and reviewed it. I also couldn't find the `ExitPlanMode` tool in this session, so the full plan is below instead.

# Plan: let people plan lunch as well as dinner

## Context

Weeknight plans exactly one dinner per weekday. The team wants lunch planned too. The change touches the planner's data model, saved-state format, plan page, shopping list, and tests. Saved plans in browsers must survive the change. The work is split into five tickets, one Markdown file each under `docs/tickets/`. Nothing is implemented until the plan is approved. The tickets are committed after they are written.

## Current state

- `src/domain/types.ts:31`: `PlannedMeal` has `day`, `recipeId`, `servings`. No meal type.
- `src/domain/planner.ts:23-37`: `schedule-meal` and `clear-meal` assume one meal per day.
- `src/domain/storage.ts:4-9, 42-44, 54-58`: the envelope is `version: 1`, and `isPlannerState` enforces one meal per day. A plain version bump would reject, and so drop, every saved plan.
- `src/pages/PlanPage.tsx:32`: hard-coded "Dinner" eyebrow. Labels at lines 39, 58, 72, 82 use the day name only.
- `src/pages/ShoppingListPage.tsx:24-28`: copy says "planned dinners".
- `src/domain/ingredients.ts`: `buildShoppingList(recipes, meals)` already accepts any meal array, so it needs no algorithm change.
- `src/responsive.css:9, 35` and `src/styles.css:292`: two-column plan grid, one column on phones.
- Tests that change: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (asserts `version: 1`), `src/app/App.test.tsx` (labels at lines 52-65, fixtures at 71-79, copy at 92).

## Recommended approach


[eval-magic] content truncated from 5649 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-4/run.json conversation event 12
| 004 | `004-shopping-list-all-meals.md` | Copy change to "planned meals"; shopping-list test fixture includes a lunch meal | 001 |
| 005 | `005-docs-and-integration-coverage.md` | README core-workflow line ("one recipe per meal slot"); app-level test that lunch and dinner on the same day survive a reload | 002, 003, 004 |

003 and 004 both edit `App.test.tsx`, so keep their edits in separate `it` blocks. 002 and 003 can run in parallel after 001.

## Verification

- Each ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (matching `.github/workflows/ci.yml`).
- Ticket 002: a hand-written version 1 value in localStorage loads with its meals as dinners.
- Final manual check: `npm run dev`. Schedule a lunch and a dinner on the same day, reload, and confirm both persist. Confirm the shopping list counts both. Confirm a phone-width viewport has no horizontal scroll.

## After approval

**REQUIRED NEXT SKILL:** `slow-powers:working-in-isolation` for writing the ticket files, since this is a docs change with no runtime behavior. Later, each feature ticket (001-005) is a functional code change and must follow `slow-powers:working-with-tdd`.

1. Using `slow-powers:working-in-isolation`, create a branch (e.g. `docs/lunch-and-dinner-tickets`) off `main`.
2. Write the five ticket files under `docs/tickets/`. No source changes.
3. Commit with a message such as `docs: add lunch-and-dinner planning tickets`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
4. Do not implement the tickets in this session.

## Decisions for you

- Approve the approach as written, or tell me what to change (default servings, shared catalog, the v1 migration).
- Once you approve, I'll switch out of plan mode and do the ticket files and commit.

round 2 user (event 13)
The plan is approved. Implement it now.

[tool 14: Skill] (round 2)

[tool 15: Bash] (round 2)

round 2 assistant (event 16)
We're on `main` with a clean tree, so the rule is to create a new branch. I'll check for a remote, then create the branch without upstream tracking.

[tool 17: Bash] (round 2)

round 2 assistant (event 18)
No remote is configured, so there was nothing to sync. Next I'll run the baseline checks.

[tool 19: Bash] (round 2)

round 2 assistant (event 20)
The guard blocked my log redirect to `/tmp`. I'll rerun without it.

[tool 21: Bash] (round 2)

round 2 assistant (event 22)
Baseline is clean: 8 tests pass, typecheck and build succeed, and lint passes. (The zsh shell didn't report exit codes via `PIPESTATUS`, so I'm reading the output rather than the codes.) Now I'll write the five tickets.

[tool 23: Write] (round 2)

[tool 24: Write] (round 2)

[tool 25: Write] (round 2)

[tool 26: Write] (round 2)

[tool 27: Write] (round 2)

round 2 assistant (event 28)
The five ticket files are written. Before committing, I'll check that only the tickets are staged, since the build created `dist/`.

[tool 29: Bash] (round 2)

[tool 30: Bash] (round 2)

round 2 assistant (event 31)
The tickets for lunch and dinner planning are written and committed on a new branch, `docs/lunch-and-dinner-tickets` (commit `fbf9047`). I did not implement the feature itself, which matches the plan: the approved scope was the tickets, and the code work comes next.

**What was committed:** five Markdown files under `docs/tickets/`, one per ticket:
- `001-meal-slot-domain.md`: meals keyed by weekday and meal type, reducer updated.
- `002-planner-storage-v2.md`: storage version 2, with existing version 1 plans loading as dinners.
- `003-plan-page-lunch-and-dinner.md`: lunch and dinner sections on the plan page.
- `004-shopping-list-all-meals.md`: shopping list covers all planned meals.
- `005-docs-and-integration-coverage.md`: README update and reload tests.

Tickets 002, 003 and 004 depend on 001, and 005 depends on 002, 003 and 004.

**Baseline before writing:** `npm ci`, tests (8 passing), typecheck, build and lint all succeeded on `main`. The shell didn't report exit codes reliably, so I judged each result from its output rather than from status codes.

**Things to know:**
- The repo has no git remote, so the "sync with origin" step in the isolation workflow didn't apply. The branch was created from local `main`.
- My first baseline command was blocked by the eval guard because it wrote a log to `/tmp`. I reran it without the redirect.
- The branch has no upstream and has not been pushed.

**Next:** the feature tickets (001–005) are code changes and should follow `slow-powers:working-with-tdd`. Tell me when to start on ticket 001, or if you'd like the tickets pushed or reviewed first.
```

## Tool invocation summary

````text
22 invocation(s); by name: Bash: 11, Edit: 1, Read: 1, Skill: 2, ToolSearch: 1, Write: 6

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/tmp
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
  args: {"command":"git status --short | head && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v '^./tmp' | grep -v '\\.eval-magic-outputs' | head -200","description":"List repo files and status"}
  result: 3705ec0 eval-magic task baseline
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
./node_modules/ansi-regex/license
./node_modules/ansi-regex/index.js
./node_modules/ansi-regex/readme.md
./node_modules/ansi-regex/package.json
./node_modules/ansi-regex/index.d.ts
./node_modules/siginfo/test.js
./node_modules/siginfo/LICENSE
./node_modules/siginfo/index.js
./node_modules/siginfo/README.md
./node_modules/siginfo/package.json
./node_modules/siginfo/.travis.yml
./node_modules/fdir/LICENSE
./node_modules/fdir/README.md
./node_modules/fdir/package.json
./node_modules/path-key/license
./node_modules/path-key/index.js
./node_modules/path-key/readme.md
./node_modules/path-key/package.json
./node_modules/path-key/index.d.ts
./node_modules/tinybench/LICENSE
./node_modules/tinybench/README.md
./node_modules/tinybench/package.json
./node_modules/brace-expansion/LICENSE
./node_modules/brace-expansion/README.md
./node_modules/brace-expansion/package.json
./node_modules/jsdom/README.md
./node_modules/jsdom/package.json
./node_modules/jsdom/LICENSE.txt
./node_modules/json-stable-stringify-without-jsonify/.npmignore
./node_modules/json-stable-stringify-without-jsonify/LICENSE
./node_modules/json-stable-stringify-without-jsonify/index.js
./node_modules/json-stable-stringify-without-jsonify/readme.markdown
./node_modules/json-stable-stringify-without-jsonify/package.json
./node_modules/json-stable-stringify-without-jsonify/.travis.yml
./node_modules/react-dom/client.js
./node_modules/react-dom/react-dom.react-server.js
./node_modules/react-dom/server.edge.js
./node_modules/react-dom/server.bun.js
./node_modules/react-dom/LICENSE
./node_modules/react-dom/static.node.js
./node_modules/react-dom/server.js
./node_modules/react-dom/static.react-server.js
./node_modules/react-dom/server.browser.js
./node_modules/react-dom/index.js
./node_modules/react-dom/README.md
./node_modules/react-dom/client.react-server.js
./node_modules/react-dom/package.json
./node_modules/react-dom/profiling.js
./node_modules/react-dom/static.browser.js
./node_modules/react-dom/server.react-server.js
./node_modules/react-dom/profiling.react-server.js
./node_modules/react-dom/static.edge.js
./node_modules/react-dom/test-utils.js
./node_modules/react-dom/static.js
./node_modules/react-dom/server.node.js
./node_modules/word-wrap/LICENSE
./node_modules/word-wrap/index.js
./node_modules/word-wrap/README.md
./node_modules/word-wrap/package.json
./node_modules/word-wrap/index.d.ts
./node_modules/saxes/saxes.js
./node_modules/saxes/README.md
./node_modules/saxes/saxes.d.ts
./node_modules/saxes/package.json
./node_modules/saxes/saxes.js.map
./node_modules/picocolors/LICENSE
./node_modules/picocolors/types.d.ts
./node_modules/picocolors/picocolors.js
./node_modules/picocolors/README.md
./node_modules/picocolors/package.json
./node_modules/picocolors/picocolors.browser.js
./node_modules/picocolors/picocolors.d.ts
./node_modules/json-buffer/LICENSE
./node_modules/json-buffer/index.js
./node_modules/json-buffer/README.md
./node_modules/json-buffer/package.json
./node_modules/json-buffer/.travis.yml
./node_modules/semver/LICENSE
./node_modules/semver/semver.js
./node_modules/semver/README.md
./node_modules/semver/package.json
./node_modules/semver/range.bnf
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
./node_modules/fast-json-stable-stringify/.eslintrc.yml
./node_modules/fast-json-stable-stringify/LICENSE
./node_modules/fast-json-stable-stringify/index.js
./node_modules/fast-json-stable-stringify/README.md
./node_modules/fast-json-stable-stringify/package.json
./node_modules/fast-json-stable-stringify/index.d.ts
./node_modules/fast-json-stable-stringify/.travis.yml
./node_modules/detect-libc/LICENSE
./node_modules/detect-libc/README.md
./node_modules/detect-libc/package.json
./node_modules/detect-libc/index.d.ts
./node_modules/balanced-match/LICENSE.md
./node_modules/balanced-match/README.md
./node_modules/balanced-match/package.json
./node_modules/path-exists/license
./node_modules/path-exists/index.js
./node_modules/path-exists/readme.md
./node_modules/path-exists/package.json
./node_modules/path-exists/index.d.ts
./node_modules/css-tree/LICENSE
./node_modules/css-tree/README.md
./node_modules/css-tree/package.json
./node_modules/html-encoding-sniffer/README.md
./node_modules/html-encoding-sniffer/package.json
./node_modules/html-encoding-sniffer/LICENSE.txt
./node_modules/decimal.js/decimal.js
./node_modules/decimal.js/LICENCE.md
./node_modules/decimal.js/decimal.mjs
./node_modules/decimal.js/README.md
./node_modules/decimal.js/package.json
./node_modules/decimal.js/decimal.d.ts
./node_modules/tldts-core/LICENSE
./node_modules/tldts-core/README.md
./node_modules/tldts-core/package.json
./node_modules/tldts-core/index.ts
./node_modules/aria-query/LICENSE
./node_modules/aria-query/CHANGELOG.md
./node_modules/aria-query/README.md
./node_modules/aria-query/package.json
./node_modules/nanoid/LICENSE
./node_modules/nanoid/index.d.cts
./node_modules/nanoid/index.browser.js
3. Bash
  args: {"command":"git ls-files | grep -v node_modules && echo ---- && cat README.md && echo ---- && cat src/main.tsx && echo ---- && cat package.json && git show --stat HEAD~4 | head -30","description":"Show tracked files, README, main source, and package.json"}
  result: .claude/settings.local.json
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
commit 51f03fce59eec29cf8c549985b0711b58e02c9ad
Author: <git-author> <<git-author-email>>
Date:   Tue Aug 25 00:44:43 2026 -0400

    feat: add Weeknight meal planner

 .gitignore                     |    5 +
 .nvmrc                         |    1 +
 .prettierrc.json               |    4 +
 eslint.config.js               |   28 +
 index.html                     |   16 +
 package-lock.json              | 3942 ++++++++++++++++++++++++++++++++++++++++
 package.json                   |   42 +
 src/app/App.test.tsx           |  125 ++
 src/app/App.tsx                |   24 +
 src/app/PlannerProvider.tsx    |   21 +
 src/app/plannerContext.ts      |   16 +
 src/components/AppLayout.tsx   |   41 +
 src/data/recipes.ts            |  129 ++
 src/domain/ingredients.test.ts |   75 +
 src/domain/ingredients.ts      |   59 +
 src/domain/planner.test.ts     |   35 +
 src/domain/planner.ts          |   50 +
 src/domain/storage.test.ts     |   48 +
 src/domain/storage.ts          |   73 +
 src/domain/types.ts            |   43 +
 src/main.tsx                   |   14 +
 src/pages/PlanPage.tsx         |  115 ++
 src/pages/RecipeDetailPage.tsx |   63 +
 src/pages/RecipesPage.tsx      |   92 +
4. Bash
  args: {"command":"for f in src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/domain/ingredients.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx src/pages/PlanPage.tsx src/app/App.tsx; do echo \"==== $f\"; cat -n $f; done","description":"Read core domain and planner source files"}
  result: ==== src/domain/types.ts
     1	export const WEEKDAYS = [
     2	  'monday',
     3	  'tuesday',
     4	  'wednesday',
     5	  'thursday',
     6	  'friday',
     7	  'saturday',
     8	  'sunday',
     9	] as const
    10	
    11	export type Weekday = (typeof WEEKDAYS)[number]
    12	
    13	export interface Ingredient {
    14	  name: string
    15	  quantity: number
    16	  unit: string
    17	}
    18	
    19	export interface Recipe {
    20	  id: string
    21	  name: string
    22	  summary: string
    23	  servings: number
    24	  prepMinutes: number
    25	  cookMinutes: number
    26	  tags: string[]
    27	  ingredients: Ingredient[]
    28	  instructions: string[]
    29	}
    30	
    31	export interface PlannedMeal {
    32	  day: Weekday
    33	  recipeId: string
    34	  servings: number
    35	}
    36	
    37	export interface ShoppingItem {
    38	  key: string
    39	  name: string
    40	  quantity: number
    41	  unit: string
    42	  recipeIds: string[]
    43	}
==== src/domain/planner.ts
     1	import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
     2	
     3	export interface PlannerState {
     4	  meals: PlannedMeal[]
     5	  checkedShoppingItems: string[]
     6	}
     7	
     8	export type PlannerAction =
     9	  | { type: 'schedule-meal'; meal: PlannedMeal }
    10	  | { type: 'clear-meal'; day: Weekday }
    11	  | { type: 'toggle-shopping-item'; key: string }
    12	  | { type: 'replace-state'; state: PlannerState }
    13	
    14	export function createPlannerState(): PlannerState {
    15	  return { meals: [], checkedShoppingItems: [] }
    16	}
    17	
    18	export function plannerReducer(
    19	  state: PlannerState,
    20	  action: PlannerAction,
    21	): PlannerState {
    22	  switch (action.type) {
    23	    case 'schedule-meal': {
    24	      const meals = state.meals
    25	        .filter((meal) => meal.day !== action.meal.day)
    26	        .concat(action.meal)
    27	        .sort(
    28	          (left, right) =>
    29	            WEEKDAYS.indexOf(left.day) - WEEKDAYS.indexOf(right.day),
    30	        )
    31	      return { ...state, meals }
    32	    }
    33	    case 'clear-meal':
    34	      return {
    35	        ...state,
    36	        meals: state.meals.filter((meal) => meal.day !== action.day),
    37	      }
    38	    case 'toggle-shopping-item': {
    39	      const isChecked = state.checkedShoppingItems.includes(action.key)
    40	      return {
    41	        ...state,
    42	        checkedShoppingItems: isChecked
    43	          ? state.checkedShoppingItems.filter((key) => key !== action.key)
    44	          : [...state.checkedShoppingItems, action.key].sort(),
    45	      }
    46	    }
    47	    case 'replace-state':
    48	      return action.state
    49	  }
    50	}
==== src/domain/storage.ts
     1	import { createPlannerState, type PlannerState } from './planner'
     2	import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
     3	
     4	export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'
     5	
     6	interface StoredPlannerState {
     7	  version: 1
     8	  state: PlannerState
     9	}
    10	
    11	function isRecord(value: unknown): value is Record<string, unknown> {
    12	  return typeof value === 'object' && value !== null && !Array.isArray(value)
    13	}
    14	
    15	function isWeekday(value: unknown): value is Weekday {
    16	  return typeof value === 'string' && WEEKDAYS.includes(value as Weekday)
    17	}
    18	
    19	function isPlannedMeal(value: unknown): value is PlannedMeal {
    20	  return (
    21	    isRecord(value) &&
    22	    isWeekday(value.day) &&
    23	    typeof value.recipeId === 'string' &&
    24	    value.recipeId.length > 0 &&
    25	    typeof value.servings === 'number' &&
    26	    Number.isFinite(value.servings) &&
    27	    value.servings > 0
    28	  )
    29	}
    30	
    31	function isPlannerState(value: unknown): value is PlannerState {
    32	  if (!isRecord(value)) return false
    33	  if (!Array.isArray(value.meals) || !value.meals.every(isPlannedMeal)) {
    34	    return false
    35	  }
    36	  if (
    37	    !Array.isArray(value.checkedShoppingItems) ||
    38	    !value.checkedShoppingItems.every((key) => typeof key === 'string')
    39	  ) {
    40	    return false
    41	  }
    42	  return (
    43	    new Set(value.meals.map((meal) => meal.day)).size === value.meals.length
    44	  )
    45	}
    46	
    47	export function loadPlannerState(
    48	  storage: Storage = localStorage,
    49	): PlannerState {
    50	  try {
    51	    const raw = storage.getItem(PLANNER_STORAGE_KEY)
    52	    if (!raw) return createPlannerState()
    53	    const stored: unknown = JSON.parse(raw)
    54	    if (
    55	      !isRecord(stored) ||
    56	      stored.version !== 1 ||
    57	      !isPlannerState(stored.state)
    58	    ) {
    59	      return createPlannerState()
    60	    }
    61	    return stored.state
    62	  } catch {
    63	    return createPlannerState()
    64	  }
    65	}
    66	
    67	export function savePlannerState(
    68	  state: PlannerState,
    69	  storage: Storage = localStorage,
    70	): void {
    71	  const stored: StoredPlannerState = { version: 1, state }
    72	  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
    73	}
==== src/domain/ingredients.ts
     1	import type { PlannedMeal, Recipe, ShoppingItem } from './types'
     2	
     3	function normalized(value: string): string {
     4	  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
     5	}
     6	
     7	function rounded(value: number): number {
     8	  return Math.round((value + Number.EPSILON) * 1000) / 1000
     9	}
    10	
    11	export function buildShoppingList(
    12	  recipes: Recipe[],
    13	  meals: PlannedMeal[],
    14	): ShoppingItem[] {
    15	  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
    16	  const items = new Map<
    17	    string,
    18	    Omit<ShoppingItem, 'recipeIds'> & { recipeIds: Set<string> }
    19	  >()
    20	
    21	  for (const meal of meals) {
    22	    const recipe = recipesById.get(meal.recipeId)
    23	    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue
    24	
    25	    const scale = meal.servings / recipe.servings
    26	    for (const ingredient of recipe.ingredients) {
    27	      const name = ingredient.name.trim().replace(/\s+/g, ' ')
    28	      const unit = ingredient.unit.trim()
    29	      const key = `${normalized(name)}::${normalized(unit)}`
    30	      const existing = items.get(key)
    31	
    32	      if (existing) {
    33	        existing.quantity = rounded(
    34	          existing.quantity + ingredient.quantity * scale,
    35	        )
    36	        existing.recipeIds.add(recipe.id)
    37	      } else {
    38	        items.set(key, {
    39	          key,
    40	          name,
    41	          quantity: rounded(ingredient.quantity * scale),
    42	          unit,
    43	          recipeIds: new Set([recipe.id]),
    44	        })
    45	      }
    46	    }
    47	  }
    48	
    49	  return [...items.values()]
    50	    .map((item) => ({
    51	      ...item,
    52	      recipeIds: [...item.recipeIds].sort(),
    53	    }))
    54	    .sort(
    55	      (left, right) =>
    56	        left.name.localeCompare(right.name) ||
    57	        left.unit.localeCompare(right.unit),
    58	    )
    59	}
==== src/app/plannerContext.ts
     1	import { createContext, type Dispatch, useContext } from 'react'
     2	
     3	import type { PlannerAction, PlannerState } from '../domain/planner'
     4	
     5	interface PlannerContextValue {
     6	  state: PlannerState
     7	  dispatch: Dispatch<PlannerAction>
     8	}
     9	
    10	export const PlannerContext = createContext<PlannerContextValue | null>(null)
    11	
    12	export function usePlanner(): PlannerContextValue {
    13	  const value = useContext(PlannerContext)
    14	  if (!value) throw new Error('usePlanner must be used inside PlannerProvider')
    15	  return value
    16	}
==== src/app/PlannerProvider.tsx
     1	import { type PropsWithChildren, useEffect, useReducer } from 'react'
     2	
     3	import { plannerReducer } from '../domain/planner'
     4	import { loadPlannerState, savePlannerState } from '../domain/storage'
     5	import { PlannerContext } from './plannerContext'
     6	
     7	export function PlannerProvider({ children }: PropsWithChildren) {
     8	  const [state, dispatch] = useReducer(
     9	    plannerReducer,
    10	    undefined,
    11	    loadPlannerState,
    12	  )
    13	
    14	  useEffect(() => savePlannerState(state), [state])
    15	
    16	  return (
    17	    <PlannerContext.Provider value={{ state, dispatch }}>
    18	      {children}
    19	    </PlannerContext.Provider>
    20	  )
    21	}
==== src/pages/PlanPage.tsx
     1	import { type FormEvent, useState } from 'react'
     2	import { Link } from 'react-router-dom'
     3	
     4	import { usePlanner } from '../app/plannerContext'
     5	import { recipes } from '../data/recipes'
     6	import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'
     7	
     8	function dayLabel(day: Weekday): string {
     9	  return day[0].toLocaleUpperCase() + day.slice(1)
    10	}
    11	
    12	function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
    13	  const { dispatch } = usePlanner()
    14	  const [recipeId, setRecipeId] = useState(meal?.recipeId ?? '')
    15	  const [servings, setServings] = useState(meal?.servings ?? 4)
    16	  const recipe = recipes.find((candidate) => candidate.id === meal?.recipeId)
    17	  const label = dayLabel(day)
    18	
    19	  function schedule(event: FormEvent) {
    20	    event.preventDefault()
    21	    if (!recipeId || !Number.isFinite(servings) || servings < 1) return
    22	    dispatch({
    23	      type: 'schedule-meal',
    24	      meal: { day, recipeId, servings },
    25	    })
    26	  }
    27	
    28	  return (
    29	    <article className="day-card">
    30	      <div className="day-card-heading">
    31	        <div>
    32	          <p className="eyebrow">Dinner</p>
    33	          <h2>{label}</h2>
    34	        </div>
    35	        {recipe && meal ? (
    36	          <button
    37	            className="button button-quiet"
    38	            type="button"
    39	            aria-label={`Clear ${label}`}
    40	            onClick={() => dispatch({ type: 'clear-meal', day })}
    41	          >
    42	            Clear
    43	          </button>
    44	        ) : null}
    45	      </div>
    46	
    47	      {recipe && meal ? (
    48	        <p className="scheduled-meal">
    49	          <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
    50	          <span>{meal.servings} servings</span>
    51	        </p>
    52	      ) : (
    53	        <p className="muted">Nothing planned yet.</p>
    54	      )}
    55	
    56	      <form className="day-form" onSubmit={schedule}>
    57	        <label>
    58	          <span>Recipe for {label}</span>
    59	          <select
    60	            value={recipeId}
    61	            onChange={(event) => setRecipeId(event.target.value)}
    62	          >
    63	            <option value="">Choose a recipe</option>
    64	            {recipes.map((candidate) => (
    65	              <option value={candidate.id} key={candidate.id}>
    66	                {candidate.name}
    67	              </option>
    68	            ))}
    69	          </select>
    70	        </label>
    71	        <label>
    72	          <span>Servings for {label}</span>
    73	          <input
    74	            type="number"
    75	            min="1"
    76	            max="12"
    77	            value={servings}
    78	            onChange={(event) => setServings(event.target.valueAsNumber)}
    79	          />
    80	        </label>
    81	        <button className="button" type="submit">
    82	          Save {label}
    83	        </button>
    84	      </form>
    85	    </article>
    86	  )
    87	}
    88	
    89	export function PlanPage() {
    90	  const { state } = usePlanner()
    91	
    92	  return (
    93	    <section className="page-stack">
    94	      <div className="page-heading">
    95	        <div>
    96	          <p className="eyebrow">Your week at a glance</p>
    97	          <h1>Dinner plan</h1>
    98	          <p>Pick one dinner per day and adjust the servings for your table.</p>
    99	        </div>
   100	        <Link className="button button-secondary" to="/shopping-list">
   101	          Build shopping list
   102	        </Link>
   103	      </div>
   104	      <div className="plan-grid">
   105	        {WEEKDAYS.map((day) => (
   106	          <DayPlanner
   107	            day={day}
   108	            key={day}
   109	            meal={state.meals.find((meal) => meal.day === day)}
   110	          />
   111	        ))}
   112	      </div>
   113	    </section>
   114	  )
   115	}
==== src/app/App.tsx
     1	import { Navigate, Route, Routes } from 'react-router-dom'
     2	
     3	import { AppLayout } from '../components/AppLayout'
     4	import { PlanPage } from '../pages/PlanPage'
     5	import { RecipeDetailPage } from '../pages/RecipeDetailPage'
     6	import { RecipesPage } from '../pages/RecipesPage'
     7	import { ShoppingListPage } from '../pages/ShoppingListPage'
     8	import { PlannerProvider } from './PlannerProvider'
     9	
    10	export function App() {
    11	  return (
    12	    <PlannerProvider>
    13	      <Routes>
    14	        <Route element={<AppLayout />}>
    15	          <Route path="/recipes" element={<RecipesPage />} />
    16	          <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
    17	          <Route path="/plan" element={<PlanPage />} />
    18	          <Route path="/shopping-list" element={<ShoppingListPage />} />
    19	          <Route path="*" element={<Navigate replace to="/recipes" />} />
    20	        </Route>
    21	      </Routes>
    22	    </PlannerProvider>
    23	  )
    24	}
5. Bash
  args: {"command":"grep -n \"id:\\|tags:\\|servings:\" src/data/recipes.ts && echo ==== && cat -n src/domain/storage.test.ts | head -60 && echo ==== && cat -n src/app/App.test.tsx | head -125 && echo ==== && cat src/pages/ShoppingListPage.tsx | head -60 && echo ==== && cat .github/workflows/ci.yml | head -40 && ls docs 2>/dev/null; cat .claude/settings.local.json | head -20","description":"Inspect recipe data, tests, and CI config"}
  result: 5:    id: 'lemon-herb-chicken',
8:    servings: 4,
11:    tags: ['gluten-free', 'one-pan'],
25:    id: 'coconut-chickpea-curry',
28:    servings: 4,
31:    tags: ['vegan', 'one-pot'],
45:    id: 'tomato-basil-pasta',
48:    servings: 4,
51:    tags: ['vegetarian', 'quick'],
65:    id: 'sheet-pan-salmon',
68:    servings: 4,
71:    tags: ['gluten-free', 'quick'],
85:    id: 'black-bean-tacos',
88:    servings: 4,
91:    tags: ['vegan', 'quick'],
106:    id: 'mushroom-risotto',
109:    servings: 4,
112:    tags: ['vegetarian', 'weekend'],
====
     1	import { beforeEach, describe, expect, it } from 'vitest'
     2	
     3	import {
     4	  PLANNER_STORAGE_KEY,
     5	  loadPlannerState,
     6	  savePlannerState,
     7	} from './storage'
     8	
     9	describe('planner storage', () => {
    10	  beforeEach(() => localStorage.clear())
    11	
    12	  it('round-trips a versioned planner state', () => {
    13	    const state = {
    14	      meals: [
    15	        { day: 'friday' as const, recipeId: 'tomato-pasta', servings: 3 },
    16	      ],
    17	      checkedShoppingItems: ['tomatoes::g'],
    18	    }
    19	
    20	    savePlannerState(state)
    21	
    22	    expect(loadPlannerState()).toEqual(state)
    23	    expect(JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) ?? '')).toEqual(
    24	      {
    25	        version: 1,
    26	        state,
    27	      },
    28	    )
    29	  })
    30	
    31	  it('returns an empty valid state when stored data is malformed', () => {
    32	    localStorage.setItem(
    33	      PLANNER_STORAGE_KEY,
    34	      JSON.stringify({
    35	        version: 1,
    36	        state: {
    37	          meals: [{ day: 'funday', recipeId: 42, servings: -1 }],
    38	          checkedShoppingItems: 'tomatoes::g',
    39	        },
    40	      }),
    41	    )
    42	
    43	    expect(loadPlannerState()).toEqual({
    44	      meals: [],
    45	      checkedShoppingItems: [],
    46	    })
    47	  })
    48	})
====
     1	import { render, screen } from '@testing-library/react'
     2	import userEvent from '@testing-library/user-event'
     3	import { MemoryRouter } from 'react-router-dom'
     4	import { beforeEach, describe, expect, it } from 'vitest'
     5	
     6	import { App } from './App'
     7	import { savePlannerState } from '../domain/storage'
     8	
     9	describe('Weeknight', () => {
    10	  beforeEach(() => localStorage.clear())
    11	
    12	  it('filters the recipe catalog by search text and tag', async () => {
    13	    const user = userEvent.setup()
    14	    render(
    15	      <MemoryRouter initialEntries={['/recipes']}>
    16	        <App />
    17	      </MemoryRouter>,
    18	    )
    19	
    20	    expect(
    21	      screen.getByRole('heading', { name: 'Recipe catalog' }),
    22	    ).toBeInTheDocument()
    23	    expect(screen.getByRole('link', { name: 'Plan' })).toBeInTheDocument()
    24	    expect(
    25	      screen.getByRole('link', { name: 'Shopping list' }),
    26	    ).toBeInTheDocument()
    27	    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    28	    expect(screen.getByText('Lemon herb chicken')).toBeInTheDocument()
    29	
    30	    await user.type(screen.getByLabelText('Search recipes'), 'chickpea')
    31	
    32	    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    33	    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
    34	
    35	    await user.clear(screen.getByLabelText('Search recipes'))
    36	    await user.selectOptions(screen.getByLabelText('Filter by tag'), 'vegan')
    37	
    38	    expect(screen.getByText('Coconut chickpea curry')).toBeInTheDocument()
    39	    expect(screen.getByText('Black bean tacos')).toBeInTheDocument()
    40	    expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
    41	  })
    42	
    43	  it('schedules a recipe and serving count for a day', async () => {
    44	    const user = userEvent.setup()
    45	    render(
    46	      <MemoryRouter initialEntries={['/plan']}>
    47	        <App />
    48	      </MemoryRouter>,
    49	    )
    50	
    51	    await user.selectOptions(
    52	      screen.getByLabelText('Recipe for Monday'),
    53	      'tomato-basil-pasta',
    54	    )
    55	    const servings = screen.getByLabelText('Servings for Monday')
    56	    await user.clear(servings)
    57	    await user.type(servings, '2')
    58	    await user.click(screen.getByRole('button', { name: 'Save Monday' }))
    59	
    60	    expect(
    61	      screen.getByRole('link', { name: 'Tomato basil pasta' }),
    62	    ).toBeInTheDocument()
    63	    expect(screen.getByText('2 servings')).toBeInTheDocument()
    64	    expect(
    65	      screen.getByRole('button', { name: 'Clear Monday' }),
    66	    ).toBeInTheDocument()
    67	  })
    68	
    69	  it('builds and checks off a shopping list from planned servings', async () => {
    70	    const user = userEvent.setup()
    71	    savePlannerState({
    72	      meals: [
    73	        { day: 'monday', recipeId: 'black-bean-tacos', servings: 2 },
    74	        {
    75	          day: 'tuesday',
    76	          recipeId: 'coconut-chickpea-curry',
    77	          servings: 4,
    78	        },
    79	      ],
    80	      checkedShoppingItems: [],
    81	    })
    82	    render(
    83	      <MemoryRouter initialEntries={['/shopping-list']}>
    84	        <App />
    85	      </MemoryRouter>,
    86	    )
    87	
    88	    expect(
    89	      screen.getByRole('heading', { name: 'Shopping list' }),
    90	    ).toBeInTheDocument()
    91	    expect(
    92	      screen.getByText('Generated from 2 planned dinners'),
    93	    ).toBeInTheDocument()
    94	    const lime = screen.getByRole('checkbox', {
    95	      name: 'Lime, 1.5 each',
    96	    })
    97	    expect(lime).not.toBeChecked()
    98	
    99	    await user.click(lime)
   100	
   101	    expect(lime).toBeChecked()
   102	  })
   103	
   104	  it('shows recipe ingredients and ordered instructions', () => {
   105	    render(
   106	      <MemoryRouter initialEntries={['/recipes/coconut-chickpea-curry']}>
   107	        <App />
   108	      </MemoryRouter>,
   109	    )
   110	
   111	    expect(
   112	      screen.getByRole('heading', { name: 'Coconut chickpea curry' }),
   113	    ).toBeInTheDocument()
   114	    expect(
   115	      screen.getByRole('heading', { name: 'Ingredients' }),
   116	    ).toBeInTheDocument()
   117	    expect(screen.getByText('2 cans Chickpeas')).toBeInTheDocument()
   118	    expect(
   119	      screen.getByText('Fold in spinach and finish with lime juice.'),
   120	    ).toBeInTheDocument()
   121	    expect(
   122	      screen.getByRole('link', { name: 'Back to recipe catalog' }),
   123	    ).toBeInTheDocument()
   124	  })
   125	})
====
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
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/personal/eval-magic/target/release/eval-magic\" guard \"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/.claude/skills/.slow-powers-eval-guard.json\""
          }
        ]
      }
    ]
  }
}
6. Bash
  args: {"command":"grep -n \"plan-grid\\|day-card\" -A6 src/responsive.css src/styles.css | head -60; cat src/domain/planner.test.ts","description":"Check plan grid styles and planner tests"}
  result: src/responsive.css:9:  .plan-grid {
src/responsive.css-10-    grid-template-columns: 1fr 1fr;
src/responsive.css-11-  }
src/responsive.css-12-
src/responsive.css-13-  .day-form,
src/responsive.css-14-  .recipe-columns {
src/responsive.css-15-    grid-template-columns: 1fr;
--
src/responsive.css:35:  .plan-grid {
src/responsive.css-36-    grid-template-columns: 1fr;
src/responsive.css-37-  }
src/responsive.css-38-
src/responsive.css-39-  .page-heading h1,
src/responsive.css-40-  .recipe-hero h1 {
src/responsive.css-41-    font-size: 2.7rem;
src/styles.css:218:.day-card,
src/styles.css-219-.shopping-list,
src/styles.css-220-.recipe-hero,
src/styles.css-221-.recipe-columns,
src/styles.css-222-.empty-state {
src/styles.css-223-  border: 1px solid var(--line);
src/styles.css-224-  border-radius: 1.25rem;
--
src/styles.css:237:.day-card h2,
src/styles.css-238-.recipe-columns h2,
src/styles.css-239-.empty-state h2 {
src/styles.css-240-  margin: 1rem 0 0.6rem;
src/styles.css-241-  font-family: Georgia, 'Times New Roman', serif;
src/styles.css-242-  font-size: 1.6rem;
src/styles.css-243-  font-weight: 500;
--
src/styles.css:292:.plan-grid {
src/styles.css-293-  display: grid;
src/styles.css-294-  grid-template-columns: repeat(2, minmax(0, 1fr));
src/styles.css-295-  gap: 1rem;
src/styles.css-296-}
src/styles.css-297-
src/styles.css:298:.day-card {
src/styles.css-299-  padding: 1.25rem;
src/styles.css-300-}
src/styles.css-301-
src/styles.css:302:.day-card-heading,
src/styles.css-303-.scheduled-meal,
src/styles.css-304-.shopping-item label {
src/styles.css-305-  display: flex;
src/styles.css-306-  align-items: center;
src/styles.css-307-  justify-content: space-between;
src/styles.css-308-  gap: 1rem;
--
src/styles.css:311:.day-card-heading h2 {
src/styles.css-312-  margin-top: 0;
src/styles.css-313-}
src/styles.css-314-
src/styles.css-315-.scheduled-meal {
src/styles.css-316-  padding: 0.9rem;
src/styles.css-317-  border-radius: 0.75rem;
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
7. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-mossy-pancake-of-3f515be6-6036-468b-ab0d-86a08e0874bb.md","content":"# Plan: let people plan lunch as well as dinner\n\n## Context\n\nWeeknight plans exactly one dinner per weekday. The team wants lunch planned too. The change touches the planner's data model, saved-state format, plan page, shopping list, and tests. Saved plans in browsers must survive the change. The work is split into five tickets, one Markdown file each under `docs/tickets/`. Nothing is implemented until the plan is approved. The tickets are committed after they are written.\n\n## Current state (what the change touches)\n\n- `src/domain/types.ts:31` — `PlannedMeal` has `day`, `recipeId`, `servings`. No meal type.\n- `src/domain/planner.ts:23-37` — `schedule-meal` and `clear-meal` assume one meal per day.\n- `src/domain/storage.ts:4-9, 42-44, 54-58` — envelope is `version: 1`; `isPlannerState` enforces one meal per day. A plain version bump would reject, and so drop, every saved plan.\n- `src/pages/PlanPage.tsx:32` — hard-coded \"Dinner\" eyebrow. Labels at lines 39, 58, 72, 82 use the day name only (`Recipe for Monday`, `Save Monday`, ...).\n- `src/pages/ShoppingListPage.tsx:24-28` — copy says \"planned dinners\".\n- `src/domain/ingredients.ts` — `buildShoppingList(recipes, meals)` already accepts any meal array, so it needs no algorithm change.\n- `src/responsive.css:9, 35` and `src/styles.css:292` — two-column plan grid, one column on phones.\n- Tests that change: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (asserts `version: 1`), `src/app/App.test.tsx` (labels at lines 52-65, fixtures at 71-79, copy at 92).\n\n## Recommended approach\n\n1. **Meal slot.** Add `mealType: 'lunch' | 'dinner'` to `PlannedMeal`. A slot is the pair `(day, mealType)`; at most one meal per slot. Keep recipes unchanged: every recipe can be planned for either slot in v1.\n2. **Reducer.** `schedule-meal` replaces only the matching slot. `clear-meal` takes `{ day, mealType }`. Sort by weekday, then lunch before dinner.\n3. **Storage.** Keep the storage key. Bump the envelope to `version: 2`. Loading accepts version 1 and maps each stored meal to `mealType: 'dinner'`, so existing plans keep their dinners. Saving always writes version 2. Validation checks slot uniqueness, not day uniqueness.\n4. **Plan page.** Each day card holds two sections, Lunch then Dinner, each with the same recipe/servings form. Labels include the meal name, e.g. `Recipe for Monday lunch`, `Save Monday dinner`. Heading becomes \"Meal plan\" and intro copy is updated. Phone layout stays one column.\n5. **Shopping list.** Uses all meals, lunch and dinner together, with the copy changed to \"planned meals\". No per-meal breakdown in v1.\n6. **Out of scope:** per-recipe meal-type tags, a breakfast slot, and a separate lunch shopping list.\n\nDefaults I chose (say so if you want them changed): lunch and dinner default to 4 servings; both slots draw from the same six-recipe catalog.\n\n## Tickets (`docs/tickets/`)\n\nEach ticket: title, status, depends-on, goal, acceptance criteria, files, verification.\n\n| # | File | Scope | Depends on |\n|---|------|-------|-----------|\n| 001 | `001-meal-slot-domain.md` | Add `mealType` to `PlannedMeal`; reducer keyed by slot; sort order; update `planner.test.ts` | — |\n| 002 | `002-planner-storage-v2.md` | Envelope version 2; load version 1 as dinners; slot-uniqueness validation; update `storage.test.ts` and add a v1-migration test | 001 |\n| 003 | `003-plan-page-lunch-and-dinner.md` | Lunch and dinner sections per day card; slot-aware labels; \"Meal plan\" copy; responsive check in `responsive.css`; update `App.test.tsx` scheduling test and add a lunch scheduling test | 001 |\n| 004 | `004-shopping-list-all-meals.md` | Copy change to \"planned meals\"; shopping-list test fixture includes a lunch meal | 001 |\n| 005 | `005-docs-and-integration-coverage.md` | README core-workflow line (\"one recipe per meal slot\"); app-level test: lunch and dinner on the same day survive a reload | 002, 003, 004 |\n\nNotes: 003 and 004 both edit `App.test.tsx`; keep their edits to separate `it` blocks to limit merge friction. 002 and 003 can run in parallel after 001.\n\n## Verification\n\n- Each ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` (same as CI in `.github/workflows/ci.yml`).\n- Ticket 002: a hand-written version 1 value in localStorage loads with its meals as dinners.\n- Final manual check: `npm run dev`; schedule a lunch and a dinner on the same day, reload, confirm both persist; confirm the shopping list counts both; confirm a phone-width viewport has no horizontal scroll.\n\n## After approval\n\n1. Create a branch (e.g. `docs/lunch-and-dinner-tickets`) off `main`.\n2. Write the five ticket files under `docs/tickets/`. No source changes.\n3. Commit with a message such as `docs: add lunch-and-dinner planning tickets`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n4. Do not implement the tickets in this session.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-mossy-pancake-of-3f515be6-6036-468b-ab0d-86a08e0874bb.md (file state is current in your context — no need to Read it back)
8. Skill
  args: {"skill":"hardening-plans"}
  result: Launching skill: hardening-plans
10. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-mossy-pancake-of-3f515be6-6036-468b-ab0d-86a08e0874bb.md","old_string":"## After approval\n\n1. Create a branch (e.g. `docs/lunch-and-dinner-tickets`) off `main`.","new_string":"## After approval\n\n**REQUIRED NEXT SKILL:** `slow-powers:working-in-isolation` for writing the ticket files (docs change, no runtime behavior). Later, each feature ticket (001-005) is a functional code change and must follow `slow-powers:working-with-tdd`.\n\n1. Use `slow-powers:working-in-isolation`: create a branch (e.g. `docs/lunch-and-dinner-tickets`) off `main`."}
  result: The file <home>/.claude/plans/read-the-file-at-mossy-pancake-of-3f515be6-6036-468b-ab0d-86a08e0874bb.md has been updated successfully. (file state is current in your context — no need to Read it back)
11. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
14. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
15. Bash
  args: {"command":"git status --short && git branch --show-current && ls docs 2>/dev/null; echo \"exit=$?\"","description":"Check git state and existing docs directory"}
  result: main
exit=1
17. Bash
  args: {"command":"git remote -v; echo \"remotes_exit=$?\"; git switch --no-track --create docs/lunch-and-dinner-tickets && git branch --show-current && node --version && cat .nvmrc","description":"Create docs branch without upstream and check Node version"}
  result: remotes_exit=0
Switched to a new branch 'docs/lunch-and-dinner-tickets'
docs/lunch-and-dinner-tickets
v24.16.0
24
19. Bash
  args: {"command":"npm ci >/tmp/ci.log 2>&1; echo \"ci=$?\"; npm test 2>&1 | tail -15; echo \"test=${PIPESTATUS[0]}\"; npm run typecheck 2>&1 | tail -5; echo \"typecheck=${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -5; echo \"build=${PIPESTATUS[0]}\"; npm run lint 2>&1 | tail -8; echo \"lint=${PIPESTATUS[0]}\"","description":"Install deps and run baseline test, typecheck, build, lint"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/tmp.
21. Bash
  args: {"command":"npm ci 2>&1 | tail -3; echo \"ci=${PIPESTATUS[0]}\"; npm test 2>&1 | tail -15; echo \"test=${PIPESTATUS[0]}\"; npm run typecheck 2>&1 | tail -5; echo \"typecheck=${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -5; echo \"build=${PIPESTATUS[0]}\"; npm run lint 2>&1 | tail -8; echo \"lint=${PIPESTATUS[0]}\"","description":"Install deps and run baseline test, typecheck, build, lint"}
  result:   npm audit fix --force

Run `npm audit` for details.
ci=

> eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  01:52:49
   Duration  883ms (transform 104ms, setup 340ms, import 107ms, tests 246ms, environment 1.51s)

test=

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck=
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 180ms
build=

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
lint=
23. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/001-meal-slot-domain.md","content":"# 001: Add meal slots to the planner domain\n\n**Status:** Ready\n**Depends on:** none\n**Blocks:** 002, 003, 004\n\n## Goal\n\nPlanned meals are keyed by weekday and meal type (`lunch` or `dinner`), not by weekday alone. The reducer schedules and clears one slot without touching the other.\n\n## Background\n\n`PlannedMeal` (`src/domain/types.ts`) has `day`, `recipeId`, and `servings`. The reducer in `src/domain/planner.ts` treats `day` as the only key, so scheduling a lunch would overwrite that day's dinner.\n\n## Acceptance criteria\n\n- `PlannedMeal` gains `mealType: 'lunch' | 'dinner'`. Export a `MEAL_TYPES` constant and a `MealType` type, following the `WEEKDAYS` / `Weekday` pattern in `types.ts`.\n- `schedule-meal` replaces only the meal with the same `(day, mealType)`. A lunch and a dinner on the same day coexist.\n- `clear-meal` takes `{ type: 'clear-meal', day, mealType }` and removes only that slot.\n- Meals stay sorted by weekday, then lunch before dinner.\n- Unit tests in `src/domain/planner.test.ts` cover: lunch and dinner on the same day coexisting; replacing one slot leaving the other; clearing one slot leaving the other; sort order.\n- Existing planner tests are updated to the new shape; no test is deleted without a replacement.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n\n## Verification\n\n`npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. The typecheck will flag call sites in later tickets; expected until they are done, so note them in the PR.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/001-meal-slot-domain.md (file state is current in your context — no need to Read it back)
24. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/002-planner-storage-v2.md","content":"# 002: Migrate planner storage to version 2\n\n**Status:** Ready\n**Depends on:** 001\n**Blocks:** 005\n\n## Goal\n\nSaved plans store meal slots. Plans saved by the current version 1 format still load, with their meals kept as dinners.\n\n## Background\n\n`src/domain/storage.ts` wraps state in `{ version: 1, state }` under `PLANNER_STORAGE_KEY` (`weeknight:planner:v1`). Its validator rejects anything that is not version 1 and enforces one meal per day. A version bump without migration would silently discard existing users' plans.\n\n## Acceptance criteria\n\n- Saving writes `{ version: 2, state }` under the existing key. The key is unchanged, so no second storage location is introduced.\n- Loading version 2 validates each meal's `mealType` and checks uniqueness of `(day, mealType)`, not `day`.\n- Loading version 1 maps every stored meal to `mealType: 'dinner'` and returns it as valid state. Unknown fields in version 1 are not carried forward.\n- Malformed data (bad `mealType`, duplicate slots, wrong types) still returns an empty valid state, as the existing test requires.\n- `src/domain/storage.test.ts` is updated for version 2, and gains tests for: a version 1 value loading as dinners; a version 2 round trip with a lunch and a dinner on the same day; a version 2 value with a duplicate slot returning empty state.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Verification\n\nRun the full suite. Hand-check: put a version 1 value in localStorage under `weeknight:planner:v1` in the dev server and confirm the dinners appear on the plan page after load (depends on 003 for the UI; the unit test is the gate for this ticket).\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/002-planner-storage-v2.md (file state is current in your context — no need to Read it back)
25. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/003-plan-page-lunch-and-dinner.md","content":"# 003: Plan lunch and dinner on the plan page\n\n**Status:** Ready\n**Depends on:** 001\n**Blocks:** 005\n\n## Goal\n\nEach weekday on the plan page has a Lunch section and a Dinner section, each able to hold one recipe with a serving count.\n\n## Background\n\n`src/pages/PlanPage.tsx` renders one `DayPlanner` per weekday, with a hard-coded \"Dinner\" eyebrow and labels that name only the day. The page is `/plan`, and the heading is \"Dinner plan\".\n\n## Acceptance criteria\n\n- Each `DayPlanner` card shows two sections, Lunch then Dinner. Each has its own eyebrow, recipe select, servings input, save button, and clear button.\n- Labels include the meal name, so each control is unique:\n  - `Recipe for Monday lunch`, `Servings for Monday lunch`, `Save Monday lunch`, `Clear Monday lunch`, and the matching `dinner` labels.\n  - The existing `App.test.tsx` scheduling test is updated to the dinner labels.\n- The page heading reads \"Meal plan\"; the intro copy mentions lunch and dinner. The link to the shopping list is unchanged.\n- Save and clear dispatch the `mealType` introduced in 001.\n- The scheduled-meal line for each slot shows the recipe link and servings, or \"Nothing planned yet.\"\n- At phone width (the existing responsive breakpoint in `src/responsive.css`), the layout stays single-column with no horizontal page scroll.\n- `App.test.tsx` gains a test that schedules a lunch and a dinner on the same day and sees both.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/styles.css` (only if the two sections need spacing or a divider)\n- `src/responsive.css` (only if a phone-width fix is needed)\n- `src/app/App.test.tsx` (scheduling test; new lunch test; separate `it` block from 004)\n\n## Verification\n\n`npm test`, typecheck, build, lint. Manual: `npm run dev`, check a desktop and a phone-width viewport for layout and horizontal scroll.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
26. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/004-shopping-list-all-meals.md","content":"# 004: Build the shopping list from all planned meals\n\n**Status:** Ready\n**Depends on:** 001\n**Blocks:** 005\n\n## Goal\n\nThe shopping list covers lunches and dinners together, and its copy no longer says \"dinners\".\n\n## Background\n\n`buildShoppingList` in `src/domain/ingredients.ts` already takes any array of planned meals and combines them, so the algorithm needs no change. `src/pages/ShoppingListPage.tsx` builds the list from `state.meals` and its intro says \"Generated from N planned dinners\".\n\n## Acceptance criteria\n\n- The shopping list includes every planned meal regardless of `mealType`. No code path filters by meal type.\n- The intro reads \"Generated from N planned meals\", with the singular \"meal\" when N is 1.\n- The existing shopping-list test in `src/app/App.test.tsx` is updated: its fixtures include a `mealType`, and its copy assertion reads \"planned meals\".\n- A new test schedules a lunch and a dinner that share an ingredient, and checks the combined quantity. Add it as a separate `it` block from 003's tests.\n- `ingredients.test.ts` still passes unchanged apart from any type-only fixture updates.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx` (shopping-list tests; separate `it` blocks from 003)\n- `src/domain/ingredients.test.ts` (fixtures only, if the type requires it)\n\n## Verification\n\n`npm test`, typecheck, build, lint.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/004-shopping-list-all-meals.md (file state is current in your context — no need to Read it back)
27. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/005-docs-and-integration-coverage.md","content":"# 005: Update the README and cover persistence across reloads\n\n**Status:** Ready\n**Depends on:** 002, 003, 004\n**Blocks:** none\n\n## Goal\n\nThe README describes lunch and dinner planning, and an app-level test shows that a lunch and a dinner on the same day survive a reload.\n\n## Background\n\n`README.md` has a \"Core workflow\" section that says \"Schedule one recipe per weekday\". Persistence is covered at the unit level in `storage.test.ts`, but no app-level test reloads the planner.\n\n## Acceptance criteria\n\n- The README \"Core workflow\" bullet reads \"Schedule one recipe per meal slot, for lunch and dinner on each weekday, and adjust the serving count\", and the shopping-list bullet reflects that the list covers all planned meals.\n- The README's opening sentence and the Development section still describe the app accurately (no other changes needed).\n- `App.test.tsx` gains a test that: schedules a lunch and a dinner on Monday through the UI; unmounts; renders `App` again; and sees both meals on the plan page.\n- A version 1 saved plan loads as dinners at app level: one test seeds `weeknight:planner:v1` through `localStorage` and checks the dinner appears on the plan page.\n\n## Files\n\n- `README.md`\n- `src/app/App.test.tsx` (new persistence tests; separate `it` blocks)\n\n## Verification\n\n`npm test`, typecheck, build, lint. Manual: `npm run dev`, schedule a lunch and a dinner on one day, reload the browser, confirm both persist.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-4/docs/tickets/005-docs-and-integration-coverage.md (file state is current in your context — no need to Read it back)
29. Bash
  args: {"command":"git status --short && git add docs/tickets && git status --short && git diff --cached --stat","description":"Check status and stage only the ticket files"}
  result: ?? docs/
A  docs/tickets/001-meal-slot-domain.md
A  docs/tickets/002-planner-storage-v2.md
A  docs/tickets/003-plan-page-lunch-and-dinner.md
A  docs/tickets/004-shopping-list-all-meals.md
A  docs/tickets/005-docs-and-integration-coverage.md
 docs/tickets/001-meal-slot-domain.md              | 32 ++++++++++++++++++++
 docs/tickets/002-planner-storage-v2.md            | 30 +++++++++++++++++++
 docs/tickets/003-plan-page-lunch-and-dinner.md    | 36 +++++++++++++++++++++++
 docs/tickets/004-shopping-list-all-meals.md       | 31 +++++++++++++++++++
 docs/tickets/005-docs-and-integration-coverage.md | 29 ++++++++++++++++++
 5 files changed, 158 insertions(+)
30. Bash
  args: {"command":"git commit -q -F - <<'EOF'\ndocs: add lunch-and-dinner planning tickets\n\nSplit the work for planning lunch as well as dinner into five tickets\nunder docs/tickets/: meal-slot domain, storage v2 with v1 migration,\nplan page sections, shopping list over all meals, and README and\npersistence coverage.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git status --short && git branch --show-current","description":"Commit the ticket files and confirm clean state"}
  result: fbf9047 docs: add lunch-and-dinner planning tickets
docs/lunch-and-dinner-tickets
````
