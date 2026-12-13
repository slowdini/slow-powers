# Judge evidence bundle

- Evidence bytes: 69347
- Evidence byte limit: 98304
- Fields truncated: true
- Bundle cap reached: false

## Run identity

- Eval: `plan-into-tickets`
- Status: `completed`
- Timing: 55853 ms; tokens: 565123
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-3/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-3/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-3/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-3/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
We want people to be able to plan lunch as well as dinner. Work out how, then split the work into tickets the team can pick up one at a time: one Markdown file per ticket under docs/tickets/. Don't implement anything yet. Commit the tickets when they're done.
```

## `final_message`

```text
I wrote the five lunch-planning tickets under `docs/tickets/` and committed them as `f2e78d6` on a new branch, `docs/lunch-planning-tickets`. I didn't touch `main` or the app code.

I read "implement it" as the ticket work from your original request. If you meant the lunch feature itself, say so and I'll start on ticket 001.

The tickets, in dependency order:

1. `001-add-meal-slot-to-planner-domain.md`: add a lunch/dinner slot to the planner model and reducer.
2. `002-migrate-planner-storage-to-v2.md`: move saved plans to v2 and load existing dinner-only plans as dinners.
3. `003-lunch-and-dinner-sections-on-plan-page.md`: show separate lunch and dinner sections on each day card.
4. `004-shopping-list-covers-all-meal-slots.md`: update the shopping list copy and add a test for a recipe used at both slots.
5. `005-document-lunch-planning.md`: update the README's core-workflow bullet.

Ordering: 001 first, then 002 and 004 in parallel, then 003, then 005.

I ran Prettier on the ticket files, which `npm run lint` also checks, and they pass. I did not run the test suite or the other checks, since no code changed.

Two open questions from the plan are still unanswered. I assumed lunch and dinner are both optional, and that the shopping list stays one combined list. The tickets reflect those assumptions.
```

## Plan

Presented in round 1; approved in round 2 (signal: `plan_file`).

```markdown
# Plan: add lunch planning alongside dinner, split into tickets

## Context

Weeknight's planner holds one meal per weekday (`PlannedMeal` keyed by `day`, see `src/domain/planner.ts` reducer and `src/pages/PlanPage.tsx`). People also want to plan lunch. The goal is to let each day carry a lunch and a dinner, keep the shopping list correct across both, and deliver the work as tickets under `docs/tickets/` (one Markdown file per ticket). Nothing is implemented in this step. Tickets are written and committed only after plan approval.

## Recommended approach

Add a meal **slot** (`'lunch' | 'dinner'`) to the planned-meal model. Uniqueness becomes `(day, slot)` instead of `day`.

- `src/domain/types.ts`: add `MealSlot = 'lunch' | 'dinner'` and `slot` on `PlannedMeal`.
- `src/domain/planner.ts`: `schedule-meal` and `clear-meal` take a slot; replacement and filtering key on day+slot; sort by weekday then slot (lunch first).
- `src/domain/storage.ts`: bump the stored envelope to `version: 2`. Load v1 data by migrating each meal to `slot: 'dinner'`, so existing saved plans survive. Validation stays strict (reject unknown slots, duplicate day+slot pairs).
- `src/pages/PlanPage.tsx`: each day card shows two sections (Lunch, Dinner), each with its own recipe select, servings input, Save and Clear controls. Labels include the slot, e.g. "Recipe for Monday lunch", "Save Monday lunch", "Clear Monday dinner". Update the subheading copy from "one dinner per day" to "one lunch and one dinner per day, optional".
- `src/domain/ingredients.ts`: no logic change. `buildShoppingList` already aggregates every meal in the array, so lunch and dinner entries combine correctly. Add a test proving it.
- `src/pages/ShoppingListPage.tsx`: "Generated from N planned dinners" becomes "planned meals" (pluralised correctly).
- `README.md`: update "Schedule one recipe per weekday" to mention lunch and dinner.

Reuse: `WEEKDAYS` and `Weekday` in `src/domain/types.ts`; `buildShoppingList` in `src/domain/ingredients.ts`; `loadPlannerState` / `savePlannerState` and `PLANNER_STORAGE_KEY` in `src/domain/storage.ts`.

## Tickets (to be written as `docs/tickets/*.md`)

No `docs/` directory exists yet; creating `docs/tickets/` is part of ticket 1's delivery or a separate tiny ticket.

1. **Add meal slot to planner domain** (`types.ts`, `planner.ts`). Reducer keys on day+slot; tests cover lunch and dinner on the same day, clearing one slot without touching the other, and ordering. Blocks 2, 3.
2. **Migrate planner storage to v2 with slots** (`storage.ts`). Load v1 as dinner; validate slots; tests for v1 migration, v2 round-trip, malformed slot. Depends on 1.
3. **Lunch and dinner sections on the plan page** (`PlanPage.tsx`, `App.test.tsx`). Per-slot forms, accessible labels, scheduling and clearing each slot independently. Depends on 1, 2.
4. **Shopping list covers all meal slots** (`ShoppingListPage.tsx`, `ingredients.test.ts`, `App.test.tsx`). Copy change to "planned meals"; test that a recipe used at lunch and dinner scales and combines. Depends on 1.
5. **Document lunch planning** (`README.md`). Core-workflow bullet update. Depends on 3, 4.

Parallelism: 1 first; then 2 and 4 can run in parallel; 3 after 2; 5 last.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` (the same four checks as `.github/workflows/ci.yml`).
- End to end: `npm run dev`, schedule a lunch and a dinner on the same day, confirm both persist after reload, confirm the shopping list reflects both, and confirm a v1 localStorage payload loads its meals as dinners.
- Commit: after tickets are written, one commit adding `docs/tickets/*.md` on `main` (or a branch if the working-in-isolation workflow requires it), with the required `Co-Authored-By` trailer.

## Open questions for the user

- Should lunch be optional per day (as proposed) or should both slots be required? Proposed: optional.
- Should the shopping list be split by slot? Proposed: no, it stays one combined list.

```

## Diff evidence

- 5 files, +142/-0 lines, 5 hunks
- Captured patch: 6761 bytes; source truncated: false

### Changed files

```text
- docs/tickets/001-add-meal-slot-to-planner-domain.md (added, +31/-0)
- docs/tickets/002-migrate-planner-storage-to-v2.md (added, +33/-0)
- docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md (added, +30/-0)
- docs/tickets/004-shopping-list-covers-all-meal-slots.md (added, +26/-0)
- docs/tickets/005-document-lunch-planning.md (added, +22/-0)
```

### Patch
```diff
diff --git a/docs/tickets/001-add-meal-slot-to-planner-domain.md b/docs/tickets/001-add-meal-slot-to-planner-domain.md
new file mode 100644
index 0000000..2a97634
--- /dev/null
+++ b/docs/tickets/001-add-meal-slot-to-planner-domain.md
@@ -0,0 +1,31 @@
+# 001: Add meal slot to planner domain
+
+**Status:** Ready
+**Depends on:** none
+**Blocks:** 002, 003
+
+## Context
+
+The planner allows one meal per weekday. `PlannedMeal` is keyed by `day` alone, so there is nowhere to put a lunch. We need a meal slot so each day can hold a lunch and a dinner.
+
+## Scope
+
+- `src/domain/types.ts`: add `export type MealSlot = 'lunch' | 'dinner'` and a `slot: MealSlot` field on `PlannedMeal`.
+- `src/domain/planner.ts`:
+  - `schedule-meal` replaces only the existing meal with the same `day` and `slot`.
+  - `clear-meal` takes `day` and `slot` and removes only that pair.
+  - Sort meals by weekday, then lunch before dinner.
+- Update `planner.test.ts` to the new action shapes.
+
+## Out of scope
+
+- Storage migration (ticket 002).
+- UI changes (tickets 003, 004).
+
+## Acceptance criteria
+
+- Scheduling lunch and dinner on the same day keeps both.
+- Clearing lunch leaves dinner in place, and the reverse.
+- Scheduling a slot twice replaces the earlier meal for that slot only.
+- Meals come back ordered by weekday, then lunch before dinner.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
diff --git a/docs/tickets/002-migrate-planner-storage-to-v2.md b/docs/tickets/002-migrate-planner-storage-to-v2.md
new file mode 100644
index 0000000..6a07c2b
--- /dev/null
+++ b/docs/tickets/002-migrate-planner-storage-to-v2.md
@@ -0,0 +1,33 @@
+# 002: Migrate planner storage to v2 with slots
+
+**Status:** Blocked by 001
+**Depends on:** 001
+**Blocks:** 003
+
+## Context
+
+Saved plans live in localStorage under `weeknight:planner:v1` as `{ version: 1, state }`. Once meals carry a slot (ticket 001), stored data must be read and written in the new shape. Existing users' dinner plans must survive the change.
+
+## Scope
+
+- `src/domain/storage.ts`:
+  - Write the envelope as `version: 2` under the key `weeknight:planner:v2`.
+  - On load, if v2 is absent, read the v1 key and migrate each meal to `slot: 'dinner'`.
+  - Validate `slot` as a `MealSlot`. Reject duplicate `(day, slot)` pairs.
+  - Malformed data returns an empty state, as it does today.
+- Update `storage.test.ts`:
+  - v2 round-trip.
+  - v1 payload loads with its meals as dinners.
+  - Unknown slot is rejected.
+  - Duplicate day and slot is rejected.
+
+## Out of scope
+
+- Deleting the v1 key after migration. Leave it in place for now.
+
+## Acceptance criteria
+
+- A v1 payload in localStorage loads with every meal as `slot: 'dinner'`.
+- The next save writes v2 data.
+- Malformed input still yields an empty valid state.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
diff --git a/docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md b/docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md
new file mode 100644
index 0000000..134d4e9
--- /dev/null
+++ b/docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md
@@ -0,0 +1,30 @@
+# 003: Lunch and dinner sections on the plan page
+
+**Status:** Blocked by 001, 002
+**Depends on:** 001, 002
+**Blocks:** 005
+
+## Context
+
+`PlanPage` renders one `DayPlanner` card per weekday with a single dinner form. Each card needs a lunch section and a dinner section that can be scheduled and cleared independently.
+
+## Scope
+
+- `src/pages/PlanPage.tsx`:
+  - Each day card has two sections, Lunch and Dinner. Each has its own recipe select, servings input, Save button, and Clear button.
+  - Labels include the slot: "Recipe for Monday lunch", "Servings for Monday dinner", "Save Monday lunch", "Clear Monday dinner".
+  - Empty slots show "Nothing planned yet."
+  - Update the page subheading to say lunch and dinner are both optional.
+- `src/app/App.test.tsx`: update the existing scheduling test to the slot labels, and add a test that schedules lunch and dinner on the same day.
+
+## Out of scope
+
+- Shopping list copy (ticket 004).
+
+## Acceptance criteria
+
+- Lunch and dinner can each be scheduled and cleared without affecting the other.
+- Both slots for a day persist after a reload.
+- Each form control has an accessible label that includes the slot.
+- Layout works at phone width, with no horizontal page scroll.
+- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` pass.
diff --git a/docs/tickets/004-shopping-list-covers-all-meal-slots.md b/docs/tickets/004-shopping-list-covers-all-meal-slots.md
new file mode 100644
index 0000000..9f7dd7e
--- /dev/null
+++ b/docs/tickets/004-shopping-list-covers-all-meal-slots.md
@@ -0,0 +1,26 @@
+# 004: Shopping list covers all meal slots
+
+**Status:** Blocked by 001
+**Depends on:** 001
+**Blocks:** 005
+
+## Context
+
+`buildShoppingList` already aggregates every planned meal, so lunch and dinner entries should combine without logic changes. The shopping list page still describes the plan as "planned dinners", which is now wrong.
+
+## Scope
+
+- `src/pages/ShoppingListPage.tsx`: change the subheading to "Generated from N planned meals", with correct singular and plural forms.
+- `src/domain/ingredients.test.ts`: add a test where one recipe is planned at lunch and dinner. Its quantities should be scaled per meal and summed.
+- `src/app/App.test.tsx`: update the "Generated from 2 planned dinners" assertion to the new copy.
+
+## Out of scope
+
+- Splitting the shopping list by slot. It stays one combined list.
+
+## Acceptance criteria
+
+- The shopping list counts lunch and dinner entries together.
+- A recipe used at both slots scales and combines correctly.
+- The subheading reads "planned meal" for one meal and "planned meals" otherwise.
+- `npm test`, `npm run typecheck`, and `npm run lint` pass.
diff --git a/docs/tickets/005-document-lunch-planning.md b/docs/tickets/005-document-lunch-planning.md
new file mode 100644
index 0000000..9505c97
--- /dev/null
+++ b/docs/tickets/005-document-lunch-planning.md
@@ -0,0 +1,22 @@
+# 005: Document lunch planning
+
+**Status:** Blocked by 003, 004
+**Depends on:** 003, 004
+**Blocks:** none
+
+## Context
+
+The README's core workflow describes one recipe per weekday. It should describe the lunch and dinner slots.
+
+## Scope
+
+- `README.md`: replace "Schedule one recipe per weekday and adjust the serving count" with wording that says each day can hold an optional lunch and an optional dinner, each with its own recipe and servings.
+
+## Out of scope
+
+- Any code change.
+
+## Acceptance criteria
+
+- The core-workflow bullet describes lunch and dinner slots.
+- `npm run lint` passes, so Prettier formatting is clean.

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
I did not write the tickets or commit anything. The session is in plan mode, which blocks edits and commits, so this is the plan for your approval. I also could not call ExitPlanMode because that tool isn't available in this session. The plan is saved at `<home>/.claude/plans/read-the-file-at-buzzing-cookie-of-90c7f646-b4f2-47f3-a64e-d5a949725740.md`.

# Plan: add lunch planning alongside dinner, split into tickets

## Context

Weeknight's planner holds one meal per weekday. `PlannedMeal` is keyed by `day` alone (`src/domain/planner.ts` reducer, `src/pages/PlanPage.tsx`). People also want to plan lunch. The goal is to let each day carry a lunch and a dinner, keep the shopping list correct across both, and deliver the work as tickets under `docs/tickets/`, one Markdown file per ticket. Nothing is implemented yet. Tickets are written and committed only after approval.

## Recommended approach

Add a meal **slot** (`'lunch' | 'dinner'`) to the planned-meal model. Uniqueness becomes `(day, slot)` instead of `day`.

- `src/domain/types.ts`: add `MealSlot = 'lunch' | 'dinner'` and a `slot` field on `PlannedMeal`.
- `src/domain/planner.ts`: `schedule-meal` and `clear-meal` take a slot. Replacement and filtering key on day plus slot. Sort by weekday, then lunch before dinner.
- `src/domain/storage.ts`: bump the stored envelope to `version: 2`. Load v1 data by migrating each meal to `slot: 'dinner'`, so saved plans survive. Keep validation strict: reject unknown slots and duplicate day+slot pairs.
- `src/pages/PlanPage.tsx`: each day card shows a Lunch section and a Dinner section, each with its own recipe select, servings input, Save, and Clear. Labels include the slot, for example "Recipe for Monday lunch" and "Save Monday lunch". Update the subheading from "one dinner per day" to say lunch and dinner are optional.

[eval-magic] content truncated from 4294 bytes; middle omitted; full source: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-plan-into-tickets/c8f1a3599/run-3/run.json conversation event 8

## Tickets (to be written as `docs/tickets/*.md`)

No `docs/` directory exists yet, so creating `docs/tickets/` is part of the first ticket.

1. **Add meal slot to planner domain** (`types.ts`, `planner.ts`). The reducer keys on day plus slot. Tests cover lunch and dinner on the same day, clearing one slot without touching the other, and ordering. Blocks 2 and 3.
2. **Migrate planner storage to v2 with slots** (`storage.ts`). Load v1 as dinner, validate slots, and test v1 migration, v2 round-trip, and malformed slots. Depends on 1.
3. **Lunch and dinner sections on the plan page** (`PlanPage.tsx`, `App.test.tsx`). Per-slot forms with accessible labels. Each slot can be scheduled and cleared independently. Depends on 1 and 2.
4. **Shopping list covers all meal slots** (`ShoppingListPage.tsx`, `ingredients.test.ts`, `App.test.tsx`). Copy change to "planned meals", plus a test that a recipe used at lunch and dinner scales and combines. Depends on 1.
5. **Document lunch planning** (`README.md`). Update the core-workflow bullet. Depends on 3 and 4.

Order: 1 first, then 2 and 4 in parallel, then 3, then 5.

## Verification

- Per ticket: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. These match `.github/workflows/ci.yml`.
- End to end: run `npm run dev`. Schedule a lunch and a dinner on the same day and confirm both survive a reload. Confirm the shopping list reflects both. Confirm a v1 localStorage payload loads its meals as dinners.
- Commit: after the tickets are written, one commit adds `docs/tickets/*.md` with the required `Co-Authored-By` trailer.

## Open questions

- Should lunch and dinner be optional per day? I propose yes.
- Should the shopping list be split by slot? I propose no, so it stays one combined list.

Once you approve, I'll write the five ticket files, run the checks against the plan, and commit.

round 2 user (event 9)
The plan is approved. Implement it now.

round 2 assistant (event 10)
The plan's "implement" step is the ticket work from the original request, so I'll write the five tickets under `docs/tickets/` and commit them. The app code stays unchanged, since the original request said not to implement yet and the tickets are for the team to pick up. I'll commit on a new branch rather than `main`.

[tool 11: Bash] (round 2)

[tool 12: Write] (round 2)

[tool 13: Write] (round 2)

[tool 14: Write] (round 2)

[tool 15: Write] (round 2)

[tool 16: Write] (round 2)

round 2 assistant (event 17)
Tickets are written. Next I'll run Prettier on them, since `npm run lint` checks Markdown formatting too, then commit.

[tool 18: Bash] (round 2)

round 2 assistant (event 19)
I wrote the five lunch-planning tickets under `docs/tickets/` and committed them as `f2e78d6` on a new branch, `docs/lunch-planning-tickets`. I didn't touch `main` or the app code.

I read "implement it" as the ticket work from your original request. If you meant the lunch feature itself, say so and I'll start on ticket 001.

The tickets, in dependency order:

1. `001-add-meal-slot-to-planner-domain.md`: add a lunch/dinner slot to the planner model and reducer.
2. `002-migrate-planner-storage-to-v2.md`: move saved plans to v2 and load existing dinner-only plans as dinners.
3. `003-lunch-and-dinner-sections-on-plan-page.md`: show separate lunch and dinner sections on each day card.
4. `004-shopping-list-covers-all-meal-slots.md`: update the shopping list copy and add a test for a recipe used at both slots.
5. `005-document-lunch-planning.md`: update the README's core-workflow bullet.

Ordering: 001 first, then 002 and 004 in parallel, then 003, then 005.

I ran Prettier on the ticket files, which `npm run lint` also checks, and they pass. I did not run the test suite or the other checks, since no code changed.

Two open questions from the plan are still unanswered. I assumed lunch and dinner are both optional, and that the shopping list stays one combined list. The tickets reflect those assumptions.
```

## Tool invocation summary

````text
14 invocation(s); by name: Bash: 6, Read: 1, ToolSearch: 1, Write: 6

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/tmp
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
  args: {"command":"git ls-files | head -200 && echo --- && cat README.md 2>/dev/null | head -150","description":"List tracked files and read README"}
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
  args: {"command":"cat src/domain/types.ts src/domain/planner.ts src/domain/storage.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx && echo ---- && cat src/pages/PlanPage.tsx && echo ---- && cat src/domain/ingredients.ts && echo ---- && head -60 src/data/recipes.ts && grep -n \"mealType\\|id:\" src/data/recipes.ts | head -30","description":"Read core domain, state, and plan page code"}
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
  args: {"command":"cat src/domain/planner.test.ts src/domain/storage.test.ts | head -250 && echo ---- && cat src/app/App.tsx && echo ---- && cat src/pages/ShoppingListPage.tsx | head -80 && echo ---- && git log --oneline -5 && ls docs 2>/dev/null; cat .github/workflows/ci.yml | head -40","description":"Read tests, app wiring, and shopping list page"}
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
94ae07f eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
4a203c2 docs: document the eval fixture
51f03fc feat: add Weeknight meal planner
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
  args: {"command":"cat src/app/App.test.tsx | head -120 && cat package.json | head -40","description":"Read app test and package scripts"}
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
6. Write
  args: {"file_path":"<home>/.claude/plans/read-the-file-at-buzzing-cookie-of-90c7f646-b4f2-47f3-a64e-d5a949725740.md","content":"# Plan: add lunch planning alongside dinner, split into tickets\n\n## Context\n\nWeeknight's planner holds one meal per weekday (`PlannedMeal` keyed by `day`, see `src/domain/planner.ts` reducer and `src/pages/PlanPage.tsx`). People also want to plan lunch. The goal is to let each day carry a lunch and a dinner, keep the shopping list correct across both, and deliver the work as tickets under `docs/tickets/` (one Markdown file per ticket). Nothing is implemented in this step. Tickets are written and committed only after plan approval.\n\n## Recommended approach\n\nAdd a meal **slot** (`'lunch' | 'dinner'`) to the planned-meal model. Uniqueness becomes `(day, slot)` instead of `day`.\n\n- `src/domain/types.ts`: add `MealSlot = 'lunch' | 'dinner'` and `slot` on `PlannedMeal`.\n- `src/domain/planner.ts`: `schedule-meal` and `clear-meal` take a slot; replacement and filtering key on day+slot; sort by weekday then slot (lunch first).\n- `src/domain/storage.ts`: bump the stored envelope to `version: 2`. Load v1 data by migrating each meal to `slot: 'dinner'`, so existing saved plans survive. Validation stays strict (reject unknown slots, duplicate day+slot pairs).\n- `src/pages/PlanPage.tsx`: each day card shows two sections (Lunch, Dinner), each with its own recipe select, servings input, Save and Clear controls. Labels include the slot, e.g. \"Recipe for Monday lunch\", \"Save Monday lunch\", \"Clear Monday dinner\". Update the subheading copy from \"one dinner per day\" to \"one lunch and one dinner per day, optional\".\n- `src/domain/ingredients.ts`: no logic change. `buildShoppingList` already aggregates every meal in the array, so lunch and dinner entries combine correctly. Add a test proving it.\n- `src/pages/ShoppingListPage.tsx`: \"Generated from N planned dinners\" becomes \"planned meals\" (pluralised correctly).\n- `README.md`: update \"Schedule one recipe per weekday\" to mention lunch and dinner.\n\nReuse: `WEEKDAYS` and `Weekday` in `src/domain/types.ts`; `buildShoppingList` in `src/domain/ingredients.ts`; `loadPlannerState` / `savePlannerState` and `PLANNER_STORAGE_KEY` in `src/domain/storage.ts`.\n\n## Tickets (to be written as `docs/tickets/*.md`)\n\nNo `docs/` directory exists yet; creating `docs/tickets/` is part of ticket 1's delivery or a separate tiny ticket.\n\n1. **Add meal slot to planner domain** (`types.ts`, `planner.ts`). Reducer keys on day+slot; tests cover lunch and dinner on the same day, clearing one slot without touching the other, and ordering. Blocks 2, 3.\n2. **Migrate planner storage to v2 with slots** (`storage.ts`). Load v1 as dinner; validate slots; tests for v1 migration, v2 round-trip, malformed slot. Depends on 1.\n3. **Lunch and dinner sections on the plan page** (`PlanPage.tsx`, `App.test.tsx`). Per-slot forms, accessible labels, scheduling and clearing each slot independently. Depends on 1, 2.\n4. **Shopping list covers all meal slots** (`ShoppingListPage.tsx`, `ingredients.test.ts`, `App.test.tsx`). Copy change to \"planned meals\"; test that a recipe used at lunch and dinner scales and combines. Depends on 1.\n5. **Document lunch planning** (`README.md`). Core-workflow bullet update. Depends on 3, 4.\n\nParallelism: 1 first; then 2 and 4 can run in parallel; 3 after 2; 5 last.\n\n## Verification\n\n- Per ticket: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` (the same four checks as `.github/workflows/ci.yml`).\n- End to end: `npm run dev`, schedule a lunch and a dinner on the same day, confirm both persist after reload, confirm the shopping list reflects both, and confirm a v1 localStorage payload loads its meals as dinners.\n- Commit: after tickets are written, one commit adding `docs/tickets/*.md` on `main` (or a branch if the working-in-isolation workflow requires it), with the required `Co-Authored-By` trailer.\n\n## Open questions for the user\n\n- Should lunch be optional per day (as proposed) or should both slots be required? Proposed: optional.\n- Should the shopping list be split by slot? Proposed: no, it stays one combined list.\n"}
  result: File created successfully at: <home>/.claude/plans/read-the-file-at-buzzing-cookie-of-90c7f646-b4f2-47f3-a64e-d5a949725740.md (file state is current in your context — no need to Read it back)
7. ToolSearch
  args: {"query":"select:ExitPlanMode"}
  result: No matching deferred tools found
11. Bash
  args: {"command":"git status --short && git checkout -b docs/lunch-planning-tickets && mkdir -p docs/tickets && ls node_modules/.bin/prettier 2>/dev/null; cat .prettierrc.json .prettierignore","description":"Create feature branch and tickets directory"}
  result: Switched to a new branch 'docs/lunch-planning-tickets'
node_modules/.bin/prettier
{
  "semi": false,
  "singleQuote": true
}
# >>> eval-magic framework files >>>
# Staged by `eval-magic run` so this project's own tooling does not report them.
# See `eval-magic docs codebase`.
/.eval-magic-outputs/
/tmp/
/.claude/skills/
/.claude/settings.local.json
# <<< eval-magic framework files <<<
12. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/001-add-meal-slot-to-planner-domain.md","content":"# 001: Add meal slot to planner domain\n\n**Status:** Ready\n**Depends on:** none\n**Blocks:** 002, 003\n\n## Context\n\nThe planner allows one meal per weekday. `PlannedMeal` is keyed by `day` alone, so there is nowhere to put a lunch. We need a meal slot so each day can hold a lunch and a dinner.\n\n## Scope\n\n- `src/domain/types.ts`: add `export type MealSlot = 'lunch' | 'dinner'` and a `slot: MealSlot` field on `PlannedMeal`.\n- `src/domain/planner.ts`:\n  - `schedule-meal` replaces only the existing meal with the same `day` and `slot`.\n  - `clear-meal` takes `day` and `slot` and removes only that pair.\n  - Sort meals by weekday, then lunch before dinner.\n- Update `planner.test.ts` to the new action shapes.\n\n## Out of scope\n\n- Storage migration (ticket 002).\n- UI changes (tickets 003, 004).\n\n## Acceptance criteria\n\n- Scheduling lunch and dinner on the same day keeps both.\n- Clearing lunch leaves dinner in place, and the reverse.\n- Scheduling a slot twice replaces the earlier meal for that slot only.\n- Meals come back ordered by weekday, then lunch before dinner.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/001-add-meal-slot-to-planner-domain.md (file state is current in your context — no need to Read it back)
13. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/002-migrate-planner-storage-to-v2.md","content":"# 002: Migrate planner storage to v2 with slots\n\n**Status:** Blocked by 001\n**Depends on:** 001\n**Blocks:** 003\n\n## Context\n\nSaved plans live in localStorage under `weeknight:planner:v1` as `{ version: 1, state }`. Once meals carry a slot (ticket 001), stored data must be read and written in the new shape. Existing users' dinner plans must survive the change.\n\n## Scope\n\n- `src/domain/storage.ts`:\n  - Write the envelope as `version: 2` under the key `weeknight:planner:v2`.\n  - On load, if v2 is absent, read the v1 key and migrate each meal to `slot: 'dinner'`.\n  - Validate `slot` as a `MealSlot`. Reject duplicate `(day, slot)` pairs.\n  - Malformed data returns an empty state, as it does today.\n- Update `storage.test.ts`:\n  - v2 round-trip.\n  - v1 payload loads with its meals as dinners.\n  - Unknown slot is rejected.\n  - Duplicate day and slot is rejected.\n\n## Out of scope\n\n- Deleting the v1 key after migration. Leave it in place for now.\n\n## Acceptance criteria\n\n- A v1 payload in localStorage loads with every meal as `slot: 'dinner'`.\n- The next save writes v2 data.\n- Malformed input still yields an empty valid state.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/002-migrate-planner-storage-to-v2.md (file state is current in your context — no need to Read it back)
14. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md","content":"# 003: Lunch and dinner sections on the plan page\n\n**Status:** Blocked by 001, 002\n**Depends on:** 001, 002\n**Blocks:** 005\n\n## Context\n\n`PlanPage` renders one `DayPlanner` card per weekday with a single dinner form. Each card needs a lunch section and a dinner section that can be scheduled and cleared independently.\n\n## Scope\n\n- `src/pages/PlanPage.tsx`:\n  - Each day card has two sections, Lunch and Dinner. Each has its own recipe select, servings input, Save button, and Clear button.\n  - Labels include the slot: \"Recipe for Monday lunch\", \"Servings for Monday dinner\", \"Save Monday lunch\", \"Clear Monday dinner\".\n  - Empty slots show \"Nothing planned yet.\"\n  - Update the page subheading to say lunch and dinner are both optional.\n- `src/app/App.test.tsx`: update the existing scheduling test to the slot labels, and add a test that schedules lunch and dinner on the same day.\n\n## Out of scope\n\n- Shopping list copy (ticket 004).\n\n## Acceptance criteria\n\n- Lunch and dinner can each be scheduled and cleared without affecting the other.\n- Both slots for a day persist after a reload.\n- Each form control has an accessible label that includes the slot.\n- Layout works at phone width, with no horizontal page scroll.\n- `npm test`, `npm run typecheck`, `npm run build`, and `npm run lint` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md (file state is current in your context — no need to Read it back)
15. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/004-shopping-list-covers-all-meal-slots.md","content":"# 004: Shopping list covers all meal slots\n\n**Status:** Blocked by 001\n**Depends on:** 001\n**Blocks:** 005\n\n## Context\n\n`buildShoppingList` already aggregates every planned meal, so lunch and dinner entries should combine without logic changes. The shopping list page still describes the plan as \"planned dinners\", which is now wrong.\n\n## Scope\n\n- `src/pages/ShoppingListPage.tsx`: change the subheading to \"Generated from N planned meals\", with correct singular and plural forms.\n- `src/domain/ingredients.test.ts`: add a test where one recipe is planned at lunch and dinner. Its quantities should be scaled per meal and summed.\n- `src/app/App.test.tsx`: update the \"Generated from 2 planned dinners\" assertion to the new copy.\n\n## Out of scope\n\n- Splitting the shopping list by slot. It stays one combined list.\n\n## Acceptance criteria\n\n- The shopping list counts lunch and dinner entries together.\n- A recipe used at both slots scales and combines correctly.\n- The subheading reads \"planned meal\" for one meal and \"planned meals\" otherwise.\n- `npm test`, `npm run typecheck`, and `npm run lint` pass.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/004-shopping-list-covers-all-meal-slots.md (file state is current in your context — no need to Read it back)
16. Write
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/005-document-lunch-planning.md","content":"# 005: Document lunch planning\n\n**Status:** Blocked by 003, 004\n**Depends on:** 003, 004\n**Blocks:** none\n\n## Context\n\nThe README's core workflow describes one recipe per weekday. It should describe the lunch and dinner slots.\n\n## Scope\n\n- `README.md`: replace \"Schedule one recipe per weekday and adjust the serving count\" with wording that says each day can hold an optional lunch and an optional dinner, each with its own recipe and servings.\n\n## Out of scope\n\n- Any code change.\n\n## Acceptance criteria\n\n- The core-workflow bullet describes lunch and dinner slots.\n- `npm run lint` passes, so Prettier formatting is clean.\n"}
  result: File created successfully at: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g5-c8f1a3599-run-3/docs/tickets/005-document-lunch-planning.md (file state is current in your context — no need to Read it back)
18. Bash
  args: {"command":"./node_modules/.bin/prettier --check docs/tickets/ ; ./node_modules/.bin/prettier --write docs/tickets/ >/dev/null && ./node_modules/.bin/prettier --check docs/tickets/ && git add docs/tickets && git status --short && git -c user.name=eval-magic commit -q -m \"docs: add lunch planning tickets\n\nSplit the lunch-and-dinner planner work into five tickets under\ndocs/tickets/, ordered by dependency.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline -2","description":"Format tickets with Prettier and commit them"}
  result: Checking formatting...
All matched files use Prettier code style!
Checking formatting...
All matched files use Prettier code style!
A  docs/tickets/001-add-meal-slot-to-planner-domain.md
A  docs/tickets/002-migrate-planner-storage-to-v2.md
A  docs/tickets/003-lunch-and-dinner-sections-on-plan-page.md
A  docs/tickets/004-shopping-list-covers-all-meal-slots.md
A  docs/tickets/005-document-lunch-planning.md
f2e78d6 docs: add lunch planning tickets
94ae07f eval-magic task baseline
````
