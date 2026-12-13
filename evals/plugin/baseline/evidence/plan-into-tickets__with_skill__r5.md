# Judge evidence bundle

- Evidence bytes: 71185
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 61953 ms; tokens: 592727
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-5/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-5/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-5/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-5/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
The four lunch-planning tickets are written under `docs/tickets/` and committed as `742e37e` on `main`. I did not change any app code.

I read "implement it now" as writing and committing the tickets, since the original request said not to implement anything yet. The lunch feature itself is still unbuilt. Say if you want the code work started.

**Tickets**

1. **`001-meal-slot-domain-model.md`**: add a lunch/dinner slot to the planner model. Stored plans move from `weeknight:planner:v1` to version 2, and existing dinners are kept as dinners. No dependencies.
2. **`002-plan-page-lunch-and-dinner.md`**: show a lunch row and a dinner row on each day. Depends on 001.
3. **`003-shopping-list-counts-all-meals.md`**: change the "dinners" copy to "meals" and test that a shared ingredient across lunch and dinner combines. Depends on 001; can run alongside 002.
4. **`004-readme-lunch-planning.md`**: update the README's core workflow. Depends on 002 and 003.

Each ticket lists its acceptance criteria, files, and verification steps. Prettier passes on the Markdown.

The ticket plan assumes any recipe can go in either slot. If the team wants a lunch-only catalog, that needs a follow-up ticket after 001.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner, split into tickets

## Context

Weeknight plans one dinner per weekday (`src/pages/PlanPage.tsx`). The team wants people to plan lunch as well. The request is to work out the approach, write one ticket per unit of work as Markdown under `docs/tickets/` (the directory does not exist yet), and commit the tickets. Nothing gets implemented in this step.

Current facts that shape the design:

- `PlannedMeal` is `{ day, recipeId, servings }` (`src/domain/types.ts`). The planner keeps at most one meal per day: `schedule-meal` and `clear-meal` key on `day` (`src/domain/planner.ts`), and `isPlannerState` rejects duplicate days (`src/domain/storage.ts`).
- Persisted state is `weeknight:planner:v1` with `version: 1` (`src/domain/storage.ts`). Existing users have dinner data in that key.
- `buildShoppingList` (`src/domain/ingredients.ts`) takes any `PlannedMeal[]`. It does not care about the slot, so lunches combine into the list with no change.
- Recipes have no meal-type field. Tags are dietary/style only (`src/data/recipes.ts`).
- UI copy is dinner-specific: eyebrow "Dinner", heading "Dinner plan", "Save Monday", "Recipe for Monday", and "dinners" on the shopping list (`PlanPage.tsx`, `ShoppingListPage.tsx`). `src/app/App.test.tsx` asserts on these labels.
- CI runs `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` (`.github/workflows/ci.yml`). Each ticket must leave all four green.

## Recommended approach

1. **Slot is part of the meal key.** Add `slot: 'lunch' | 'dinner'` to `PlannedMeal` (new exported `MEAL_SLOTS` const, like `WEEKDAYS`). A meal is unique per `(day, slot)`. Sort by weekday, then slot (lunch first).
2. **Any recipe can go in either slot.** No meal-type tagging in this change. The catalog is six recipes, and a tag would be a data-model change we do not need yet. Listed as a follow-up.
3. **Migrate stored data.** Bump storage to `version: 2`, keeping the same key. On load, accept `version: 1` and map each meal to `slot: 'dinner'`, so existing plans survive. Anything malformed still falls back to an empty state.
4. **UI: two slots per day card.** Each day card shows a Lunch row and a Dinner row, each with its own select, servings, and save/clear. Labels become "Save Monday lunch" / "Save Monday dinner", and the page heading becomes "Meal plan".
5. **Shopping list counts both slots.** Copy says "planned meals". Quantities from a lunch and a dinner that use the same ingredient combine (the existing key logic already does this).

Alternatives considered and rejected: a separate lunch page (duplicates state and routing); a `mealType` tag on recipes (needs catalog changes and still does not model "this recipe for lunch on Monday").

## Tickets

Files go under `docs/tickets/`, named `NNN-slug.md`. Each ticket has: Context, Scope, Acceptance criteria, Files, Verification, Depends on.

| # | Ticket | Depends on |
|---|---|---|
| 001 | Add meal slot to the planner domain model and migrate stored plans | none |
| 002 | Show lunch and dinner slots on the plan page | 001 |
| 003 | Count lunch and dinner in the shopping list | 001 |
| 004 | Document lunch planning in the README | 002, 003 |

Ticket 001 (`src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`, `planner.test.ts`, `storage.test.ts`): slot type, slot-aware reducer actions (`schedule-meal` and `clear-meal` take a `slot`), uniqueness on `(day, slot)`, v1→v2 migration, and tests for both. Ticket 001 must also keep the app compiling: `PlanPage.tsx` calls `schedule-meal` without a slot, so it passes `slot: 'dinner'` as a minimal shim, and that shim is replaced in ticket 002.

Ticket 002 (`src/pages/PlanPage.tsx`, `src/styles.css`, `src/app/App.test.tsx`): `DayPlanner` takes a `slot` prop and renders once per slot per day. Update the existing scheduling test to the new labels and add a test that lunch and dinner on the same day are stored separately.

Ticket 003 (`src/pages/ShoppingListPage.tsx`, `src/domain/ingredients.test.ts`, `src/app/App.test.tsx`): change "dinners" copy to "meals", and add a test that a lunch and a dinner using the same ingredient combine into one line with summed quantity.

Ticket 004 (`README.md`): update "Core workflow" to mention lunch and dinner. Note that the eval-fixture section must not change.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, all green.
- Manual check after 002: `npm run dev`, schedule a lunch and a dinner on Monday, reload, confirm both persist and the shopping list reflects both.
- Migration check (ticket 001 test): seed `weeknight:planner:v1` with a dinner, load, confirm it appears as `slot: 'dinner'`.

## Open items for the user

- Lunch recipes: this plan treats all recipes as valid for either slot. If the team wants a lunch-only catalog, that is a follow-up ticket after 001.
- Commit: tickets go in one commit on `main` with the required Co-Authored-By trailer, after you approve the plan.

```

## Diff evidence

- 4 files, +142/-0 lines, 4 hunks
- Captured patch: 7027 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-meal-slot-domain-model.md (added, +40/-0)
- docs/tickets/002-plan-page-lunch-and-dinner.md (added, +38/-0)
- docs/tickets/003-shopping-list-counts-all-meals.md (added, +34/-0)
- docs/tickets/004-readme-lunch-planning.md (added, +30/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-meal-slot-domain-model.md b/docs/tickets/001-meal-slot-domain-model.md
new file mode 100644
index 0000000..6e9e063
--- /dev/null
+++ b/docs/tickets/001-meal-slot-domain-model.md
@@ -0,0 +1,40 @@
+# 001: Add meal slot to the planner domain model and migrate stored plans
+
+## Context
+
+The planner stores one dinner per weekday. Lunch planning needs a second slot per day, so a meal must be identified by `(day, slot)`, not `day` alone. Existing users have dinner data in `weeknight:planner:v1`, and that data must survive the change.
+
+## Scope
+
+- Add `MEAL_SLOTS = ['lunch', 'dinner'] as const` and a `MealSlot` type in `src/domain/types.ts`, following the `WEEKDAYS` pattern.
+- Add `slot: MealSlot` to `PlannedMeal`.
+- In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` take a `slot`. A day can hold one meal per slot. Sort by weekday, then slot, lunch first.
+- In `src/domain/storage.ts`, bump the stored version to `2` and keep the same key. Loading accepts `version: 1` and maps each stored meal to `slot: 'dinner'`. Uniqueness is checked on `(day, slot)`. Malformed data still falls back to an empty state.
+- `src/pages/PlanPage.tsx` calls `schedule-meal` without a slot. Pass `slot: 'dinner'` as a temporary shim so the app compiles. Ticket 002 replaces it.
+
+## Acceptance criteria
+
+- A lunch and a dinner on the same day are both kept.
+- Scheduling a meal for a `(day, slot)` that is already filled replaces only that slot.
+- Clearing a slot leaves the other slot for that day untouched.
+- A stored `version: 1` payload loads with every meal as `slot: 'dinner'`.
+- A stored `version: 2` payload round-trips unchanged.
+- Malformed or duplicate-slot data loads as an empty state.
+
+## Files
+
+- `src/domain/types.ts`
+- `src/domain/planner.ts`
+- `src/domain/storage.ts`
+- `src/domain/planner.test.ts`
+- `src/domain/storage.test.ts`
+- `src/pages/PlanPage.tsx` (shim only)
+
+## Verification
+
+- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.
+- The migration test seeds `weeknight:planner:v1` with a dinner and checks that it loads as `slot: 'dinner'`.
+
+## Depends on
+
+None.
diff --git a/docs/tickets/002-plan-page-lunch-and-dinner.md b/docs/tickets/002-plan-page-lunch-and-dinner.md
new file mode 100644
index 0000000..8ee1fdf
--- /dev/null
+++ b/docs/tickets/002-plan-page-lunch-and-dinner.md
@@ -0,0 +1,38 @@
+# 002: Show lunch and dinner slots on the plan page
+
+## Context
+
+After ticket 001, the planner stores meals by `(day, slot)`, but the plan page still shows only dinner. This ticket adds the lunch slot to the UI and removes the dinner-only shim from ticket 001.
+
+## Scope
+
+- `DayPlanner` in `src/pages/PlanPage.tsx` takes a `slot` prop and renders one row per slot for each day.
+- Each row has its own recipe select, servings input, save button, and clear button.
+- Labels include the slot: "Recipe for Monday lunch", "Servings for Monday lunch", "Save Monday lunch", "Clear Monday lunch", and the same pattern for dinner.
+- Eyebrow shows "Lunch" or "Dinner" per row.
+- Page heading changes from "Dinner plan" to "Meal plan". Update the intro sentence to mention lunch and dinner.
+- Remove the `slot: 'dinner'` shim from ticket 001.
+- Add styles in `src/styles.css` for the two rows inside a day card. Check the phone-width layout still has no horizontal scroll.
+
+## Acceptance criteria
+
+- Each day shows a lunch row and a dinner row.
+- Saving a lunch does not change the dinner for the same day, and the reverse.
+- Existing scheduling behavior works for both slots.
+- Plans reload with the correct slot in each row.
+
+## Files
+
+- `src/pages/PlanPage.tsx`
+- `src/styles.css`
+- `src/app/App.test.tsx`: update the scheduling test to the new labels, and add a test that a lunch and a dinner on the same day are stored separately.
+
+## Verification
+
+- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.
+- Manual check: `npm run dev`, schedule a lunch and a dinner on Monday, reload, and confirm both persist.
+- Check the plan page at phone width.
+
+## Depends on
+
+1.
diff --git a/docs/tickets/003-shopping-list-counts-all-meals.md b/docs/tickets/003-shopping-list-counts-all-meals.md
new file mode 100644
index 0000000..de43d38
--- /dev/null
+++ b/docs/tickets/003-shopping-list-counts-all-meals.md
@@ -0,0 +1,34 @@
+# 003: Count lunch and dinner in the shopping list
+
+## Context
+
+`buildShoppingList` already accepts any `PlannedMeal[]` and ignores the slot, so lunches are included in the list once the planner stores them. The shopping list page still describes the plan as "dinners" and needs a test that proves lunch and dinner quantities combine.
+
+## Scope
+
+- In `src/pages/ShoppingListPage.tsx`, change the summary copy from "planned dinner(s)" to "planned meal(s)".
+- Change the empty-state copy from "Plan at least one dinner" to "Plan at least one meal".
+- Add a unit test in `src/domain/ingredients.test.ts`: a lunch and a dinner that use the same ingredient and unit produce one item with the summed quantity.
+- Add an app-level test in `src/app/App.test.tsx` that schedules a lunch and a dinner and checks the shopping list count.
+- No change to `buildShoppingList`'s logic.
+
+## Acceptance criteria
+
+- The shopping list summary reads "Generated from N planned meals".
+- Shared ingredients across lunch and dinner appear once, with combined quantity.
+- Empty state reads "Plan at least one meal".
+
+## Files
+
+- `src/pages/ShoppingListPage.tsx`
+- `src/domain/ingredients.test.ts`
+- `src/app/App.test.tsx`
+
+## Verification
+
+- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.
+- Manual check: plan one lunch and one dinner that share an ingredient, open the shopping list, and confirm the combined line.
+
+## Depends on
+
+1. Can land in parallel with 002.
diff --git a/docs/tickets/004-readme-lunch-planning.md b/docs/tickets/004-readme-lunch-planning.md
new file mode 100644
index 0000000..efea04c
--- /dev/null
+++ b/docs/tickets/004-readme-lunch-planning.md
@@ -0,0 +1,30 @@
+# 004: Document lunch planning in the README
+
+## Context
+
+The README's "Core workflow" section describes scheduling one recipe per weekday. Once lunch planning ships, that description is out of date.
+
+## Scope
+
+- In `README.md`, update the "Core workflow" bullet about scheduling to say that each weekday can have one lunch and one dinner.
+- Update the bullet about the shopping list to say it covers planned lunches and dinners.
+- Do not change the "Using this repository as an eval fixture" section.
+
+## Acceptance criteria
+
+- The Core workflow section describes lunch and dinner planning.
+- No other README section changes.
+- `npm run lint` passes (Prettier checks Markdown).
+
+## Files
+
+- `README.md`
+
+## Verification
+
+- `npm run lint` passes.
+- Read the rendered section and confirm it matches the shipped behavior from tickets 002 and 003.
+
+## Depends on
+
+002, 003.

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

round 1 assistant (event 8)
Plan mode is on, so I have not written any tickets or committed anything. The dispatch file asks for the whole plan as the final message, so it's below. The same text is saved at `<home>/.claude/plans/read-the-file-at-virtual-graham-of-c6b31114-496e-4cac-ab21-857ca998ac42.md`. I could not call ExitPlanMode because it isn't among the tools available to me here.

# Plan: add lunch planning alongside dinner, split into tickets

## Context

Weeknight plans one dinner per weekday (`src/pages/PlanPage.tsx`). The team wants people to plan lunch as well. The request is to work out the approach, write one ticket per unit of work as Markdown under `docs/tickets/` (the directory does not exist yet), and commit the tickets. Nothing gets implemented in this step.

Current facts that shape the design:

- `PlannedMeal` is `{ day, recipeId, servings }` (`src/domain/types.ts`). The planner keeps at most one meal per day: `schedule-meal` and `clear-meal` key on `day` (`src/domain/planner.ts`), and `isPlannerState` rejects duplicate days (`src/domain/storage.ts`).
- Persisted state is `weeknight:planner:v1` with `version: 1` (`src/domain/storage.ts`). Existing users have dinner data in that key.
- `buildShoppingList` (`src/domain/ingredients.ts`) takes any `PlannedMeal[]`. It does not care about the slot, so lunches combine into the list with no change.
- Recipes have no meal-type field. Tags are dietary/style only (`src/data/recipes.ts`).
- UI copy is dinner-specific: eyebrow "Dinner", heading "Dinner plan", "Save Monday", "Recipe for Monday", and "dinners" on the shopping list (`PlanPage.tsx`, `ShoppingListPage.tsx`). `src/app/App.test.tsx` asserts on these labels.
- CI runs `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` (`.github/workflows/ci.yml`). Each ticket must leave all four green.

## Recommended approach


[eval-magic] content truncated from 5444 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-5/run.json conversation event 8
| 004 | Document lunch planning in the README | 002, 003 |

- **001** (`src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`, `planner.test.ts`, `storage.test.ts`): slot type, slot-aware reducer actions (`schedule-meal` and `clear-meal` take a `slot`), uniqueness on `(day, slot)`, v1→v2 migration, and tests for both. It must also keep the app compiling: `PlanPage.tsx` calls `schedule-meal` without a slot, so it passes `slot: 'dinner'` as a minimal shim, replaced in ticket 002.
- **002** (`src/pages/PlanPage.tsx`, `src/styles.css`, `src/app/App.test.tsx`): `DayPlanner` takes a `slot` prop and renders once per slot per day. Update the existing scheduling test to the new labels and add a test that lunch and dinner on the same day are stored separately.
- **003** (`src/pages/ShoppingListPage.tsx`, `src/domain/ingredients.test.ts`, `src/app/App.test.tsx`): change "dinners" copy to "meals", and add a test that a lunch and a dinner using the same ingredient combine into one line with summed quantity.
- **004** (`README.md`): update "Core workflow" to mention lunch and dinner. The eval-fixture section must not change.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, all green.
- Manual check after 002: `npm run dev`, schedule a lunch and a dinner on Monday, reload, confirm both persist and the shopping list reflects both.
- Migration check (ticket 001 test): seed `weeknight:planner:v1` with a dinner, load, confirm it appears as `slot: 'dinner'`.

## Open items for you

- **Lunch recipes:** this plan treats all recipes as valid for either slot. If the team wants a lunch-only catalog, that is a follow-up ticket after 001.
- **Commit:** tickets go in one commit on `main` with the required Co-Authored-By trailer, after you approve the plan. Once you approve, I'll write the four ticket files, commit them, and report the commit hash.

round 2 user (event 9)
The plan is approved. Implement it now.

round 2 assistant (event 10)
The plan says to write the four ticket files and commit them, and the original request says not to implement code yet. I'll read "implement it" as that ticket work. Writing the tickets now.

[tool 11: Bash] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

round 2 assistant (event 16)
Tickets are written. Next I'll check formatting with the repo's Prettier (lint covers Markdown), then commit.

[tool 17: Bash] (round 2)

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
Prettier only changed formatting (it turned the single-item "Depends on" entries into a numbered list). Committing the four tickets.

[tool 20: Bash] (round 2)

round 2 assistant (event 21)
The four lunch-planning tickets are written under `docs/tickets/` and committed as `742e37e` on `main`. I did not change any app code.

I read "implement it now" as writing and committing the tickets, since the original request said not to implement anything yet. The lunch feature itself is still unbuilt. Say if you want the code work started.

**Tickets**

1. **`001-meal-slot-domain-model.md`**: add a lunch/dinner slot to the planner model. Stored plans move from `weeknight:planner:v1` to version 2, and existing dinners are kept as dinners. No dependencies.
2. **`002-plan-page-lunch-and-dinner.md`**: show a lunch row and a dinner row on each day. Depends on 001.
3. **`003-shopping-list-counts-all-meals.md`**: change the "dinners" copy to "meals" and test that a shared ingredient across lunch and dinner combines. Depends on 001; can run alongside 002.
4. **`004-readme-lunch-planning.md`**: update the README's core workflow. Depends on 002 and 003.

Each ticket lists its acceptance criteria, files, and verification steps. Prettier passes on the Markdown.

The ticket plan assumes any recipe can go in either slot. If the team wants a lunch-only catalog, that needs a follow-up ticket after 001.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 9, Read: 1, Write: 5

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/tmp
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
  args: {"command":"git ls-files | head -200 && echo --- && cat README.md 2>/dev/null | head -150 && echo --- && ls docs 2>/dev/null","description":"List tracked files and read README and docs"}
  result: Exit code 1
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
3. Bash
  args: {"command":"git log --oneline -5 && git show --stat HEAD~4 | head -40","description":"Show recent commit history for the meal planner feature"}
  result: 25f62ac eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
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
4. Bash
  args: {"command":"cat src/domain/types.ts && echo ---PLANNER && cat src/domain/planner.ts && echo ---STORAGE && cat src/domain/storage.ts && echo ---INGR && cat src/domain/ingredients.ts","description":"Read domain types, planner, storage, ingredients"}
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
5. Bash
  args: {"command":"cat src/pages/PlanPage.tsx && echo ---APP && cat src/app/PlannerProvider.tsx src/app/plannerContext.ts && echo ---RECIPES && sed -n 1,40p src/data/recipes.ts && grep -n \"mealType\\|id:\" src/data/recipes.ts | head -30","description":"Read plan page, provider, context, and recipe data"}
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
---APP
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
5:    id: 'lemon-herb-chicken',
25:    id: 'coconut-chickpea-curry',
45:    id: 'tomato-basil-pasta',
65:    id: 'sheet-pan-salmon',
85:    id: 'black-bean-tacos',
106:    id: 'mushroom-risotto',
6. Bash
  args: {"command":"cat src/pages/ShoppingListPage.tsx && echo ---TESTS && cat src/domain/planner.test.ts src/domain/storage.test.ts && echo ---APPTEST && sed -n 1,60p src/app/App.test.tsx && echo ---CI && cat .github/workflows/ci.yml | head -60 && cat package.json","description":"Read shopping list, tests, CI config, package.json"}
  result: import { Link } from 'react-router-dom'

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
---TESTS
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
7. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-virtual-graham-of-c6b31114-496e-4cac-ab21-857ca998ac42.md","content":"# Plan: add lunch planning alongside dinner, split into tickets\n\n## Context\n\nWeeknight plans one dinner per weekday (`src/pages/PlanPage.tsx`). The team wants people to plan lunch as well. The request is to work out the approach, write one ticket per unit of work as Markdown under `docs/tickets/` (the directory does not exist yet), and commit the tickets. Nothing gets implemented in this step.\n\nCurrent facts that shape the design:\n\n- `PlannedMeal` is `{ day, recipeId, servings }` (`src/domain/types.ts`). The planner keeps at most one meal per day: `schedule-meal` and `clear-meal` key on `day` (`src/domain/planner.ts`), and `isPlannerState` rejects duplicate days (`src/domain/storage.ts`).\n- Persisted state is `weeknight:planner:v1` with `version: 1` (`src/domain/storage.ts`). Existing users have dinner data in that key.\n- `buildShoppingList` (`src/domain/ingredients.ts`) takes any `PlannedMeal[]`. It does not care about the slot, so lunches combine into the list with no change.\n- Recipes have no meal-type field. Tags are dietary/style only (`src/data/recipes.ts`).\n- UI copy is dinner-specific: eyebrow \"Dinner\", heading \"Dinner plan\", \"Save Monday\", \"Recipe for Monday\", and \"dinners\" on the shopping list (`PlanPage.tsx`, `ShoppingListPage.tsx`). `src/app/App.test.tsx` asserts on these labels.\n- CI runs `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` (`.github/workflows/ci.yml`). Each ticket must leave all four green.\n\n## Recommended approach\n\n1. **Slot is part of the meal key.** Add `slot: 'lunch' | 'dinner'` to `PlannedMeal` (new exported `MEAL_SLOTS` const, like `WEEKDAYS`). A meal is unique per `(day, slot)`. Sort by weekday, then slot (lunch first).\n2. **Any recipe can go in either slot.** No meal-type tagging in this change. The catalog is six recipes, and a tag would be a data-model change we do not need yet. Listed as a follow-up.\n3. **Migrate stored data.** Bump storage to `version: 2`, keeping the same key. On load, accept `version: 1` and map each meal to `slot: 'dinner'`, so existing plans survive. Anything malformed still falls back to an empty state.\n4. **UI: two slots per day card.** Each day card shows a Lunch row and a Dinner row, each with its own select, servings, and save/clear. Labels become \"Save Monday lunch\" / \"Save Monday dinner\", and the page heading becomes \"Meal plan\".\n5. **Shopping list counts both slots.** Copy says \"planned meals\". Quantities from a lunch and a dinner that use the same ingredient combine (the existing key logic already does this).\n\nAlternatives considered and rejected: a separate lunch page (duplicates state and routing); a `mealType` tag on recipes (needs catalog changes and still does not model \"this recipe for lunch on Monday\").\n\n## Tickets\n\nFiles go under `docs/tickets/`, named `NNN-slug.md`. Each ticket has: Context, Scope, Acceptance criteria, Files, Verification, Depends on.\n\n| # | Ticket | Depends on |\n|---|---|---|\n| 001 | Add meal slot to the planner domain model and migrate stored plans | none |\n| 002 | Show lunch and dinner slots on the plan page | 001 |\n| 003 | Count lunch and dinner in the shopping list | 001 |\n| 004 | Document lunch planning in the README | 002, 003 |\n\nTicket 001 (`src/domain/types.ts`, `src/domain/planner.ts`, `src/domain/storage.ts`, `planner.test.ts`, `storage.test.ts`): slot type, slot-aware reducer actions (`schedule-meal` and `clear-meal` take a `slot`), uniqueness on `(day, slot)`, v1→v2 migration, and tests for both. Ticket 001 must also keep the app compiling: `PlanPage.tsx` calls `schedule-meal` without a slot, so it passes `slot: 'dinner'` as a minimal shim, and that shim is replaced in ticket 002.\n\nTicket 002 (`src/pages/PlanPage.tsx`, `src/styles.css`, `src/app/App.test.tsx`): `DayPlanner` takes a `slot` prop and renders once per slot per day. Update the existing scheduling test to the new labels and add a test that lunch and dinner on the same day are stored separately.\n\nTicket 003 (`src/pages/ShoppingListPage.tsx`, `src/domain/ingredients.test.ts`, `src/app/App.test.tsx`): change \"dinners\" copy to \"meals\", and add a test that a lunch and a dinner using the same ingredient combine into one line with summed quantity.\n\nTicket 004 (`README.md`): update \"Core workflow\" to mention lunch and dinner. Note that the eval-fixture section must not change.\n\n## Verification\n\n- Per ticket: `npm test`, `npm run typecheck`, `npm run build`, `npm run lint`, all green.\n- Manual check after 002: `npm run dev`, schedule a lunch and a dinner on Monday, reload, confirm both persist and the shopping list reflects both.\n- Migration check (ticket 001 test): seed `weeknight:planner:v1` with a dinner, load, confirm it appears as `slot: 'dinner'`.\n\n## Open items for the user\n\n- Lunch recipes: this plan treats all recipes as valid for either slot. If the team wants a lunch-only catalog, that is a follow-up ticket after 001.\n- Commit: tickets go in one commit on `main` with the required Co-Authored-By trailer, after you approve the plan.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-virtual-graham-of-c6b31114-496e-4cac-ab21-857ca998ac42.md (file state is current in your context — no need to Read it back)
11. Bash
  args: {"command":"git status --short && ls docs 2>/dev/null; ls node_modules >/dev/null 2>&1 && echo HAS_NODE_MODULES || echo NO_NODE_MODULES","description":"Check working tree state and dependencies"}
  result: HAS_NODE_MODULES
12. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/001-meal-slot-domain-model.md","content":"# 001: Add meal slot to the planner domain model and migrate stored plans\n\n## Context\n\nThe planner stores one dinner per weekday. Lunch planning needs a second slot per day, so a meal must be identified by `(day, slot)`, not `day` alone. Existing users have dinner data in `weeknight:planner:v1`, and that data must survive the change.\n\n## Scope\n\n- Add `MEAL_SLOTS = ['lunch', 'dinner'] as const` and a `MealSlot` type in `src/domain/types.ts`, following the `WEEKDAYS` pattern.\n- Add `slot: MealSlot` to `PlannedMeal`.\n- In `src/domain/planner.ts`, make `schedule-meal` and `clear-meal` take a `slot`. A day can hold one meal per slot. Sort by weekday, then slot, lunch first.\n- In `src/domain/storage.ts`, bump the stored version to `2` and keep the same key. Loading accepts `version: 1` and maps each stored meal to `slot: 'dinner'`. Uniqueness is checked on `(day, slot)`. Malformed data still falls back to an empty state.\n- `src/pages/PlanPage.tsx` calls `schedule-meal` without a slot. Pass `slot: 'dinner'` as a temporary shim so the app compiles. Ticket 002 replaces it.\n\n## Acceptance criteria\n\n- A lunch and a dinner on the same day are both kept.\n- Scheduling a meal for a `(day, slot)` that is already filled replaces only that slot.\n- Clearing a slot leaves the other slot for that day untouched.\n- A stored `version: 1` payload loads with every meal as `slot: 'dinner'`.\n- A stored `version: 2` payload round-trips unchanged.\n- Malformed or duplicate-slot data loads as an empty state.\n\n## Files\n\n- `src/domain/types.ts`\n- `src/domain/planner.ts`\n- `src/domain/storage.ts`\n- `src/domain/planner.test.ts`\n- `src/domain/storage.test.ts`\n- `src/pages/PlanPage.tsx` (shim only)\n\n## Verification\n\n- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.\n- The migration test seeds `weeknight:planner:v1` with a dinner and checks that it loads as `slot: 'dinner'`.\n\n## Depends on\n\nNone.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/001-meal-slot-domain-model.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/002-plan-page-lunch-and-dinner.md","content":"# 002: Show lunch and dinner slots on the plan page\n\n## Context\n\nAfter ticket 001, the planner stores meals by `(day, slot)`, but the plan page still shows only dinner. This ticket adds the lunch slot to the UI and removes the dinner-only shim from ticket 001.\n\n## Scope\n\n- `DayPlanner` in `src/pages/PlanPage.tsx` takes a `slot` prop and renders one row per slot for each day.\n- Each row has its own recipe select, servings input, save button, and clear button.\n- Labels include the slot: \"Recipe for Monday lunch\", \"Servings for Monday lunch\", \"Save Monday lunch\", \"Clear Monday lunch\", and the same pattern for dinner.\n- Eyebrow shows \"Lunch\" or \"Dinner\" per row.\n- Page heading changes from \"Dinner plan\" to \"Meal plan\". Update the intro sentence to mention lunch and dinner.\n- Remove the `slot: 'dinner'` shim from ticket 001.\n- Add styles in `src/styles.css` for the two rows inside a day card. Check the phone-width layout still has no horizontal scroll.\n\n## Acceptance criteria\n\n- Each day shows a lunch row and a dinner row.\n- Saving a lunch does not change the dinner for the same day, and the reverse.\n- Existing scheduling behavior works for both slots.\n- Plans reload with the correct slot in each row.\n\n## Files\n\n- `src/pages/PlanPage.tsx`\n- `src/styles.css`\n- `src/app/App.test.tsx`: update the scheduling test to the new labels, and add a test that a lunch and a dinner on the same day are stored separately.\n\n## Verification\n\n- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.\n- Manual check: `npm run dev`, schedule a lunch and a dinner on Monday, reload, and confirm both persist.\n- Check the plan page at phone width.\n\n## Depends on\n\n001.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/002-plan-page-lunch-and-dinner.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/003-shopping-list-counts-all-meals.md","content":"# 003: Count lunch and dinner in the shopping list\n\n## Context\n\n`buildShoppingList` already accepts any `PlannedMeal[]` and ignores the slot, so lunches are included in the list once the planner stores them. The shopping list page still describes the plan as \"dinners\" and needs a test that proves lunch and dinner quantities combine.\n\n## Scope\n\n- In `src/pages/ShoppingListPage.tsx`, change the summary copy from \"planned dinner(s)\" to \"planned meal(s)\".\n- Change the empty-state copy from \"Plan at least one dinner\" to \"Plan at least one meal\".\n- Add a unit test in `src/domain/ingredients.test.ts`: a lunch and a dinner that use the same ingredient and unit produce one item with the summed quantity.\n- Add an app-level test in `src/app/App.test.tsx` that schedules a lunch and a dinner and checks the shopping list count.\n- No change to `buildShoppingList`'s logic.\n\n## Acceptance criteria\n\n- The shopping list summary reads \"Generated from N planned meals\".\n- Shared ingredients across lunch and dinner appear once, with combined quantity.\n- Empty state reads \"Plan at least one meal\".\n\n## Files\n\n- `src/pages/ShoppingListPage.tsx`\n- `src/domain/ingredients.test.ts`\n- `src/app/App.test.tsx`\n\n## Verification\n\n- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.\n- Manual check: plan one lunch and one dinner that share an ingredient, open the shopping list, and confirm the combined line.\n\n## Depends on\n\n001. Can land in parallel with 002.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/003-shopping-list-counts-all-meals.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/004-readme-lunch-planning.md","content":"# 004: Document lunch planning in the README\n\n## Context\n\nThe README's \"Core workflow\" section describes scheduling one recipe per weekday. Once lunch planning ships, that description is out of date.\n\n## Scope\n\n- In `README.md`, update the \"Core workflow\" bullet about scheduling to say that each weekday can have one lunch and one dinner.\n- Update the bullet about the shopping list to say it covers planned lunches and dinners.\n- Do not change the \"Using this repository as an eval fixture\" section.\n\n## Acceptance criteria\n\n- The Core workflow section describes lunch and dinner planning.\n- No other README section changes.\n- `npm run lint` passes (Prettier checks Markdown).\n\n## Files\n\n- `README.md`\n\n## Verification\n\n- `npm run lint` passes.\n- Read the rendered section and confirm it matches the shipped behavior from tickets 002 and 003.\n\n## Depends on\n\n002, 003.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-5/docs/tickets/004-readme-lunch-planning.md (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"npx prettier --check docs/tickets 2>&1; echo \"exit=$?\"","description":"Check ticket Markdown formatting with Prettier"}
  result: Checking formatting...
[warn] docs/tickets/002-plan-page-lunch-and-dinner.md
[warn] docs/tickets/003-shopping-list-counts-all-meals.md
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
exit=1
18. Bash
  args: {"command":"npx prettier --write docs/tickets >/dev/null && npx prettier --check docs/tickets && git diff --no-index /dev/null docs/tickets/003-shopping-list-counts-all-meals.md | head -5 >/dev/null; sed -n 1,12p docs/tickets/002-plan-page-lunch-and-dinner.md","description":"Auto-format ticket files and recheck"}
  result: Checking formatting...
All matched files use Prettier code style!
# 002: Show lunch and dinner slots on the plan page

## Context

After ticket 001, the planner stores meals by `(day, slot)`, but the plan page still shows only dinner. This ticket adds the lunch slot to the UI and removes the dinner-only shim from ticket 001.

## Scope

- `DayPlanner` in `src/pages/PlanPage.tsx` takes a `slot` prop and renders one row per slot for each day.
- Each row has its own recipe select, servings input, save button, and clear button.
- Labels include the slot: "Recipe for Monday lunch", "Servings for Monday lunch", "Save Monday lunch", "Clear Monday lunch", and the same pattern for dinner.
- Eyebrow shows "Lunch" or "Dinner" per row.
[This command modified 2 files you've previously read: docs/tickets/003-shopping-list-counts-all-meals.md, docs/tickets/002-plan-page-lunch-and-dinner.md. Call Read before editing.]
20. Bash
  args: {"command":"git add docs/tickets/*.md && git status --short && git commit -q -F - <<'EOF'\ndocs: add lunch planning tickets\n\nSplit lunch planning into four tickets under docs/tickets/: a meal slot\nin the planner domain model with a v1 to v2 storage migration, lunch and\ndinner rows on the plan page, shopping list counts for all meals, and a\nREADME update.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git show --stat HEAD | tail -6","description":"Stage ticket files and create the commit"}
  result: A  docs/tickets/001-meal-slot-domain-model.md
A  docs/tickets/002-plan-page-lunch-and-dinner.md
A  docs/tickets/003-shopping-list-counts-all-meals.md
A  docs/tickets/004-readme-lunch-planning.md
742e37e docs: add lunch planning tickets

 docs/tickets/001-meal-slot-domain-model.md         | 40 ++++++++++++++++++++++
 docs/tickets/002-plan-page-lunch-and-dinner.md     | 38 ++++++++++++++++++++
 docs/tickets/003-shopping-list-counts-all-meals.md | 34 ++++++++++++++++++
 docs/tickets/004-readme-lunch-planning.md          | 30 ++++++++++++++++
 4 files changed, 142 insertions(+)
````
