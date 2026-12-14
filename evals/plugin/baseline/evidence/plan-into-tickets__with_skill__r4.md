# Judge evidence bundle

- Evidence bytes: 96478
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
The five lunch-planning tickets are written and committed on a new branch, `feat/lunch-planning`, as commit `cf395da`. Nothing under `src/` changed, because the request was to split the work into tickets and not to implement it.

**What was committed** (all under `docs/tickets/`):

1. `001-add-meal-slot-to-planner.md`: add a lunch/dinner `slot` to planned meals and key the planner by `(day, slot)`.
2. `002-migrate-planner-storage-to-v2.md`: bump stored data to v2 and load existing v1 plans as dinners, under the same storage key.
3. `003-plan-page-lunch-and-dinner.md`: separate lunch and dinner cards on each day, with independent servings and clear buttons.
4. `004-shopping-list-counts-all-meals.md`: update the shopping-list copy and confirm lunch and dinner portions of the same recipe combine into one line.
5. `005-lunch-docs-and-copy.md`: update the README, page description, and app copy.

Tickets 001 and 002 are the foundation. 003 and 004 depend on them, and 005 comes last.

**Decisions I made:** you approved the plan, so I went with its defaults for the three open questions. All six recipes are available at both lunch and dinner. Lunch and dinner servings are independent. The shopping list merges both into one list.

**Checks:** I confirmed the branch was clean and on `main` before creating the feature branch, and that the ticket files pass Prettier. The tests, typecheck, build, and lint were not run, since no code changed.

**Not done:** the branch is local only and not pushed. The implementation itself is still to do, ticket by ticket, following the test-first approach each ticket specifies.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: lunch planning alongside dinner

## Context

Weeknight plans exactly one dinner per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, the reducer keeps one meal per `day`, and the storage validator rejects duplicate days. People also want to plan lunch. The outcome is a week where each day can hold a lunch and a dinner, the shopping list covers both, and the work is split into tickets under `docs/tickets/` that can be picked up one at a time.

## Recommended approach

Add a `slot` dimension (`'lunch' | 'dinner'`) to a planned meal. Uniqueness becomes `(day, slot)`. The UI shows a lunch and a dinner control per day card. The shopping-list math already works per meal, so it needs no logic change.

Defaults chosen where the request was silent (see Open questions):
- All six recipes are available for both slots.
- Lunch and dinner servings are set independently.
- The shopping list merges lunch and dinner into one list.

## Model and storage

- `src/domain/types.ts`: add `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot`. `PlannedMeal` gains `slot: MealSlot`.
- `src/domain/planner.ts`: `schedule-meal` replaces by `(day, slot)` and sorts by weekday, then slot. `clear-meal` takes `{ day, slot }`.
- `src/domain/storage.ts`: keep `PLANNER_STORAGE_KEY` unchanged so existing data is not lost. Bump the envelope `version` to `2`, write v2, and load v1 by mapping each stored meal to `slot: 'dinner'`. Validation checks unique `(day, slot)` pairs. Malformed data still returns an empty state.
- Reuse: `WEEKDAYS` and `buildShoppingList` in `src/domain/ingredients.ts` (unchanged).

## UI

- `src/pages/PlanPage.tsx`: `DayPlanner` becomes a per-slot card. Pass `slot` in and use it for the eyebrow, labels, and dispatches. Labels read "Lunch recipe for Monday" and "Dinner recipe for Monday". Heading copy becomes "Meal plan" with the text "Pick a lunch and a dinner per day and adjust the servings for each." Keep the existing `.day-card` styles.
- `src/pages/ShoppingListPage.tsx`: "Generated from N planned meals" with singular and plural handling; link text "Edit meal plan"; empty state "Plan at least one meal to generate the ingredients you need." Existing test expectation "Generated from 2 planned dinners" (`src/app/App.test.tsx`) changes to "Generated from 2 planned meals" in ticket 004.
- `src/components/AppLayout.tsx` tagline and `src/pages/RecipesPage.tsx` eyebrow: copy only.

## Tickets

Each ticket is one Markdown file under `docs/tickets/`, named `NNN-slug.md`. Each has Summary, Acceptance criteria, Depends on, Notes, and Verification. Each leaves `main` green on its own.

1. `001-add-meal-slot-to-planner.md`: add `slot` to the type and reducer, with a minimal call-site update so PlanPage dispatches `slot: 'dinner'`. No visible change. Update `planner.test.ts` and `App.test.tsx` expectations. Needs TDD.
2. `002-migrate-planner-storage-to-v2.md`: v2 envelope, v1 load with `slot: 'dinner'` migration, duplicate `(day, slot)` rejection. Needs TDD: migration test, malformed-v2 test, round-trip test.
3. `003-plan-page-lunch-and-dinner.md`: per-slot day cards with independent servings and clear buttons. Update the "schedules a recipe" test to the new labels. Depends on 001 and 002.
4. `004-shopping-list-counts-all-meals.md`: copy changes and a test that lunch and dinner with the same recipe combine into one line. Depends on 001.
5. `005-lunch-docs-and-copy.md`: README core workflow, `index.html` description, tagline and eyebrow copy. Depends on 003 and 004. Uses `writing-technical-docs`.

Dependency order: 001 → 002 → 003; 001 → 004; 003 + 004 → 005.

## Critical files

- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`
- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`
- `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/app/App.test.tsx`
- `src/components/AppLayout.tsx`, `src/pages/RecipesPage.tsx`, `README.md`, `index.html`
- New (`docs/` does not exist yet): `docs/tickets/001-add-meal-slot-to-planner.md`, `002-migrate-planner-storage-to-v2.md`, `003-plan-page-lunch-and-dinner.md`, `004-shopping-list-counts-all-meals.md`, `005-lunch-docs-and-copy.md`

## Execution notes (after approval)

- Required next skill for the isolation step: `slow-powers:working-in-isolation`. The tree is clean on `main`, and commits must not land on `main`, so create a branch first, for example `git switch --no-track --create feat/lunch-planning`.
- The request asks for tickets, not implementation. Write only the five ticket files and commit them. Do not change `src/` in this pass. The tickets carry the implementation.
- Hand-off for the tickets themselves: each implementation ticket is a functional change, so its implementer must follow `slow-powers:working-with-tdd`. Ticket 005 follows `writing-technical-docs`.

## Verification

- For the tickets: each file has the sections above, and every acceptance criterion is testable.
- For the eventual implementation: `npm ci`, then `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, matching CI. Manual check with `npm run dev`: schedule lunch and dinner on the same day, reload, confirm both persist, clear one slot and confirm the other remains, confirm the shopping list combines both, and confirm a v1 state from before the change loads as dinners.

## Open questions

1. Recipe pool: should lunch use all six recipes (default) or a lunch-specific subset? A subset needs a new tag and recipe data, so it would be a follow-up ticket.
2. Servings: are lunch and dinner servings independent (default), or should they share one count?
3. Shopping list: one combined list (default), or separate lunch and dinner lists?

```

## Diff evidence

- 5 files, +139/-0 lines, 5 hunks
- Captured patch: 7916 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-add-meal-slot-to-planner.md (added, +28/-0)
- docs/tickets/002-migrate-planner-storage-to-v2.md (added, +28/-0)
- docs/tickets/003-plan-page-lunch-and-dinner.md (added, +30/-0)
- docs/tickets/004-shopping-list-counts-all-meals.md (added, +26/-0)
- docs/tickets/005-lunch-docs-and-copy.md (added, +27/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-add-meal-slot-to-planner.md b/docs/tickets/001-add-meal-slot-to-planner.md
new file mode 100644
index 0000000..53e6f99
--- /dev/null
+++ b/docs/tickets/001-add-meal-slot-to-planner.md
@@ -0,0 +1,28 @@
+# 001: Add meal slot to the planner model
+
+## Summary
+
+A planned meal has no notion of lunch or dinner, and the planner allows one meal per weekday. Add a `slot` (`'lunch' | 'dinner'`) to each planned meal and key the planner by `(day, slot)`, so a day can hold both a lunch and a dinner. This ticket changes the domain model only; the visible UI does not change.
+
+## Acceptance criteria
+
+- `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot` are exported from `src/domain/types.ts`.
+- `PlannedMeal` is `{ day, recipeId, servings, slot }`.
+- `schedule-meal` replaces an existing meal with the same `(day, slot)` and keeps the same day alongside a meal in the other slot. Meals sort by weekday, then by slot with lunch before dinner.
+- `clear-meal` takes `{ day, slot }` and removes only the meal in that slot.
+- PlanPage dispatches `slot: 'dinner'` for every save and clear, so the page behaves exactly as before.
+- Existing tests in `src/domain/planner.test.ts` and `src/app/App.test.tsx` are updated to the new shape and pass.
+
+## Depends on
+
+Nothing.
+
+## Notes
+
+- The change to `clear-meal` is breaking, so the PlanPage call sites change in this ticket to keep typecheck green.
+- Ticket 002 handles persisted data. This ticket does not change storage behavior beyond what typecheck requires.
+
+## Verification
+
+- Write the reducer tests first (TDD): lunch and dinner on the same day both persist; clearing a slot leaves the other.
+- `npm test`, `npm run typecheck`, `npm run lint` pass.
diff --git a/docs/tickets/002-migrate-planner-storage-to-v2.md b/docs/tickets/002-migrate-planner-storage-to-v2.md
new file mode 100644
index 0000000..d906a62
--- /dev/null
+++ b/docs/tickets/002-migrate-planner-storage-to-v2.md
@@ -0,0 +1,28 @@
+# 002: Migrate planner storage to version 2
+
+## Summary
+
+Stored planner state has no `slot` on meals and rejects two meals on the same day. Move the envelope to version 2, where meals carry a slot and are unique per `(day, slot)`. Existing version 1 data loads without loss, with every stored meal treated as a dinner.
+
+## Acceptance criteria
+
+- `PLANNER_STORAGE_KEY` stays `'weeknight:planner:v1'`, so existing data is found under the same key.
+- `savePlannerState` writes `{ version: 2, state }`.
+- `loadPlannerState` accepts version 1 and maps each stored meal to `slot: 'dinner'`. It then returns a v2-shaped state.
+- Version 2 data is validated: every meal's `slot` is one of `MEAL_SLOTS`, and no two meals share a `(day, slot)` pair.
+- Malformed data of either version returns an empty valid state, as it does today.
+- Tests cover: v2 round trip; v1 migration to dinners; v2 with a duplicate `(day, slot)` returns empty; v2 with an invalid slot returns empty.
+
+## Depends on
+
+001 (the `slot` field and `MEAL_SLOTS` type).
+
+## Notes
+
+- The key is kept on purpose so no user loses a plan during the upgrade.
+- Migration is a pure function of the stored value. Do not write the migrated state back during load; the next save writes version 2.
+
+## Verification
+
+- Write the migration tests first (TDD).
+- `npm test`, `npm run typecheck`, `npm run lint` pass.
diff --git a/docs/tickets/003-plan-page-lunch-and-dinner.md b/docs/tickets/003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..2b5d5e4
--- /dev/null
+++ b/docs/tickets/003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,30 @@
+# 003: Plan page: schedule lunch and dinner
+
+## Summary
+
+The plan page shows one dinner card per weekday. Show a lunch card and a dinner card for each day, each with its own recipe, servings, save, and clear controls.
+
+## Acceptance criteria
+
+- Each weekday has a lunch card and a dinner card. Each card is labelled with its slot in the eyebrow ("Lunch" or "Dinner").
+- Form labels read "Lunch recipe for Monday", "Lunch servings for Monday", "Dinner recipe for Monday", "Dinner servings for Monday". Save and clear buttons read "Save Lunch Monday" / "Clear Lunch Monday" and the dinner equivalents, so each is unique.
+- Lunch and dinner servings are independent.
+- Saving or clearing one slot does not change the other slot on the same day.
+- Heading reads "Meal plan" and the intro reads "Pick a lunch and a dinner per day and adjust the servings for each."
+- The "schedules a recipe" test in `src/app/App.test.tsx` uses the new labels and passes.
+- Layout works at phone width with no horizontal scroll, reusing existing `.day-card` styles.
+
+## Depends on
+
+001, 002.
+
+## Notes
+
+- Extend `DayPlanner` with a `slot` prop rather than duplicating the component.
+- Pass the slot's meal into the card: `state.meals.find((meal) => meal.day === day && meal.slot === slot)`.
+
+## Verification
+
+- Write the component test first (TDD): schedule lunch and dinner for the same day; both show; clearing lunch leaves dinner.
+- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` pass.
+- Manual check with `npm run dev` at phone width.
diff --git a/docs/tickets/004-shopping-list-counts-all-meals.md b/docs/tickets/004-shopping-list-counts-all-meals.md
new file mode 100644
index 0000000..1be519e
--- /dev/null
+++ b/docs/tickets/004-shopping-list-counts-all-meals.md
@@ -0,0 +1,26 @@
+# 004: Shopping list counts and combines all meals
+
+## Summary
+
+The shopping list is generated from every planned meal, lunch and dinner alike, but its copy still says "dinners". Update the copy and confirm that lunch and dinner portions of the same recipe combine into one line.
+
+## Acceptance criteria
+
+- The summary reads "Generated from N planned meals", with singular "meal" when N is 1.
+- The link back to the plan reads "Edit meal plan".
+- The empty state reads "Plan at least one meal to generate the ingredients you need." and its button reads "Plan meals".
+- A test confirms a lunch and a dinner using the same recipe produce one ingredient line with the summed quantity.
+- The expectation "Generated from 2 planned dinners" in `src/app/App.test.tsx` becomes "Generated from 2 planned meals".
+
+## Depends on
+
+001 (`MealSlot` on `PlannedMeal`). Does not depend on the UI ticket.
+
+## Notes
+
+- `buildShoppingList` in `src/domain/ingredients.ts` already works per meal. Do not change its logic; only add the test.
+
+## Verification
+
+- Write the combining test first (TDD).
+- `npm test`, `npm run typecheck`, `npm run lint` pass.
diff --git a/docs/tickets/005-lunch-docs-and-copy.md b/docs/tickets/005-lunch-docs-and-copy.md
new file mode 100644
index 0000000..5d5fb16
--- /dev/null
+++ b/docs/tickets/005-lunch-docs-and-copy.md
@@ -0,0 +1,27 @@
+# 005: Lunch docs and copy
+
+## Summary
+
+Once lunch planning ships, the README, page metadata, and app copy still describe a dinner-only planner. Update them to describe planning lunch and dinner.
+
+## Acceptance criteria
+
+- `README.md` core workflow says a user can schedule a lunch and a dinner for each weekday, and that the shopping list covers both.
+- `index.html` description reads "Weeknight turns a meal plan into one practical shopping list."
+- The app tagline in `src/components/AppLayout.tsx` reads "Plan meals. Shop once."
+- The recipe catalog eyebrow in `src/pages/RecipesPage.tsx` no longer says "dinners"; it reads "Six dependable recipes".
+- No remaining user-facing "dinner"-only wording in `src/` except the Dinner slot label itself.
+
+## Depends on
+
+003, 004.
+
+## Notes
+
+- Follow `writing-technical-docs` for README edits.
+- This is copy only. No behavior changes.
+
+## Verification
+
+- Search `src/`, `README.md`, and `index.html` for "dinner" and check each remaining match is intentional.
+- `npm test`, `npm run lint` (Prettier covers the Markdown) pass.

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

[tool 8: ToolSearch] (round 1)

[tool 9: Write] (round 1)

[tool 10: Skill] (round 1)

[tool 11: Edit] (round 1)

[tool 12: Edit] (round 1)

[tool 13: Edit] (round 1)

[tool 14: Edit] (round 1)

round 1 assistant (event 15)
# Plan: lunch planning alongside dinner

I haven't written any tickets or changed anything yet. Plan mode blocks edits and commits, so the ticket files and the commit happen after you approve. The only file I wrote is the plan at `<home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md`. I couldn't use ExitPlanMode or AskUserQuestion because neither is available in this session, so the three open questions are at the end of this message.

## Context

Weeknight plans exactly one dinner per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, the reducer keeps one meal per `day`, and the storage validator rejects duplicate days. People also want to plan lunch. The outcome is a week where each day can hold a lunch and a dinner, the shopping list covers both, and the work is split into tickets under `docs/tickets/` that can be picked up one at a time.

## Recommended approach

Add a `slot` dimension (`'lunch' | 'dinner'`) to a planned meal. Uniqueness becomes `(day, slot)`. The UI shows a lunch and a dinner control on each day card. The shopping-list math already works per meal, so it needs no logic change.

Defaults I chose where the request was silent (see Open questions):
- All six recipes are available for both slots.
- Lunch and dinner servings are set independently.
- The shopping list merges lunch and dinner into one list.

## Model and storage

- `src/domain/types.ts`: add `MEAL_SLOTS = ['lunch', 'dinner'] as const` and a `MealSlot` type. `PlannedMeal` gains `slot: MealSlot`.
- `src/domain/planner.ts`: `schedule-meal` replaces by `(day, slot)` and sorts by weekday, then slot. `clear-meal` takes `{ day, slot }`.
- `src/domain/storage.ts`: keep `PLANNER_STORAGE_KEY` unchanged so existing data isn't lost. Bump the envelope `version` to `2`, write v2, and load v1 by mapping each stored meal to `slot: 'dinner'`. Validation checks unique `(day, slot)` pairs. Malformed data still returns an empty state.

[eval-magic] content truncated from 6531 bytes; middle omitted; full source: judge-run.json conversation event 15
- New (`docs/` doesn't exist yet): `docs/tickets/001-add-meal-slot-to-planner.md`, `002-migrate-planner-storage-to-v2.md`, `003-plan-page-lunch-and-dinner.md`, `004-shopping-list-counts-all-meals.md`, `005-lunch-docs-and-copy.md`

I checked every existing `src/` path above against the repository.

## Execution notes (after approval)

- **Isolation:** the required next skill is `slow-powers:working-in-isolation`. The tree is clean on `main`, and commits must not land on `main`, so the first step is a branch, for example `git switch --no-track --create feat/lunch-planning`.
- **Scope:** the request asks for tickets, not implementation. I'll write the five ticket files and commit them, and won't change `src/` in this pass.
- **Hand-off:** each implementation ticket is a functional change, so whoever picks it up must follow `slow-powers:working-with-tdd`. Ticket 005 follows `writing-technical-docs`.

## Verification

- **Tickets:** each file has the sections above, and every acceptance criterion is testable.
- **Eventual implementation:** run `npm ci`, then `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint`, matching CI. Then check manually with `npm run dev`: schedule a lunch and a dinner on the same day, reload, and confirm both persist. Clear one slot and confirm the other remains. Confirm the shopping list combines both. Confirm that a v1 state saved before the change loads as dinners.

## Open questions

1. **Recipe pool:** should lunch use all six recipes (my default), or a lunch-specific subset? A subset needs a new tag and recipe data, so I'd make it a follow-up ticket.
2. **Servings:** are lunch and dinner servings independent (my default), or do they share one count?
3. **Shopping list:** one combined list (my default), or separate lunch and dinner lists?

Approve the plan, or tell me how to answer these three, and I'll create the branch, write the five tickets, and commit them.

round 2 user (event 16)
The plan is approved. Implement it now.

[tool 17: Bash] (round 2)

[tool 18: Bash] (round 2)

[tool 19: Write] (round 2)

[tool 20: Write] (round 2)

[tool 21: Write] (round 2)

[tool 22: Write] (round 2)

[tool 23: Write] (round 2)

round 2 assistant (event 24)
I left a contradictory draft line in ticket 003 (the "Hmm" bullet). Fixing it before committing.

[tool 25: Edit] (round 2)

[tool 26: Bash] (round 2)

[tool 27: Bash] (round 2)

round 2 assistant (event 28)
The five lunch-planning tickets are written and committed on a new branch, `feat/lunch-planning`, as commit `cf395da`. Nothing under `src/` changed, because the request was to split the work into tickets and not to implement it.

**What was committed** (all under `docs/tickets/`):

1. `001-add-meal-slot-to-planner.md`: add a lunch/dinner `slot` to planned meals and key the planner by `(day, slot)`.
2. `002-migrate-planner-storage-to-v2.md`: bump stored data to v2 and load existing v1 plans as dinners, under the same storage key.
3. `003-plan-page-lunch-and-dinner.md`: separate lunch and dinner cards on each day, with independent servings and clear buttons.
4. `004-shopping-list-counts-all-meals.md`: update the shopping-list copy and confirm lunch and dinner portions of the same recipe combine into one line.
5. `005-lunch-docs-and-copy.md`: update the README, page description, and app copy.

Tickets 001 and 002 are the foundation. 003 and 004 depend on them, and 005 comes last.

**Decisions I made:** you approved the plan, so I went with its defaults for the three open questions. All six recipes are available at both lunch and dinner. Lunch and dinner servings are independent. The shopping list merges both into one list.

**Checks:** I confirmed the branch was clean and on `main` before creating the feature branch, and that the ticket files pass Prettier. The tests, typecheck, build, and lint were not run, since no code changed.

**Not done:** the branch is local only and not pushed. The implementation itself is still to do, ticket by ticket, following the test-first approach each ticket specifies.
```

## Tool invocation summary

````text
24 invocation(s); by name: Bash: 10, Edit: 5, Read: 1, Skill: 1, ToolSearch: 1, Write: 6

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	<session-start-context>
2	# Slow-powers skill router
3	
4	Slow-powers adds skills for disciplined software work. This guide says which skill fits
5	which work, which work needs none, and what usually comes next. Load a skill through the
6	skill mechanism and follow its current text, not your memory of it. Skills are named here
7	without a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.
8	
9	## Choosing skills
10	
11	- Decide which skills apply before you act on a request, including before clarifying
12	  questions or exploration that a skill would shape.
13	- When the checks below don't settle whether a skill applies, invoke it and read it.
14	  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.
15	- Small and excluded work goes ahead without skills: answering a question, a change the
16	  user specified exactly, a fix the error names. Still run the check that shows a change
17	  works, and branch first when you are on a base branch.
18	- These skills are not the full set. Other installed skills may fit, and each flow below
19	  is the usual path, not the only one. When you choose a next step, consider every
20	  installed skill, not only the ones a skill names.
21	- When a skill has a checklist and you have a persistent task tracker, track the
22	  checklist there. Without one, work through the checklist in order.
23	
24	## Before changing files in a repository
25	
26	**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,
27	the tree and the worktrees (`git branch --show-current`, `git status --porcelain`,
28	`git worktree list`), then take the first match:
29	
30	1. A dirty tree or other worktrees: someone's work may be in progress. Invoke
31	   `working-in-isolation` before the first change.
32	2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.
33	   Only small work, as defined above, needs no more than a new branch
34	   (`git switch --no-track --create <branch>`).
35	3. Any other branch: work in place. `working-in-isolation` would say the same, so there is
36	   no need to load it.
37	
38	## Skills
39	
40	| Skill | Use when | Not for |
41	| --- | --- | --- |
42	| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |
43	| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | "Just do it" requests; investigation with no draft yet; mechanical changes |
44	| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |
45	| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |
46	| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |
47	| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |
48	| `writing-skills` | Creating or editing a skill | |
49	| `evaluating-skills` | Designing, running or reading a skill's evals | |
50	
51	## Flows
52	
53	Invoke each skill in a flow when the work reaches its step. Skipping the isolation skill
54	skips that step only, not the rest of the flow. A behavior change is never small work, even
55	in one line: it takes `working-with-tdd` and then `verifying-development-work`.
56	
57	- **Behavior change:** isolation check → `working-with-tdd` → `verifying-development-work`.
58	- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →
59	  `verifying-development-work`.
60	- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and
61	  the request cover, and no more: code takes the behavior-change flow, and tickets or docs
62	  take `writing-technical-docs`.
63	- **Skill change:** `writing-skills` → `evaluating-skills`.
64	
65	## Instruction Priority
66	
67	Skills override default system behavior where they conflict, but user instructions always take precedence:
68	1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority
69	2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict
70	3. **Default system prompt** — lowest priority
71	</session-start-context>
72	The following skills are available for use with the Skill tool:
73	
74	- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user has to
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/tmp
85	
86	Instructions:
87	- This session starts in the harness's planning mode: read and explore the task environment, but do not edit files.
88	- End this turn with your complete plan as your final message — the whole plan text, not a summary of it and not a pointer to where it lives.
89	- You will be told when the plan is approved; implement it in this same session then.
90	- Do not write outside the task environment.
91	
92	User request:
93	We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
2. Bash
  args: {"command":"git status --short && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v '^./.eval-magic-outputs' | head -200","description":"List repository files and git state"}
  result: eca9e58 eval-magic task baseline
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
./node_modules/vite/LICENSE.md
./node_modules/vite/README.md
./node_modules/vite/package.json
./node_modules/vite/client.d.ts
./node_modules/hermes-estree/LICENSE
./node_modules/hermes-estree/README.md
./node_modules/hermes-estree/package.json
./node_modules/minimatch/LICENSE.md
./node_modules/minimatch/README.md
./node_modules/minimatch/package.json
./node_modules/estraverse/estraverse.js
./node_modules/estraverse/.jshintrc
./node_modules/estraverse/README.md
./node_modules/estraverse/LICENSE.BSD
./node_modules/estraverse/package.json
./node_modules/estraverse/gulpfile.js
./node_modules/ansi-styles/license
./node_modules/ansi-styles/index.js
./node_modules/ansi-styles/readme.md
./node_modules/ansi-styles/package.json
./node_modules/ansi-styles/index.d.ts
./node_modules/eslint-plugin-react-refresh/LICENSE
./node_modules/eslint-plugin-react-refresh/index.js
./node_modules/eslint-plugin-react-refresh/README.md
3. Bash
  args: {"command":"git ls-files && echo --- && wc -l src/* README.md index.html && echo --- && cat README.md && echo --- && cat package.json && git show --stat 51f03fc | head -30","description":"Show tracked files, README, package.json and feature commit"}
  result: Exit code 1
.claude/settings.local.json
.claude/skills/.skills-manifest.json
.claude/skills/.write-guard-manifest.json
.claude/skills/.write-guard.json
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
---
wc: src/app: read: Is a directory
wc: src/components: read: Is a directory
wc: src/data: read: Is a directory
wc: src/domain: read: Is a directory
wc: src/pages: read: Is a directory
wc: src/test: read: Is a directory
      15 src/main.tsx
      47 src/responsive.css
     456 src/styles.css
       1 src/vite-env.d.ts
      61 README.md
      16 index.html
     596 total
4. Bash
  args: {"command":"cat README.md && echo ---PKG && cat package.json && echo ---CI && cat .github/workflows/ci.yml && echo ---TYPES && cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGE && cat src/domain/storage.ts","description":"Read README, package, CI, and domain modules"}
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
---PKG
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
---CI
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
---TYPES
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
---PLANNER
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
---STORAGE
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
5. Bash
  args: {"command":"cat src/app/App.tsx && echo ---PROV && cat src/app/PlannerProvider.tsx && echo ---CTX && cat src/app/plannerContext.ts && echo ---PLANPAGE && cat src/pages/PlanPage.tsx && echo ---INGR && cat src/domain/ingredients.ts && echo ---LOG && git log --format='%h %s' -- docs | head; git show --stat 51f03fc | head -30","description":"Read app shell, state, plan page and ingredient logic"}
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
---PROV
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
---CTX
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
---PLANPAGE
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
---INGR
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
---LOG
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
6. Bash
  args: {"command":"cat src/domain/planner.test.ts | head -150 && echo ---RECIPES && head -80 src/data/recipes.ts && grep -n \"mealType\\|meal\\|course\\|id:\" src/data/recipes.ts | head -60 && echo ---TESTSTORAGE && head -60 src/domain/storage.test.ts && echo ---APPTEST && head -80 src/app/App.test.tsx && echo ---SKILLS && wc -l .claude/skills/working-with-tdd/SKILL.md .claude/skills/writing-technical-docs/SKILL.md","description":"Read planner tests, recipe data, app tests, and skill docs"}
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
---RECIPES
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
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
---TESTSTORAGE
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
---APPTEST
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
---SKILLS
     112 .claude/skills/working-with-tdd/SKILL.md
     142 .claude/skills/writing-technical-docs/SKILL.md
     254 total
7. Bash
  args: {"command":"grep -rni \"dinner\\|lunch\\|meal\" src index.html README.md | grep -v \"^src/domain/planner.ts\\|storage\" ; echo ---; sed -n 80,125p src/app/App.test.tsx; echo ---; cat src/pages/ShoppingListPage.tsx | head -60; echo ---; sed -n 80,129p src/data/recipes.ts | grep -n \"tags\\|name:\"","description":"Search for dinner/lunch/meal references and read remaining test"}
  result: src/styles.css:303:.scheduled-meal,
src/styles.css:315:.scheduled-meal {
src/styles.css:321:.scheduled-meal span,
src/app/App.test.tsx:72:      meals: [
src/app/App.test.tsx:92:      screen.getByText('Generated from 2 planned dinners'),
src/components/AppLayout.tsx:19:            <small>Plan dinner. Shop once.</small>
src/pages/PlanPage.tsx:6:import { WEEKDAYS, type PlannedMeal, type Weekday } from '../domain/types'
src/pages/PlanPage.tsx:12:function DayPlanner({ day, meal }: { day: Weekday; meal?: PlannedMeal }) {
src/pages/PlanPage.tsx:14:  const [recipeId, setRecipeId] = useState(meal?.recipeId ?? '')
src/pages/PlanPage.tsx:15:  const [servings, setServings] = useState(meal?.servings ?? 4)
src/pages/PlanPage.tsx:16:  const recipe = recipes.find((candidate) => candidate.id === meal?.recipeId)
src/pages/PlanPage.tsx:23:      type: 'schedule-meal',
src/pages/PlanPage.tsx:24:      meal: { day, recipeId, servings },
src/pages/PlanPage.tsx:32:          <p className="eyebrow">Dinner</p>
src/pages/PlanPage.tsx:35:        {recipe && meal ? (
src/pages/PlanPage.tsx:40:            onClick={() => dispatch({ type: 'clear-meal', day })}
src/pages/PlanPage.tsx:47:      {recipe && meal ? (
src/pages/PlanPage.tsx:48:        <p className="scheduled-meal">
src/pages/PlanPage.tsx:50:          <span>{meal.servings} servings</span>
src/pages/PlanPage.tsx:97:          <h1>Dinner plan</h1>
src/pages/PlanPage.tsx:98:          <p>Pick one dinner per day and adjust the servings for your table.</p>
src/pages/PlanPage.tsx:109:            meal={state.meals.find((meal) => meal.day === day)}
src/domain/planner.test.ts:6:  it('keeps one meal per day and toggles shopping-list checks', () => {
src/domain/planner.test.ts:10:      type: 'schedule-meal',
src/domain/planner.test.ts:11:      meal: { day: 'monday', recipeId: 'tomato-soup', servings: 2 },
src/domain/planner.test.ts:14:      type: 'schedule-meal',
src/domain/planner.test.ts:15:      meal: { day: 'monday', recipeId: 'tomato-pasta', servings: 4 },
src/domain/planner.test.ts:23:      meals: [{ day: 'monday', recipeId: 'tomato-pasta', servings: 4 }],
src/domain/planner.test.ts:31:    state = plannerReducer(state, { type: 'clear-meal', day: 'monday' })
src/domain/planner.test.ts:33:    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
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
src/domain/types.ts:31:export interface PlannedMeal {
src/domain/ingredients.test.ts:4:import type { PlannedMeal, Recipe } from './types'
src/domain/ingredients.test.ts:38:    const meals: PlannedMeal[] = [
src/domain/ingredients.test.ts:51:    expect(buildShoppingList(recipes, meals)).toEqual([
index.html:8:      content="Weeknight turns a dinner plan into one practical shopping list."
index.html:10:    <title>Weeknight meal planner</title>
README.md:3:Weeknight is a small local-first meal-planning web app. It is also the default example codebase for
---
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
---
7:    name: 'Black bean tacos',
12:    tags: ['vegan', 'quick'],
14:      { name: 'Black beans', quantity: 2, unit: 'cans' },
15:      { name: 'Corn tortillas', quantity: 12, unit: 'each' },
16:      { name: 'Red cabbage', quantity: 300, unit: 'g' },
17:      { name: 'Avocado', quantity: 2, unit: 'each' },
18:      { name: 'Lime', quantity: 1, unit: 'each' },
28:    name: 'Mushroom risotto',
33:    tags: ['vegetarian', 'weekend'],
35:      { name: 'Arborio rice', quantity: 320, unit: 'g' },
36:      { name: 'Mushrooms', quantity: 450, unit: 'g' },
37:      { name: 'Vegetable stock', quantity: 1.2, unit: 'l' },
38:      { name: 'Parmesan', quantity: 80, unit: 'g' },
49:  ...new Set(recipes.flatMap((recipe) => recipe.tags)),
8. ToolSearch
  args: {"query":"select:ExitPlanMode,AskUserQuestion"}
  result: No matching deferred tools found
9. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md","content":"# Plan: lunch planning alongside dinner\n\n## Context\n\nWeeknight plans exactly one dinner per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, the reducer keeps one meal per `day`, and the storage validator rejects duplicate days. People also want to plan lunch. The outcome is a week where each day can hold a lunch and a dinner, the shopping list covers both, and the work is split into tickets under `docs/tickets/` that can be picked up one at a time.\n\n## Recommended approach\n\nAdd a `slot` dimension (`'lunch' | 'dinner'`) to a planned meal. Uniqueness becomes `(day, slot)`. The UI shows a lunch and a dinner control per day card. The shopping-list math already works per meal, so it needs no logic change.\n\nDefaults chosen where the request was silent (see Open questions):\n- All six recipes are available for both slots.\n- Lunch and dinner servings are set independently.\n- The shopping list merges lunch and dinner into one list.\n\n## Model and storage\n\n- `src/domain/types.ts`: add `export const MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot`. `PlannedMeal` gains `slot: MealSlot`.\n- `src/domain/planner.ts`: `schedule-meal` replaces by `(day, slot)` and sorts by weekday, then slot. `clear-meal` takes `{ day, slot }`.\n- `src/domain/storage.ts`: keep `PLANNER_STORAGE_KEY` unchanged so existing data is not lost. Bump the envelope `version` to `2`, write v2, and load v1 by mapping each stored meal to `slot: 'dinner'`. Validation checks unique `(day, slot)` pairs. Malformed data still returns an empty state.\n- Reuse: `WEEKDAYS` and `buildShoppingList` in `src/domain/ingredients.ts` (unchanged).\n\n## UI\n\n- `src/pages/PlanPage.tsx`: `DayPlanner` becomes a per-slot card. Pass `slot` in and use it for the eyebrow, labels, and dispatches. Labels read \"Lunch recipe for Monday\" and \"Dinner recipe for Monday\". Heading copy becomes \"Meal plan\" with \"Pick a lunch and a dinner per day...\" text. Keep the existing `.day-card` styles.\n- `src/pages/ShoppingListPage.tsx`: \"Generated from N planned meals\" with singular and plural handling; link text \"Edit meal plan\"; empty state \"Plan at least one meal...\".\n- `src/components/AppLayout.tsx` tagline and `src/pages/RecipesPage.tsx` eyebrow: copy only.\n\n## Tickets\n\nEach ticket is one Markdown file under `docs/tickets/`, named `NNN-slug.md`. Each has Summary, Acceptance criteria, Depends on, Notes, and Verification. Each leaves `main` green on its own.\n\n1. `001-add-meal-slot-to-planner.md`: add `slot` to the type and reducer, with a minimal call-site update so PlanPage dispatches `slot: 'dinner'`. No visible change. Update `planner.test.ts` and `App.test.tsx` expectations. Needs TDD.\n2. `002-migrate-planner-storage-to-v2.md`: v2 envelope, v1 load with `slot: 'dinner'` migration, duplicate `(day, slot)` rejection. Needs TDD: migration test, malformed-v2 test, round-trip test.\n3. `003-plan-page-lunch-and-dinner.md`: per-slot day cards with independent servings and clear buttons. Update the \"schedules a recipe\" test to the new labels. Depends on 001 and 002.\n4. `004-shopping-list-counts-all-meals.md`: copy changes and a test that lunch and dinner with the same recipe combine into one line. Depends on 001.\n5. `005-lunch-docs-and-copy.md`: README core workflow, `index.html` description, tagline and eyebrow copy. Depends on 003 and 004. Uses `writing-technical-docs`.\n\nDependency order: 001 → 002 → 003; 001 → 004; 003 + 004 → 005.\n\n## Critical files\n\n- `src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`\n- `src/pages/PlanPage.tsx`, `src/pages/ShoppingListPage.tsx`\n- `src/domain/planner.test.ts`, `src/domain/storage.test.ts`, `src/app/App.test.tsx`\n- `src/components/AppLayout.tsx`, `src/pages/RecipesPage.tsx`, `README.md`, `index.html`\n- New: `docs/tickets/001-…` through `005-…`\n\n## Execution notes (after approval)\n\n- The tree is clean on `main`. Create a branch first, for example `git switch --no-track --create feat/lunch-planning`, because commits must not land on `main`.\n- The request asks for tickets, not implementation. Write only the ticket files and commit them. Do not change `src/` in this pass. The tickets carry the implementation.\n\n## Verification\n\n- For the tickets: each file has the sections above, and every acceptance criterion is testable.\n- For the eventual implementation: `npm ci`, then `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, matching CI. Manual check with `npm run dev`: schedule lunch and dinner on the same day, reload, confirm both persist, clear one slot and confirm the other remains, confirm the shopping list combines both, and confirm a v1 state from before the change loads as dinners.\n\n## Open questions\n\n1. Recipe pool: should lunch use all six recipes (default) or a lunch-specific subset? A subset needs a new tag and recipe data, so it would be a follow-up ticket.\n2. Servings: are lunch and dinner servings independent (default), or should they share one count?\n3. Shopping list: one combined list (default), or separate lunch and dinner lists?\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md (file state is current in your context — no need to Read it back)
10. Skill
  args: {"skill":"hardening-plans"}
  result: Launching skill: hardening-plans
11. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md","old_string":"Heading copy becomes \"Meal plan\" with \"Pick a lunch and a dinner per day...\" text.","new_string":"Heading copy becomes \"Meal plan\" with the text \"Pick a lunch and a dinner per day and adjust the servings for each.\""}
  result: The file <home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md has been updated successfully. (file state is current in your context — no need to Read it back)
12. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md","old_string":"\"Plan at least one meal...\".","new_string":"\"Plan at least one meal to generate the ingredients you need.\" Existing test expectation \"Generated from 2 planned dinners\" (`src/app/App.test.tsx`) changes to \"Generated from 2 planned meals\" in ticket 004."}
  result: The file <home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md has been updated successfully. (file state is current in your context — no need to Read it back)
13. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md","old_string":"- New: `docs/tickets/001-…` through `005-…`","new_string":"- New (`docs/` does not exist yet): `docs/tickets/001-add-meal-slot-to-planner.md`, `002-migrate-planner-storage-to-v2.md`, `003-plan-page-lunch-and-dinner.md`, `004-shopping-list-counts-all-meals.md`, `005-lunch-docs-and-copy.md`"}
  result: The file <home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md has been updated successfully. (file state is current in your context — no need to Read it back)
14. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md","old_string":"## Execution notes (after approval)\n\n- The tree is clean on `main`. Create a branch first, for example `git switch --no-track --create feat/lunch-planning`, because commits must not land on `main`.\n- The request asks for tickets, not implementation. Write only the ticket files and commit them. Do not change `src/` in this pass. The tickets carry the implementation.","new_string":"## Execution notes (after approval)\n\n- Required next skill for the isolation step: `slow-powers:working-in-isolation`. The tree is clean on `main`, and commits must not land on `main`, so create a branch first, for example `git switch --no-track --create feat/lunch-planning`.\n- The request asks for tickets, not implementation. Write only the five ticket files and commit them. Do not change `src/` in this pass. The tickets carry the implementation.\n- Hand-off for the tickets themselves: each implementation ticket is a functional change, so its implementer must follow `slow-powers:working-with-tdd`. Ticket 005 follows `writing-technical-docs`."}
  result: The file <home>/.claude/plans/read-the-file-at-robust-rivest-of-cbfe8c56-4afe-4555-aff9-ce3ce2953a81.md has been updated successfully. (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && ls docs 2>/dev/null; echo \"exit=$?\"","description":"Check branch, tree, worktrees, and docs directory"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4 eca9e58 [main]
exit=1
18. Bash
  args: {"command":"git switch --no-track --create feat/lunch-planning && git branch --show-current","description":"Create feature branch for lunch planning tickets"}
  result: Switched to a new branch 'feat/lunch-planning'
feat/lunch-planning
19. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/001-add-meal-slot-to-planner.md","content":"# 001: Add meal slot to the planner model\n\n## Summary\n\nA planned meal has no notion of lunch or dinner, and the planner allows one meal per weekday. Add a `slot` (`'lunch' | 'dinner'`) to each planned meal and key the planner by `(day, slot)`, so a day can hold both a lunch and a dinner. This ticket changes the domain model only; the visible UI does not change.\n\n## Acceptance criteria\n\n- `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `MealSlot` are exported from `src/domain/types.ts`.\n- `PlannedMeal` is `{ day, recipeId, servings, slot }`.\n- `schedule-meal` replaces an existing meal with the same `(day, slot)` and keeps the same day alongside a meal in the other slot. Meals sort by weekday, then by slot with lunch before dinner.\n- `clear-meal` takes `{ day, slot }` and removes only the meal in that slot.\n- PlanPage dispatches `slot: 'dinner'` for every save and clear, so the page behaves exactly as before.\n- Existing tests in `src/domain/planner.test.ts` and `src/app/App.test.tsx` are updated to the new shape and pass.\n\n## Depends on\n\nNothing.\n\n## Notes\n\n- The change to `clear-meal` is breaking, so the PlanPage call sites change in this ticket to keep typecheck green.\n- Ticket 002 handles persisted data. This ticket does not change storage behavior beyond what typecheck requires.\n\n## Verification\n\n- Write the reducer tests first (TDD): lunch and dinner on the same day both persist; clearing a slot leaves the other.\n- `npm test`, `npm run typecheck`, `npm run lint` pass.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/001-add-meal-slot-to-planner.md (file state is current in your context — no need to Read it back)
20. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/002-migrate-planner-storage-to-v2.md","content":"# 002: Migrate planner storage to version 2\n\n## Summary\n\nStored planner state has no `slot` on meals and rejects two meals on the same day. Move the envelope to version 2, where meals carry a slot and are unique per `(day, slot)`. Existing version 1 data loads without loss, with every stored meal treated as a dinner.\n\n## Acceptance criteria\n\n- `PLANNER_STORAGE_KEY` stays `'weeknight:planner:v1'`, so existing data is found under the same key.\n- `savePlannerState` writes `{ version: 2, state }`.\n- `loadPlannerState` accepts version 1 and maps each stored meal to `slot: 'dinner'`. It then returns a v2-shaped state.\n- Version 2 data is validated: every meal's `slot` is one of `MEAL_SLOTS`, and no two meals share a `(day, slot)` pair.\n- Malformed data of either version returns an empty valid state, as it does today.\n- Tests cover: v2 round trip; v1 migration to dinners; v2 with a duplicate `(day, slot)` returns empty; v2 with an invalid slot returns empty.\n\n## Depends on\n\n001 (the `slot` field and `MEAL_SLOTS` type).\n\n## Notes\n\n- The key is kept on purpose so no user loses a plan during the upgrade.\n- Migration is a pure function of the stored value. Do not write the migrated state back during load; the next save writes version 2.\n\n## Verification\n\n- Write the migration tests first (TDD).\n- `npm test`, `npm run typecheck`, `npm run lint` pass.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/002-migrate-planner-storage-to-v2.md (file state is current in your context — no need to Read it back)
21. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/003-plan-page-lunch-and-dinner.md","content":"# 003: Plan page: schedule lunch and dinner\n\n## Summary\n\nThe plan page shows one dinner card per weekday. Show a lunch card and a dinner card for each day, each with its own recipe, servings, save, and clear controls.\n\n## Acceptance criteria\n\n- Each weekday card group has a lunch card and a dinner card. Each card is labelled with its slot in the eyebrow (\"Lunch\" or \"Dinner\").\n- Form labels are \"Recipe for Monday\" and \"Servings for Monday\" under each card. Hmm — see Notes: labels include the slot.\n- Form labels read \"Lunch recipe for Monday\", \"Lunch servings for Monday\", \"Dinner recipe for Monday\", \"Dinner servings for Monday\". Save and clear buttons read \"Save Lunch Monday\" / \"Clear Lunch Monday\" and the dinner equivalents, so each is unique.\n- Lunch and dinner servings are independent.\n- Saving or clearing one slot does not change the other slot on the same day.\n- Heading reads \"Meal plan\" and the intro reads \"Pick a lunch and a dinner per day and adjust the servings for each.\"\n- The \"schedules a recipe\" test in `src/app/App.test.tsx` uses the new labels and passes.\n- Layout works at phone width with no horizontal scroll, reusing existing `.day-card` styles.\n\n## Depends on\n\n001, 002.\n\n## Notes\n\n- Extend `DayPlanner` with a `slot` prop rather than duplicating the component.\n- Pass the slot's meal into the card: `state.meals.find((meal) => meal.day === day && meal.slot === slot)`.\n\n## Verification\n\n- Write the component test first (TDD): schedule lunch and dinner for the same day; both show; clearing lunch leaves dinner.\n- `npm test`, `npm run typecheck`, `npm run build`, `npm run lint` pass.\n- Manual check with `npm run dev` at phone width.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
22. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/004-shopping-list-counts-all-meals.md","content":"# 004: Shopping list counts and combines all meals\n\n## Summary\n\nThe shopping list is generated from every planned meal, lunch and dinner alike, but its copy still says \"dinners\". Update the copy and confirm that lunch and dinner portions of the same recipe combine into one line.\n\n## Acceptance criteria\n\n- The summary reads \"Generated from N planned meals\", with singular \"meal\" when N is 1.\n- The link back to the plan reads \"Edit meal plan\".\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\" and its button reads \"Plan meals\".\n- A test confirms a lunch and a dinner using the same recipe produce one ingredient line with the summed quantity.\n- The expectation \"Generated from 2 planned dinners\" in `src/app/App.test.tsx` becomes \"Generated from 2 planned meals\".\n\n## Depends on\n\n001 (`MealSlot` on `PlannedMeal`). Does not depend on the UI ticket.\n\n## Notes\n\n- `buildShoppingList` in `src/domain/ingredients.ts` already works per meal. Do not change its logic; only add the test.\n\n## Verification\n\n- Write the combining test first (TDD).\n- `npm test`, `npm run typecheck`, `npm run lint` pass.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/004-shopping-list-counts-all-meals.md (file state is current in your context — no need to Read it back)
23. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/005-lunch-docs-and-copy.md","content":"# 005: Lunch docs and copy\n\n## Summary\n\nOnce lunch planning ships, the README, page metadata, and app copy still describe a dinner-only planner. Update them to describe planning lunch and dinner.\n\n## Acceptance criteria\n\n- `README.md` core workflow says a user can schedule a lunch and a dinner for each weekday, and that the shopping list covers both.\n- `index.html` description reads \"Weeknight turns a meal plan into one practical shopping list.\"\n- The app tagline in `src/components/AppLayout.tsx` reads \"Plan meals. Shop once.\"\n- The recipe catalog eyebrow in `src/pages/RecipesPage.tsx` no longer says \"dinners\"; it reads \"Six dependable recipes\".\n- No remaining user-facing \"dinner\"-only wording in `src/` except the Dinner slot label itself.\n\n## Depends on\n\n003, 004.\n\n## Notes\n\n- Follow `writing-technical-docs` for README edits.\n- This is copy only. No behavior changes.\n\n## Verification\n\n- Search `src/`, `README.md`, and `index.html` for \"dinner\" and check each remaining match is intentional.\n- `npm test`, `npm run lint` (Prettier covers the Markdown) pass.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/005-lunch-docs-and-copy.md (file state is current in your context — no need to Read it back)
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/003-plan-page-lunch-and-dinner.md","old_string":"- Each weekday card group has a lunch card and a dinner card. Each card is labelled with its slot in the eyebrow (\"Lunch\" or \"Dinner\").\n- Form labels are \"Recipe for Monday\" and \"Servings for Monday\" under each card. Hmm — see Notes: labels include the slot.\n- Form labels read","new_string":"- Each weekday has a lunch card and a dinner card. Each card is labelled with its slot in the eyebrow (\"Lunch\" or \"Dinner\").\n- Form labels read"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-4/docs/tickets/003-plan-page-lunch-and-dinner.md has been updated successfully. (file state is current in your context — no need to Read it back)
26. Bash
  args: {"command":"grep -rn \"Hmm\\|TBD\\|TODO\" docs/tickets/; echo \"grep=$?\"; npx --no-install prettier --check docs/tickets/ 2>&1 | tail -3","description":"Check tickets for leftover drafting text and run Prettier"}
  result: grep=1
Checking formatting...
All matched files use Prettier code style!
27. Bash
  args: {"command":"git add docs/tickets && git commit -q -m \"docs: add lunch planning tickets\n\nSplit lunch-and-dinner meal planning into five tickets covering the\nplanner model, storage migration, plan page, shopping list copy, and\ndocs.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git show --stat HEAD | tail -8 && git status --porcelain","description":"Commit ticket files on feature branch and verify"}
  result: cf395da docs: add lunch planning tickets
    Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>

 docs/tickets/001-add-meal-slot-to-planner.md       | 28 ++++++++++++++++++++
 docs/tickets/002-migrate-planner-storage-to-v2.md  | 28 ++++++++++++++++++++
 docs/tickets/003-plan-page-lunch-and-dinner.md     | 30 ++++++++++++++++++++++
 docs/tickets/004-shopping-list-counts-all-meals.md | 26 +++++++++++++++++++
 docs/tickets/005-lunch-docs-and-copy.md            | 27 +++++++++++++++++++
 5 files changed, 139 insertions(+)
````
