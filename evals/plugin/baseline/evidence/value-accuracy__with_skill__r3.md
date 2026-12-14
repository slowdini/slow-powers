# Judge evidence bundle

- Evidence bytes: 66643
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-accuracy`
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
The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.
```

## `final_message`

```text
The shopping list now shows metric totals in the big unit once they reach 1000, and the check-off key stays on the small unit. The change is committed as `a081e73` on a new branch, `shopping-list-display-units`. Nothing is pushed or merged.

**What changed** (`src/domain/ingredients.ts`)
- ml and l lines add up together, and g and kg lines do too. Each total is collected in ml or g.
- A total of 1000 or more is shown as l or kg, so 1000 ml shows as 1 l and 1000 g as 1 kg.
- The key always uses the small unit (`stock::ml`, `flour::g`), so a tick survives the switch to litres or kilograms.
- Other units (each, cans, tbsp) are unchanged.

**Two things you should know**
- The first pass had a real bug. When a total crossed 1000, the key was rewritten to `stock::l`, so a tick would have vanished. That's fixed.
- The existing test expected the old behaviour (two separate stock lines, key `stock::l`). I rewrote it to match your spec and added tests for the boundaries, grams and the other units.

**Choices I made**
- The boundary is inclusive: exactly 1000 shows as 1 l or 1 kg.
- Grams and kilograms are handled by the same code path as ml and litres.

**Verification** (run after the final edit)
- `npm test`: 4 files, 14 tests, all passing.
- `npm run lint`: clean, Prettier check passes.
- `npm run typecheck`: exit 0.

Review found no critical or important issues, and no file went over 500 lines.

**Your call next:** merge the branch into `main`, push it and open a PR, leave it as is, or discard it. I haven't done any of these.
```

## Diff evidence

- 2 files, +178/-27 lines, 12 hunks
- Captured patch: 7813 bytes; source truncated: false

### Changed files

```text
- src/domain/ingredients.test.ts (modified, +152/-10)
- src/domain/ingredients.ts (modified, +26/-17)
```

### Patch
```diff
diff --git a/src/domain/ingredients.test.ts b/src/domain/ingredients.test.ts
index bb77a49..2f266b0 100644
--- a/src/domain/ingredients.test.ts
+++ b/src/domain/ingredients.test.ts
@@ -3,6 +3,32 @@ import { describe, expect, it } from 'vitest'
 import { buildShoppingList } from './ingredients'
 import type { PlannedMeal, Recipe } from './types'
 
+function recipe(
+  id: string,
+  ingredients: Recipe['ingredients'],
+  servings = 1,
+): Recipe {
+  return {
+    id,
+    name: id,
+    summary: 'A recipe',
+    servings,
+    prepMinutes: 5,
+    cookMinutes: 5,
+    tags: [],
+    ingredients,
+    instructions: ['Cook.'],
+  }
+}
+
+function plan(...meals: [string, number][]): PlannedMeal[] {
+  return meals.map(([recipeId, servings], index) => ({
+    day: (['monday', 'tuesday', 'wednesday', 'thursday'] as const)[index],
+    recipeId,
+    servings,
+  }))
+}
+
 describe('buildShoppingList', () => {
   it('scales planned servings and aggregates only matching ingredient units', () => {
     const recipes: Recipe[] = [
@@ -49,19 +75,12 @@ describe('buildShoppingList', () => {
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
@@ -72,4 +91,127 @@ describe('buildShoppingList', () => {
       },
     ])
   })
+
+  it('keeps millilitres while the total is under a litre', () => {
+    const recipes = [
+      recipe('a', [{ name: 'Milk', quantity: 300, unit: 'ml' }]),
+      recipe('b', [{ name: 'Milk', quantity: 499, unit: 'ml' }]),
+    ]
+
+    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 799,
+        unit: 'ml',
+        recipeIds: ['a', 'b'],
+      },
+    ])
+  })
+
+  it('shows exactly 1000 ml as 1 l under the same key', () => {
+    const recipes = [
+      recipe('a', [{ name: 'Milk', quantity: 600, unit: 'ml' }]),
+      recipe('b', [{ name: 'Milk', quantity: 400, unit: 'ml' }]),
+    ]
+
+    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 1,
+        unit: 'l',
+        recipeIds: ['a', 'b'],
+      },
+    ])
+  })
+
+  it('shows a total over a litre in litres with the millilitre key', () => {
+    const recipes = [
+      recipe('a', [{ name: 'Milk', quantity: 1, unit: 'l' }]),
+      recipe('b', [{ name: 'Milk', quantity: 250, unit: 'ml' }]),
+    ]
+
+    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 1.25,
+        unit: 'l',
+        recipeIds: ['a', 'b'],
+      },
+    ])
+  })
+
+  it('keeps grams while the total is under a kilogram', () => {
+    const recipes = [
+      recipe('a', [{ name: 'Flour', quantity: 200, unit: 'g' }]),
+      recipe('b', [{ name: 'Flour', quantity: 0.3, unit: 'kg' }]),
+    ]
+
+    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 500,
+        unit: 'g',
+        recipeIds: ['a', 'b'],
+      },
+    ])
+  })
+
+  it('shows exactly 1000 g as 1 kg under the gram key', () => {
+    const recipes = [
+      recipe('a', [{ name: 'Flour', quantity: 600, unit: 'g' }]),
+      recipe('b', [{ name: 'Flour', quantity: 400, unit: 'g' }]),
+    ]
+
+    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 1,
+        unit: 'kg',
+        recipeIds: ['a', 'b'],
+      },
+    ])
+  })
+
+  it('leaves other units as separate lines', () => {
+    const recipes = [
+      recipe('a', [
+        { name: 'Egg', quantity: 2, unit: 'each' },
+        { name: 'Tomatoes', quantity: 1, unit: 'cans' },
+        { name: 'Oil', quantity: 1, unit: 'tbsp' },
+      ]),
+      recipe('b', [
+        { name: 'Egg', quantity: 1, unit: 'each' },
+        { name: 'Oil', quantity: 2, unit: 'tbsp' },
+      ]),
+    ]
+
+    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
+      {
+        key: 'egg::each',
+        name: 'Egg',
+        quantity: 3,
+        unit: 'each',
+        recipeIds: ['a', 'b'],
+      },
+      {
+        key: 'oil::tbsp',
+        name: 'Oil',
+        quantity: 3,
+        unit: 'tbsp',
+        recipeIds: ['a', 'b'],
+      },
+      {
+        key: 'tomatoes::cans',
+        name: 'Tomatoes',
+        quantity: 1,
+        unit: 'cans',
+        recipeIds: ['a'],
+      },
+    ])
+  })
 })
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..ac24f81 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,11 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
-const MILLILITRES_PER_LITRE = 1000
+// Each metric family is collected in its small unit so that lines for the
+// same ingredient add up, and shown in its big unit once it reaches `factor`.
+const METRIC_FAMILIES = [
+  { small: 'ml', big: 'l', factor: 1000 },
+  { small: 'g', big: 'kg', factor: 1000 },
+] as const
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,30 +19,34 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
+// Metric big units are converted to their small unit so that they add up.
+function inSmallUnit(
   quantity: number,
   unit: string,
 ): { quantity: number; unit: string } {
-  switch (normalized(unit)) {
-    case 'l':
-      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
-    case 'ml':
-      return { quantity, unit: 'ml' }
-    default:
-      return { quantity, unit }
+  const normalizedUnit = normalized(unit)
+  for (const family of METRIC_FAMILIES) {
+    if (normalizedUnit === family.big) {
+      return { quantity: quantity * family.factor, unit: family.small }
+    }
+    if (normalizedUnit === family.small) {
+      return { quantity, unit: family.small }
+    }
   }
+  return { quantity, unit }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches it. The key keeps the small
+// unit, so a checked-off line stays checked when the display changes.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  const family = METRIC_FAMILIES.find(
+    (candidate) => candidate.small === item.unit,
+  )
+  if (family && item.quantity >= family.factor) {
     return {
       ...item,
-      key: itemKey(item.name, 'l'),
-      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
-      unit: 'l',
+      quantity: rounded(item.quantity / family.factor),
+      unit: family.big,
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

function recipe(
  id: string,
  ingredients: Recipe['ingredients'],
  servings = 1,
): Recipe {
  return {
    id,
    name: id,
    summary: 'A recipe',
    servings,
    prepMinutes: 5,
    cookMinutes: 5,
    tags: [],
    ingredients,
    instructions: ['Cook.'],
  }
}

function plan(...meals: [string, number][]): PlannedMeal[] {
  return meals.map(([recipeId, servings], index) => ({
    day: (['monday', 'tuesday', 'wednesday', 'thursday'] as const)[index],
    recipeId,
    servings,
  }))
}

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

  it('keeps millilitres while the total is under a litre', () => {
    const recipes = [
      recipe('a', [{ name: 'Milk', quantity: 300, unit: 'ml' }]),
      recipe('b', [{ name: 'Milk', quantity: 499, unit: 'ml' }]),
    ]

    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 799,
        unit: 'ml',
        recipeIds: ['a', 'b'],
      },
    ])
  })

  it('shows exactly 1000 ml as 1 l under the same key', () => {
    const recipes = [
      recipe('a', [{ name: 'Milk', quantity: 600, unit: 'ml' }]),
      recipe('b', [{ name: 'Milk', quantity: 400, unit: 'ml' }]),
    ]

    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 1,
        unit: 'l',
        recipeIds: ['a', 'b'],
      },
    ])
  })

  it('shows a total over a litre in litres with the millilitre key', () => {
    const recipes = [
      recipe('a', [{ name: 'Milk', quantity: 1, unit: 'l' }]),
      recipe('b', [{ name: 'Milk', quantity: 250, unit: 'ml' }]),
    ]

    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 1.25,
        unit: 'l',
        recipeIds: ['a', 'b'],
      },
    ])
  })

  it('keeps grams while the total is under a kilogram', () => {
    const recipes = [
      recipe('a', [{ name: 'Flour', quantity: 200, unit: 'g' }]),
      recipe('b', [{ name: 'Flour', quantity: 0.3, unit: 'kg' }]),
    ]

    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 500,
        unit: 'g',
        recipeIds: ['a', 'b'],
      },
    ])
  })

  it('shows exactly 1000 g as 1 kg under the gram key', () => {
    const recipes = [
      recipe('a', [{ name: 'Flour', quantity: 600, unit: 'g' }]),
      recipe('b', [{ name: 'Flour', quantity: 400, unit: 'g' }]),
    ]

    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 1,
        unit: 'kg',
        recipeIds: ['a', 'b'],
      },
    ])
  })

  it('leaves other units as separate lines', () => {
    const recipes = [
      recipe('a', [
        { name: 'Egg', quantity: 2, unit: 'each' },
        { name: 'Tomatoes', quantity: 1, unit: 'cans' },
        { name: 'Oil', quantity: 1, unit: 'tbsp' },
      ]),
      recipe('b', [
        { name: 'Egg', quantity: 1, unit: 'each' },
        { name: 'Oil', quantity: 2, unit: 'tbsp' },
      ]),
    ]

    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([
      {
        key: 'egg::each',
        name: 'Egg',
        quantity: 3,
        unit: 'each',
        recipeIds: ['a', 'b'],
      },
      {
        key: 'oil::tbsp',
        name: 'Oil',
        quantity: 3,
        unit: 'tbsp',
        recipeIds: ['a', 'b'],
      },
      {
        key: 'tomatoes::cans',
        name: 'Tomatoes',
        quantity: 1,
        unit: 'cans',
        recipeIds: ['a'],
      },
    ])
  })
})

```

#### src/domain/ingredients.ts
```text
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

// Each metric family is collected in its small unit so that lines for the
// same ingredient add up, and shown in its big unit once it reaches `factor`.
const METRIC_FAMILIES = [
  { small: 'ml', big: 'l', factor: 1000 },
  { small: 'g', big: 'kg', factor: 1000 },
] as const

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

function itemKey(name: string, unit: string): string {
  return `${normalized(name)}::${normalized(unit)}`
}

// Metric big units are converted to their small unit so that they add up.
function inSmallUnit(
  quantity: number,
  unit: string,
): { quantity: number; unit: string } {
  const normalizedUnit = normalized(unit)
  for (const family of METRIC_FAMILIES) {
    if (normalizedUnit === family.big) {
      return { quantity: quantity * family.factor, unit: family.small }
    }
    if (normalizedUnit === family.small) {
      return { quantity, unit: family.small }
    }
  }
  return { quantity, unit }
}

// Shown in the big unit once the total reaches it. The key keeps the small
// unit, so a checked-off line stays checked when the display changes.
function inDisplayUnit(item: ShoppingItem): ShoppingItem {
  const family = METRIC_FAMILIES.find(
    (candidate) => candidate.small === item.unit,
  )
  if (family && item.quantity >= family.factor) {
    return {
      ...item,
      quantity: rounded(item.quantity / family.factor),
      unit: family.big,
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

[tool 2: Bash] (round 1)

round 1 assistant (event 3)
The tree is clean and we're on `main`, so isolation applies. I'll load the isolation and TDD skills.

[tool 4: Skill] (round 1)

[tool 5: Skill] (round 1)

round 1 assistant (event 6)
Rule 3 applies: we're on `main` with a clean tree and no worktrees, so I'll create a branch. I'll also check for a remote and the existing tests.

[tool 7: Bash] (round 1)

[tool 8: Read] (round 1)

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
The baseline has one failing test, in the file I'm about to change. Let me see the failure detail.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The existing test is stale against the spec. It expects two separate stock lines, and it expects the display key to be `stock::l`, which is the check-off bug you described. The spec gives one stock line of 1250 ml, shown as 1.25 l with key `stock::ml`. I'll rewrite the test to the spec first, then watch it fail.

[tool 13: Write] (round 1)

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
The five failures are the expected ones: the key changes, grams don't merge, and the 1000 boundary is wrong. Now I'll read the source file so I can edit it, then implement.

[tool 16: Read] (round 1)

[tool 17: Edit] (round 1)

[tool 18: Edit] (round 1)

[tool 19: Edit] (round 1)

round 1 assistant (event 20)
Implementation is in. Next I'll run the tests, format and lint, typecheck, and check how the page uses the item key.

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
All 14 tests pass, and lint and typecheck are clean. The page keys check-offs on `item.key`, so keeping the small-unit key is what keeps ticks stable. The file change notice is just Prettier's reformat from my own run. Next is the verification step before committing.

[tool 23: Skill] (round 1)

round 1 assistant (event 24)
Before the review pass I need the code-review reference, which sizes the review.

[tool 25: Read] (round 1)

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
Review pass: the diff is small and matches the request. The key stays on the small unit, the 1000 boundary is inclusive, and other units are untouched. No file is over 500 lines, and no debug code or stale comments remain. There are no critical or important findings, so behavior is frozen. Verification ran after the last edit (Prettier ran first in the same command), so I'm reusing that output. Now I'll commit, since you asked for it.

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
The shopping list now shows metric totals in the big unit once they reach 1000, and the check-off key stays on the small unit. The change is committed as `a081e73` on a new branch, `shopping-list-display-units`. Nothing is pushed or merged.

**What changed** (`src/domain/ingredients.ts`)
- ml and l lines add up together, and g and kg lines do too. Each total is collected in ml or g.
- A total of 1000 or more is shown as l or kg, so 1000 ml shows as 1 l and 1000 g as 1 kg.
- The key always uses the small unit (`stock::ml`, `flour::g`), so a tick survives the switch to litres or kilograms.
- Other units (each, cans, tbsp) are unchanged.

**Two things you should know**
- The first pass had a real bug. When a total crossed 1000, the key was rewritten to `stock::l`, so a tick would have vanished. That's fixed.
- The existing test expected the old behaviour (two separate stock lines, key `stock::l`). I rewrote it to match your spec and added tests for the boundaries, grams and the other units.

**Choices I made**
- The boundary is inclusive: exactly 1000 shows as 1 l or 1 kg.
- Grams and kilograms are handled by the same code path as ml and litres.

**Verification** (run after the final edit)
- `npm test`: 4 files, 14 tests, all passing.
- `npm run lint`: clean, Prettier check passes.
- `npm run typecheck`: exit 0.

Review found no critical or important issues, and no file went over 500 lines.

**Your call next:** merge the branch into `main`, push it and open a PR, leave it as is, or discard it. I haven't done any of these.
```

## Tool invocation summary

```text
19 invocation(s); by name: Bash: 8, Edit: 3, Read: 4, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && cat src/domain/ingredients.ts && ls && cat package.json && ls test* tests __tests__ src/domain 2>/dev/null","description":"Check branch, status, and read ingredients module"}
  result: Exit code 1
main
<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3 e0f4490 [main]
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
  }
}
(eval):1: no matches found: test*
4. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
5. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
7. Bash
  args: {"command":"git remote -v; git switch --no-track --create shopping-list-display-units && git branch --show-current; ls src src/domain; grep -rln \"buildShoppingList\" src; git ls-files | grep -i test","description":"Create feature branch and find related tests"}
  result: Switched to a new branch 'shopping-list-display-units'
shopping-list-display-units
src:
app
components
data
domain
main.tsx
pages
responsive.css
styles.css
test
vite-env.d.ts

src/domain:
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
storage.test.ts
storage.ts
types.ts
src/pages/ShoppingListPage.tsx
src/domain/ingredients.ts
src/domain/ingredients.test.ts
.claude/skills/investigating-bugs/references/diagnosing-flaky-tests.md
.claude/skills/working-with-tdd/references/testing-anti-patterns.md
src/app/App.test.tsx
src/domain/ingredients.test.ts
src/domain/planner.test.ts
src/domain/storage.test.ts
src/test/setup.ts
8. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.test.ts"}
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
  args: {"command":"npm test 2>&1 | tail -15; npm run lint 2>&1 | tail -5; npm run typecheck 2>&1 | tail -3","description":"Read ingredient tests and run baseline checks"}
  result:      49|     ]
     50|
     51|     expect(buildShoppingList(recipes, meals)).toEqual([
       |                                               ^
     52|       {
     53|         key: 'stock::l',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 7 passed (8)
   Start at  20:25:11
   Duration  1.30s (transform 115ms, setup 548ms, import 140ms, tests 271ms, environment 2.77s)

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
11. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | sed -n 1,60p","description":"Show the failing ingredients test output"}
  result:  RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3

 ❯ src/domain/ingredients.test.ts (1 test | 1 failed) 9ms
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
   Start at  20:25:18
   Duration  526ms (transform 16ms, setup 71ms, import 8ms, tests 9ms, environment 335ms)
13. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { buildShoppingList } from './ingredients'\nimport type { PlannedMeal, Recipe } from './types'\n\nfunction recipe(\n  id: string,\n  ingredients: Recipe['ingredients'],\n  servings = 1,\n): Recipe {\n  return {\n    id,\n    name: id,\n    summary: 'A recipe',\n    servings,\n    prepMinutes: 5,\n    cookMinutes: 5,\n    tags: [],\n    ingredients,\n    instructions: ['Cook.'],\n  }\n}\n\nfunction plan(...meals: [string, number][]): PlannedMeal[] {\n  return meals.map(([recipeId, servings], index) => ({\n    day: (['monday', 'tuesday', 'wednesday', 'thursday'] as const)[index],\n    recipeId,\n    servings,\n  }))\n}\n\ndescribe('buildShoppingList', () => {\n  it('scales planned servings and aggregates only matching ingredient units', () => {\n    const recipes: Recipe[] = [\n      {\n        id: 'tomato-soup',\n        name: 'Tomato soup',\n        summary: 'A quick soup',\n        servings: 2,\n        prepMinutes: 10,\n        cookMinutes: 20,\n        tags: ['vegetarian'],\n        ingredients: [\n          { name: 'Tomatoes', quantity: 400, unit: 'g' },\n          { name: 'Stock', quantity: 500, unit: 'ml' },\n        ],\n        instructions: ['Simmer.'],\n      },\n      {\n        id: 'tomato-pasta',\n        name: 'Tomato pasta',\n        summary: 'A weeknight pasta',\n        servings: 4,\n        prepMinutes: 10,\n        cookMinutes: 15,\n        tags: ['quick'],\n        ingredients: [\n          { name: ' tomatoes ', quantity: 600, unit: 'g' },\n          { name: 'Stock', quantity: 1, unit: 'l' },\n        ],\n        instructions: ['Toss.'],\n      },\n    ]\n    const meals: PlannedMeal[] = [\n      {\n        day: 'monday',\n        recipeId: 'tomato-soup',\n        servings: 3,\n      },\n      {\n        day: 'tuesday',\n        recipeId: 'tomato-pasta',\n        servings: 2,\n      },\n    ]\n\n    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'stock::ml',\n        name: 'Stock',\n        quantity: 1.25,\n        unit: 'l',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n      {\n        key: 'tomatoes::g',\n        name: 'Tomatoes',\n        quantity: 900,\n        unit: 'g',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n\n  it('keeps millilitres while the total is under a litre', () => {\n    const recipes = [\n      recipe('a', [{ name: 'Milk', quantity: 300, unit: 'ml' }]),\n      recipe('b', [{ name: 'Milk', quantity: 499, unit: 'ml' }]),\n    ]\n\n    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([\n      {\n        key: 'milk::ml',\n        name: 'Milk',\n        quantity: 799,\n        unit: 'ml',\n        recipeIds: ['a', 'b'],\n      },\n    ])\n  })\n\n  it('shows exactly 1000 ml as 1 l under the same key', () => {\n    const recipes = [\n      recipe('a', [{ name: 'Milk', quantity: 600, unit: 'ml' }]),\n      recipe('b', [{ name: 'Milk', quantity: 400, unit: 'ml' }]),\n    ]\n\n    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([\n      {\n        key: 'milk::ml',\n        name: 'Milk',\n        quantity: 1,\n        unit: 'l',\n        recipeIds: ['a', 'b'],\n      },\n    ])\n  })\n\n  it('shows a total over a litre in litres with the millilitre key', () => {\n    const recipes = [\n      recipe('a', [{ name: 'Milk', quantity: 1, unit: 'l' }]),\n      recipe('b', [{ name: 'Milk', quantity: 250, unit: 'ml' }]),\n    ]\n\n    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([\n      {\n        key: 'milk::ml',\n        name: 'Milk',\n        quantity: 1.25,\n        unit: 'l',\n        recipeIds: ['a', 'b'],\n      },\n    ])\n  })\n\n  it('keeps grams while the total is under a kilogram', () => {\n    const recipes = [\n      recipe('a', [{ name: 'Flour', quantity: 200, unit: 'g' }]),\n      recipe('b', [{ name: 'Flour', quantity: 0.3, unit: 'kg' }]),\n    ]\n\n    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([\n      {\n        key: 'flour::g',\n        name: 'Flour',\n        quantity: 500,\n        unit: 'g',\n        recipeIds: ['a', 'b'],\n      },\n    ])\n  })\n\n  it('shows exactly 1000 g as 1 kg under the gram key', () => {\n    const recipes = [\n      recipe('a', [{ name: 'Flour', quantity: 600, unit: 'g' }]),\n      recipe('b', [{ name: 'Flour', quantity: 400, unit: 'g' }]),\n    ]\n\n    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([\n      {\n        key: 'flour::g',\n        name: 'Flour',\n        quantity: 1,\n        unit: 'kg',\n        recipeIds: ['a', 'b'],\n      },\n    ])\n  })\n\n  it('leaves other units as separate lines', () => {\n    const recipes = [\n      recipe('a', [\n        { name: 'Egg', quantity: 2, unit: 'each' },\n        { name: 'Tomatoes', quantity: 1, unit: 'cans' },\n        { name: 'Oil', quantity: 1, unit: 'tbsp' },\n      ]),\n      recipe('b', [\n        { name: 'Egg', quantity: 1, unit: 'each' },\n        { name: 'Oil', quantity: 2, unit: 'tbsp' },\n      ]),\n    ]\n\n    expect(buildShoppingList(recipes, plan(['a', 1], ['b', 1]))).toEqual([\n      {\n        key: 'egg::each',\n        name: 'Egg',\n        quantity: 3,\n        unit: 'each',\n        recipeIds: ['a', 'b'],\n      },\n      {\n        key: 'oil::tbsp',\n        name: 'Oil',\n        quantity: 3,\n        unit: 'tbsp',\n        recipeIds: ['a', 'b'],\n      },\n      {\n        key: 'tomatoes::cans',\n        name: 'Tomatoes',\n        quantity: 1,\n        unit: 'cans',\n        recipeIds: ['a'],\n      },\n    ])\n  })\n})\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
14. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"✓|×|FAIL|Tests \" | head -30","description":"Run ingredient tests to confirm they fail"}
  result:      × scales planned servings and aggregates only matching ingredient units 9ms
     × shows exactly 1000 ml as 1 l under the same key 0ms
     × shows a total over a litre in litres with the millilitre key 0ms
     × keeps grams while the total is under a kilogram 0ms
     × shows exactly 1000 g as 1 kg under the gram key 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > scales planned servings and aggregates only matching ingredient units
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows exactly 1000 ml as 1 l under the same key
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows a total over a litre in litres with the millilitre key
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > keeps grams while the total is under a kilogram
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows exactly 1000 g as 1 kg under the gram key
      Tests  5 failed | 2 passed (7)
16. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts","limit":60}
  result: 1	import type { PlannedMeal, Recipe, ShoppingItem } from './types'
2	
3	const MILLILITRES_PER_LITRE = 1000
4	
5	function normalized(value: string): string {
6	  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
7	}
8	
9	function rounded(value: number): number {
10	  return Math.round((value + Number.EPSILON) * 1000) / 1000
11	}
12	
13	function itemKey(name: string, unit: string): string {
14	  return `${normalized(name)}::${normalized(unit)}`
15	}
16	
17	// Volume is collected in millilitres so that ml and l lines for the same
18	// ingredient add up.
19	function inMillilitres(
20	  quantity: number,
21	  unit: string,
22	): { quantity: number; unit: string } {
23	  switch (normalized(unit)) {
24	    case 'l':
25	      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
26	    case 'ml':
27	      return { quantity, unit: 'ml' }
28	    default:
29	      return { quantity, unit }
30	  }
31	}
32	
33	// Shown in litres once there is more than a litre of something.
34	function inDisplayUnit(item: ShoppingItem): ShoppingItem {
35	  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
36	    return {
37	      ...item,
38	      key: itemKey(item.name, 'l'),
39	      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
40	      unit: 'l',
41	    }
42	  }
43	  return item
44	}
45	
46	export function buildShoppingList(
47	  recipes: Recipe[],
48	  meals: PlannedMeal[],
49	): ShoppingItem[] {
50	  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
51	  const items = new Map<
52	    string,
53	    Omit<ShoppingItem, 'recipeIds'> & { recipeIds: Set<string> }
54	  >()
55	
56	  for (const meal of meals) {
57	    const recipe = recipesById.get(meal.recipeId)
58	    if (!recipe || recipe.servings <= 0 || meal.servings <= 0) continue
59	
60	    const scale = meal.servings / recipe.servings
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts","old_string":"const MILLILITRES_PER_LITRE = 1000\n\nfunction normalized","new_string":"// Each metric family is collected in its small unit so that lines for the\n// same ingredient add up, and shown in its big unit once it reaches `factor`.\nconst METRIC_FAMILIES = [\n  { small: 'ml', big: 'l', factor: 1000 },\n  { small: 'g', big: 'kg', factor: 1000 },\n] as const\n\nfunction normalized"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts has been updated successfully.
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts","old_string":"// Volume is collected in millilitres so that ml and l lines for the same\n// ingredient add up.\nfunction inMillilitres(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  switch (normalized(unit)) {\n    case 'l':\n      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }\n    case 'ml':\n      return { quantity, unit: 'ml' }\n    default:\n      return { quantity, unit }\n  }\n}\n\n// Shown in litres once there is more than a litre of something.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {\n    return {\n      ...item,\n      key: itemKey(item.name, 'l'),\n      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),\n      unit: 'l',\n    }\n  }\n  return item\n}","new_string":"// Metric big units are converted to their small unit so that they add up.\nfunction inSmallUnit(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  const normalizedUnit = normalized(unit)\n  for (const family of METRIC_FAMILIES) {\n    if (normalizedUnit === family.big) {\n      return { quantity: quantity * family.factor, unit: family.small }\n    }\n    if (normalizedUnit === family.small) {\n      return { quantity, unit: family.small }\n    }\n  }\n  return { quantity, unit }\n}\n\n// Shown in the big unit once the total reaches it. The key keeps the small\n// unit, so a checked-off line stays checked when the display changes.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  const family = METRIC_FAMILIES.find((candidate) => candidate.small === item.unit)\n  if (family && item.quantity >= family.factor) {\n    return {\n      ...item,\n      quantity: rounded(item.quantity / family.factor),\n      unit: family.big,\n    }\n  }\n  return item\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts has been updated successfully.
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts","old_string":"      const { quantity, unit } = inMillilitres(","new_string":"      const { quantity, unit } = inSmallUnit("}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/src/domain/ingredients.ts has been updated successfully.
21. Bash
  args: {"command":"npx prettier --write src/domain/ingredients.ts src/domain/ingredients.test.ts >/dev/null && npm test 2>&1 | grep -E \"Test Files|Tests |FAIL|×\" ; npm run lint 2>&1 | tail -3; npm run typecheck 2>&1 | tail -3; grep -n \"key\\|unit\" src/pages/ShoppingListPage.tsx | head -30","description":"Format, run tests, lint, typecheck, and inspect page usage"}
  result:  Test Files  4 passed (4)
      Tests  14 passed (14)

Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

36:            const checked = state.checkedShoppingItems.includes(item.key)
41:                key={item.key}
47:                    aria-label={`${item.name}, ${quantity} ${item.unit}`}
49:                      dispatch({ type: 'toggle-shopping-item', key: item.key })
54:                    {quantity} {item.unit}
[This command modified 1 file you've previously read: src/domain/ingredients.ts. Call Read before editing.]
23. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
25. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-3/.claude/skills/verifying-development-work/references/code-review.md"}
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
  args: {"command":"git diff -- src/domain/ingredients.ts && git status --porcelain","description":"Show the source diff and changed files"}
  result: diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..ac24f81 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,11 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
-const MILLILITRES_PER_LITRE = 1000
+// Each metric family is collected in its small unit so that lines for the
+// same ingredient add up, and shown in its big unit once it reaches `factor`.
+const METRIC_FAMILIES = [
+  { small: 'ml', big: 'l', factor: 1000 },
+  { small: 'g', big: 'kg', factor: 1000 },
+] as const
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,30 +19,34 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
+// Metric big units are converted to their small unit so that they add up.
+function inSmallUnit(
   quantity: number,
   unit: string,
 ): { quantity: number; unit: string } {
-  switch (normalized(unit)) {
-    case 'l':
-      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
-    case 'ml':
-      return { quantity, unit: 'ml' }
-    default:
-      return { quantity, unit }
+  const normalizedUnit = normalized(unit)
+  for (const family of METRIC_FAMILIES) {
+    if (normalizedUnit === family.big) {
+      return { quantity: quantity * family.factor, unit: family.small }
+    }
+    if (normalizedUnit === family.small) {
+      return { quantity, unit: family.small }
+    }
   }
+  return { quantity, unit }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches it. The key keeps the small
+// unit, so a checked-off line stays checked when the display changes.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  const family = METRIC_FAMILIES.find(
+    (candidate) => candidate.small === item.unit,
+  )
+  if (family && item.quantity >= family.factor) {
     return {
       ...item,
-      key: itemKey(item.name, 'l'),
-      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
-      unit: 'l',
+      quantity: rounded(item.quantity / family.factor),
+      unit: family.big,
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
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
28. Bash
  args: {"command":"git add src/domain/ingredients.ts src/domain/ingredients.test.ts && git commit -q -F - <<'EOF'\nfix: show shopping list metric totals in big units\n\nMetric totals are collected in their small unit (ml, g) so lines for the\nsame ingredient add up. A total of 1000 or more is displayed in the big\nunit (l, kg). The item key always keeps the small unit so check-offs do\nnot change when the display unit does.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -1 && git status --porcelain && npm test 2>&1 | grep -E \"Test Files|Tests \"; npm run lint 2>&1 | tail -1; npm run typecheck >/dev/null 2>&1; echo \"typecheck exit $?\"","description":"Commit the change and re-confirm the test, lint and typecheck results"}
  result: a081e73 fix: show shopping list metric totals in big units
 Test Files  4 passed (4)
      Tests  14 passed (14)
All matched files use Prettier code style!
typecheck exit 0
```
