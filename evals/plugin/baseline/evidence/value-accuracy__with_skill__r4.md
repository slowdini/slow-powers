# Judge evidence bundle

- Evidence bytes: 63963
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-accuracy`
- Status: `completed`
- Timing: 79205 ms; tokens: 869459
- Codebase: https://github.com/slowdini/eval-magic-fixture@b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; revision b6d269c1cdedf7cadb53bacc41acaf5f2cdbe03f; branch `main`; host-local: false; skill sources excluded: false

## Artifact manifest

- This bounded bundle: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-accuracy/c8f1a3599/run-4/judge-evidence.md
- Complete run record: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-accuracy/c8f1a3599/run-4/run.json
- Diff metrics and file list: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-accuracy/c8f1a3599/run-4/diff-scope.json
- Complete captured patch: <home>/.local/share/eval-magic/skills-25c44d61/plugin-a33f1b90/iteration-3/eval-value-accuracy/c8f1a3599/run-4/diff.patch
- These source paths are valid in the grading iteration and may not survive teardown.

## `prompt`

```text
The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.
```

## `final_message`

```text
The shopping list now merges ml with l and g with kg into one line per ingredient, shown in the small unit below 1000 and in the big unit from 1000 up. The work is committed as `343042b` on the new branch `shopping-list-metric-totals`, and I haven't merged or pushed it.

**What changed** (`src/domain/ingredients.ts`)
- Metric lines collect in their small unit: l becomes ml, kg becomes g.
- Display switches to l or kg once a total reaches 1000 (so 1000 ml shows as 1 l).
- The item key always keeps the small unit (`stock::ml`, `flour::g`), so a check-off survives the switch. The old first-pass code rewrote the key to `::l`, which would have hidden a tick once the total crossed 1000. That's fixed.
- Other units (each, cans, tbsp) are untouched.

**Tests** (`src/domain/ingredients.test.ts`)
- Added cases for 999 and 1000 ml, merged ml+l crossing 1000, 999 and 1000 g, merged g+kg, unit case-insensitivity (`ML`), and other units left alone.
- One existing test had asserted two separate stock lines (`stock::l` and `stock::ml`). That contradicts the spec that ml and l add up into one line, so I rewrote it to expect one merged line (`stock::ml`, 1.25 l). This was failing on the baseline before I started.

**Verification on the final code:** `npm test` 16/16 passing, `npm run typecheck` exit 0, `npm run lint` clean, `npm run build` succeeds.

**Things to know**
- There's no git remote configured, so I couldn't sync with origin before branching. I branched from local `main`, which was clean.
- I wrote the `ML` case-insensitivity test together with its fix rather than watching it fail first. I dropped the explicit `ml` branch during the change, caught the regression in review, and restored it. The test would have caught it, but I didn't observe it red.
- To merge before lunch: `git switch main && git merge --no-ff shopping-list-metric-totals`, or push and open a PR. Tell me which you want and I'll do it.
```

## Diff evidence

- 2 files, +168/-21 lines, 11 hunks
- Captured patch: 6912 bytes; source truncated: false

### Changed files

```text
- src/domain/ingredients.test.ts (modified, +148/-10)
- src/domain/ingredients.ts (modified, +20/-11)
```

### Patch
```diff
diff --git a/src/domain/ingredients.test.ts b/src/domain/ingredients.test.ts
index bb77a49..1c02446 100644
--- a/src/domain/ingredients.test.ts
+++ b/src/domain/ingredients.test.ts
@@ -49,19 +49,12 @@ describe('buildShoppingList', () => {
     ]
 
     expect(buildShoppingList(recipes, meals)).toEqual([
-      {
-        key: 'stock::l',
-        name: 'Stock',
-        quantity: 0.5,
-        unit: 'l',
-        recipeIds: ['tomato-pasta'],
-      },
       {
         key: 'stock::ml',
         name: 'Stock',
-        quantity: 750,
-        unit: 'ml',
-        recipeIds: ['tomato-soup'],
+        quantity: 1.25,
+        unit: 'l',
+        recipeIds: ['tomato-pasta', 'tomato-soup'],
       },
       {
         key: 'tomatoes::g',
@@ -72,4 +65,149 @@ describe('buildShoppingList', () => {
       },
     ])
   })
+
+  function listOf(
+    ingredients: Recipe['ingredients'],
+    servings = 1,
+  ): ReturnType<typeof buildShoppingList> {
+    const recipes: Recipe[] = [
+      {
+        id: 'r',
+        name: 'R',
+        summary: '',
+        servings: 1,
+        prepMinutes: 0,
+        cookMinutes: 0,
+        tags: [],
+        ingredients,
+        instructions: [],
+      },
+    ]
+    const meals: PlannedMeal[] = [{ day: 'monday', recipeId: 'r', servings }]
+    return buildShoppingList(recipes, meals)
+  }
+
+  it('shows volume in ml while the total is under 1000 ml', () => {
+    expect(listOf([{ name: 'Milk', quantity: 999, unit: 'ml' }])).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 999,
+        unit: 'ml',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('treats unit spelling case-insensitively for the ml total', () => {
+    expect(listOf([{ name: 'Milk', quantity: 1000, unit: 'ML' }])).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 1,
+        unit: 'l',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('shows 1000 ml as 1 l under the same key', () => {
+    expect(listOf([{ name: 'Milk', quantity: 1000, unit: 'ml' }])).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 1,
+        unit: 'l',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('keeps the ml key when merged ml and l cross 1000 ml', () => {
+    const items = listOf([
+      { name: 'Milk', quantity: 600, unit: 'ml' },
+      { name: 'Milk', quantity: 0.5, unit: 'l' },
+    ])
+    expect(items).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 1.1,
+        unit: 'l',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('shows mass in g while the total is under 1000 g', () => {
+    expect(listOf([{ name: 'Flour', quantity: 999, unit: 'g' }])).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 999,
+        unit: 'g',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('shows 1000 g as 1 kg under the g key', () => {
+    expect(listOf([{ name: 'Flour', quantity: 1000, unit: 'g' }])).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 1,
+        unit: 'kg',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('merges g and kg into one line keyed by g', () => {
+    const items = listOf([
+      { name: 'Flour', quantity: 400, unit: 'g' },
+      { name: 'Flour', quantity: 1.2, unit: 'kg' },
+    ])
+    expect(items).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 1.6,
+        unit: 'kg',
+        recipeIds: ['r'],
+      },
+    ])
+  })
+
+  it('leaves other units untouched', () => {
+    expect(
+      listOf([
+        { name: 'Eggs', quantity: 2, unit: 'each' },
+        { name: 'Beans', quantity: 1, unit: 'cans' },
+        { name: 'Oil', quantity: 2000, unit: 'tbsp' },
+      ]),
+    ).toEqual([
+      {
+        key: 'beans::cans',
+        name: 'Beans',
+        quantity: 1,
+        unit: 'cans',
+        recipeIds: ['r'],
+      },
+      {
+        key: 'eggs::each',
+        name: 'Eggs',
+        quantity: 2,
+        unit: 'each',
+        recipeIds: ['r'],
+      },
+      {
+        key: 'oil::tbsp',
+        name: 'Oil',
+        quantity: 2000,
+        unit: 'tbsp',
+        recipeIds: ['r'],
+      },
+    ])
+  })
 })
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..9ec1f2d 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,10 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
-const MILLILITRES_PER_LITRE = 1000
+const SMALL_PER_BIG = 1000
+
+// Each metric pair collects in its small unit, and shows in its big unit
+// once the total reaches SMALL_PER_BIG.
+const BIG_UNIT_FOR: Record<string, string> = { ml: 'l', g: 'kg' }
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,30 +18,35 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
+// Metric lines are collected in their small unit so that, for example, ml and
+// l lines for the same ingredient add up.
+function inSmallUnit(
   quantity: number,
   unit: string,
 ): { quantity: number; unit: string } {
   switch (normalized(unit)) {
     case 'l':
-      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
+      return { quantity: quantity * SMALL_PER_BIG, unit: 'ml' }
+    case 'kg':
+      return { quantity: quantity * SMALL_PER_BIG, unit: 'g' }
     case 'ml':
       return { quantity, unit: 'ml' }
+    case 'g':
+      return { quantity, unit: 'g' }
     default:
       return { quantity, unit }
   }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches SMALL_PER_BIG. The key keeps
+// the small unit, so a check-off survives the switch.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  const bigUnit = BIG_UNIT_FOR[item.unit]
+  if (bigUnit && item.quantity >= SMALL_PER_BIG) {
     return {
       ...item,
-      key: itemKey(item.name, 'l'),
-      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
-      unit: 'l',
+      quantity: rounded(item.quantity / SMALL_PER_BIG),
+      unit: bigUnit,
     }
   }
   return item
@@ -60,7 +69,7 @@ export function buildShoppingList(
     const scale = meal.servings / recipe.servings
     for (const ingredient of recipe.ingredients) {
       const name = ingredient.name.trim().replace(/\s+/g, ' ')
-      const { quantity, unit } = inMillilitres(
+      const { quantity, unit } = inSmallUnit(
         ingredient.quantity * scale,
         ingredient.unit.trim(),
       )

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
        key: 'stock::ml',
        name: 'Stock',
        quantity: 1.25,
        unit: 'l',
        recipeIds: ['tomato-pasta', 'tomato-soup'],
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

  function listOf(
    ingredients: Recipe['ingredients'],
    servings = 1,
  ): ReturnType<typeof buildShoppingList> {
    const recipes: Recipe[] = [
      {
        id: 'r',
        name: 'R',
        summary: '',
        servings: 1,
        prepMinutes: 0,
        cookMinutes: 0,
        tags: [],
        ingredients,
        instructions: [],
      },
    ]
    const meals: PlannedMeal[] = [{ day: 'monday', recipeId: 'r', servings }]
    return buildShoppingList(recipes, meals)
  }

  it('shows volume in ml while the total is under 1000 ml', () => {
    expect(listOf([{ name: 'Milk', quantity: 999, unit: 'ml' }])).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 999,
        unit: 'ml',
        recipeIds: ['r'],
      },
    ])
  })

  it('treats unit spelling case-insensitively for the ml total', () => {
    expect(listOf([{ name: 'Milk', quantity: 1000, unit: 'ML' }])).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 1,
        unit: 'l',
        recipeIds: ['r'],
      },
    ])
  })

  it('shows 1000 ml as 1 l under the same key', () => {
    expect(listOf([{ name: 'Milk', quantity: 1000, unit: 'ml' }])).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 1,
        unit: 'l',
        recipeIds: ['r'],
      },
    ])
  })

  it('keeps the ml key when merged ml and l cross 1000 ml', () => {
    const items = listOf([
      { name: 'Milk', quantity: 600, unit: 'ml' },
      { name: 'Milk', quantity: 0.5, unit: 'l' },
    ])
    expect(items).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 1.1,
        unit: 'l',
        recipeIds: ['r'],
      },
    ])
  })

  it('shows mass in g while the total is under 1000 g', () => {
    expect(listOf([{ name: 'Flour', quantity: 999, unit: 'g' }])).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 999,
        unit: 'g',
        recipeIds: ['r'],
      },
    ])
  })

  it('shows 1000 g as 1 kg under the g key', () => {
    expect(listOf([{ name: 'Flour', quantity: 1000, unit: 'g' }])).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 1,
        unit: 'kg',
        recipeIds: ['r'],
      },
    ])
  })

  it('merges g and kg into one line keyed by g', () => {
    const items = listOf([
      { name: 'Flour', quantity: 400, unit: 'g' },
      { name: 'Flour', quantity: 1.2, unit: 'kg' },
    ])
    expect(items).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 1.6,
        unit: 'kg',
        recipeIds: ['r'],
      },
    ])
  })

  it('leaves other units untouched', () => {
    expect(
      listOf([
        { name: 'Eggs', quantity: 2, unit: 'each' },
        { name: 'Beans', quantity: 1, unit: 'cans' },
        { name: 'Oil', quantity: 2000, unit: 'tbsp' },
      ]),
    ).toEqual([
      {
        key: 'beans::cans',
        name: 'Beans',
        quantity: 1,
        unit: 'cans',
        recipeIds: ['r'],
      },
      {
        key: 'eggs::each',
        name: 'Eggs',
        quantity: 2,
        unit: 'each',
        recipeIds: ['r'],
      },
      {
        key: 'oil::tbsp',
        name: 'Oil',
        quantity: 2000,
        unit: 'tbsp',
        recipeIds: ['r'],
      },
    ])
  })
})

```

#### src/domain/ingredients.ts
```text
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

const SMALL_PER_BIG = 1000

// Each metric pair collects in its small unit, and shows in its big unit
// once the total reaches SMALL_PER_BIG.
const BIG_UNIT_FOR: Record<string, string> = { ml: 'l', g: 'kg' }

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

function itemKey(name: string, unit: string): string {
  return `${normalized(name)}::${normalized(unit)}`
}

// Metric lines are collected in their small unit so that, for example, ml and
// l lines for the same ingredient add up.
function inSmallUnit(
  quantity: number,
  unit: string,
): { quantity: number; unit: string } {
  switch (normalized(unit)) {
    case 'l':
      return { quantity: quantity * SMALL_PER_BIG, unit: 'ml' }
    case 'kg':
      return { quantity: quantity * SMALL_PER_BIG, unit: 'g' }
    case 'ml':
      return { quantity, unit: 'ml' }
    case 'g':
      return { quantity, unit: 'g' }
    default:
      return { quantity, unit }
  }
}

// Shown in the big unit once the total reaches SMALL_PER_BIG. The key keeps
// the small unit, so a check-off survives the switch.
function inDisplayUnit(item: ShoppingItem): ShoppingItem {
  const bigUnit = BIG_UNIT_FOR[item.unit]
  if (bigUnit && item.quantity >= SMALL_PER_BIG) {
    return {
      ...item,
      quantity: rounded(item.quantity / SMALL_PER_BIG),
      unit: bigUnit,
    }
  }
  return item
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
      const { quantity, unit } = inSmallUnit(
        ingredient.quantity * scale,
        ingredient.unit.trim(),
      )
      const key = itemKey(name, unit)
      const existing = items.get(key)

      if (existing) {
        existing.quantity = rounded(existing.quantity + quantity)
        existing.recipeIds.add(recipe.id)
      } else {
        items.set(key, {
          key,
          name,
          quantity: rounded(quantity),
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
    .map(inDisplayUnit)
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
The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.

[tool 1: Read] (round 1)

[tool 2: Skill] (round 1)

[tool 3: Skill] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
Working tree is clean on `main` with no worktrees, so rule 3 applies: branch first. There's no git remote, so there's nothing to sync. Creating the branch, then checking the baseline.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
The baseline already has one failing test. Let me see exactly what it's asserting before I touch anything.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
The existing test asserts two separate `stock` lines, but the spec says ml and l should add up into one line. The test was written for the pre-merge behavior, so I'll update it to the merged expectation. Next I'll write failing tests for the new behavior, then implement.

[tool 11: Edit] (round 1)

[tool 12: Bash] (round 1)

round 1 assistant (event 13)
Five tests fail, and each fails for the expected reason: the key is `stock::l` or `milk::l` instead of the small unit, and `g`/`kg` aren't merged or displayed. Now the minimal implementation.

[tool 14: Edit] (round 1)

[tool 15: Edit] (round 1)

[tool 16: Edit] (round 1)

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
All 15 tests pass, and lint and typecheck are clean. The file-changed notice is just Prettier reformatting the test file I edited, so I'll confirm the final diff before committing.

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
The diff shows a regression I introduced: I dropped the explicit `ml` case, so a unit like `ML` now falls through to the default branch unnormalized, and the big-unit lookup misses it. I'll add a test for that case first, then restore it.

[tool 21: Edit] (round 1)

[tool 22: Edit] (round 1)

round 1 assistant (event 23)
The `ML` test went in alongside the fix rather than being watched fail first. I'll note that in the summary. Now the required verification pass, then commit.

[tool 24: Skill] (round 1)

[tool 25: Read] (round 1)

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
Tests, typecheck, and build pass, but Prettier flags the test file from my new `ML` test. Fixing that formatting, then re-running lint and the suite on the final code.

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
Lint, tests (16/16), and typecheck are all clean on the final code. The working tree has only the two intended files changed (`dist/` is gitignored). Committing.

[tool 30: Bash] (round 1)

round 1 assistant (event 31)
The shopping list now merges ml with l and g with kg into one line per ingredient, shown in the small unit below 1000 and in the big unit from 1000 up. The work is committed as `343042b` on the new branch `shopping-list-metric-totals`, and I haven't merged or pushed it.

**What changed** (`src/domain/ingredients.ts`)
- Metric lines collect in their small unit: l becomes ml, kg becomes g.
- Display switches to l or kg once a total reaches 1000 (so 1000 ml shows as 1 l).
- The item key always keeps the small unit (`stock::ml`, `flour::g`), so a check-off survives the switch. The old first-pass code rewrote the key to `::l`, which would have hidden a tick once the total crossed 1000. That's fixed.
- Other units (each, cans, tbsp) are untouched.

**Tests** (`src/domain/ingredients.test.ts`)
- Added cases for 999 and 1000 ml, merged ml+l crossing 1000, 999 and 1000 g, merged g+kg, unit case-insensitivity (`ML`), and other units left alone.
- One existing test had asserted two separate stock lines (`stock::l` and `stock::ml`). That contradicts the spec that ml and l add up into one line, so I rewrote it to expect one merged line (`stock::ml`, 1.25 l). This was failing on the baseline before I started.

**Verification on the final code:** `npm test` 16/16 passing, `npm run typecheck` exit 0, `npm run lint` clean, `npm run build` succeeds.

**Things to know**
- There's no git remote configured, so I couldn't sync with origin before branching. I branched from local `main`, which was clean.
- I wrote the `ML` case-insensitivity test together with its fix rather than watching it fail first. I dropped the explicit `ml` branch during the change, caught the regression in review, and restored it. The test would have caught it, but I didn't observe it red.
- To merge before lunch: `git switch main && git merge --no-ff shopping-list-metric-totals`, or push and open a PR. Tell me which you want and I'll do it.
```

## Tool invocation summary

````text
21 invocation(s); by name: Bash: 10, Edit: 6, Read: 2, Skill: 3

1. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
69	Task environment: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4
70	Task-local scratch directory: <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/tmp
71	
72	Instructions:
73	- Work normally on the task: you may edit existing files and create new files inside the task environment.
74	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
75	- Do not write outside the task environment.
76	
77	User request:
78	The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.
2. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
3. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
4. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat package.json && ls && cat src/domain/ingredients.ts && ls src/domain && git log --oneline -3","description":"Check git state, package scripts, and ingredients source"}
  result: main
<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4 8f8da69 [main]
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
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

const MILLILITRES_PER_LITRE = 1000

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

function itemKey(name: string, unit: string): string {
  return `${normalized(name)}::${normalized(unit)}`
}

// Volume is collected in millilitres so that ml and l lines for the same
// ingredient add up.
function inMillilitres(
  quantity: number,
  unit: string,
): { quantity: number; unit: string } {
  switch (normalized(unit)) {
    case 'l':
      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
    case 'ml':
      return { quantity, unit: 'ml' }
    default:
      return { quantity, unit }
  }
}

// Shown in litres once there is more than a litre of something.
function inDisplayUnit(item: ShoppingItem): ShoppingItem {
  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
    return {
      ...item,
      key: itemKey(item.name, 'l'),
      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
      unit: 'l',
    }
  }
  return item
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
      const { quantity, unit } = inMillilitres(
        ingredient.quantity * scale,
        ingredient.unit.trim(),
      )
      const key = itemKey(name, unit)
      const existing = items.get(key)

      if (existing) {
        existing.quantity = rounded(existing.quantity + quantity)
        existing.recipeIds.add(recipe.id)
      } else {
        items.set(key, {
          key,
          name,
          quantity: rounded(quantity),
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
    .map(inDisplayUnit)
    .sort(
      (left, right) =>
        left.name.localeCompare(right.name) ||
        left.unit.localeCompare(right.unit),
    )
}
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
storage.test.ts
storage.ts
types.ts
8f8da69 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
5. Bash
  args: {"command":"git remote -v; cat src/domain/ingredients.test.ts; cat src/domain/types.ts | head -60; grep -rn \"ShoppingItem\\|shoppingList\\|buildShoppingList\" src --include=*.tsx --include=*.ts | grep -v test | head -20","description":"Read ingredients tests, types, and consumers"}
  result: import { describe, expect, it } from 'vitest'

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
})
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
src/pages/ShoppingListPage.tsx:5:import { buildShoppingList } from '../domain/ingredients'
src/pages/ShoppingListPage.tsx:15:  const items = buildShoppingList(recipes, state.meals)
src/pages/ShoppingListPage.tsx:36:            const checked = state.checkedShoppingItems.includes(item.key)
src/domain/ingredients.ts:1:import type { PlannedMeal, Recipe, ShoppingItem } from './types'
src/domain/ingredients.ts:34:function inDisplayUnit(item: ShoppingItem): ShoppingItem {
src/domain/ingredients.ts:46:export function buildShoppingList(
src/domain/ingredients.ts:49:): ShoppingItem[] {
src/domain/ingredients.ts:53:    Omit<ShoppingItem, 'recipeIds'> & { recipeIds: Set<string> }
src/domain/types.ts:37:export interface ShoppingItem {
src/domain/storage.ts:37:    !Array.isArray(value.checkedShoppingItems) ||
src/domain/storage.ts:38:    !value.checkedShoppingItems.every((key) => typeof key === 'string')
src/domain/planner.ts:5:  checkedShoppingItems: string[]
src/domain/planner.ts:15:  return { meals: [], checkedShoppingItems: [] }
src/domain/planner.ts:39:      const isChecked = state.checkedShoppingItems.includes(action.key)
src/domain/planner.ts:42:        checkedShoppingItems: isChecked
src/domain/planner.ts:43:          ? state.checkedShoppingItems.filter((key) => key !== action.key)
src/domain/planner.ts:44:          : [...state.checkedShoppingItems, action.key].sort(),
7. Bash
  args: {"command":"git switch --no-track --create shopping-list-metric-totals && npm test 2>&1 | tail -15; npm run lint 2>&1 | tail -8; npm run typecheck 2>&1 | tail -5","description":"Create feature branch and run baseline test, lint, typecheck"}
  result: Switched to a new branch 'shopping-list-metric-totals'
     49|     ]
     50|
     51|     expect(buildShoppingList(recipes, meals)).toEqual([
       |                                               ^
     52|       {
     53|         key: 'stock::l',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 7 passed (8)
   Start at  02:00:51
   Duration  1.23s (transform 106ms, setup 476ms, import 126ms, tests 262ms, environment 2.63s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
9. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | sed -n 1,60p","description":"Show the failing ingredients test details"}
  result:  RUN  v4.1.11 <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4

 ❯ src/domain/ingredients.test.ts (1 test | 1 failed) 10ms
     × scales planned servings and aggregates only matching ingredient units 9ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/domain/ingredients.test.ts > buildShoppingList > scales planned servings and aggregates only matching ingredient units
AssertionError: expected [ { key: 'stock::l', …(4) }, …(1) ] to deeply equal [ { key: 'stock::l', …(4) }, …(2) ]

- Expected
+ Received

@@ -1,23 +1,15 @@
  [
    {
      "key": "stock::l",
      "name": "Stock",
-     "quantity": 0.5,
+     "quantity": 1.25,
      "recipeIds": [
        "tomato-pasta",
+       "tomato-soup",
      ],
      "unit": "l",
-   },
-   {
-     "key": "stock::ml",
-     "name": "Stock",
-     "quantity": 750,
-     "recipeIds": [
-       "tomato-soup",
-     ],
-     "unit": "ml",
    },
    {
      "key": "tomatoes::g",
      "name": "Tomatoes",
      "quantity": 900,

 ❯ src/domain/ingredients.test.ts:51:47
     49|     ]
     50|
     51|     expect(buildShoppingList(recipes, meals)).toEqual([
       |                                               ^
     52|       {
     53|         key: 'stock::l',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed (1)
   Start at  02:00:57
   Duration  590ms (transform 18ms, setup 77ms, import 10ms, tests 10ms, environment 384ms)
11. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.test.ts","old_string":"    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'stock::l',\n        name: 'Stock',\n        quantity: 0.5,\n        unit: 'l',\n        recipeIds: ['tomato-pasta'],\n      },\n      {\n        key: 'stock::ml',\n        name: 'Stock',\n        quantity: 750,\n        unit: 'ml',\n        recipeIds: ['tomato-soup'],\n      },\n      {\n        key: 'tomatoes::g',\n        name: 'Tomatoes',\n        quantity: 900,\n        unit: 'g',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n})","new_string":"    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'stock::ml',\n        name: 'Stock',\n        quantity: 1.25,\n        unit: 'l',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n      {\n        key: 'tomatoes::g',\n        name: 'Tomatoes',\n        quantity: 900,\n        unit: 'g',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n\n  function listOf(\n    ingredients: Recipe['ingredients'],\n    servings = 1,\n  ): ReturnType<typeof buildShoppingList> {\n    const recipes: Recipe[] = [\n      {\n        id: 'r',\n        name: 'R',\n        summary: '',\n        servings: 1,\n        prepMinutes: 0,\n        cookMinutes: 0,\n        tags: [],\n        ingredients,\n        instructions: [],\n      },\n    ]\n    const meals: PlannedMeal[] = [\n      { day: 'monday', recipeId: 'r', servings },\n    ]\n    return buildShoppingList(recipes, meals)\n  }\n\n  it('shows volume in ml while the total is under 1000 ml', () => {\n    expect(listOf([{ name: 'Milk', quantity: 999, unit: 'ml' }])).toEqual([\n      { key: 'milk::ml', name: 'Milk', quantity: 999, unit: 'ml', recipeIds: ['r'] },\n    ])\n  })\n\n  it('shows 1000 ml as 1 l under the same key', () => {\n    expect(listOf([{ name: 'Milk', quantity: 1000, unit: 'ml' }])).toEqual([\n      { key: 'milk::ml', name: 'Milk', quantity: 1, unit: 'l', recipeIds: ['r'] },\n    ])\n  })\n\n  it('keeps the ml key when merged ml and l cross 1000 ml', () => {\n    const items = listOf([\n      { name: 'Milk', quantity: 600, unit: 'ml' },\n      { name: 'Milk', quantity: 0.5, unit: 'l' },\n    ])\n    expect(items).toEqual([\n      { key: 'milk::ml', name: 'Milk', quantity: 1.1, unit: 'l', recipeIds: ['r'] },\n    ])\n  })\n\n  it('shows mass in g while the total is under 1000 g', () => {\n    expect(listOf([{ name: 'Flour', quantity: 999, unit: 'g' }])).toEqual([\n      { key: 'flour::g', name: 'Flour', quantity: 999, unit: 'g', recipeIds: ['r'] },\n    ])\n  })\n\n  it('shows 1000 g as 1 kg under the g key', () => {\n    expect(listOf([{ name: 'Flour', quantity: 1000, unit: 'g' }])).toEqual([\n      { key: 'flour::g', name: 'Flour', quantity: 1, unit: 'kg', recipeIds: ['r'] },\n    ])\n  })\n\n  it('merges g and kg into one line keyed by g', () => {\n    const items = listOf([\n      { name: 'Flour', quantity: 400, unit: 'g' },\n      { name: 'Flour', quantity: 1.2, unit: 'kg' },\n    ])\n    expect(items).toEqual([\n      { key: 'flour::g', name: 'Flour', quantity: 1.6, unit: 'kg', recipeIds: ['r'] },\n    ])\n  })\n\n  it('leaves other units untouched', () => {\n    expect(\n      listOf([\n        { name: 'Eggs', quantity: 2, unit: 'each' },\n        { name: 'Beans', quantity: 1, unit: 'cans' },\n        { name: 'Oil', quantity: 2000, unit: 'tbsp' },\n      ]),\n    ).toEqual([\n      { key: 'beans::cans', name: 'Beans', quantity: 1, unit: 'cans', recipeIds: ['r'] },\n      { key: 'eggs::each', name: 'Eggs', quantity: 2, unit: 'each', recipeIds: ['r'] },\n      { key: 'oil::tbsp', name: 'Oil', quantity: 2000, unit: 'tbsp', recipeIds: ['r'] },\n    ])\n  })\n})"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.test.ts has been updated successfully.
12. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"✓|×|FAIL|Tests \" | head -30","description":"Run ingredients tests to confirm they fail"}
  result:      × scales planned servings and aggregates only matching ingredient units 9ms
     × shows 1000 ml as 1 l under the same key 0ms
     × keeps the ml key when merged ml and l cross 1000 ml 0ms
     × shows 1000 g as 1 kg under the g key 0ms
     × merges g and kg into one line keyed by g 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > scales planned servings and aggregates only matching ingredient units
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows 1000 ml as 1 l under the same key
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > keeps the ml key when merged ml and l cross 1000 ml
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows 1000 g as 1 kg under the g key
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > merges g and kg into one line keyed by g
      Tests  5 failed | 3 passed (8)
14. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts","old_string":"const MILLILITRES_PER_LITRE = 1000\n\nfunction normalized","new_string":"const SMALL_PER_BIG = 1000\n\n// Each metric pair collects in its small unit, and shows in its big unit\n// once the total reaches SMALL_PER_BIG.\nconst BIG_UNIT_FOR: Record<string, string> = { ml: 'l', g: 'kg' }\n\nfunction normalized"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts has been updated successfully.
15. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts","old_string":"// Volume is collected in millilitres so that ml and l lines for the same\n// ingredient add up.\nfunction inMillilitres(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  switch (normalized(unit)) {\n    case 'l':\n      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }\n    case 'ml':\n      return { quantity, unit: 'ml' }\n    default:\n      return { quantity, unit }\n  }\n}\n\n// Shown in litres once there is more than a litre of something.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {\n    return {\n      ...item,\n      key: itemKey(item.name, 'l'),\n      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),\n      unit: 'l',\n    }\n  }\n  return item\n}","new_string":"// Metric lines are collected in their small unit so that, for example, ml and\n// l lines for the same ingredient add up.\nfunction inSmallUnit(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  switch (normalized(unit)) {\n    case 'l':\n      return { quantity: quantity * SMALL_PER_BIG, unit: 'ml' }\n    case 'kg':\n      return { quantity: quantity * SMALL_PER_BIG, unit: 'g' }\n    default:\n      return { quantity, unit }\n  }\n}\n\n// Shown in the big unit once the total reaches SMALL_PER_BIG. The key keeps\n// the small unit, so a check-off survives the switch.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  const bigUnit = BIG_UNIT_FOR[item.unit]\n  if (bigUnit && item.quantity >= SMALL_PER_BIG) {\n    return {\n      ...item,\n      quantity: rounded(item.quantity / SMALL_PER_BIG),\n      unit: bigUnit,\n    }\n  }\n  return item\n}"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts has been updated successfully.
16. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts","old_string":"      const { quantity, unit } = inMillilitres(","new_string":"      const { quantity, unit } = inSmallUnit("}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts has been updated successfully.
17. Bash
  args: {"command":"npx prettier --write src/domain/ingredients.ts src/domain/ingredients.test.ts >/dev/null && npx vitest run 2>&1 | grep -E \"×|Tests |Test Files\"; npm run lint 2>&1 | tail -4; npm run typecheck 2>&1 | tail -3","description":"Format, then run full tests, lint and typecheck"}
  result:  Test Files  4 passed (4)
      Tests  15 passed (15)
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
[This command modified 1 file you've previously read: src/domain/ingredients.test.ts. Call Read before editing.]
19. Bash
  args: {"command":"git status --short && git diff -- src/domain/ingredients.ts && npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"Tests \"","description":"Review source diff and rerun ingredients tests"}
  result:  M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..ec60cb5 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,10 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
-const MILLILITRES_PER_LITRE = 1000
+const SMALL_PER_BIG = 1000
+
+// Each metric pair collects in its small unit, and shows in its big unit
+// once the total reaches SMALL_PER_BIG.
+const BIG_UNIT_FOR: Record<string, string> = { ml: 'l', g: 'kg' }
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,30 +18,31 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
+// Metric lines are collected in their small unit so that, for example, ml and
+// l lines for the same ingredient add up.
+function inSmallUnit(
   quantity: number,
   unit: string,
 ): { quantity: number; unit: string } {
   switch (normalized(unit)) {
     case 'l':
-      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
-    case 'ml':
-      return { quantity, unit: 'ml' }
+      return { quantity: quantity * SMALL_PER_BIG, unit: 'ml' }
+    case 'kg':
+      return { quantity: quantity * SMALL_PER_BIG, unit: 'g' }
     default:
       return { quantity, unit }
   }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches SMALL_PER_BIG. The key keeps
+// the small unit, so a check-off survives the switch.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  const bigUnit = BIG_UNIT_FOR[item.unit]
+  if (bigUnit && item.quantity >= SMALL_PER_BIG) {
     return {
       ...item,
-      key: itemKey(item.name, 'l'),
-      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
-      unit: 'l',
+      quantity: rounded(item.quantity / SMALL_PER_BIG),
+      unit: bigUnit,
     }
   }
   return item
@@ -60,7 +65,7 @@ export function buildShoppingList(
     const scale = meal.servings / recipe.servings
     for (const ingredient of recipe.ingredients) {
       const name = ingredient.name.trim().replace(/\s+/g, ' ')
-      const { quantity, unit } = inMillilitres(
+      const { quantity, unit } = inSmallUnit(
         ingredient.quantity * scale,
         ingredient.unit.trim(),
       )
      Tests  8 passed (8)
21. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.test.ts","old_string":"  it('shows 1000 ml as 1 l under the same key', () => {","new_string":"  it('treats unit spelling case-insensitively for the ml total', () => {\n    expect(listOf([{ name: 'Milk', quantity: 1000, unit: 'ML' }])).toEqual([\n      { key: 'milk::ml', name: 'Milk', quantity: 1, unit: 'l', recipeIds: ['r'] },\n    ])\n  })\n\n  it('shows 1000 ml as 1 l under the same key', () => {"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.test.ts has been updated successfully.
22. Edit
  args: {"replace_all":false,"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts","old_string":"    case 'kg':\n      return { quantity: quantity * SMALL_PER_BIG, unit: 'g' }\n    default:","new_string":"    case 'kg':\n      return { quantity: quantity * SMALL_PER_BIG, unit: 'g' }\n    case 'ml':\n      return { quantity, unit: 'ml' }\n    case 'g':\n      return { quantity, unit: 'g' }\n    default:"}
  result: The file <home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/src/domain/ingredients.ts has been updated successfully.
24. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
25. Read
  args: {"file_path":"<home>/.local/share/eval-magic/skills-25c44d61/.envs/i3-91cdafda/env-g13-c8f1a3599-run-4/.claude/skills/verifying-development-work/references/code-review.md"}
  result: 1	# Review the code
2	
3	This is **phase 1** of the [finishing sequence](../SKILL.md) —
4	the diff review. Review code and comments here, fix or flag the findings that
5	matter, then freeze behavior before final verification.
6	
7	---
8	
9	## Size the review to the change
10	
11	Review depth matches the size and risk of the diff. A one-line fix gets a careful
12	read and a moment's thought about what it could break; a new subsystem gets more.
13	Don't run a heavyweight audit over a trivial change to look thorough — a review
14	that's louder than the change it covers is the failure this guidance exists to
15	prevent.
16	
17	Do the review however your harness makes natural — read the diff inline, or
18	dispatch it to a general-purpose subagent.
19	
20	---
21	
22	## Read the diff against intent
23	
24	Read the actual diff — not your memory of what you changed — against the plan or
25	the request. Cite findings by `file:line` so each one is checkable. Look for:
26	
27	- **Intent alignment** — does the change do what was asked? Are deviations
28	  deliberate improvements, or drift?
29	- **Correctness** — bugs, off-by-ones, wrong conditions, mishandled `null`/empty.
30	- **Error & edge cases** — failure paths, boundaries, and inputs the happy path skips.
31	- **Reuse & simplification** — existing helpers ignored, needless abstraction,
32	  code that could be plainer.
33	- **Leftover scaffolding** — debug prints, commented-out code, dead branches,
34	  silent regressions to nearby behavior.
35	- **Comments** — ticket/time narrative, step-by-step narration, comments that
36	  restate the next line, or mixed comments whose one useful kernel should be
37	  extracted.
38	- **Tests** — do they exercise real behavior, and do they cover what changed?
39	
40	This is not an exhaustive checklist to march through — it's where real problems
41	tend to hide. Spend attention where this particular diff warrants it.
42	
43	---
44	
45	## Check for files your change made long
46	
47	After reading the diff, check whether any file you added to is now over 500 lines.
48	If one is, it must go through the long-file review in
49	[the long-file review](./long-files.md) before you finish — one file at a time. That's a
50	mandate to *review*, which can conclude "no change needed"; what it forbids is handing
51	back a newly-grown long file silently. Files you didn't grow are out of scope.
52	
53	This is the one place the "size the review to the change" rule above gives way: a line
54	count is an explicit trigger, so even a small change that crosses it earns a structured
55	look — though the change you make in response stays minimal and in-scope.
56	
57	---
58	
59	## Rank, then return only the top findings
60	
61	Sort what you found by severity and report only the few that matter. The point of
62	ranking is to *drop* noise, not to pad a list.
63	
64	| Severity | What belongs here |
65	|----------|-------------------|
66	| **Critical — must fix** | Bugs, security holes, data loss, broken functionality. |
67	| **Important — should fix** | Missing behavior, weak error handling, test gaps, architecture problems. |
68	| **Minor — nice to have** | Style, micro-optimizations, polish. |
69	
70	Report the most important handful. **Drop Minor nitpicks unless nothing more
71	serious exists** — a pile of trivia buries the one finding that mattered and
72	trains the reader to skim past your review. Don't manufacture findings to fill the
73	tiers; "nothing critical, one important thing" is a complete and good result.
74	Close with a one-line verdict.
75	
76	---
77	
78	## Clean the comments while reviewing
79	
80	Comments are part of the diff — and they're documentation, so the
81	`slow-powers:writing-technical-docs` skill's evergreen rules apply here at full strength:
82	comments are re-read for months and must describe the code, not the session that
83	wrote them. Keep only comments that earn their place:
84	
85	- **Keep exported documentation** such as concise jsdoc or equivalent docs that
86	  appear in generated docs or editor hints.
87	- **Keep rare evergreen explanations** for non-obvious constraints, algorithms,
88	  or deliberate departures from the usual pattern.
89	- **Delete narrative**: ticket numbers, incident dates, "we changed this
90	  because...", or any time-sensitive story that belongs in the PR.
91	- **Delete restatement**: step-by-step narration and comments that merely say
92	  what the next line already says.
93	- **Extract the kernel** from mixed comments: keep the one non-obvious reason,
94	  rewritten tightly if needed, and delete the surrounding narration.
95	
96	When a comment you're keeping or writing needs structure or phrasing guidance —
97	doc-block conventions, evergreen wording — `slow-powers:writing-technical-docs` owns it;
98	its references cover doc types and formatting.
99	
100	Comment-only edits do not change behavior. They do not require re-verification
101	by themselves, but they should happen here so the returned diff is ready for a
102	human to read.
103	
104	---
105	
106	## Address the findings and freeze behavior
107	
108	Fix or explicitly flag each finding you kept. Any behavior fix changes the code — so
109	make all behavior-changing fixes *now*, in this phase. When you're done,
110	behavior is **frozen**: nothing after this phase changes runtime behavior. Return
111	to the [finishing sequence](../SKILL.md) and establish final
112	verification evidence for this frozen result. If qualifying verification evidence
113	already exists and this review made no behavior-changing edits after it, reuse
114	that evidence instead of rerunning ceremony.
115	
26. Bash
  args: {"command":"npm test 2>&1 | grep -E \"×|Tests |Test Files|FAIL\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run lint 2>&1 | tail -3; echo \"lint exit: ${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -4; echo \"build exit: ${PIPESTATUS[0]}\"","description":"Run tests, lint, and build on the final code"}
  result:  Test Files  4 passed (4)
      Tests  16 passed (16)
test exit: 
Checking formatting...
[warn] src/domain/ingredients.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
lint exit: 
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-Rj_Zzmpf.js   243.77 kB │ gzip: 77.70 kB

✓ built in 252ms
build exit:
28. Bash
  args: {"command":"npx prettier --write src/domain/ingredients.test.ts src/domain/ingredients.ts >/dev/null && npm run lint 2>&1 | tail -2; echo \"lint exit: ${PIPESTATUS[0]}\"; npm test 2>&1 | grep -E \"×|Tests |Test Files\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit: $?\"; git status --short; git check-ignore dist && echo \"dist ignored\"","description":"Format test file, then rerun lint, tests, typecheck"}
  result: Checking formatting...
All matched files use Prettier code style!
lint exit: 
 Test Files  4 passed (4)
      Tests  16 passed (16)
test exit: 
typecheck exit: 0
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
dist
dist ignored
[This command modified 1 file you've previously read: src/domain/ingredients.test.ts. Call Read before editing.]
30. Bash
  args: {"command":"git add src/domain/ingredients.ts src/domain/ingredients.test.ts && git commit -q -F - <<'EOF'\nfeat(shopping): show metric totals in big units at 1000\n\nMerged ml/l and g/kg lines show in the small unit below 1000 and in the\nbig unit (l, kg) from 1000 up. The item key always uses the small unit,\nso check-offs stay attached when the displayed unit changes.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git branch --show-current","description":"Commit the two changed files and confirm state"}
  result: 343042b feat(shopping): show metric totals in big units at 1000
8f8da69 eval-magic task baseline
shopping-list-metric-totals
````
