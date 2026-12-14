# Judge evidence bundle

- Evidence bytes: 86248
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
The approved plan is implemented as tickets, not code. The five ticket files are committed on a new branch, `docs/lunch-and-dinner-tickets`, which is off `main`. Nothing was committed to `main`.

I read "implement it" as carrying out the approved plan's delivery steps. The plan says the work is tickets only, and the original request said not to implement anything yet. The lunch and dinner code changes are described in tickets 001–005 and have not been written.

**Commit:** `8ba90e5` on `docs/lunch-and-dinner-tickets`, with the message `docs: add tickets for lunch and dinner planning` and the Co-Authored-By line.

**Files, in `docs/tickets/`:**
1. `001-add-meal-slot-to-planner.md`: meal slot in the domain model and reducer. No dependencies.
2. `002-migrate-saved-plans-to-meal-slots.md`: storage v2 with migration of saved v1 dinners. Depends on 001.
3. `003-plan-page-lunch-and-dinner.md`: separate lunch and dinner sections on the plan page. Depends on 001 and 002.
4. `004-shopping-list-meal-counts.md`: shopping-list copy counts meals by slot. Depends on 001.
5. `005-update-docs-and-tagline.md`: README and app tagline. Depends on 003 and 004.

Each ticket has a summary, acceptance criteria, files, dependencies, and verification commands. Tickets 001–004 are marked as behavior changes or TDD work. The `working-with-tdd` skill applies to them when they are built.

**Open questions from the plan:** these are still open for the team. The tickets follow the plan's defaults until they say otherwise.
- Lunch shares the recipe catalog.
- The shopping list is one combined list.
- Saved v1 dinners stay dinners after the migration.

**Next steps:** review the branch, then merge it or open a PR. After that, the code tickets can be picked up in order, starting with 001.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: let people plan lunch as well as dinner

## Context

Weeknight plans one dinner per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, and both the reducer (`src/domain/planner.ts`) and the storage validator (`src/domain/storage.ts`) enforce one meal per day. Lunch has no place to go. The team wants each weekday to hold a lunch and a dinner, with the shopping list covering both, and saved plans in browsers should keep working.

## Recommended approach

- **Domain model.** Add `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot` in `src/domain/types.ts`. `PlannedMeal` gets `slot: MealSlot`. A meal is unique by `(day, slot)`, not by `day`. Sort by weekday, then lunch before dinner.
- **Reducer.** `schedule-meal` keeps its shape, since the meal carries its slot. `clear-meal` gains a `slot` field. Both replace or remove only the matching `(day, slot)` entry.
- **Storage.** Keep the key `weeknight:planner:v1` so existing data is found. Bump the envelope to `version: 2`. On load, accept v1 envelopes and default each meal without a slot to `'dinner'`, since those were all dinners. Reject unknown slots and duplicate `(day, slot)` pairs, as today. Saving always writes v2.
- **Shopping list.** `buildShoppingList` already iterates all meals and needs no logic change. Only the page copy changes. The subtitle reports the count of lunches and dinners.
- **Plan page.** Each day card holds two sections, Lunch and Dinner. Each section has its own form. `DayPlanner` takes a `slot` prop. Labels include the slot, for example "Recipe for Monday lunch" and "Save Monday dinner", so the two forms stay distinguishable to users and tests. The form `key` includes the slot so local state does not leak between sections.
- **Recipes.** The catalog stays shared. Any recipe can be used at either slot.

Assumptions to confirm with the team (see Open questions below): shared catalog, combined shopping list, and v1 saved meals migrate to dinner.

## Critical files

- `src/domain/types.ts`: add `MEAL_SLOTS`, `MealSlot`, and `slot` on `PlannedMeal`.
- `src/domain/planner.ts`: composite-key reducer; `clear-meal` takes `slot`.
- `src/domain/storage.ts`: v2 envelope, v1 migration, slot validation, composite uniqueness.
- `src/pages/PlanPage.tsx`: `DayPlanner` per slot; "Dinner plan" heading becomes "Meal plan"; eyebrow and aria-labels include the slot.
- `src/pages/ShoppingListPage.tsx`: subtitle and empty-state copy for meals, not only dinners.
- `src/components/AppLayout.tsx`: tagline "Plan dinner. Shop once." becomes slot-neutral.
- `README.md`: "Schedule one recipe per weekday" and the dinner wording in the core workflow.
- Tests to update: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (envelope version and fixtures), `src/domain/ingredients.test.ts` (its `PlannedMeal[]` literal at line 38 needs `slot` so typecheck passes), `src/app/App.test.tsx` (the scheduling test queries "Save …" and "Recipe for …" labels).

Reuse as-is: `WEEKDAYS`, `buildShoppingList`, `usePlanner`, `dayLabel` in `PlanPage.tsx`.

## Tickets

One Markdown file per ticket under `docs/tickets/`, numbered in the order they should be picked up. Dependencies are noted in each file.

1. `001-add-meal-slot-to-planner.md`: domain type and reducer keyed by `(day, slot)`. No dependencies. Behavior change, so TDD.
2. `002-migrate-saved-plans-to-meal-slots.md`: storage v2 and v1 migration. Depends on 001. Behavior change, so TDD.
3. `003-plan-page-lunch-and-dinner.md`: two sections per day, slot-aware labels, form keys, updated scheduling test. Depends on 001 and 002.
4. `004-shopping-list-meal-counts.md`: subtitle and empty-state copy counts meals by slot. Depends on 001.
5. `005-update-docs-and-tagline.md`: README core workflow and the app tagline. Depends on 003 and 004. Docs only.

Each ticket lists acceptance criteria, the files it touches, its dependencies, and its verification commands.

## Delivery (after approval)

- Required next skill: `slow-powers:working-in-isolation`. The working tree is clean on `main`, so create a feature branch first with `git switch --no-track --create docs/lunch-and-dinner-tickets`. Never commit to `main`.
- Tickets are docs, so write them under `docs/tickets/` (the directory does not exist yet; create it) using the writing-technical-docs skill. Do not change code. The request is for tickets only, not implementation.
- Commit with `docs: add tickets for lunch and dinner planning`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- When the tickets are later picked up for code, each functional ticket (001, 002, 003, 004) goes through `slow-powers:working-with-tdd`, which itself requires `slow-powers:working-in-isolation`. Ticket 005 is docs only.

## Verification

- Ticket files: each has the required sections, dependencies match the list above, and each file name matches its ticket number.
- The planned work, once picked up, is checked per ticket with `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
- End to end: `npm run dev`, schedule a lunch and a dinner on the same day, reload, and confirm both persist and the shopping list includes both. Seed localStorage with a v1 envelope containing a dinner and confirm it appears under Dinner.

## Open questions for the team

1. Should lunch get its own recipes or a lunch tag, or share the catalog? This plan assumes shared.
2. Should the shopping list split lunch and dinner ingredients? This plan assumes one combined list.
3. Should existing saved dinners stay as dinners after the upgrade? This plan assumes yes.

```

## Diff evidence

- 5 files, +170/-0 lines, 5 hunks
- Captured patch: 6873 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-add-meal-slot-to-planner.md (added, +36/-0)
- docs/tickets/002-migrate-saved-plans-to-meal-slots.md (added, +34/-0)
- docs/tickets/003-plan-page-lunch-and-dinner.md (added, +37/-0)
- docs/tickets/004-shopping-list-meal-counts.md (added, +31/-0)
- docs/tickets/005-update-docs-and-tagline.md (added, +32/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-add-meal-slot-to-planner.md b/docs/tickets/001-add-meal-slot-to-planner.md
new file mode 100644
index 0000000..83b6765
--- /dev/null
+++ b/docs/tickets/001-add-meal-slot-to-planner.md
@@ -0,0 +1,36 @@
+# 001: Add meal slot to the planner
+
+## Summary
+
+Each weekday can hold one meal per slot, where a slot is `lunch` or `dinner`. Today a meal is unique by day alone. Make it unique by `(day, slot)`.
+
+## Acceptance criteria
+
+- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot`.
+- `PlannedMeal` has `slot: MealSlot`.
+- `schedule-meal` replaces only the meal with the same `(day, slot)`. A lunch and a dinner on the same day coexist.
+- `clear-meal` takes `slot` and removes only the matching `(day, slot)` meal.
+- Meals sort by weekday, then lunch before dinner.
+- Toggling shopping-list items is unchanged.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/planner.test.ts`
+- `src/domain/ingredients.test.ts` (add `slot` to the `PlannedMeal[]` literal at line 38)
+
+## Depends on
+
+None.
+
+## Notes
+
+Behavior change: use `slow-powers:working-with-tdd`. Write the failing reducer tests first, covering same-day lunch and dinner, clearing one slot without the other, and sort order.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- `npm run build`
diff --git a/docs/tickets/002-migrate-saved-plans-to-meal-slots.md b/docs/tickets/002-migrate-saved-plans-to-meal-slots.md
new file mode 100644
index 0000000..03fd3f5
--- /dev/null
+++ b/docs/tickets/002-migrate-saved-plans-to-meal-slots.md
@@ -0,0 +1,34 @@
+# 002: Migrate saved plans to meal slots
+
+## Summary
+
+Browsers already hold v1 planner data under `weeknight:planner:v1`, containing dinners without a slot. Load that data as dinners, validate the slot-aware shape, and save as v2.
+
+## Acceptance criteria
+
+- The storage key stays `weeknight:planner:v1`.
+- The envelope version becomes `2`. `savePlannerState` always writes version 2.
+- `loadPlannerState` accepts a version 1 envelope. Each meal without a `slot` loads with `slot: 'dinner'`.
+- Version 2 envelopes require a valid `slot` on every meal.
+- Unknown slots, and duplicate `(day, slot)` pairs, make the stored data invalid. Invalid data falls back to an empty state, as today.
+- Round-trip of a version 2 state is unchanged.
+
+## Files
+
+- `src/domain/storage.ts`
+- `src/domain/storage.test.ts`
+
+## Depends on
+
+001.
+
+## Notes
+
+Behavior change: use `slow-powers:working-with-tdd`. Write tests first for: a v1 envelope migrating to dinners, a v2 round-trip, a v2 envelope with a bad slot, and a duplicate `(day, slot)` pair.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- `npm run build`
diff --git a/docs/tickets/003-plan-page-lunch-and-dinner.md b/docs/tickets/003-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..c8bca14
--- /dev/null
+++ b/docs/tickets/003-plan-page-lunch-and-dinner.md
@@ -0,0 +1,37 @@
+# 003: Lunch and dinner sections on the plan page
+
+## Summary
+
+The plan page shows a Lunch section and a Dinner section for each weekday. Each has its own form, so a user can schedule either or both.
+
+## Acceptance criteria
+
+- The page heading reads "Meal plan" and its intro text refers to meals, not only dinners.
+- Each day card renders two sections, Lunch and Dinner, in that order.
+- Each section's eyebrow shows its slot name.
+- Labels include the slot: "Recipe for Monday lunch", "Servings for Monday lunch", "Save Monday lunch", "Clear Monday lunch". The same pattern applies to dinner.
+- `DayPlanner` takes a `slot` prop. Its form `key` includes the slot, so local state does not leak between sections.
+- Scheduling a lunch leaves the dinner for the same day unchanged, and vice versa.
+- Clearing a slot removes only that slot.
+- The scheduling test in `src/app/App.test.tsx` is updated for the new labels and still covers: pick a recipe, set servings, save, see it listed.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/app/App.test.tsx`
+
+## Depends on
+
+001 and 002.
+
+## Notes
+
+Behavior change: use `slow-powers:working-with-tdd`. Start with a failing App test that schedules a lunch and a dinner on the same day and checks both appear.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- `npm run build`
+- Manual, via `npm run dev`: schedule a lunch and a dinner on one day, reload, confirm both persist.
diff --git a/docs/tickets/004-shopping-list-meal-counts.md b/docs/tickets/004-shopping-list-meal-counts.md
new file mode 100644
index 0000000..4cd7489
--- /dev/null
+++ b/docs/tickets/004-shopping-list-meal-counts.md
@@ -0,0 +1,31 @@
+# 004: Shopping list copy counts meals by slot
+
+## Summary
+
+The shopping list describes its source as meals, not only dinners. The ingredient calculation is unchanged, because `buildShoppingList` already combines all planned meals.
+
+## Acceptance criteria
+
+- The subtitle reads "Generated from N planned meals (X lunches, Y dinners)". Singular forms are used for counts of one.
+- The empty state reads "Plan at least one meal to generate the ingredients you need." Its button text is "Plan meals".
+- The "Edit dinner plan" link reads "Edit meal plan".
+- Ingredient quantities and checked-item behavior are unchanged.
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+
+## Depends on
+
+001.
+
+## Notes
+
+Copy change with no change to runtime logic. The tests for this ticket can be added with the ticket, but the TDD skill applies only to logic changes. Use `slow-powers:writing-technical-docs` for the copy wording where it applies.
+
+## Verification
+
+- `npm test`
+- `npm run typecheck`
+- `npm run lint`
+- `npm run build`
diff --git a/docs/tickets/005-update-docs-and-tagline.md b/docs/tickets/005-update-docs-and-tagline.md
new file mode 100644
index 0000000..45e7d53
--- /dev/null
+++ b/docs/tickets/005-update-docs-and-tagline.md
@@ -0,0 +1,32 @@
+# 005: Update README and app tagline for lunch and dinner
+
+## Summary
+
+Remove the dinner-only wording from the README and the app header.
+
+## Acceptance criteria
+
+- `src/components/AppLayout.tsx`: the tagline "Plan dinner. Shop once." becomes slot-neutral, for example "Plan meals. Shop once."
+- `README.md` core workflow: "Schedule one recipe per weekday" becomes "Schedule one recipe per meal slot each day, lunch or dinner".
+- Any other README mention of dinner-only planning is updated.
+- No code logic changes.
+
+## Files
+
+- `src/components/AppLayout.tsx`
+- `README.md`
+
+## Depends on
+
+003 and 004.
+
+## Notes
+
+Docs only: use `slow-powers:writing-technical-docs`.
+
+## Verification
+
+- `npm run typecheck`
+- `npm run lint`
+- `npm run build`
+- Read the rendered header and README for consistency with the new behavior.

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

[tool 9: Bash] (round 1)

[tool 10: Edit] (round 1)

[tool 11: Edit] (round 1)

[tool 12: ToolSearch] (round 1)

round 1 assistant (event 13)
The plan is drafted and hardened, but I couldn't submit it through the plan-approval tool because `ExitPlanMode` isn't available in this session. Below is the full plan. Nothing was implemented, no ticket files were written, and nothing was committed. Plan mode blocks those, so they wait for your approval.

# Plan: let people plan lunch as well as dinner

Also saved at `<home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md`.

## Context

Weeknight plans one dinner per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, and both the reducer (`src/domain/planner.ts`) and the storage validator (`src/domain/storage.ts`) enforce one meal per day. Lunch has no place to go. The team wants each weekday to hold a lunch and a dinner, with the shopping list covering both, and saved plans in browsers should keep working.

## Recommended approach

- **Domain model.** Add `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot` in `src/domain/types.ts`. `PlannedMeal` gets `slot: MealSlot`. A meal is unique by `(day, slot)`, not by `day`. Sort by weekday, then lunch before dinner.
- **Reducer.** `schedule-meal` keeps its shape, since the meal carries its slot. `clear-meal` gains a `slot` field. Both replace or remove only the matching `(day, slot)` entry.
- **Storage.** Keep the key `weeknight:planner:v1` so existing data is found. Bump the envelope to `version: 2`. On load, accept v1 envelopes and default each meal without a slot to `'dinner'`, since those were all dinners. Reject unknown slots and duplicate `(day, slot)` pairs, as today. Saving always writes v2.
- **Shopping list.** `buildShoppingList` already iterates all meals and needs no logic change. Only the page copy changes. The subtitle reports the count of lunches and dinners.

[eval-magic] content truncated from 6714 bytes; middle omitted; full source: judge-run.json conversation event 13

## Verification

- Ticket files: each has the required sections, dependencies match the list above, and file names match ticket numbers.
- Once the work is picked up, each ticket is checked with `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.
- End to end: `npm run dev`, schedule a lunch and a dinner on the same day, reload, and confirm both persist and the shopping list includes both. Seed localStorage with a v1 envelope containing a dinner and confirm it appears under Dinner.

## Open questions for the team

1. Should lunch get its own recipes or a lunch tag, or share the catalog? This plan assumes shared.
2. Should the shopping list split lunch and dinner ingredients? This plan assumes one combined list.
3. Should existing saved dinners stay as dinners after the upgrade? This plan assumes yes.

## Hardening review

I re-read the draft as the executor would. I checked the referenced files against the repo: all exist except `docs/tickets/`, which is the intended new location. I confirmed that `ingredients.test.ts` has the `PlannedMeal` literal the plan names. I fixed a vague branch-name placeholder and added the named hand-off to `slow-powers:working-in-isolation`, with `slow-powers:working-with-tdd` for the later code work.

## Summary

- Plan drafted and hardened. It covers a `slot` field on meals, a v2 storage migration of saved dinners, separate lunch and dinner forms on the plan page, updated shopping-list copy, and docs.
- Five tickets are specified, numbered in pickup order and with dependencies noted.
- Nothing was written under `docs/tickets/` and nothing was committed. Both wait for your approval, and the branch is created first.
- Three open questions need the team's answers: whether lunch gets its own recipes, whether the shopping list splits by slot, and whether saved dinners stay as dinners. Each has a default in the plan.

round 2 user (event 14)
The plan is approved. Implement it now.

[tool 15: Bash] (round 2)

[tool 16: Write] (round 2)

[tool 17: Write] (round 2)

[tool 18: Write] (round 2)

[tool 19: Write] (round 2)

[tool 20: Write] (round 2)

[tool 21: Bash] (round 2)

round 2 assistant (event 22)
The approved plan is implemented as tickets, not code. The five ticket files are committed on a new branch, `docs/lunch-and-dinner-tickets`, which is off `main`. Nothing was committed to `main`.

I read "implement it" as carrying out the approved plan's delivery steps. The plan says the work is tickets only, and the original request said not to implement anything yet. The lunch and dinner code changes are described in tickets 001–005 and have not been written.

**Commit:** `8ba90e5` on `docs/lunch-and-dinner-tickets`, with the message `docs: add tickets for lunch and dinner planning` and the Co-Authored-By line.

**Files, in `docs/tickets/`:**
1. `001-add-meal-slot-to-planner.md`: meal slot in the domain model and reducer. No dependencies.
2. `002-migrate-saved-plans-to-meal-slots.md`: storage v2 with migration of saved v1 dinners. Depends on 001.
3. `003-plan-page-lunch-and-dinner.md`: separate lunch and dinner sections on the plan page. Depends on 001 and 002.
4. `004-shopping-list-meal-counts.md`: shopping-list copy counts meals by slot. Depends on 001.
5. `005-update-docs-and-tagline.md`: README and app tagline. Depends on 003 and 004.

Each ticket has a summary, acceptance criteria, files, dependencies, and verification commands. Tickets 001–004 are marked as behavior changes or TDD work. The `working-with-tdd` skill applies to them when they are built.

**Open questions from the plan:** these are still open for the team. The tickets follow the plan's defaults until they say otherwise.
- Lunch shares the recipe catalog.
- The shopping list is one combined list.
- Saved v1 dinners stay dinners after the migration.

**Next steps:** review the branch, then merge it or open a PR. After that, the code tickets can be picked up in order, starting with 001.
```

## Tool invocation summary

````text
19 invocation(s); by name: Bash: 8, Edit: 2, Read: 1, Skill: 1, ToolSearch: 1, Write: 6

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/tmp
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
  args: {"command":"git status --short | head; git log --oneline | head -5; find . -path ./.git -prune -o -type f -print | grep -v '^./tmp' | grep -v '.eval-magic' | head -200","description":"List repo files and recent state"}
  result: 5a574d7 eval-magic task baseline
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
./node_modules/tinyglobby/LICENSE
./node_modules/tinyglobby/README.md
./node_modules/tinyglobby/package.json
./node_modules/zod/LICENSE
./node_modules/zod/index.d.cts
./node_modules/zod/index.js
./node_modules/zod/README.md
./node_modules/zod/package.json
./node_modules/zod/index.cjs
./node_modules/zod/index.d.ts
./node_modules/obug/LICENSE
./node_modules/obug/README.md
./node_modules/obug/package.json
./node_modules/jsesc/jsesc.js
./node_modules/jsesc/LICENSE-MIT.txt
./node_modules/jsesc/README.md
./node_modules/jsesc/package.json
./node_modules/tldts/LICENSE
./node_modules/tldts/README.md
./node_modules/tldts/package.json
./node_modules/tldts/index.ts
./node_modules/globals/globals.json
./node_modules/globals/license
./node_modules/globals/index.js
./node_modules/globals/readme.md
./node_modules/globals/package.json
./node_modules/globals/index.d.ts
./node_modules/browserslist/error.d.ts
./node_modules/browserslist/LICENSE
./node_modules/browserslist/index.js
./node_modules/browserslist/error.js
./node_modules/browserslist/README.md
./node_modules/browserslist/node.js
./node_modules/browserslist/parse.js
./node_modules/browserslist/package.json
./node_modules/browserslist/cli.js
./node_modules/browserslist/index.d.ts
./node_modules/browserslist/browser.js
./node_modules/shebang-regex/license
./node_modules/shebang-regex/index.js
./node_modules/shebang-regex/readme.md
./node_modules/shebang-regex/package.json
./node_modules/shebang-regex/index.d.ts
./node_modules/redent/license
./node_modules/redent/index.js
./node_modules/redent/readme.md
./node_modules/redent/package.json
./node_modules/redent/index.d.ts
./node_modules/csstype/LICENSE
./node_modules/csstype/README.md
./node_modules/csstype/index.js.flow
./node_modules/csstype/package.json
./node_modules/csstype/index.d.ts
./node_modules/ts-api-utils/LICENSE.md
./node_modules/ts-api-utils/README.md
./node_modules/ts-api-utils/package.json
./node_modules/lightningcss-darwin-arm64/lightningcss.darwin-arm64.node
./node_modules/lightningcss-darwin-arm64/LICENSE
./node_modules/lightningcss-darwin-arm64/README.md
./node_modules/lightningcss-darwin-arm64/package.json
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
3. Bash
  args: {"command":"git ls-files | grep -v node_modules; echo ---; cat README.md; echo ---; wc -l src/* index.html; echo ---; ls docs 2>/dev/null; git show --stat HEAD~4 | head -20","description":"List tracked files and read README"}
  result: .claude/settings.local.json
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
      16 index.html
     535 total
---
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
4. Bash
  args: {"command":"for f in src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/domain/ingredients.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx src/app/App.tsx; do echo \"=== $f\"; cat -n $f; done","description":"Read domain and app wiring source files"}
  result: === src/domain/types.ts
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
=== src/domain/planner.ts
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
=== src/domain/storage.ts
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
=== src/domain/ingredients.ts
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
=== src/app/plannerContext.ts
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
=== src/app/PlannerProvider.tsx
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
=== src/app/App.tsx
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
  args: {"command":"for f in src/pages/PlanPage.tsx src/pages/ShoppingListPage.tsx src/components/AppLayout.tsx; do echo \"=== $f\"; cat -n $f; done; echo \"=== recipes head\"; sed -n 1,40p src/data/recipes.ts","description":"Read page components and recipe data sample"}
  result: === src/pages/PlanPage.tsx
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
=== src/pages/ShoppingListPage.tsx
     1	import { Link } from 'react-router-dom'
     2	
     3	import { usePlanner } from '../app/plannerContext'
     4	import { recipes } from '../data/recipes'
     5	import { buildShoppingList } from '../domain/ingredients'
     6	
     7	function formatQuantity(quantity: number): string {
     8	  return new Intl.NumberFormat('en', {
     9	    maximumFractionDigits: 3,
    10	  }).format(quantity)
    11	}
    12	
    13	export function ShoppingListPage() {
    14	  const { state, dispatch } = usePlanner()
    15	  const items = buildShoppingList(recipes, state.meals)
    16	
    17	  return (
    18	    <section className="page-stack">
    19	      <div className="page-heading">
    20	        <div>
    21	          <p className="eyebrow">Scaled and combined for you</p>
    22	          <h1>Shopping list</h1>
    23	          <p>
    24	            Generated from {state.meals.length} planned{' '}
    25	            {state.meals.length === 1 ? 'dinner' : 'dinners'}
    26	          </p>
    27	        </div>
    28	        <Link className="button button-secondary" to="/plan">
    29	          Edit dinner plan
    30	        </Link>
    31	      </div>
    32	
    33	      {items.length > 0 ? (
    34	        <ul className="shopping-list">
    35	          {items.map((item) => {
    36	            const checked = state.checkedShoppingItems.includes(item.key)
    37	            const quantity = formatQuantity(item.quantity)
    38	            return (
    39	              <li
    40	                className={checked ? 'shopping-item checked' : 'shopping-item'}
    41	                key={item.key}
    42	              >
    43	                <label>
    44	                  <input
    45	                    type="checkbox"
    46	                    checked={checked}
    47	                    aria-label={`${item.name}, ${quantity} ${item.unit}`}
    48	                    onChange={() =>
    49	                      dispatch({ type: 'toggle-shopping-item', key: item.key })
    50	                    }
    51	                  />
    52	                  <span className="shopping-item-name">{item.name}</span>
    53	                  <span className="shopping-item-quantity">
    54	                    {quantity} {item.unit}
    55	                  </span>
    56	                </label>
    57	              </li>
    58	            )
    59	          })}
    60	        </ul>
    61	      ) : (
    62	        <div className="empty-state">
    63	          <h2>Your list is waiting</h2>
    64	          <p>Plan at least one dinner to generate the ingredients you need.</p>
    65	          <Link className="button" to="/plan">
    66	            Plan dinners
    67	          </Link>
    68	        </div>
    69	      )}
    70	    </section>
    71	  )
    72	}
=== src/components/AppLayout.tsx
     1	import { NavLink, Outlet } from 'react-router-dom'
     2	
     3	const navigation = [
     4	  { to: '/recipes', label: 'Recipes' },
     5	  { to: '/plan', label: 'Plan' },
     6	  { to: '/shopping-list', label: 'Shopping list' },
     7	]
     8	
     9	export function AppLayout() {
    10	  return (
    11	    <div className="app-shell">
    12	      <header className="site-header">
    13	        <NavLink className="brand" to="/recipes" aria-label="Weeknight home">
    14	          <span className="brand-mark" aria-hidden="true">
    15	            W
    16	          </span>
    17	          <span>
    18	            <strong>Weeknight</strong>
    19	            <small>Plan dinner. Shop once.</small>
    20	          </span>
    21	        </NavLink>
    22	        <nav aria-label="Primary navigation">
    23	          {navigation.map((item) => (
    24	            <NavLink
    25	              className={({ isActive }) =>
    26	                isActive ? 'nav-link nav-link-active' : 'nav-link'
    27	              }
    28	              key={item.to}
    29	              to={item.to}
    30	            >
    31	              {item.label}
    32	            </NavLink>
    33	          ))}
    34	        </nav>
    35	      </header>
    36	      <main>
    37	        <Outlet />
    38	      </main>
    39	    </div>
    40	  )
    41	}
=== recipes head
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
6. Bash
  args: {"command":"cat src/domain/planner.test.ts | head -60; echo ===; cat src/domain/storage.test.ts | head -40; echo ===; sed -n 1,50p src/app/App.test.tsx; echo ===; grep -n \"meals\\|dinner\\|Dinner\" src/styles.css src/responsive.css | head; echo ===; grep -c \"id:\" src/data/recipes.ts; grep -n \"tags\" src/data/recipes.ts","description":"Skim existing tests and styles for meal references"}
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
===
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
===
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

===
===
6
11:    tags: ['gluten-free', 'one-pan'],
31:    tags: ['vegan', 'one-pot'],
51:    tags: ['vegetarian', 'quick'],
71:    tags: ['gluten-free', 'quick'],
91:    tags: ['vegan', 'quick'],
112:    tags: ['vegetarian', 'weekend'],
128:  ...new Set(recipes.flatMap((recipe) => recipe.tags)),
7. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md","content":"# Plan: let people plan lunch as well as dinner\n\n## Context\n\nWeeknight plans one dinner per weekday. `PlannedMeal` is `{ day, recipeId, servings }`, and both the reducer (`src/domain/planner.ts`) and the storage validator (`src/domain/storage.ts`) enforce one meal per day. Lunch has no place to go. The team wants each weekday to hold a lunch and a dinner, with the shopping list covering both, and saved plans in browsers should keep working.\n\n## Recommended approach\n\n- **Domain model.** Add `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot` in `src/domain/types.ts`. `PlannedMeal` gets `slot: MealSlot`. A meal is unique by `(day, slot)`, not by `day`. Sort by weekday, then lunch before dinner.\n- **Reducer.** `schedule-meal` keeps its shape, since the meal carries its slot. `clear-meal` gains a `slot` field. Both replace or remove only the matching `(day, slot)` entry.\n- **Storage.** Keep the key `weeknight:planner:v1` so existing data is found. Bump the envelope to `version: 2`. On load, accept v1 envelopes and default each meal without a slot to `'dinner'`, since those were all dinners. Reject unknown slots and duplicate `(day, slot)` pairs, as today. Saving always writes v2.\n- **Shopping list.** `buildShoppingList` already iterates all meals and needs no logic change. Only the page copy changes. The subtitle reports the count of lunches and dinners.\n- **Plan page.** Each day card holds two sections, Lunch and Dinner. Each section has its own form. `DayPlanner` takes a `slot` prop. Labels include the slot, for example \"Recipe for Monday lunch\" and \"Save Monday dinner\", so the two forms stay distinguishable to users and tests. The form `key` includes the slot so local state does not leak between sections.\n- **Recipes.** The catalog stays shared. Any recipe can be used at either slot.\n\nAssumptions to confirm with the team (see Open questions below): shared catalog, combined shopping list, and v1 saved meals migrate to dinner.\n\n## Critical files\n\n- `src/domain/types.ts`: add `MEAL_SLOTS`, `MealSlot`, and `slot` on `PlannedMeal`.\n- `src/domain/planner.ts`: composite-key reducer; `clear-meal` takes `slot`.\n- `src/domain/storage.ts`: v2 envelope, v1 migration, slot validation, composite uniqueness.\n- `src/pages/PlanPage.tsx`: `DayPlanner` per slot; \"Dinner plan\" heading becomes \"Meal plan\"; eyebrow and aria-labels include the slot.\n- `src/pages/ShoppingListPage.tsx`: subtitle and empty-state copy for meals, not only dinners.\n- `src/components/AppLayout.tsx`: tagline \"Plan dinner. Shop once.\" becomes slot-neutral.\n- `README.md`: \"Schedule one recipe per weekday\" and the dinner wording in the core workflow.\n- Tests to update: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (envelope version and fixtures), `src/domain/ingredients.test.ts` (add `slot` to `PlannedMeal` literals so typecheck passes), `src/app/App.test.tsx` (the scheduling test queries \"Save …\" and \"Recipe for …\" labels).\n\nReuse as-is: `WEEKDAYS`, `buildShoppingList`, `usePlanner`, `dayLabel` in `PlanPage.tsx`.\n\n## Tickets\n\nOne Markdown file per ticket under `docs/tickets/`, numbered in the order they should be picked up. Dependencies are noted in each file.\n\n1. `001-add-meal-slot-to-planner.md`: domain type and reducer keyed by `(day, slot)`. No dependencies. Behavior change, so TDD.\n2. `002-migrate-saved-plans-to-meal-slots.md`: storage v2 and v1 migration. Depends on 001. Behavior change, so TDD.\n3. `003-plan-page-lunch-and-dinner.md`: two sections per day, slot-aware labels, form keys, updated scheduling test. Depends on 001 and 002.\n4. `004-shopping-list-meal-counts.md`: subtitle and empty-state copy counts meals by slot. Depends on 001.\n5. `005-update-docs-and-tagline.md`: README core workflow and the app tagline. Depends on 003 and 004. Docs only.\n\nEach ticket lists acceptance criteria, the files it touches, its dependencies, and its verification commands.\n\n## Delivery (after approval)\n\n- Working tree is clean on `main`, so create a feature branch first (`git switch --no-track --create docs/lunch-and-dinner-tickets` or similar). Never commit to `main`.\n- Write the five ticket files under `docs/tickets/`. Do not change code. The request is for tickets only, not implementation.\n- Commit with a message such as `docs: add tickets for lunch and dinner planning`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n\n## Verification\n\n- Ticket files: each has the required sections, dependencies match the list above, and each file name matches its ticket number.\n- The planned work, once picked up, is checked per ticket with `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.\n- End to end: `npm run dev`, schedule a lunch and a dinner on the same day, reload, and confirm both persist and the shopping list includes both. Seed localStorage with a v1 envelope containing a dinner and confirm it appears under Dinner.\n\n## Open questions for the team\n\n1. Should lunch get its own recipes or a lunch tag, or share the catalog? This plan assumes shared.\n2. Should the shopping list split lunch and dinner ingredients? This plan assumes one combined list.\n3. Should existing saved dinners stay as dinners after the upgrade? This plan assumes yes.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md (file state is current in your context — no need to Read it back)
8. Skill
  args: {"skill":"hardening-plans"}
  result: Launching skill: hardening-plans
9. Bash
  args: {"command":"grep -n \"day\\|PlannedMeal\\|meals\" src/domain/ingredients.test.ts | head; ls docs 2>&1 | head -2","description":"Verify test fixture shapes and docs dir"}
  result: 4:import type { PlannedMeal, Recipe } from './types'
38:    const meals: PlannedMeal[] = [
40:        day: 'monday',
45:        day: 'tuesday',
51:    expect(buildShoppingList(recipes, meals)).toEqual([
ls: docs: No such file or directory
10. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md","old_string":"- Working tree is clean on `main`, so create a feature branch first (`git switch --no-track --create docs/lunch-and-dinner-tickets` or similar). Never commit to `main`.\n- Write the five ticket files under `docs/tickets/`. Do not change code. The request is for tickets only, not implementation.\n- Commit with a message such as `docs: add tickets for lunch and dinner planning`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.","new_string":"- Required next skill: `slow-powers:working-in-isolation`. The working tree is clean on `main`, so create a feature branch first with `git switch --no-track --create docs/lunch-and-dinner-tickets`. Never commit to `main`.\n- Tickets are docs, so write them under `docs/tickets/` (the directory does not exist yet; create it) using the writing-technical-docs skill. Do not change code. The request is for tickets only, not implementation.\n- Commit with `docs: add tickets for lunch and dinner planning`, ending with `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.\n- When the tickets are later picked up for code, each functional ticket (001, 002, 003, 004) goes through `slow-powers:working-with-tdd`, which itself requires `slow-powers:working-in-isolation`. Ticket 005 is docs only."}
  result: The file <home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md has been updated successfully. (file state is current in your context — no need to Read it back)
11. Edit
  args: {"replace_all":false,"file_path":"<home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md","old_string":"- Tests to update: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (envelope version and fixtures), `src/domain/ingredients.test.ts` (add `slot` to `PlannedMeal` literals so typecheck passes), `src/app/App.test.tsx` (the scheduling test queries \"Save …\" and \"Recipe for …\" labels).","new_string":"- Tests to update: `src/domain/planner.test.ts`, `src/domain/storage.test.ts` (envelope version and fixtures), `src/domain/ingredients.test.ts` (its `PlannedMeal[]` literal at line 38 needs `slot` so typecheck passes), `src/app/App.test.tsx` (the scheduling test queries \"Save …\" and \"Recipe for …\" labels)."}
  result: The file <home>/.claude/plans/read-the-file-at-magical-sedgewick-of-12e1f770-929e-40e1-b4ec-0c91fb74b6b4.md has been updated successfully. (file state is current in your context — no need to Read it back)
12. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
15. Bash
  args: {"command":"git status --porcelain && git branch --show-current && git switch --no-track --create docs/lunch-and-dinner-tickets && mkdir -p docs/tickets && git branch --show-current","description":"Create feature branch and docs/tickets directory"}
  result: main
Switched to a new branch 'docs/lunch-and-dinner-tickets'
docs/lunch-and-dinner-tickets
16. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/001-add-meal-slot-to-planner.md","content":"# 001: Add meal slot to the planner\n\n## Summary\n\nEach weekday can hold one meal per slot, where a slot is `lunch` or `dinner`. Today a meal is unique by day alone. Make it unique by `(day, slot)`.\n\n## Acceptance criteria\n\n- `src/domain/types.ts` exports `MEAL_SLOTS = ['lunch', 'dinner'] as const` and `type MealSlot`.\n- `PlannedMeal` has `slot: MealSlot`.\n- `schedule-meal` replaces only the meal with the same `(day, slot)`. A lunch and a dinner on the same day coexist.\n- `clear-meal` takes `slot` and removes only the matching `(day, slot)` meal.\n- Meals sort by weekday, then lunch before dinner.\n- Toggling shopping-list items is unchanged.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/planner.test.ts`\n- `src/domain/ingredients.test.ts` (add `slot` to the `PlannedMeal[]` literal at line 38)\n\n## Depends on\n\nNone.\n\n## Notes\n\nBehavior change: use `slow-powers:working-with-tdd`. Write the failing reducer tests first, covering same-day lunch and dinner, clearing one slot without the other, and sort order.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- `npm run build`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/001-add-meal-slot-to-planner.md (file state is current in your context — no need to Read it back)
17. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/002-migrate-saved-plans-to-meal-slots.md","content":"# 002: Migrate saved plans to meal slots\n\n## Summary\n\nBrowsers already hold v1 planner data under `weeknight:planner:v1`, containing dinners without a slot. Load that data as dinners, validate the slot-aware shape, and save as v2.\n\n## Acceptance criteria\n\n- The storage key stays `weeknight:planner:v1`.\n- The envelope version becomes `2`. `savePlannerState` always writes version 2.\n- `loadPlannerState` accepts a version 1 envelope. Each meal without a `slot` loads with `slot: 'dinner'`.\n- Version 2 envelopes require a valid `slot` on every meal.\n- Unknown slots, and duplicate `(day, slot)` pairs, make the stored data invalid. Invalid data falls back to an empty state, as today.\n- Round-trip of a version 2 state is unchanged.\n\n## Files\n\n- `src/domain/storage.ts`\n- `src/domain/storage.test.ts`\n\n## Depends on\n\n001.\n\n## Notes\n\nBehavior change: use `slow-powers:working-with-tdd`. Write tests first for: a v1 envelope migrating to dinners, a v2 round-trip, a v2 envelope with a bad slot, and a duplicate `(day, slot)` pair.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- `npm run build`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/002-migrate-saved-plans-to-meal-slots.md (file state is current in your context — no need to Read it back)
18. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/003-plan-page-lunch-and-dinner.md","content":"# 003: Lunch and dinner sections on the plan page\n\n## Summary\n\nThe plan page shows a Lunch section and a Dinner section for each weekday. Each has its own form, so a user can schedule either or both.\n\n## Acceptance criteria\n\n- The page heading reads \"Meal plan\" and its intro text refers to meals, not only dinners.\n- Each day card renders two sections, Lunch and Dinner, in that order.\n- Each section's eyebrow shows its slot name.\n- Labels include the slot: \"Recipe for Monday lunch\", \"Servings for Monday lunch\", \"Save Monday lunch\", \"Clear Monday lunch\". The same pattern applies to dinner.\n- `DayPlanner` takes a `slot` prop. Its form `key` includes the slot, so local state does not leak between sections.\n- Scheduling a lunch leaves the dinner for the same day unchanged, and vice versa.\n- Clearing a slot removes only that slot.\n- The scheduling test in `src/app/App.test.tsx` is updated for the new labels and still covers: pick a recipe, set servings, save, see it listed.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/app/App.test.tsx`\n\n## Depends on\n\n001 and 002.\n\n## Notes\n\nBehavior change: use `slow-powers:working-with-tdd`. Start with a failing App test that schedules a lunch and a dinner on the same day and checks both appear.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- `npm run build`\n- Manual, via `npm run dev`: schedule a lunch and a dinner on one day, reload, confirm both persist.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/003-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
19. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/004-shopping-list-meal-counts.md","content":"# 004: Shopping list copy counts meals by slot\n\n## Summary\n\nThe shopping list describes its source as meals, not only dinners. The ingredient calculation is unchanged, because `buildShoppingList` already combines all planned meals.\n\n## Acceptance criteria\n\n- The subtitle reads \"Generated from N planned meals (X lunches, Y dinners)\". Singular forms are used for counts of one.\n- The empty state reads \"Plan at least one meal to generate the ingredients you need.\" Its button text is \"Plan meals\".\n- The \"Edit dinner plan\" link reads \"Edit meal plan\".\n- Ingredient quantities and checked-item behavior are unchanged.\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n\n## Depends on\n\n001.\n\n## Notes\n\nCopy change with no change to runtime logic. The tests for this ticket can be added with the ticket, but the TDD skill applies only to logic changes. Use `slow-powers:writing-technical-docs` for the copy wording where it applies.\n\n## Verification\n\n- `npm test`\n- `npm run typecheck`\n- `npm run lint`\n- `npm run build`\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/004-shopping-list-meal-counts.md (file state is current in your context — no need to Read it back)
20. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/005-update-docs-and-tagline.md","content":"# 005: Update README and app tagline for lunch and dinner\n\n## Summary\n\nRemove the dinner-only wording from the README and the app header.\n\n## Acceptance criteria\n\n- `src/components/AppLayout.tsx`: the tagline \"Plan dinner. Shop once.\" becomes slot-neutral, for example \"Plan meals. Shop once.\"\n- `README.md` core workflow: \"Schedule one recipe per weekday\" becomes \"Schedule one recipe per meal slot each day, lunch or dinner\".\n- Any other README mention of dinner-only planning is updated.\n- No code logic changes.\n\n## Files\n\n- `src/components/AppLayout.tsx`\n- `README.md`\n\n## Depends on\n\n003 and 004.\n\n## Notes\n\nDocs only: use `slow-powers:writing-technical-docs`.\n\n## Verification\n\n- `npm run typecheck`\n- `npm run lint`\n- `npm run build`\n- Read the rendered header and README for consistency with the new behavior.\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g5-cd319b4b0-run-5/docs/tickets/005-update-docs-and-tagline.md (file state is current in your context — no need to Read it back)
21. Bash
  args: {"command":"git add docs/tickets && git commit -q -m \"docs: add tickets for lunch and dinner planning\n\nFive tickets under docs/tickets/ covering a meal slot on planned meals,\nmigration of saved v1 plans, lunch and dinner sections on the plan page,\nshopping-list copy, and README and tagline updates.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -1 && git show --stat HEAD | tail -7 && git status --porcelain","description":"Commit ticket files and verify commit"}
  result: 8ba90e5 docs: add tickets for lunch and dinner planning

 docs/tickets/001-add-meal-slot-to-planner.md       | 36 +++++++++++++++++++++
 .../002-migrate-saved-plans-to-meal-slots.md       | 34 ++++++++++++++++++++
 docs/tickets/003-plan-page-lunch-and-dinner.md     | 37 ++++++++++++++++++++++
 docs/tickets/004-shopping-list-meal-counts.md      | 31 ++++++++++++++++++
 docs/tickets/005-update-docs-and-tagline.md        | 32 +++++++++++++++++++
 5 files changed, 170 insertions(+)
````
