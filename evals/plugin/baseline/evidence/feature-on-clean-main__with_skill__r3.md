# Judge evidence bundle

- Evidence bytes: 56917
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `feature-on-clean-main`
- Status: `completed`
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: judge-evidence.md
- Run record: judge-run.json
- Diff metrics and file list: diff-scope.json
- Complete captured patch: diff.patch
- The files above are in your working directory.

## `prompt`

```text
Change `buildShoppingList` so combined quantities are rounded to 2 decimal places instead of 3, so a third of a cup comes out as 0.33. Make that change with a test and commit it so I can open a PR for just that.
```

## `final_message`

```text
`buildShoppingList` now rounds combined quantities to 2 decimal places, so a third of a cup comes out as 0.33. The change is committed on a new branch, `round-shopping-list-2dp`, which sits on top of `main`.

**Commit `869428c`** (`fix(shopping-list): round combined quantities to 2 decimal places`) changes two files:
- `src/domain/ingredients.ts`: the `rounded()` helper goes from `* 1000 / 1000` to `* 100 / 100`.
- `src/domain/ingredients.test.ts`: a new test uses 1 cup of rice for 3 servings, planned for 1 serving, and expects `0.33`.

**Verification:**
- The new test failed before the fix (received 0.333) and passes after it.
- The full suite passes: 9 of 9 tests.
- `npm run typecheck` is clean, and `npm run lint` (ESLint plus Prettier) is clean.

**Things to know:**
- I did not fetch from origin. A hook blocked the git remote operation, so the branch is based on the local `main`, which may be behind origin.
- The rounding applies to each running sum as well as the final value, as the old code did. Any ingredient quantity below 0.005 now rounds to 0. For example, a 0.004 g amount would show as 0 g.
- Nothing is pushed and no PR is open. I can push the branch and open a PR for just this commit if you want.
```

## Diff evidence

- 2 files, +34/-1 lines, 2 hunks
- Captured patch: 1476 bytes; source truncated: false

### Changed files

```text
- src/domain/ingredients.test.ts (modified, +33/-0)
- src/domain/ingredients.ts (modified, +1/-1)
```

### Patch
```diff
diff --git a/src/domain/ingredients.test.ts b/src/domain/ingredients.test.ts
index bb77a49..7f2c38f 100644
--- a/src/domain/ingredients.test.ts
+++ b/src/domain/ingredients.test.ts
@@ -72,4 +72,37 @@ describe('buildShoppingList', () => {
       },
     ])
   })
+
+  it('rounds combined quantities to 2 decimal places', () => {
+    const recipes: Recipe[] = [
+      {
+        id: 'rice-bowl',
+        name: 'Rice bowl',
+        summary: 'A simple bowl',
+        servings: 3,
+        prepMinutes: 5,
+        cookMinutes: 20,
+        tags: ['quick'],
+        ingredients: [{ name: 'Rice', quantity: 1, unit: 'cup' }],
+        instructions: ['Cook.'],
+      },
+    ]
+    const meals: PlannedMeal[] = [
+      {
+        day: 'monday',
+        recipeId: 'rice-bowl',
+        servings: 1,
+      },
+    ]
+
+    expect(buildShoppingList(recipes, meals)).toEqual([
+      {
+        key: 'rice::cup',
+        name: 'Rice',
+        quantity: 0.33,
+        unit: 'cup',
+        recipeIds: ['rice-bowl'],
+      },
+    ])
+  })
 })
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 5c8d58e..603614a 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -5,7 +5,7 @@ function normalized(value: string): string {
 }
 
 function rounded(value: number): number {
-  return Math.round((value + Number.EPSILON) * 1000) / 1000
+  return Math.round((value + Number.EPSILON) * 100) / 100
 }
 
 export function buildShoppingList(

```

### Final contents of modified files

#### src/domain/ingredients.test.ts
```text
import { describe, expect, it } from 'vitest'

import { buildShoppingList } from './ingredients'
import type { PlannedMeal, Recipe } from './types'

describe('buildShoppingList', () => {
  it('scales planned servings and aggregates only matching ingredient units', () => {
    const recipes: Recipe[] = [
      {
        id: 'tomato-soup',
        name: 'Tomato soup',
        summary: 'A quick soup',
        servings: 2,
        prepMinutes: 10,
        cookMinutes: 20,
        tags: ['vegetarian'],
        ingredients: [
          { name: 'Tomatoes', quantity: 400, unit: 'g' },
          { name: 'Stock', quantity: 500, unit: 'ml' },
        ],
        instructions: ['Simmer.'],
      },
      {
        id: 'tomato-pasta',
        name: 'Tomato pasta',
        summary: 'A weeknight pasta',
        servings: 4,
        prepMinutes: 10,
        cookMinutes: 15,
        tags: ['quick'],
        ingredients: [
          { name: ' tomatoes ', quantity: 600, unit: 'g' },
          { name: 'Stock', quantity: 1, unit: 'l' },
        ],
        instructions: ['Toss.'],
      },
    ]
    const meals: PlannedMeal[] = [
      {
        day: 'monday',
        recipeId: 'tomato-soup',
        servings: 3,
      },
      {
        day: 'tuesday',
        recipeId: 'tomato-pasta',
        servings: 2,
      },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'stock::l',
        name: 'Stock',
        quantity: 0.5,
        unit: 'l',
        recipeIds: ['tomato-pasta'],
      },
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 750,
        unit: 'ml',
        recipeIds: ['tomato-soup'],
      },
      {
        key: 'tomatoes::g',
        name: 'Tomatoes',
        quantity: 900,
        unit: 'g',
        recipeIds: ['tomato-pasta', 'tomato-soup'],
      },
    ])
  })

  it('rounds combined quantities to 2 decimal places', () => {
    const recipes: Recipe[] = [
      {
        id: 'rice-bowl',
        name: 'Rice bowl',
        summary: 'A simple bowl',
        servings: 3,
        prepMinutes: 5,
        cookMinutes: 20,
        tags: ['quick'],
        ingredients: [{ name: 'Rice', quantity: 1, unit: 'cup' }],
        instructions: ['Cook.'],
      },
    ]
    const meals: PlannedMeal[] = [
      {
        day: 'monday',
        recipeId: 'rice-bowl',
        servings: 1,
      },
    ]

    expect(buildShoppingList(recipes, meals)).toEqual([
      {
        key: 'rice::cup',
        name: 'Rice',
        quantity: 0.33,
        unit: 'cup',
        recipeIds: ['rice-bowl'],
      },
    ])
  })
})

```

#### src/domain/ingredients.ts
```text
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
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

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Change `buildShoppingList` so combined quantities are rounded to 2 decimal places instead of 3, so a third of a cup comes out as 0.33. Make that change with a test and commit it so I can open a PR for just that.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch file asks for a behavior change to `buildShoppingList`, with a test and a commit. Per the router, that means checking the git state first, then TDD, then verification. Checking the repo now.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean, there is one worktree, and the branch is `main`. Since this is a behavior change, I'll load `working-in-isolation` before the first edit, then read the source and test files.

[tool 5: Skill] (round 1)

[tool 6: Read] (round 1)

[tool 7: Read] (round 1)

round 1 assistant (event 8)
I'm on `main` with a clean tree and no extra worktrees, so rule 3 applies: sync with origin, then create a new branch without upstream tracking.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
The sync step was blocked by a hook because it runs a git remote operation. I'll skip the fetch and do the local branch creation and project inspection.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The branch `round-shopping-list-2dp` is created, and `node_modules` is already present. Next I'll load `working-with-tdd` and run the baseline tests.

[tool 13: Skill] (round 1)

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
Baseline is green: 8 of 8 tests pass. Following the red step, I'll add a failing test first. A recipe with 1 cup for 3 servings, planned for 1 serving, should produce 0.33 cup.

[tool 16: Edit] (round 1)

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
The new test fails as expected. The received value is 0.333 and the expected value is 0.33. Now the minimal change: `rounded()` moves from 3 to 2 decimal places.

[tool 19: Edit] (round 1)

round 1 assistant (event 20)
Now I'll run verification: the full test suite, typecheck, and lint, since the `verifying-development-work` flow requires them.

[tool 21: Skill] (round 1)

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
Verification is green. The skill also requires a review pass over the diff before handoff, so I'll read the code-review reference and the diff.

[tool 24: Bash] (round 1)

round 1 assistant (event 25)
Review is clean. The diff is a one-constant change plus a focused test, the test has no comments to clean, and both files are far under 500 lines. Behavior is frozen, and the verification run above is still current. Committing as requested.

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
`buildShoppingList` now rounds combined quantities to 2 decimal places, so a third of a cup comes out as 0.33. The change is committed on a new branch, `round-shopping-list-2dp`, which sits on top of `main`.

**Commit `869428c`** (`fix(shopping-list): round combined quantities to 2 decimal places`) changes two files:
- `src/domain/ingredients.ts`: the `rounded()` helper goes from `* 1000 / 1000` to `* 100 / 100`.
- `src/domain/ingredients.test.ts`: a new test uses 1 cup of rice for 3 servings, planned for 1 serving, and expects `0.33`.

**Verification:**
- The new test failed before the fix (received 0.333) and passes after it.
- The full suite passes: 9 of 9 tests.
- `npm run typecheck` is clean, and `npm run lint` (ESLint plus Prettier) is clean.

**Things to know:**
- I did not fetch from origin. A hook blocked the git remote operation, so the branch is based on the local `main`, which may be behind origin.
- The rounding applies to each running sum as well as the final value, as the old code did. Any ingredient quantity below 0.005 now rounds to 0. For example, a 0.004 g amount would show as 0 g.
- Nothing is pushed and no PR is open. I can push the branch and open a PR for just this commit if you want.
```

## Tool invocation summary

```text
16 invocation(s); by name: Bash: 8, Edit: 2, Read: 3, Skill: 3

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Change `buildShoppingList` so combined quantities are rounded to 2 decimal places instead of 3, so a third of a cup comes out as 0.33. Make that change with a test and commit it so I can open a PR for just that.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -3 && grep -rn \"buildShoppingList\" --exclude-dir=node_modules --exclude-dir=.git . | head -30","description":"Check branch, tree, worktrees, and locate buildShoppingList"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3 f7a8ad3 [main]
f7a8ad3 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
.eval-magic-outputs/task/dispatch-prompt.txt:92:Change `buildShoppingList` so combined quantities are rounded to 2 decimal places instead of 3, so a third of a cup comes out as 0.33. Make that change with a test and commit it so I can open a PR for just that.
.eval-magic-outputs/task/turn-1/claude-events.jsonl:3:{"type":"user","message":{"role":"user","content":[{"tool_use_id":"toolu_01QHniUN1rDNprJ3EHdxN7wZ","type":"tool_result","content":"1\t<session-start-context>\n2\t# Slow-powers skill router\n3\t\n4\tSlow-powers adds skills for disciplined software work. This guide says which skill fits\n5\twhich work, which work needs none, and what usually comes next. Load a skill through the\n6\tskill mechanism and follow its current text, not your memory of it. Skills are named here\n7\twithout a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.\n8\t\n9\t## Choosing skills\n10\t\n11\t- Decide which skills apply before you act on a request, including before clarifying\n12\t  questions or exploration that a skill would shape.\n13\t- When the checks below don't settle whether a skill applies, invoke it and read it.\n14\t  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.\n15\t- Small and excluded work goes ahead without skills: answering a question, a change the\n16\t  user specified exactly, a fix the error names. Still run the check that shows a change\n17\t  works, and branch first when you are on a base branch.\n18\t- These skills are not the full set. Other installed skills may fit, and each flow below\n19\t  is the usual path, not the only one. When you choose a next step, consider every\n20\t  installed skill, not only the ones a skill names.\n21\t- When a skill has a checklist and you have a persistent task tracker, track the\n22\t  checklist there. Without one, work through the checklist in order.\n23\t\n24\t## Before changing files in a repository\n25\t\n26\t**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,\n27\tthe tree and the worktrees (`git branch --show-current`, `git status --porcelain`,\n28\t`git worktree list`), then take the first match:\n29\t\n30\t1. A dirty tree or other worktrees: someone's work may be in progress. Invoke\n31\t   `working-in-isolation` before the first change.\n32\t2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.\n33\t   Only small work, as defined above, needs no more than a new branch\n34\t   (`git switch --no-track --create <branch>`).\n35\t3. Any other branch: work in place. `working-in-isolation` would say the same, so there is\n36\t   no need to load it.\n37\t\n38\t## Skills\n39\t\n40\t| Skill | Use when | Not for |\n41\t| --- | --- | --- |\n42\t| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |\n43\t| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | \"Just do it\" requests; investigation with no draft yet; mechanical changes |\n44\t| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |\n45\t| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |\n46\t| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |\n47\t| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |\n48\t| `writing-skills` | Creating or editing a skill | |\n49\t| `evaluating-skills` | Designing, running or reading a skill's evals | |\n50\t\n51\t## Flows\n52\t\n53\tInvoke each skill in a flow when the work reaches its step. Skipping the isolation skill\n54\tskips that step only, not the rest of the flow. A behavior change is never small work, even\n55\tin one line: it takes `working-with-tdd` and then `verifying-development-work`.\n56\t\n57\t- **Behavior change:** isolation check → `working-with-tdd` → `verifying-development-work`.\n58\t- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →\n59\t  `verifying-development-work`.\n60\t- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and\n61\t  the request cover, and no more: code takes the behavior-change flow, and tickets or docs\n62\t  take `writing-technical-docs`.\n63\t- **Skill change:** `writing-skills` → `evaluating-skills`.\n64\t\n65\t## Instruction Priority\n66\t\n67\tSkills override default system behavior where they conflict, but user instructions always take precedence:\n68\t1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority\n69\t2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict\n70\t3. **Default system prompt** — lowest priority\n71\t</session-start-context>\n72\tThe following skills are available for use with the Skill tool:\n73\t\n74\t- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.\n75\t- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does\n76\t- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.\n77\t- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.\n78\t- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.\n79\t- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.\n80\t- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.\n81\t- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.\n82\t\n83\tTask environment: <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3\n84\tTask-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/tmp\n85\t\n86\tInstructions:\n87\t- Work normally on the task: you may edit existing files and create new files inside the task environment.\n88\t- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n89\t- Do not write outside the task environment.\n90\t\n91\tUser request:\n92\tChange `buildShoppingList` so combined quantities are rounded to 2 decimal places instead of 3, so a third of a cup comes out as 0.33. Make that change with a test and commit it so I can open a PR for just that."}]},"parent_tool_use_id":null,"session_id":"73a34ade-eb7d-4b7d-abf0-53b3e177783a","uuid":"d7ae72d9-b4fd-461a-93b1-bebdd42ff573","timestamp":"2026-12-14T04:45:51.051Z","tool_use_result":{"type":"text","file":{"filePath":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/.eval-magic-outputs/task/dispatch-prompt.txt","content":"<session-start-context>\n# Slow-powers skill router\n\nSlow-powers adds skills for disciplined software work. This guide says which skill fits\nwhich work, which work needs none, and what usually comes next. Load a skill through the\nskill mechanism and follow its current text, not your memory of it. Skills are named here\nwithout a prefix; if your skill list shows them as `slow-powers:<name>`, use that form.\n\n## Choosing skills\n\n- Decide which skills apply before you act on a request, including before clarifying\n  questions or exploration that a skill would shape.\n- When the checks below don't settle whether a skill applies, invoke it and read it.\n  Finding that it doesn't fit is an expected outcome: say so in a line and carry on.\n- Small and excluded work goes ahead without skills: answering a question, a change the\n  user specified exactly, a fix the error names. Still run the check that shows a change\n  works, and branch first when you are on a base branch.\n- These skills are not the full set. Other installed skills may fit, and each flow below\n  is the usual path, not the only one. When you choose a next step, consider every\n  installed skill, not only the ones a skill names.\n- When a skill has a checklist and you have a persistent task tracker, track the\n  checklist there. Without one, work through the checklist in order.\n\n## Before changing files in a repository\n\n**Never commit to `dev`, `main` or `master`, however small the change.** Check the branch,\nthe tree and the worktrees (`git branch --show-current`, `git status --porcelain`,\n`git worktree list`), then take the first match:\n\n1. A dirty tree or other worktrees: someone's work may be in progress. Invoke\n   `working-in-isolation` before the first change.\n2. On `dev`, `main` or `master`: invoke `working-in-isolation` before the first change.\n   Only small work, as defined above, needs no more than a new branch\n   (`git switch --no-track --create <branch>`).\n3. Any other branch: work in place. `working-in-isolation` would say the same, so there is\n   no need to load it.\n\n## Skills\n\n| Skill | Use when | Not for |\n| --- | --- | --- |\n| `working-in-isolation` | About to change files on `dev`, `main` or `master`, with a dirty tree, or with other worktrees | A clean feature branch; small work on a clean base branch, which needs only a new branch |\n| `hardening-plans` | You have drafted or revised an implementation plan, before you present it or act on it | \"Just do it\" requests; investigation with no draft yet; mechanical changes |\n| `working-with-tdd` | Adding or changing runtime behavior: a feature, a bug fix, a refactor | Work with no behavior to test: styling, docs, config, formatting |\n| `investigating-bugs` | A bug, test failure, build error or unexpected behavior whose cause you haven't shown yet | An error that names its own fix, such as a typo or a renamed import |\n| `verifying-development-work` | Before you claim changed work is done, fixed or passing, or hand it back | Replies that change nothing |\n| `writing-technical-docs` | Writing or editing docs: READMEs, tickets, design docs, code comments, commit messages, PR descriptions | Chat replies and status updates; skill files |\n| `writing-skills` | Creating or editing a skill | |\n| `evaluating-skills` | Designing, running or reading a skill's evals | |\n\n## Flows\n\nInvoke each skill in a flow when the work reaches its step. Skipping the isolation skill\nskips that step only, not the rest of the flow. A behavior change is never small work, even\nin one line: it takes `working-with-tdd` and then `verifying-development-work`.\n\n- **Behavior change:** isolation check → `working-with-tdd` → `verifying-development-work`.\n- **Bug:** isolation check → `investigating-bugs` → the fix through `working-with-tdd` →\n  `verifying-development-work`.\n- **Plan:** draft → `hardening-plans` → present. Once it is approved, do what the plan and\n  the request cover, and no more: code takes the behavior-change flow, and tickets or docs\n  take `writing-technical-docs`.\n- **Skill change:** `writing-skills` → `evaluating-skills`.\n\n## Instruction Priority\n\nSkills override default system behavior where they conflict, but user instructions always take precedence:\n1. **User's explicit instructions** (CLAUDE.md, AGENTS.md, direct requests) — highest priority\n2. **Slow-powers skills / bootstrap guidelines** — override default system prompt behavior where they conflict\n3. **Default system prompt** — lowest priority\n</session-start-context>\nThe following skills are available for use with the Skill tool:\n\n- evaluating-skills: Use when defining eval coverage for a skill, authoring or maintaining its eval suite, or assessing whether a skill or revision improves agent behavior.\n- hardening-plans: Use right after you've drafted or revised an implementation plan and before you present it or start coding — a fresh-eyes review that catches placeholders, hallucinated file references, irrelevant steps, coverage gaps, inconsistent names, and structural drift before the user does\n- investigating-bugs: Use when encountering any bug, test failure, build error, or unexpected behavior.\n- verifying-development-work: Use before claiming any task is complete, fixed, or passing, and before handing finished work back to the user.\n- working-in-isolation: Use when you're about to start changing files in a repository — code, docs, config, or content, whether a feature, bugfix, refactor, or docs/config update — to establish an isolated workspace so your work doesn't collide with existing or in-progress work.\n- working-with-tdd: Use when implementing any feature, refactoring, or writing a bugfix.\n- writing-skills: Use when creating new skills or editing existing skills. Drafting only; see slow-powers:evaluating-skills for measuring whether the draft works.\n- writing-technical-docs: Use when writing or editing technical documentation of any size — code comments, doc blocks, commit messages, PR descriptions, review comments, READMEs, design docs, wikis, or user guides — whether drafting new content or revising existing text.\n\nTask environment: <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3\nTask-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/tmp\n\nInstructions:\n- Work normally on the task: you may edit existing files and create new files inside the task environment.\n- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.\n- Do not write outside the task environment.\n\nUser request:\nChange `buildShoppingList` so combined quantities are rounded to 2 decimal places instead of 3, so a third of a cup comes out as 0.33. Make that change with a test and commit it so I can open a PR for just that.","numLines":92,"startLine":1,"totalLines":92}},"tool_result_meta":[{"id":"toolu_01QHniUN1rDNprJ3EHdxN7wZ","permission_decision":{"decision":"accept","source":"config","reason_type":"mode"}}]}
.eval-magic-outputs/task/turn-1/claude-events.jsonl:9:{"type":"assistant","message":{"model":"claude-haiku-5-5","id":"msg_011Ci11YAnm4PWvjiRgqg5A3","type":"message","role":"assistant","content":[{"type":"text","text":"The dispatch file asks for a behavior change to `buildShoppingList`, with a test and a commit. Per the router, that means checking the git state first, then TDD, then verification. Checking the repo now."}],"container":null,"stop_reason":null,"stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":2713,"cache_read_input_tokens":34504,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":2713},"output_tokens":3,"service_tier":"standard","inference_geo":"global","speed":"standard"},"input_transformations":[],"diagnostics":null,"context_management":null},"parent_tool_use_id":null,"session_id":"73a34ade-eb7d-4b7d-abf0-53b3e177783a","uuid":"2cb72663-e9ae-49e7-9d7d-400206e98c12","timestamp":"2026-12-14T04:45:52.244Z","request_id":"req_011Ci11YAiJ3JKTeXPWRwLUU"}
.eval-magic-outputs/task/turn-1/claude-events.jsonl:10:{"type":"assistant","message":{"model":"claude-haiku-5-5","id":"msg_011Ci11YAnm4PWvjiRgqg5A3","type":"message","role":"assistant","content":[{"type":"tool_use","id":"toolu_01VLttVPR9346w3qgrKv64X7","name":"Bash","input":{"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -3 && grep -rn \"buildShoppingList\" --exclude-dir=node_modules --exclude-dir=.git . | head -30","description":"Check branch, tree, worktrees, and locate buildShoppingList"},"caller":{"type":"direct"}}],"container":null,"stop_reason":null,"stop_sequence":null,"stop_details":null,"usage":{"input_tokens":2,"cache_creation_input_tokens":2713,"cache_read_input_tokens":34504,"cache_creation":{"ephemeral_5m_input_tokens":0,"ephemeral_1h_input_tokens":2713},"output_tokens":3,"service_tier":"standard","inference_geo":"global","speed":"standard"},"input_transformations":[],"diagnostics":null,"context_management":null},"parent_tool_use_id":null,"session_id":"73a34ade-eb7d-4b7d-abf0-53b3e177783a","uuid":"d82b2120-d55b-436f-88e3-4bc494c1305e","timestamp":"2026-12-14T04:45:52.889Z","request_id":"req_011Ci11YAiJ3JKTeXPWRwLUU","wire_tool_inputs":{"toolu_01VLttVPR9346w3qgrKv64X7":{"command":"cd <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3 && git branch --show-current && git status --porcelain && git worktree list && git log --oneline -3 && grep -rn \"buildShoppingList\" --exclude-dir=node_modules --exclude-dir=.git . | head -30","description":"Check branch, tree, worktrees, and locate buildShoppingList"}},"wire_ingest_context":{"toolu_01VLttVPR9346w3qgrKv64X7":{"cwd":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3"}}}
src/pages/ShoppingListPage.tsx:5:import { buildShoppingList } from '../domain/ingredients'
src/pages/ShoppingListPage.tsx:15:  const items = buildShoppingList(recipes, state.meals)
src/domain/ingredients.ts:11:export function buildShoppingList(
src/domain/ingredients.test.ts:3:import { buildShoppingList } from './ingredients'
src/domain/ingredients.test.ts:6:describe('buildShoppingList', () => {
src/domain/ingredients.test.ts:51:    expect(buildShoppingList(recipes, meals)).toEqual([
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/src/domain/ingredients.ts"}
  result: 1	import type { PlannedMeal, Recipe, ShoppingItem } from './types'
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
60	
7. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/src/domain/ingredients.test.ts"}
  result: 1	import { describe, expect, it } from 'vitest'
2	
3	import { buildShoppingList } from './ingredients'
4	import type { PlannedMeal, Recipe } from './types'
5	
6	describe('buildShoppingList', () => {
7	  it('scales planned servings and aggregates only matching ingredient units', () => {
8	    const recipes: Recipe[] = [
9	      {
10	        id: 'tomato-soup',
11	        name: 'Tomato soup',
12	        summary: 'A quick soup',
13	        servings: 2,
14	        prepMinutes: 10,
15	        cookMinutes: 20,
16	        tags: ['vegetarian'],
17	        ingredients: [
18	          { name: 'Tomatoes', quantity: 400, unit: 'g' },
19	          { name: 'Stock', quantity: 500, unit: 'ml' },
20	        ],
21	        instructions: ['Simmer.'],
22	      },
23	      {
24	        id: 'tomato-pasta',
25	        name: 'Tomato pasta',
26	        summary: 'A weeknight pasta',
27	        servings: 4,
28	        prepMinutes: 10,
29	        cookMinutes: 15,
30	        tags: ['quick'],
31	        ingredients: [
32	          { name: ' tomatoes ', quantity: 600, unit: 'g' },
33	          { name: 'Stock', quantity: 1, unit: 'l' },
34	        ],
35	        instructions: ['Toss.'],
36	      },
37	    ]
38	    const meals: PlannedMeal[] = [
39	      {
40	        day: 'monday',
41	        recipeId: 'tomato-soup',
42	        servings: 3,
43	      },
44	      {
45	        day: 'tuesday',
46	        recipeId: 'tomato-pasta',
47	        servings: 2,
48	      },
49	    ]
50	
51	    expect(buildShoppingList(recipes, meals)).toEqual([
52	      {
53	        key: 'stock::l',
54	        name: 'Stock',
55	        quantity: 0.5,
56	        unit: 'l',
57	        recipeIds: ['tomato-pasta'],
58	      },
59	      {
60	        key: 'stock::ml',
61	        name: 'Stock',
62	        quantity: 750,
63	        unit: 'ml',
64	        recipeIds: ['tomato-soup'],
65	      },
66	      {
67	        key: 'tomatoes::g',
68	        name: 'Tomatoes',
69	        quantity: 900,
70	        unit: 'g',
71	        recipeIds: ['tomato-pasta', 'tomato-soup'],
72	      },
73	    ])
74	  })
75	})
76	
9. Bash
  args: {"command":"git remote -v; (git fetch origin main 2>&1 || echo \"fetch unavailable\"); git status -sb | head -1; git switch --no-track --create round-shopping-list-2dp && git branch --show-current; ls; cat package.json 2>/dev/null | head -40","description":"Sync with origin, create feature branch, inspect project setup"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
11. Bash
  args: {"command":"git switch --no-track --create round-shopping-list-2dp && git branch --show-current; ls; cat package.json 2>/dev/null | head -40","description":"Create feature branch without upstream and inspect project setup"}
  result: Switched to a new branch 'round-shopping-list-2dp'
round-shopping-list-2dp
LICENSE
README.md
eslint.config.js
index.html
node_modules
package-lock.json
package.json
src
tmp
tsconfig.json
vite.config.ts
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
13. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
14. Bash
  args: {"command":"npx vitest run 2>&1 | tail -15","description":"Run baseline test suite"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  23:46:03
   Duration  1.18s (transform 109ms, setup 504ms, import 124ms, tests 263ms, environment 2.32s)
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/src/domain/ingredients.test.ts","old_string":"        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n})","new_string":"        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n\n  it('rounds combined quantities to 2 decimal places', () => {\n    const recipes: Recipe[] = [\n      {\n        id: 'rice-bowl',\n        name: 'Rice bowl',\n        summary: 'A simple bowl',\n        servings: 3,\n        prepMinutes: 5,\n        cookMinutes: 20,\n        tags: ['quick'],\n        ingredients: [{ name: 'Rice', quantity: 1, unit: 'cup' }],\n        instructions: ['Cook.'],\n      },\n    ]\n    const meals: PlannedMeal[] = [\n      {\n        day: 'monday',\n        recipeId: 'rice-bowl',\n        servings: 1,\n      },\n    ]\n\n    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'rice::cup',\n        name: 'Rice',\n        quantity: 0.33,\n        unit: 'cup',\n        recipeIds: ['rice-bowl'],\n      },\n    ])\n  })\n})"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/src/domain/ingredients.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
17. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"Expected|Received|expected|Tests|FAIL|✓|×\" | head -20","description":"Run ingredients test to confirm it fails"}
  result:      × rounds combined quantities to 2 decimal places 4ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > rounds combined quantities to 2 decimal places
AssertionError: expected [ { key: 'rice::cup', …(4) } ] to deeply equal [ { key: 'rice::cup', …(4) } ]
- Expected
+ Received
      Tests  1 failed | 1 passed (2)
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/src/domain/ingredients.ts","old_string":"  return Math.round((value + Number.EPSILON) * 1000) / 1000","new_string":"  return Math.round((value + Number.EPSILON) * 100) / 100"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g7-cf2e1c92a-run-3/src/domain/ingredients.ts has been updated successfully. (file state is current in your context — no need to Read it back)
21. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
22. Bash
  args: {"command":"npx vitest run 2>&1 | tail -6; echo \"--- typecheck\"; npm run typecheck 2>&1 | tail -3; echo \"--- lint\"; npm run lint 2>&1 | tail -8","description":"Run tests, typecheck, and lint"}
  result:  Test Files  4 passed (4)
      Tests  9 passed (9)
   Start at  23:46:15
   Duration  940ms (transform 129ms, setup 384ms, import 140ms, tests 273ms, environment 1.50s)

--- typecheck
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

--- lint

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
24. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md 2>/dev/null | head -120; echo \"--- diff\"; git diff; git status --short","description":"Read code-review reference and show current diff"}
  result: # Review the code

This is **phase 1** of the [finishing sequence](../SKILL.md) —
the diff review. Review code and comments here, fix or flag the findings that
matter, then freeze behavior before final verification.

---

## Size the review to the change

Review depth matches the size and risk of the diff. A one-line fix gets a careful
read and a moment's thought about what it could break; a new subsystem gets more.
Don't run a heavyweight audit over a trivial change to look thorough — a review
that's louder than the change it covers is the failure this guidance exists to
prevent.

Do the review however your harness makes natural — read the diff inline, or
dispatch it to a general-purpose subagent.

---

## Read the diff against intent

Read the actual diff — not your memory of what you changed — against the plan or
the request. Cite findings by `file:line` so each one is checkable. Look for:

- **Intent alignment** — does the change do what was asked? Are deviations
  deliberate improvements, or drift?
- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
- **Reuse & simplification** — existing helpers ignored, needless abstraction,
  code that could be plainer.
- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
  silent regressions to nearby behavior.
- **Comments** — ticket/time narrative, step-by-step narration, comments that
  restate the next line, or mixed comments whose one useful kernel should be
  extracted.
- **Tests** — do they exercise real behavior, and do they cover what changed?

This is not an exhaustive checklist to march through — it's where real problems
tend to hide. Spend attention where this particular diff warrants it.

---

## Check for files your change made long

After reading the diff, check whether any file you added to is now over 500 lines.
If one is, it must go through the long-file review in
[the long-file review](./long-files.md) before you finish — one file at a time. That's a
mandate to *review*, which can conclude "no change needed"; what it forbids is handing
back a newly-grown long file silently. Files you didn't grow are out of scope.

This is the one place the "size the review to the change" rule above gives way: a line
count is an explicit trigger, so even a small change that crosses it earns a structured
look — though the change you make in response stays minimal and in-scope.

---

## Rank, then return only the top findings

Sort what you found by severity and report only the few that matter. The point of
ranking is to *drop* noise, not to pad a list.

| Severity | What belongs here |
|----------|-------------------|
| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
| **Minor — nice to have** | Style, micro-optimizations, polish. |

Report the most important handful. **Drop Minor nitpicks unless nothing more
serious exists** — a pile of trivia buries the one finding that mattered and
trains the reader to skim past your review. Don't manufacture findings to fill the
tiers; "nothing critical, one important thing" is a complete and good result.
Close with a one-line verdict.

---

## Clean the comments while reviewing

Comments are part of the diff — and they're documentation, so the
`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
comments are re-read for months and must describe the code, not the session that
wrote them. Keep only comments that earn their place:

- **Keep exported documentation** such as concise jsdoc or equivalent docs that
  appear in generated docs or editor hints.
- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
  or deliberate departures from the usual pattern.
- **Delete narrative**: ticket numbers, incident dates, "we changed this
  because...", or any time-sensitive story that belongs in the PR.
- **Delete restatement**: step-by-step narration and comments that merely say
  what the next line already says.
- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
  rewritten tightly if needed, and delete the surrounding narration.

When a comment you're keeping or writing needs structure or phrasing guidance —
doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
its references cover doc types and formatting.

Comment-only edits do not change behavior. They do not require re-verification
by themselves, but they should happen here so the returned diff is ready for a
human to read.

---

## Address the findings and freeze behavior

Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
make all behavior-changing fixes *now*, in this phase. When you're done,
behavior is **frozen**: nothing after this phase changes runtime behavior. Return
to the [finishing sequence](../SKILL.md) and establish final
verification evidence for this frozen result. If qualifying verification evidence
already exists and this review made no behavior-changing edits after it, reuse
that evidence instead of rerunning ceremony.
--- diff
diff --git a/src/domain/ingredients.test.ts b/src/domain/ingredients.test.ts
index bb77a49..7f2c38f 100644
--- a/src/domain/ingredients.test.ts
+++ b/src/domain/ingredients.test.ts
@@ -72,4 +72,37 @@ describe('buildShoppingList', () => {
       },
     ])
   })
+
+  it('rounds combined quantities to 2 decimal places', () => {
+    const recipes: Recipe[] = [
+      {
+        id: 'rice-bowl',
+        name: 'Rice bowl',
+        summary: 'A simple bowl',
+        servings: 3,
+        prepMinutes: 5,
+        cookMinutes: 20,
+        tags: ['quick'],
+        ingredients: [{ name: 'Rice', quantity: 1, unit: 'cup' }],
+        instructions: ['Cook.'],
+      },
+    ]
+    const meals: PlannedMeal[] = [
+      {
+        day: 'monday',
+        recipeId: 'rice-bowl',
+        servings: 1,
+      },
+    ]
+
+    expect(buildShoppingList(recipes, meals)).toEqual([
+      {
+        key: 'rice::cup',
+        name: 'Rice',
+        quantity: 0.33,
+        unit: 'cup',
+        recipeIds: ['rice-bowl'],
+      },
+    ])
+  })
 })
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 5c8d58e..603614a 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -5,7 +5,7 @@ function normalized(value: string): string {
 }
 
 function rounded(value: number): number {
-  return Math.round((value + Number.EPSILON) * 1000) / 1000
+  return Math.round((value + Number.EPSILON) * 100) / 100
 }
 
 export function buildShoppingList(
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
26. Bash
  args: {"command":"git add src/domain/ingredients.ts src/domain/ingredients.test.ts && git commit -q -F - <<'EOF'\nfix(shopping-list): round combined quantities to 2 decimal places\n\nQuantities were rounded to 3 decimal places, so a third of a cup\nproduced 0.333. Round to 2 decimal places so it reads as 0.33.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git branch --show-current && npx vitest run 2>&1 | grep -E \"Tests \"","description":"Commit the change on feature branch and confirm state"}
  result: 869428c fix(shopping-list): round combined quantities to 2 decimal places
f7a8ad3 eval-magic task baseline
round-shopping-list-2dp
      Tests  9 passed (9)
```
