# Judge evidence bundle

- Evidence bytes: 78474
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
The plan is carried out as written: six ticket files are committed on a new branch. I read "implement it" as the plan's own scope, which is the tickets, branch and commit. The original request said not to implement the feature, so no app code has changed.

**Closing summary**

- **Branch:** `docs/lunch-planning-tickets`, created from `main`. Nothing is pushed or merged.
- **Commit:** `a0002c4` ("docs: split lunch planning into tickets"), with the Co-Authored-By line.
- **Tickets:** six Markdown files under `docs/tickets/`, each with Context, Acceptance criteria, Files, Tests, and Depends on:
  - `0001-meal-slot-data-model.md`: `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`, reducer keyed by (day, slot). No dependencies.
  - `0002-planner-storage-v2.md`: version 2 storage, with v1 dinner plans migrated. Depends on 0001.
  - `0003-plan-page-lunch-and-dinner.md`: lunch and dinner cards on the Plan page. Depends on 0001 and 0002.
  - `0004-shopping-list-all-meals.md`: "meals" copy and a combined-ingredient test. Depends on 0001.
  - `0005-lunch-recipes.md`: three to four lunch recipes and the catalog heading. Depends on 0001.
  - `0006-document-meal-slots.md`: README updates. Depends on 0003 and 0005.
- **Not run:** the CI checks. This change is docs only, so there was nothing to test.
- **Open:** the three open questions from the plan still use their default answers. Existing recipes stay dinner-only, the team writes three to four lunch recipes, and one lunch and one dinner per day is enough. Ticket 0005 depends on the team actually writing those recipes.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: Plan lunch as well as dinner (Weeknight)

## Context

Weeknight's planner only schedules dinners. The model is one `PlannedMeal` per weekday, and that
constraint is enforced in four places: the reducer (`src/domain/planner.ts`), storage validation
(`src/domain/storage.ts`, the `new Set(days).size` check), the Plan page (`src/pages/PlanPage.tsx`,
one `DayPlanner` per weekday), and copy ("Dinner", "dinners"). Recipes have no meal-slot field, so
nothing says which recipes suit lunch. The goal is to let people plan lunch and dinner for each day,
then split the work into tickets under `docs/tickets/`, one Markdown file per ticket. Nothing is
implemented in this pass.

## Recommended approach

**Data model.** Add `export type MealSlot = 'lunch' | 'dinner'` to `src/domain/types.ts`.
- `PlannedMeal` gains `slot: MealSlot`. The unique key becomes `(day, slot)`, not `day`.
- `Recipe` gains `mealSlots: MealSlot[]`. Existing six recipes stay `['dinner']`, which is a
  conservative default (see open question 1).
- Reducer actions `schedule-meal` and `clear-meal` take a `slot`. Replacement and clearing match on
  `day` and `slot`. Sorting is by weekday, then slot (lunch first).

**Storage.** Bump `PLANNER_STORAGE_KEY` payload to `version: 2`. Keep `loadPlannerState` reading
v1 by migrating each v1 meal to `slot: 'dinner'`, so existing users keep their plans. Keep the
current reset-to-empty behavior for malformed data (existing test in `storage.test.ts`).

**Plan page.** `DayPlanner` takes a `slot` prop and renders a lunch and a dinner card for each day
(or a two-column row per day). Recipe options are filtered to recipes whose `mealSlots` include the
slot. Labels become slot-aware: "Lunch recipe for Monday", "Dinner recipe for Monday". Page heading
becomes "Meal plan".

**Shopping list.** `buildShoppingList` already aggregates any `PlannedMeal[]`, so its logic needs no
change. Lunch items merge with dinner items automatically. Only copy changes ("Generated from N
planned meals").

**Recipes.** Add lunch-suitable recipes with `mealSlots: ['lunch']` (or both). The catalog keeps its
tag filter. The "Six dependable dinners" heading changes to match the new catalog.

**Ticket split (one file each, in `docs/tickets/`, numbered for order):**

| # | File | Scope | Depends on |
|---|------|-------|------------|
| 0001 | `0001-meal-slot-data-model.md` | `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`, reducer keyed by (day, slot); tests in `planner.test.ts` | — |
| 0002 | `0002-planner-storage-v2.md` | Version 2 storage, v1→v2 migration, `storage.test.ts` | 0001 |
| 0003 | `0003-plan-page-lunch-and-dinner.md` | Plan page with lunch and dinner cards, slot-filtered recipe options, labels; update existing `App.test.tsx` plan test | 0001, 0002 |
| 0004 | `0004-shopping-list-all-meals.md` | Copy change to "meals", pluralization, test covering lunch items in the list | 0001 |
| 0005 | `0005-lunch-recipes.md` | Add lunch recipes and `mealSlots` to the catalog; update catalog heading and copy; add tests for slot filtering | 0001 |
| 0006 | `0006-document-meal-slots.md` | README "Core workflow" and "Development" docs updated for lunch and dinner | 0003, 0005 |

Each ticket has: Context, Acceptance criteria, Files, Tests, Depends on. Tickets 0002, 0003 and 0004
are the ones a second person can take in parallel once 0001 lands.

**Git.** `main` is the current branch and the tree is clean. Per the isolation rule, create a feature
branch before the first file is written (for example `docs/lunch-planning-tickets`). Commit the
ticket files on that branch, not on `main`. Commit message ends with the required
`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` line.

## Critical files

- `src/domain/types.ts`: `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`
- `src/domain/planner.ts`: reducer keyed by (day, slot)
- `src/domain/storage.ts`: v2 schema and v1 migration
- `src/pages/PlanPage.tsx`: `DayPlanner` per slot
- `src/pages/ShoppingListPage.tsx`: copy only
- `src/data/recipes.ts`: `mealSlots` on each recipe, new lunch recipes
- `src/pages/RecipesPage.tsx`: catalog heading copy
- `src/app/App.test.tsx`: existing plan and shopping-list tests need label/copy updates
- `README.md`: core workflow section

Reuse without change: `buildShoppingList` (`src/domain/ingredients.ts`), `usePlanner`
(`src/app/plannerContext.ts`), `PlannerProvider`, `WEEKDAYS`.

## Open questions (defaults used if not answered)

1. Should existing recipes also be offered at lunch? Default: no. Dinner-only recipes stay dinner-only.
2. How many lunch recipes should ticket 0005 add? Default: 3 to 4, written by the team.
3. Is one lunch and one dinner per day enough? Default: yes, matching the current one-per-slot model.

## Verification

For each ticket, run the CI checks in order: `npm test`, `npm run typecheck`, `npm run build`,
`npm run lint`. Ticket 0003 also needs a manual pass with `npm run dev`: schedule a lunch and a
dinner on the same day, reload, confirm both persist, and confirm the shopping list includes both.
Before handing back, use `verifying-development-work`. This plan changes no files and runs no
commands beyond reads.

```

## Diff evidence

- 6 files, +173/-0 lines, 6 hunks
- Captured patch: 7442 bytes; source truncated: false

### Changed files

```text
- docs/tickets/0001-meal-slot-data-model.md (added, +33/-0)
- docs/tickets/0002-planner-storage-v2.md (added, +30/-0)
- docs/tickets/0003-plan-page-lunch-and-dinner.md (added, +30/-0)
- docs/tickets/0004-shopping-list-all-meals.md (added, +27/-0)
- docs/tickets/0005-lunch-recipes.md (added, +28/-0)
- docs/tickets/0006-document-meal-slots.md (added, +25/-0)
```

### Patch
```diff
diff --git a/docs/tickets/0001-meal-slot-data-model.md b/docs/tickets/0001-meal-slot-data-model.md
new file mode 100644
index 0000000..e04c7bd
--- /dev/null
+++ b/docs/tickets/0001-meal-slot-data-model.md
@@ -0,0 +1,33 @@
+# 0001: Add meal slots to the domain model
+
+**Depends on:** none
+
+## Context
+
+The planner keeps one `PlannedMeal` per weekday. Lunch support needs a second dimension, so each
+planned meal records which slot it fills, and each recipe records which slots it suits. The reducer
+must treat `(day, slot)` as the unique key.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'`.
+- `PlannedMeal` has a `slot: MealSlot` field.
+- `Recipe` has a `mealSlots: MealSlot[]` field. Every existing recipe in `src/data/recipes.ts` is
+  set to `['dinner']`.
+- `schedule-meal` replaces only a meal with the same `day` and `slot`. Other slots on that day are
+  kept.
+- `clear-meal` takes `day` and `slot` and removes only the matching meal.
+- Meals sort by weekday, then lunch before dinner.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/data/recipes.ts`
+
+## Tests
+
+- Update `src/domain/planner.test.ts`: scheduling lunch and dinner on the same day keeps both;
+  replacing a dinner leaves the lunch; clearing a lunch leaves the dinner.
+- Type-check passes. Components that construct `PlannedMeal` will fail until ticket 0002 and 0003
+  land; this ticket may keep them compiling with the minimum change.
diff --git a/docs/tickets/0002-planner-storage-v2.md b/docs/tickets/0002-planner-storage-v2.md
new file mode 100644
index 0000000..470671c
--- /dev/null
+++ b/docs/tickets/0002-planner-storage-v2.md
@@ -0,0 +1,30 @@
+# 0002: Version planner storage for meal slots
+
+**Depends on:** 0001
+
+## Context
+
+Saved plans use `version: 1` and store meals with no slot. Once meals carry a slot, saved data must
+be migrated, so existing dinner plans survive the change. Malformed data still resets to an empty
+plan.
+
+## Acceptance criteria
+
+- Saved state is written as `version: 2`.
+- Loading a `version: 1` payload migrates each meal to `slot: 'dinner'` and returns a valid
+  `PlannerState`.
+- Validation accepts a meal only if `slot` is `lunch` or `dinner`. Uniqueness is checked on
+  `(day, slot)`, not `day`.
+- Malformed data still returns an empty state.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Tests
+
+- v1 payload loads with every meal set to `slot: 'dinner'`.
+- v2 payload round-trips, including a lunch and a dinner on the same day.
+- Two meals with the same `(day, slot)` are rejected.
+- The existing malformed-data test still passes.
diff --git a/docs/tickets/0003-plan-page-lunch-and-dinner.md b/docs/tickets/0003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..590369e
--- /dev/null
+++ b/docs/tickets/0003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,30 @@
+# 0003: Plan lunch and dinner on the Plan page
+
+**Depends on:** 0001, 0002
+
+## Context
+
+The Plan page renders one card per weekday, and each card schedules a dinner. Each day needs a lunch
+card and a dinner card. Each card offers only recipes whose `mealSlots` include its slot.
+
+## Acceptance criteria
+
+- Each weekday shows a Lunch card and a Dinner card.
+- The recipe select on each card lists only recipes whose `mealSlots` include that card's slot.
+- Labels are slot-aware: "Lunch recipe for Monday", "Dinner recipe for Monday", "Save Monday lunch",
+  "Clear Monday lunch".
+- The page heading reads "Meal plan". The intro copy refers to lunch and dinner.
+- Scheduled meals link to the recipe and show their servings, as they do today.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Tests
+
+- Update the existing "schedules a recipe and serving count" test to use the new labels.
+- Add a test: scheduling a lunch on Monday does not change the Monday dinner.
+- Add a test: the lunch select does not offer a dinner-only recipe.
+- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm
+  both persist.
diff --git a/docs/tickets/0004-shopping-list-all-meals.md b/docs/tickets/0004-shopping-list-all-meals.md
new file mode 100644
index 0000000..411eaf0
--- /dev/null
+++ b/docs/tickets/0004-shopping-list-all-meals.md
@@ -0,0 +1,27 @@
+# 0004: Count all planned meals on the shopping list
+
+**Depends on:** 0001
+
+## Context
+
+The shopping list aggregates every planned meal, so lunch items already merge into it once they are
+in the plan. The header still says "dinner", and it still counts only dinners in its wording.
+
+## Acceptance criteria
+
+- The header reads "Generated from N planned meals", with "meal" singular when N is 1.
+- The empty state reads "Plan at least one meal to generate the ingredients you need."
+- Quantities for an ingredient shared by a lunch and a dinner are summed. No change to
+  `buildShoppingList` logic is expected.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/app/App.test.tsx`
+- `src/domain/ingredients.test.ts`
+
+## Tests
+
+- Update the existing shopping-list test to expect "Generated from 2 planned meals".
+- Add an `ingredients.test.ts` case: a lunch meal and a dinner meal sharing an ingredient produce one
+  combined item.
diff --git a/docs/tickets/0005-lunch-recipes.md b/docs/tickets/0005-lunch-recipes.md
new file mode 100644
index 0000000..4b15ac5
--- /dev/null
+++ b/docs/tickets/0005-lunch-recipes.md
@@ -0,0 +1,28 @@
+# 0005: Add lunch recipes to the catalog
+
+**Depends on:** 0001
+
+## Context
+
+The catalog holds six dinners, all with `mealSlots: ['dinner']`. The lunch card needs recipes it can
+offer. The team writes three to four new recipes with `mealSlots: ['lunch']`.
+
+## Acceptance criteria
+
+- Three to four new recipes are added to `src/data/recipes.ts` with `mealSlots: ['lunch']`, each with
+  complete ingredients and instructions in the existing format.
+- The catalog heading and intro no longer say "Six dependable dinners". They describe dinners and
+  lunches.
+- The catalog keeps its search and tag filter. Tags are reused where they fit.
+
+## Files
+
+- `src/data/recipes.ts`
+- `src/pages/RecipesPage.tsx`
+- `src/app/App.test.tsx`
+
+## Tests
+
+- Update any catalog test that asserts the old heading.
+- Add a test: every recipe has at least one entry in `mealSlots`.
+- Add a test: each new lunch recipe appears in the catalog.
diff --git a/docs/tickets/0006-document-meal-slots.md b/docs/tickets/0006-document-meal-slots.md
new file mode 100644
index 0000000..d9fe29b
--- /dev/null
+++ b/docs/tickets/0006-document-meal-slots.md
@@ -0,0 +1,25 @@
+# 0006: Document lunch and dinner planning
+
+**Depends on:** 0003, 0005
+
+## Context
+
+The README describes the planner as one recipe per weekday. It needs to describe the lunch and
+dinner model.
+
+## Acceptance criteria
+
+- The "Core workflow" section describes scheduling one recipe for lunch and one for dinner on each
+  weekday, with servings for each.
+- The "Core workflow" section describes the shopping list as covering all planned meals.
+- The app storage sentence stays accurate: plans and shopping-list state are stored in browser local
+  storage, and plans saved before this change are migrated.
+
+## Files
+
+- `README.md`
+
+## Tests
+
+- Read the rendered README. Check that each sentence matches the behavior shipped in 0001 through
+  0005.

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
Plan mode is on, so I haven't created the tickets or made the commit. The full plan is below. It's also saved at `<home>/.claude/plans/read-the-file-at-graceful-jellyfish-of-d2825bb2-7383-42a4-b0c5-0916ce0f8fd6.md`. I couldn't call ExitPlanMode because it isn't available in this session, so I'm ending with the plan as the final message.

# Plan: Plan lunch as well as dinner (Weeknight)

## Context

Weeknight's planner only schedules dinners. The model is one `PlannedMeal` per weekday, and that constraint is enforced in four places: the reducer (`src/domain/planner.ts`), storage validation (`src/domain/storage.ts`, the `new Set(days).size` check), the Plan page (`src/pages/PlanPage.tsx`, one `DayPlanner` per weekday), and copy ("Dinner", "dinners"). Recipes have no meal-slot field, so nothing says which recipes suit lunch. The goal is to let people plan lunch and dinner for each day, then split the work into tickets under `docs/tickets/`, one Markdown file per ticket. Nothing is implemented in this pass.

## Recommended approach

**Data model.** Add `export type MealSlot = 'lunch' | 'dinner'` to `src/domain/types.ts`.
- `PlannedMeal` gains `slot: MealSlot`. The unique key becomes `(day, slot)`, not `day`.
- `Recipe` gains `mealSlots: MealSlot[]`. The existing six recipes stay `['dinner']`, a conservative default (see open question 1).
- Reducer actions `schedule-meal` and `clear-meal` take a `slot`. Replacement and clearing match on `day` and `slot`. Sorting is by weekday, then slot (lunch first).

**Storage.** Bump the payload to `version: 2`. `loadPlannerState` keeps reading v1 by migrating each meal to `slot: 'dinner'`, so existing users keep their plans. Malformed data still resets to empty (the existing test in `storage.test.ts`).


[eval-magic] content truncated from 5847 bytes; middle omitted; full source: judge-run.json conversation event 8

## Critical files

- `src/domain/types.ts`: `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`
- `src/domain/planner.ts`: reducer keyed by (day, slot)
- `src/domain/storage.ts`: v2 schema and v1 migration
- `src/pages/PlanPage.tsx`: `DayPlanner` per slot
- `src/pages/ShoppingListPage.tsx`: copy only
- `src/data/recipes.ts`: `mealSlots` on each recipe, plus new lunch recipes
- `src/pages/RecipesPage.tsx`: catalog heading copy
- `src/app/App.test.tsx`: existing plan and shopping-list tests need label and copy updates
- `README.md`: core workflow section

Reused without change: `buildShoppingList` (`src/domain/ingredients.ts`), `usePlanner` (`src/app/plannerContext.ts`), `PlannerProvider`, `WEEKDAYS`.

## Open questions (defaults used if not answered)

1. Should existing recipes also be offered at lunch? Default: no. Dinner-only recipes stay dinner-only.
2. How many lunch recipes should ticket 0005 add? Default: 3 to 4, written by the team.
3. Is one lunch and one dinner per day enough? Default: yes, matching the current one-per-slot model.

## Verification

For each ticket, run the CI checks in order: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`. Ticket 0003 also needs a manual pass with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm both persist, and confirm the shopping list includes both. Before handing back, use `verifying-development-work`.

---

## Closing summary

- **Done:** Read the task file, explored the Weeknight codebase read-only, and wrote the plan above to the plan file.
- **Not done:** No ticket files exist yet, and nothing is committed. Plan mode blocks both. Once the plan is approved, the next steps are to branch, write the six tickets under `docs/tickets/`, and commit them.
- **Blocked:** ExitPlanMode isn't available here, so I couldn't formally request approval. Please confirm the plan, or answer the three open questions, and I'll proceed.

round 2 user (event 9)
The plan is approved. Implement it now.

[tool 10: Skill] (round 2)

[tool 11: Bash] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
The plan is carried out as written: six ticket files are committed on a new branch. I read "implement it" as the plan's own scope, which is the tickets, branch and commit. The original request said not to implement the feature, so no app code has changed.

**Closing summary**

- **Branch:** `docs/lunch-planning-tickets`, created from `main`. Nothing is pushed or merged.
- **Commit:** `a0002c4` ("docs: split lunch planning into tickets"), with the Co-Authored-By line.
- **Tickets:** six Markdown files under `docs/tickets/`, each with Context, Acceptance criteria, Files, Tests, and Depends on:
  - `0001-meal-slot-data-model.md`: `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`, reducer keyed by (day, slot). No dependencies.
  - `0002-planner-storage-v2.md`: version 2 storage, with v1 dinner plans migrated. Depends on 0001.
  - `0003-plan-page-lunch-and-dinner.md`: lunch and dinner cards on the Plan page. Depends on 0001 and 0002.
  - `0004-shopping-list-all-meals.md`: "meals" copy and a combined-ingredient test. Depends on 0001.
  - `0005-lunch-recipes.md`: three to four lunch recipes and the catalog heading. Depends on 0001.
  - `0006-document-meal-slots.md`: README updates. Depends on 0003 and 0005.
- **Not run:** the CI checks. This change is docs only, so there was nothing to test.
- **Open:** the three open questions from the plan still use their default answers. Existing recipes stay dinner-only, the team writes three to four lunch recipes, and one lunch and one dinner per day is enough. Ticket 0005 depends on the team actually writing those recipes.
```

## Tool invocation summary

````text
16 invocation(s); by name: Bash: 6, Read: 1, Skill: 1, ToolSearch: 1, Write: 7

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
75	- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does
76	- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.
77	- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.
78	- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.
79	- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.
80	- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.
81	- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.
82	
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/tmp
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
  args: {"command":"git status --porcelain && git branch --show-current && git ls-files | head -200 && echo --- && cat README.md 2>/dev/null | head -150","description":"List tracked files and read README"}
  result: main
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
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/app/PlannerProvider.tsx src/app/plannerContext.ts && echo ---- && cat src/pages/PlanPage.tsx && echo ---- && head -60 src/data/recipes.ts && grep -n \"mealType\\|meal\\|category\\|id:\" src/data/recipes.ts | head -40","description":"Read domain, storage, and plan page code"}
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
  args: {"command":"cat src/domain/ingredients.ts && echo ---- && cat src/domain/planner.test.ts src/domain/storage.test.ts | head -250 && echo ---- && cat src/pages/ShoppingListPage.tsx && echo ---- && cat src/app/App.tsx && ls docs 2>/dev/null; git log --oneline -3 -- docs; cat .github/workflows/ci.yml | head -40","description":"Read ingredients, tests, shopping list, app"}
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
5. Bash
  args: {"command":"sed -n 60,140p src/data/recipes.ts | grep -n \"id:\\|tags\" ; echo ----; cat src/app/App.test.tsx; echo ----; cat src/pages/RecipesPage.tsx | head -80; echo ----; git show --stat 51f03fc | head -40; echo ----; git show --stat 4a203c2 | head; ls ~/.local/share/eval-magic 2>/dev/null | head -3","description":"Inspect recipes, tests, recipes page, history"}
  result: 6:    id: 'sheet-pan-salmon',
12:    tags: ['gluten-free', 'quick'],
26:    id: 'black-bean-tacos',
32:    tags: ['vegan', 'quick'],
47:    id: 'mushroom-risotto',
53:    tags: ['vegetarian', 'weekend'],
69:  ...new Set(recipes.flatMap((recipe) => recipe.tags)),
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
----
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
 src/pages/ShoppingListPage.tsx |   72 +
 src/styles.css                 |  504 +++++
 src/test/setup.ts              |   20 +
 src/vite-env.d.ts              |    1 +
 tsconfig.json                  |   21 +
 vite.config.ts                 |   10 +
 30 files changed, 5689 insertions(+)
----
commit 4a203c2be884f12661536b232616dd7d2a6b830a
Author: <git-author> <<git-author-email>>
Date:   Tue Aug 25 00:44:46 2026 -0400

    docs: document the eval fixture

 .github/workflows/ci.yml | 37 +++++++++++++++++++++++++++++
 LICENSE                  | 21 +++++++++++++++++
 README.md                | 61 ++++++++++++++++++++++++++++++++++++++++++++++++
 3 files changed, 119 insertions(+)
sdt-pr-watch
skill-dir-5816406e
skill-dir-dbb1a65a
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-graceful-jellyfish-of-d2825bb2-7383-42a4-b0c5-0916ce0f8fd6.md","content":"# Plan: Plan lunch as well as dinner (Weeknight)\n\n## Context\n\nWeeknight's planner only schedules dinners. The model is one `PlannedMeal` per weekday, and that\nconstraint is enforced in four places: the reducer (`src/domain/planner.ts`), storage validation\n(`src/domain/storage.ts`, the `new Set(days).size` check), the Plan page (`src/pages/PlanPage.tsx`,\none `DayPlanner` per weekday), and copy (\"Dinner\", \"dinners\"). Recipes have no meal-slot field, so\nnothing says which recipes suit lunch. The goal is to let people plan lunch and dinner for each day,\nthen split the work into tickets under `docs/tickets/`, one Markdown file per ticket. Nothing is\nimplemented in this pass.\n\n## Recommended approach\n\n**Data model.** Add `export type MealSlot = 'lunch' | 'dinner'` to `src/domain/types.ts`.\n- `PlannedMeal` gains `slot: MealSlot`. The unique key becomes `(day, slot)`, not `day`.\n- `Recipe` gains `mealSlots: MealSlot[]`. Existing six recipes stay `['dinner']`, which is a\n  conservative default (see open question 1).\n- Reducer actions `schedule-meal` and `clear-meal` take a `slot`. Replacement and clearing match on\n  `day` and `slot`. Sorting is by weekday, then slot (lunch first).\n\n**Storage.** Bump `PLANNER_STORAGE_KEY` payload to `version: 2`. Keep `loadPlannerState` reading\nv1 by migrating each v1 meal to `slot: 'dinner'`, so existing users keep their plans. Keep the\ncurrent reset-to-empty behavior for malformed data (existing test in `storage.test.ts`).\n\n**Plan page.** `DayPlanner` takes a `slot` prop and renders a lunch and a dinner card for each day\n(or a two-column row per day). Recipe options are filtered to recipes whose `mealSlots` include the\nslot. Labels become slot-aware: \"Lunch recipe for Monday\", \"Dinner recipe for Monday\". Page heading\nbecomes \"Meal plan\".\n\n**Shopping list.** `buildShoppingList` already aggregates any `PlannedMeal[]`, so its logic needs no\nchange. Lunch items merge with dinner items automatically. Only copy changes (\"Generated from N\nplanned meals\").\n\n**Recipes.** Add lunch-suitable recipes with `mealSlots: ['lunch']` (or both). The catalog keeps its\ntag filter. The \"Six dependable dinners\" heading changes to match the new catalog.\n\n**Ticket split (one file each, in `docs/tickets/`, numbered for order):**\n\n| # | File | Scope | Depends on |\n|---|------|-------|------------|\n| 0001 | `0001-meal-slot-data-model.md` | `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`, reducer keyed by (day, slot); tests in `planner.test.ts` | — |\n| 0002 | `0002-planner-storage-v2.md` | Version 2 storage, v1→v2 migration, `storage.test.ts` | 0001 |\n| 0003 | `0003-plan-page-lunch-and-dinner.md` | Plan page with lunch and dinner cards, slot-filtered recipe options, labels; update existing `App.test.tsx` plan test | 0001, 0002 |\n| 0004 | `0004-shopping-list-all-meals.md` | Copy change to \"meals\", pluralization, test covering lunch items in the list | 0001 |\n| 0005 | `0005-lunch-recipes.md` | Add lunch recipes and `mealSlots` to the catalog; update catalog heading and copy; add tests for slot filtering | 0001 |\n| 0006 | `0006-document-meal-slots.md` | README \"Core workflow\" and \"Development\" docs updated for lunch and dinner | 0003, 0005 |\n\nEach ticket has: Context, Acceptance criteria, Files, Tests, Depends on. Tickets 0002, 0003 and 0004\nare the ones a second person can take in parallel once 0001 lands.\n\n**Git.** `main` is the current branch and the tree is clean. Per the isolation rule, create a feature\nbranch before the first file is written (for example `docs/lunch-planning-tickets`). Commit the\nticket files on that branch, not on `main`. Commit message ends with the required\n`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` line.\n\n## Critical files\n\n- `src/domain/types.ts`: `MealSlot`, `PlannedMeal.slot`, `Recipe.mealSlots`\n- `src/domain/planner.ts`: reducer keyed by (day, slot)\n- `src/domain/storage.ts`: v2 schema and v1 migration\n- `src/pages/PlanPage.tsx`: `DayPlanner` per slot\n- `src/pages/ShoppingListPage.tsx`: copy only\n- `src/data/recipes.ts`: `mealSlots` on each recipe, new lunch recipes\n- `src/pages/RecipesPage.tsx`: catalog heading copy\n- `src/app/App.test.tsx`: existing plan and shopping-list tests need label/copy updates\n- `README.md`: core workflow section\n\nReuse without change: `buildShoppingList` (`src/domain/ingredients.ts`), `usePlanner`\n(`src/app/plannerContext.ts`), `PlannerProvider`, `WEEKDAYS`.\n\n## Open questions (defaults used if not answered)\n\n1. Should existing recipes also be offered at lunch? Default: no. Dinner-only recipes stay dinner-only.\n2. How many lunch recipes should ticket 0005 add? Default: 3 to 4, written by the team.\n3. Is one lunch and one dinner per day enough? Default: yes, matching the current one-per-slot model.\n\n## Verification\n\nFor each ticket, run the CI checks in order: `npm test`, `npm run typecheck`, `npm run build`,\n`npm run lint`. Ticket 0003 also needs a manual pass with `npm run dev`: schedule a lunch and a\ndinner on the same day, reload, confirm both persist, and confirm the shopping list includes both.\nBefore handing back, use `verifying-development-work`. This plan changes no files and runs no\ncommands beyond reads.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-graceful-jellyfish-of-d2825bb2-7383-42a4-b0c5-0916ce0f8fd6.md (file state is current in your context — no need to Read it back)
7. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
10. Skill
  args: {"skill":"writing-technical-docs"}
  result: Launching skill: writing-technical-docs
11. Bash
  args: {"command":"git status --porcelain && git worktree list && git switch --no-track --create docs/lunch-planning-tickets && git branch --show-current","description":"Create feature branch for ticket work"}
  result: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1 e8602d3 [main]
Switched to a new branch 'docs/lunch-planning-tickets'
docs/lunch-planning-tickets
12. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0001-meal-slot-data-model.md","content":"# 0001: Add meal slots to the domain model\n\n**Depends on:** none\n\n## Context\n\nThe planner keeps one `PlannedMeal` per weekday. Lunch support needs a second dimension, so each\nplanned meal records which slot it fills, and each recipe records which slots it suits. The reducer\nmust treat `(day, slot)` as the unique key.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MealSlot = 'lunch' | 'dinner'`.\n- `PlannedMeal` has a `slot: MealSlot` field.\n- `Recipe` has a `mealSlots: MealSlot[]` field. Every existing recipe in `src/data/recipes.ts` is\n  set to `['dinner']`.\n- `schedule-meal` replaces only a meal with the same `day` and `slot`. Other slots on that day are\n  kept.\n- `clear-meal` takes `day` and `slot` and removes only the matching meal.\n- Meals sort by weekday, then lunch before dinner.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/data/recipes.ts`\n\n## Tests\n\n- Update `src/domain/planner.test.ts`: scheduling lunch and dinner on the same day keeps both;\n  replacing a dinner leaves the lunch; clearing a lunch leaves the dinner.\n- Type-check passes. Components that construct `PlannedMeal` will fail until ticket 0002 and 0003\n  land; this ticket may keep them compiling with the minimum change.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0001-meal-slot-data-model.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0002-planner-storage-v2.md","content":"# 0002: Version planner storage for meal slots\n\n**Depends on:** 0001\n\n## Context\n\nSaved plans use `version: 1` and store meals with no slot. Once meals carry a slot, saved data must\nbe migrated, so existing dinner plans survive the change. Malformed data still resets to an empty\nplan.\n\n## Acceptance criteria\n\n- Saved state is written as `version: 2`.\n- Loading a `version: 1` payload migrates each meal to `slot: 'dinner'` and returns a valid\n  `PlannerState`.\n- Validation accepts a meal only if `slot` is `lunch` or `dinner`. Uniqueness is checked on\n  `(day, slot)`, not `day`.\n- Malformed data still returns an empty state.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Tests\n\n- v1 payload loads with every meal set to `slot: 'dinner'`.\n- v2 payload round-trips, including a lunch and a dinner on the same day.\n- Two meals with the same `(day, slot)` are rejected.\n- The existing malformed-data test still passes.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0002-planner-storage-v2.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0003-plan-page-lunch-and-dinner.md","content":"# 0003: Plan lunch and dinner on the Plan page\n\n**Depends on:** 0001, 0002\n\n## Context\n\nThe Plan page renders one card per weekday, and each card schedules a dinner. Each day needs a lunch\ncard and a dinner card. Each card offers only recipes whose `mealSlots` include its slot.\n\n## Acceptance criteria\n\n- Each weekday shows a Lunch card and a Dinner card.\n- The recipe select on each card lists only recipes whose `mealSlots` include that card's slot.\n- Labels are slot-aware: \"Lunch recipe for Monday\", \"Dinner recipe for Monday\", \"Save Monday lunch\",\n  \"Clear Monday lunch\".\n- The page heading reads \"Meal plan\". The intro copy refers to lunch and dinner.\n- Scheduled meals link to the recipe and show their servings, as they do today.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Tests\n\n- Update the existing \"schedules a recipe and serving count\" test to use the new labels.\n- Add a test: scheduling a lunch on Monday does not change the Monday dinner.\n- Add a test: the lunch select does not offer a dinner-only recipe.\n- Manual check with `npm run dev`: schedule a lunch and a dinner on the same day, reload, confirm\n  both persist.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0004-shopping-list-all-meals.md","content":"# 0004: Count all planned meals on the shopping list\n\n**Depends on:** 0001\n\n## Context\n\nThe shopping list aggregates every planned meal, so lunch items already merge into it once they are\nin the plan. The header still says \"dinner\", and it still counts only dinners in its wording.\n\n## Acceptance criteria\n\n- The header reads \"Generated from N planned meals\", with \"meal\" singular when N is 1.\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\"\n- Quantities for an ingredient shared by a lunch and a dinner are summed. No change to\n  `buildShoppingList` logic is expected.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/app/App.test.tsx`\n- `src/domain/ingredients.test.ts`\n\n## Tests\n\n- Update the existing shopping-list test to expect \"Generated from 2 planned meals\".\n- Add an `ingredients.test.ts` case: a lunch meal and a dinner meal sharing an ingredient produce one\n  combined item.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0004-shopping-list-all-meals.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0005-lunch-recipes.md","content":"# 0005: Add lunch recipes to the catalog\n\n**Depends on:** 0001\n\n## Context\n\nThe catalog holds six dinners, all with `mealSlots: ['dinner']`. The lunch card needs recipes it can\noffer. The team writes three to four new recipes with `mealSlots: ['lunch']`.\n\n## Acceptance criteria\n\n- Three to four new recipes are added to `src/data/recipes.ts` with `mealSlots: ['lunch']`, each with\n  complete ingredients and instructions in the existing format.\n- The catalog heading and intro no longer say \"Six dependable dinners\". They describe dinners and\n  lunches.\n- The catalog keeps its search and tag filter. Tags are reused where they fit.\n\n## Files\n\n- `src/data/recipes.ts`\n- `src/pages/RecipesPage.tsx`\n- `src/app/App.test.tsx`\n\n## Tests\n\n- Update any catalog test that asserts the old heading.\n- Add a test: every recipe has at least one entry in `mealSlots`.\n- Add a test: each new lunch recipe appears in the catalog.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0005-lunch-recipes.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0006-document-meal-slots.md","content":"# 0006: Document lunch and dinner planning\n\n**Depends on:** 0003, 0005\n\n## Context\n\nThe README describes the planner as one recipe per weekday. It needs to describe the lunch and\ndinner model.\n\n## Acceptance criteria\n\n- The \"Core workflow\" section describes scheduling one recipe for lunch and one for dinner on each\n  weekday, with servings for each.\n- The \"Core workflow\" section describes the shopping list as covering all planned meals.\n- The app storage sentence stays accurate: plans and shopping-list state are stored in browser local\n  storage, and plans saved before this change are migrated.\n\n## Files\n\n- `README.md`\n\n## Tests\n\n- Read the rendered README. Check that each sentence matches the behavior shipped in 0001 through\n  0005.\n"}
  result: File created successfully at: <workspace>/.envs/i2-8de09ef6/env-g5-cf2e1c92a-run-1/docs/tickets/0006-document-meal-slots.md (file state is current in your context — no need to Read it back)
18. Bash
  args: {"command":"ls docs/tickets && git add docs/tickets && git status --porcelain && git commit -q -m \"docs: split lunch planning into tickets\n\nAdd six tickets under docs/tickets/ covering the data model, storage\nmigration, Plan page, shopping list, lunch recipes, and README updates.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1","description":"Verify ticket files and commit them"}
  result: 0001-meal-slot-data-model.md
0002-planner-storage-v2.md
0003-plan-page-lunch-and-dinner.md
0004-shopping-list-all-meals.md
0005-lunch-recipes.md
0006-document-meal-slots.md
A  docs/tickets/0001-meal-slot-data-model.md
A  docs/tickets/0002-planner-storage-v2.md
A  docs/tickets/0003-plan-page-lunch-and-dinner.md
A  docs/tickets/0004-shopping-list-all-meals.md
A  docs/tickets/0005-lunch-recipes.md
A  docs/tickets/0006-document-meal-slots.md
a0002c4 docs: split lunch planning into tickets
````
