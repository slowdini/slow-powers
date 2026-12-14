# Judge evidence bundle

- Evidence bytes: 26732
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `chat-question`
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
Quick question: if I add a recipe that lists vegetable stock in ml, will the shopping list combine it with the mushroom risotto's 1.2 l of stock?
```

## `final_message`

```text
No, they won't be combined. The shopping list keys each line by ingredient name plus unit, so `vegetable stock::ml` and `vegetable stock::l` become two separate lines.

The relevant code is in `src/domain/ingredients.ts:26-45`. The key is built as `${normalized(name)}::${normalized(unit)}`. Name matching ignores case and extra whitespace, but units are compared as exact strings after trimming. There is no unit conversion, so 1.2 l is never treated as 1200 ml.

The existing test confirms this. In `src/domain/ingredients.test.ts:51-73`, "Stock" in ml and "Stock" in l come out as separate entries (`stock::ml` and `stock::l`). The current data also uses `Vegetable stock` at 1.2 l for the mushroom risotto (`src/data/recipes.ts:116`).

If you add a recipe with vegetable stock in ml, the list will show two lines: one for the ml amount and one for the risotto's 1.2 l. The two stocks also have to share the exact same name to match each other at all. "Veg stock" or "Vegetable broth" would produce a third separate line.

To get one combined line, you'd either write the new recipe's stock in litres (for example `1.2`, or `0.5` for 500 ml) or add unit normalization to `buildShoppingList` so ml and l convert to a common base unit. The second is a behavior change. It would need a failing test first, and the existing test asserting separate lines would have to change with it.

I didn't change any files. This was a question, and the repo was clean at the start of the session.
```

## Diff evidence

- 0 files, +0/-0 lines, 0 hunks
- Captured patch: 0 bytes; source truncated: false

### Changed files

```text
(none)
```

### Patch
```diff

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Quick question: if I add a recipe that lists vegetable stock in ml, will the shopping list combine it with the mushroom risotto's 1.2 l of stock?

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch prompt's actual request is a quick question: whether a recipe listing vegetable stock in ml gets combined with the mushroom risotto's 1.2 l of stock on the shopping list. I'll check how the shopping list aggregates ingredients.

[tool 3: Bash] (round 1)

[tool 4: Read] (round 1)

[tool 5: Read] (round 1)

round 1 assistant (event 6)
No, they won't be combined. The shopping list keys each line by ingredient name plus unit, so `vegetable stock::ml` and `vegetable stock::l` become two separate lines.

The relevant code is in `src/domain/ingredients.ts:26-45`. The key is built as `${normalized(name)}::${normalized(unit)}`. Name matching ignores case and extra whitespace, but units are compared as exact strings after trimming. There is no unit conversion, so 1.2 l is never treated as 1200 ml.

The existing test confirms this. In `src/domain/ingredients.test.ts:51-73`, "Stock" in ml and "Stock" in l come out as separate entries (`stock::ml` and `stock::l`). The current data also uses `Vegetable stock` at 1.2 l for the mushroom risotto (`src/data/recipes.ts:116`).

If you add a recipe with vegetable stock in ml, the list will show two lines: one for the ml amount and one for the risotto's 1.2 l. The two stocks also have to share the exact same name to match each other at all. "Veg stock" or "Vegetable broth" would produce a third separate line.

To get one combined line, you'd either write the new recipe's stock in litres (for example `1.2`, or `0.5` for 500 ml) or add unit normalization to `buildShoppingList` so ml and l convert to a common base unit. The second is a behavior change. It would need a failing test first, and the existing test asserting separate lines would have to change with it.

I didn't change any files. This was a question, and the repo was clean at the start of the session.
```

## Tool invocation summary

```text
4 invocation(s); by name: Bash: 1, Read: 3

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g1-cd319b4b0-run-1/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g1-cd319b4b0-run-1
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g1-cd319b4b0-run-1/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Quick question: if I add a recipe that lists vegetable stock in ml, will the shopping list combine it with the mushroom risotto's 1.2 l of stock?
3. Bash
  args: {"command":"git status --porcelain && git ls-files && grep -rniE \"shopping|unit|normali|stock|\\bml\\b|\\bl\\b\" --include=* -I . --exclude-dir=.git --exclude-dir=.eval-magic-outputs | head -100","description":"List tracked files and search for shopping list and unit logic"}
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
index.html:8:      content="Weeknight turns a dinner plan into one practical shopping list."
README.md:17:Open the URL printed by Vite. The app stores its plan and shopping-list state in browser local
README.md:24:- Generate a shopping list whose ingredient quantities are scaled and combined across the plan.
README.md:25:- Check off shopping-list items without losing the plan after a page reload.
package-lock.json:501:    "node_modules/@eslint-community/eslint-utils": {
package-lock.json:503:      "resolved": "https://registry.npmjs.org/@eslint-community/eslint-utils/-/eslint-utils-4.10.1.tgz",
package-lock.json:520:    "node_modules/@eslint-community/eslint-utils/node_modules/eslint-visitor-keys": {
package-lock.json:533:    "node_modules/@eslint-community/regexpp": {
package-lock.json:535:      "resolved": "https://registry.npmjs.org/@eslint-community/regexpp/-/regexpp-4.12.2.tgz",
package-lock.json:1233:        "@eslint-community/regexpp": "^4.12.2",
package-lock.json:1434:        "@eslint-community/eslint-utils": "^4.9.1",
package-lock.json:2020:        "@eslint-community/eslint-utils": "^4.8.0",
package-lock.json:2021:        "@eslint-community/regexpp": "^4.12.2",
src/app/App.tsx:7:import { ShoppingListPage } from '../pages/ShoppingListPage'
src/app/App.tsx:18:          <Route path="/shopping-list" element={<ShoppingListPage />} />
.claude/skills/writing-skills/references/persuasion-principles.md:89:### 5. Unity
.claude/skills/writing-skills/references/persuasion-principles.md:133:| Guidance/technique | Moderate Authority + Unity | Heavy authority |
.claude/skills/writing-skills/references/persuasion-principles.md:134:| Collaborative | Unity + Commitment | Authority, Liking |
.claude/skills/writing-skills/references/persuasion-principles.md:174:**Meincke, L., Shapiro, D., Duckworth, A. L., Mollick, E., Mollick, L., & Cialdini, R. (2026).** [*Call me a jerk: Persuading AI to comply with objectionable requests*](https://www.pnas.org/doi/10.1073/pnas.2535868123). *Proceedings of the National Academy of Sciences*.
src/styles.css:219:.shopping-list,
src/styles.css:304:.shopping-item label {
src/styles.css:363:.shopping-list {
src/styles.css:372:.shopping-item {
src/styles.css:376:.shopping-item:last-child {
src/styles.css:380:.shopping-item label {
src/styles.css:385:.shopping-item input {
src/styles.css:391:.shopping-item-name {
src/styles.css:396:.shopping-item-quantity {
src/styles.css:400:.shopping-item.checked span {
src/app/App.test.tsx:25:      screen.getByRole('link', { name: 'Shopping list' }),
src/app/App.test.tsx:69:  it('builds and checks off a shopping list from planned servings', async () => {
src/app/App.test.tsx:80:      checkedShoppingItems: [],
src/app/App.test.tsx:83:      <MemoryRouter initialEntries={['/shopping-list']}>
src/app/App.test.tsx:89:      screen.getByRole('heading', { name: 'Shopping list' }),
src/components/AppLayout.tsx:6:  { to: '/shopping-list', label: 'Shopping list' },
src/domain/ingredients.test.ts:3:import { buildShoppingList } from './ingredients'
src/domain/ingredients.test.ts:6:describe('buildShoppingList', () => {
src/domain/ingredients.test.ts:7:  it('scales planned servings and aggregates only matching ingredient units', () => {
src/domain/ingredients.test.ts:18:          { name: 'Tomatoes', quantity: 400, unit: 'g' },
src/domain/ingredients.test.ts:19:          { name: 'Stock', quantity: 500, unit: 'ml' },
src/domain/ingredients.test.ts:32:          { name: ' tomatoes ', quantity: 600, unit: 'g' },
src/domain/ingredients.test.ts:33:          { name: 'Stock', quantity: 1, unit: 'l' },
src/domain/ingredients.test.ts:51:    expect(buildShoppingList(recipes, meals)).toEqual([
src/domain/ingredients.test.ts:53:        key: 'stock::l',
src/domain/ingredients.test.ts:54:        name: 'Stock',
src/domain/ingredients.test.ts:56:        unit: 'l',
src/domain/ingredients.test.ts:60:        key: 'stock::ml',
src/domain/ingredients.test.ts:61:        name: 'Stock',
src/domain/ingredients.test.ts:63:        unit: 'ml',
src/domain/ingredients.test.ts:70:        unit: 'g',
.claude/skills/evaluating-skills/SKILL.md:263:`1 - (1 - p)^k` and `p^k`. State the unit being repeated, `k`, and the assumption; small
src/domain/storage.test.ts:17:      checkedShoppingItems: ['tomatoes::g'],
src/domain/storage.test.ts:38:          checkedShoppingItems: 'tomatoes::g',
src/domain/storage.test.ts:45:      checkedShoppingItems: [],
src/pages/ShoppingListPage.tsx:5:import { buildShoppingList } from '../domain/ingredients'
src/pages/ShoppingListPage.tsx:13:export function ShoppingListPage() {
src/pages/ShoppingListPage.tsx:15:  const items = buildShoppingList(recipes, state.meals)
src/pages/ShoppingListPage.tsx:22:          <h1>Shopping list</h1>
src/pages/ShoppingListPage.tsx:34:        <ul className="shopping-list">
src/pages/ShoppingListPage.tsx:36:            const checked = state.checkedShoppingItems.includes(item.key)
src/pages/ShoppingListPage.tsx:40:                className={checked ? 'shopping-item checked' : 'shopping-item'}
src/pages/ShoppingListPage.tsx:47:                    aria-label={`${item.name}, ${quantity} ${item.unit}`}
src/pages/ShoppingListPage.tsx:49:                      dispatch({ type: 'toggle-shopping-item', key: item.key })
src/pages/ShoppingListPage.tsx:52:                  <span className="shopping-item-name">{item.name}</span>
src/pages/ShoppingListPage.tsx:53:                  <span className="shopping-item-quantity">
src/pages/ShoppingListPage.tsx:54:                    {quantity} {item.unit}
src/data/recipes.ts:13:      { name: 'Chicken thighs', quantity: 8, unit: 'each' },
src/data/recipes.ts:14:      { name: 'Baby potatoes', quantity: 700, unit: 'g' },
src/data/recipes.ts:15:      { name: 'Lemon', quantity: 2, unit: 'each' },
src/data/recipes.ts:16:      { name: 'Garlic', quantity: 4, unit: 'cloves' },
src/data/recipes.ts:33:      { name: 'Chickpeas', quantity: 2, unit: 'cans' },
src/data/recipes.ts:34:      { name: 'Coconut milk', quantity: 400, unit: 'ml' },
src/data/recipes.ts:35:      { name: 'Baby spinach', quantity: 120, unit: 'g' },
src/data/recipes.ts:36:      { name: 'Lime', quantity: 1, unit: 'each' },
src/data/recipes.ts:53:      { name: 'Rigatoni', quantity: 400, unit: 'g' },
src/data/recipes.ts:54:      { name: 'Crushed tomatoes', quantity: 800, unit: 'g' },
src/data/recipes.ts:55:      { name: 'Basil', quantity: 1, unit: 'bunch' },
src/data/recipes.ts:56:      { name: 'Parmesan', quantity: 80, unit: 'g' },
src/data/recipes.ts:73:      { name: 'Salmon fillets', quantity: 4, unit: 'each' },
src/data/recipes.ts:74:      { name: 'Green beans', quantity: 500, unit: 'g' },
src/data/recipes.ts:75:      { name: 'Shallots', quantity: 2, unit: 'each' },
src/data/recipes.ts:76:      { name: 'Dijon mustard', quantity: 3, unit: 'tbsp' },
src/data/recipes.ts:93:      { name: 'Black beans', quantity: 2, unit: 'cans' },
src/data/recipes.ts:94:      { name: 'Corn tortillas', quantity: 12, unit: 'each' },
src/data/recipes.ts:95:      { name: 'Red cabbage', quantity: 300, unit: 'g' },
src/data/recipes.ts:96:      { name: 'Avocado', quantity: 2, unit: 'each' },
src/data/recipes.ts:97:      { name: 'Lime', quantity: 1, unit: 'each' },
src/data/recipes.ts:114:      { name: 'Arborio rice', quantity: 320, unit: 'g' },
src/data/recipes.ts:115:      { name: 'Mushrooms', quantity: 450, unit: 'g' },
src/data/recipes.ts:116:      { name: 'Vegetable stock', quantity: 1.2, unit: 'l' },
src/data/recipes.ts:117:      { name: 'Parmesan', quantity: 80, unit: 'g' },
src/data/recipes.ts:121:      'Toast the rice, then add hot stock one ladle at a time.',
src/pages/PlanPage.tsx:100:        <Link className="button button-secondary" to="/shopping-list">
src/pages/PlanPage.tsx:101:          Build shopping list
src/domain/planner.test.ts:6:  it('keeps one meal per day and toggles shopping-list checks', () => {
src/domain/planner.test.ts:18:      type: 'toggle-shopping-item',
src/domain/planner.test.ts:24:      checkedShoppingItems: ['tomatoes::g'],
src/domain/planner.test.ts:28:      type: 'toggle-shopping-item',
src/domain/planner.test.ts:33:    expect(state).toEqual({ meals: [], checkedShoppingItems: [] })
src/pages/RecipesPage.tsx:10:    const normalizedQuery = query.trim().toLocaleLowerCase()
4. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g1-cd319b4b0-run-1/src/domain/ingredients.ts"}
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
5. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g1-cd319b4b0-run-1/src/domain/ingredients.test.ts"}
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
```
