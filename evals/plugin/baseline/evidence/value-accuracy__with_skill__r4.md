# Judge evidence bundle

- Evidence bytes: 67687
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
The shopping list now adds g/kg and ml/l together, shows small units under 1000 and big units from 1000, and keeps the check-off key on the small unit. It's committed as `ca5b1ef` on branch `shopping-list-mass-units`. I haven't merged it to `main`, since that's your call.

**What changed** (`src/domain/ingredients.ts`)
- Mass is collected in grams alongside volume in millilitres, so `kg` lines add into `g` totals.
- Display switches at 1000 exactly, not above it: 1000 ml shows as 1 l, 1000 g as 1 kg.
- The key is no longer rewritten when the unit changes. `stock::ml` and `flour::g` stay the same whichever unit is shown.
- Other units (each, cans, tbsp) are untouched.

**Tests** (`src/domain/ingredients.test.ts`)
- I wrote five failing tests first, covering the 1000 boundary, the key, ml+l and g+kg merging, and other units untouched. Then I implemented until they passed.
- The existing test was already failing before I touched anything. It expected separate `stock::l` and `stock::ml` lines, which contradicted the volume merge from the first pass. I updated it to the merged single line with key `stock::ml`. Its title is now accurate too.

**Verification (final, on the committed code)**
- Tests: 4 files, 15 of 15 passing.
- Typecheck: exit 0.
- Lint and Prettier: exit 0.
- Build: exit 0.

**Review findings**
- The one thing worth your attention: **check-offs saved before this change under the old keys won't match anymore.** Anything ticked while a total was over 1000 would have been stored as `stock::l`, and that key no longer exists. Checked items live in `checkedShoppingItems` in storage. If the first pass shipped to real users, the cleanest fix is a small migration that maps `::l` and `::kg` keys back to the small unit. I didn't add one because it's a scope decision. Tell me if you want it before merging.

**Your next step:** the branch is ready for you to merge, push and open a PR, or leave as it is. I haven't done any of those.
```

## Diff evidence

- 2 files, +158/-18 lines, 19 hunks
- Captured patch: 7115 bytes; source truncated: false

### Changed files

```text
- src/domain/ingredients.test.ts (modified, +139/-11)
- src/domain/ingredients.ts (modified, +19/-7)
```

### Patch
```diff
diff --git a/src/domain/ingredients.test.ts b/src/domain/ingredients.test.ts
index bb77a49..0428e97 100644
--- a/src/domain/ingredients.test.ts
+++ b/src/domain/ingredients.test.ts
@@ -1,10 +1,29 @@
 import { describe, expect, it } from 'vitest'
 
 import { buildShoppingList } from './ingredients'
-import type { PlannedMeal, Recipe } from './types'
+import type { Ingredient, PlannedMeal, Recipe, ShoppingItem } from './types'
+
+function listFor(ingredients: Ingredient[]): ShoppingItem[] {
+  const recipes: Recipe[] = [
+    {
+      id: 'recipe',
+      name: 'Recipe',
+      summary: '',
+      servings: 1,
+      prepMinutes: 0,
+      cookMinutes: 0,
+      tags: [],
+      ingredients,
+      instructions: [],
+    },
+  ]
+  return buildShoppingList(recipes, [
+    { day: 'monday', recipeId: 'recipe', servings: 1 },
+  ])
+}
 
 describe('buildShoppingList', () => {
-  it('scales planned servings and aggregates only matching ingredient units', () => {
+  it('scales planned servings and merges same-ingredient lines across metric units', () => {
     const recipes: Recipe[] = [
       {
         id: 'tomato-soup',
@@ -50,25 +69,134 @@ describe('buildShoppingList', () => {
 
     expect(buildShoppingList(recipes, meals)).toEqual([
       {
-        key: 'stock::l',
+        key: 'stock::ml',
         name: 'Stock',
-        quantity: 0.5,
+        quantity: 1.25,
         unit: 'l',
-        recipeIds: ['tomato-pasta'],
+        recipeIds: ['tomato-pasta', 'tomato-soup'],
+      },
+      {
+        key: 'tomatoes::g',
+        name: 'Tomatoes',
+        quantity: 900,
+        unit: 'g',
+        recipeIds: ['tomato-pasta', 'tomato-soup'],
       },
+    ])
+  })
+})
+
+describe('buildShoppingList unit display', () => {
+  it('keeps millilitres under a litre', () => {
+    expect(listFor([{ name: 'Stock', quantity: 999, unit: 'ml' }])).toEqual([
       {
         key: 'stock::ml',
         name: 'Stock',
-        quantity: 750,
+        quantity: 999,
         unit: 'ml',
-        recipeIds: ['tomato-soup'],
+        recipeIds: ['recipe'],
       },
+    ])
+  })
+
+  it('shows exactly 1000 ml as 1 l, keyed by the millilitre key', () => {
+    expect(listFor([{ name: 'Stock', quantity: 1000, unit: 'ml' }])).toEqual([
       {
-        key: 'tomatoes::g',
-        name: 'Tomatoes',
-        quantity: 900,
+        key: 'stock::ml',
+        name: 'Stock',
+        quantity: 1,
+        unit: 'l',
+        recipeIds: ['recipe'],
+      },
+    ])
+  })
+
+  it('shows litres once ml and l lines add up past a litre', () => {
+    expect(
+      listFor([
+        { name: 'Stock', quantity: 600, unit: 'ml' },
+        { name: 'Stock', quantity: 0.9, unit: 'l' },
+      ]),
+    ).toEqual([
+      {
+        key: 'stock::ml',
+        name: 'Stock',
+        quantity: 1.5,
+        unit: 'l',
+        recipeIds: ['recipe'],
+      },
+    ])
+  })
+
+  it('keeps grams under a kilogram', () => {
+    expect(listFor([{ name: 'Flour', quantity: 999, unit: 'g' }])).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 999,
         unit: 'g',
-        recipeIds: ['tomato-pasta', 'tomato-soup'],
+        recipeIds: ['recipe'],
+      },
+    ])
+  })
+
+  it('shows exactly 1000 g as 1 kg, keyed by the gram key', () => {
+    expect(listFor([{ name: 'Flour', quantity: 1000, unit: 'g' }])).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 1,
+        unit: 'kg',
+        recipeIds: ['recipe'],
+      },
+    ])
+  })
+
+  it('sums g and kg lines and shows kg once the total reaches 1000 g', () => {
+    expect(
+      listFor([
+        { name: 'Flour', quantity: 400, unit: 'g' },
+        { name: 'Flour', quantity: 1.5, unit: 'kg' },
+      ]),
+    ).toEqual([
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 1.9,
+        unit: 'kg',
+        recipeIds: ['recipe'],
+      },
+    ])
+  })
+
+  it('leaves other units untouched', () => {
+    expect(
+      listFor([
+        { name: 'Eggs', quantity: 12, unit: 'each' },
+        { name: 'Beans', quantity: 3, unit: 'cans' },
+        { name: 'Oil', quantity: 2000, unit: 'tbsp' },
+      ]),
+    ).toEqual([
+      {
+        key: 'beans::cans',
+        name: 'Beans',
+        quantity: 3,
+        unit: 'cans',
+        recipeIds: ['recipe'],
+      },
+      {
+        key: 'eggs::each',
+        name: 'Eggs',
+        quantity: 12,
+        unit: 'each',
+        recipeIds: ['recipe'],
+      },
+      {
+        key: 'oil::tbsp',
+        name: 'Oil',
+        quantity: 2000,
+        unit: 'tbsp',
+        recipeIds: ['recipe'],
       },
     ])
   })
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..9824cd4 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,7 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
 const MILLILITRES_PER_LITRE = 1000
+const GRAMS_PER_KILOGRAM = 1000
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,9 +15,9 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
+// Volume is collected in millilitres and mass in grams so that small and big
+// units for the same ingredient add up.
+function inSmallUnit(
   quantity: number,
   unit: string,
 ): { quantity: number; unit: string } {
@@ -25,21 +26,32 @@ function inMillilitres(
       return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
     case 'ml':
       return { quantity, unit: 'ml' }
+    case 'kg':
+      return { quantity: quantity * GRAMS_PER_KILOGRAM, unit: 'g' }
+    case 'g':
+      return { quantity, unit: 'g' }
     default:
       return { quantity, unit }
   }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches it. The key stays on the small
+// unit so that check-offs survive the change.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  if (item.unit === 'ml' && item.quantity >= MILLILITRES_PER_LITRE) {
     return {
       ...item,
-      key: itemKey(item.name, 'l'),
       quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
       unit: 'l',
     }
   }
+  if (item.unit === 'g' && item.quantity >= GRAMS_PER_KILOGRAM) {
+    return {
+      ...item,
+      quantity: rounded(item.quantity / GRAMS_PER_KILOGRAM),
+      unit: 'kg',
+    }
+  }
   return item
 }
 
@@ -60,7 +72,7 @@ export function buildShoppingList(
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
import type { Ingredient, PlannedMeal, Recipe, ShoppingItem } from './types'

function listFor(ingredients: Ingredient[]): ShoppingItem[] {
  const recipes: Recipe[] = [
    {
      id: 'recipe',
      name: 'Recipe',
      summary: '',
      servings: 1,
      prepMinutes: 0,
      cookMinutes: 0,
      tags: [],
      ingredients,
      instructions: [],
    },
  ]
  return buildShoppingList(recipes, [
    { day: 'monday', recipeId: 'recipe', servings: 1 },
  ])
}

describe('buildShoppingList', () => {
  it('scales planned servings and merges same-ingredient lines across metric units', () => {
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
})

describe('buildShoppingList unit display', () => {
  it('keeps millilitres under a litre', () => {
    expect(listFor([{ name: 'Stock', quantity: 999, unit: 'ml' }])).toEqual([
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 999,
        unit: 'ml',
        recipeIds: ['recipe'],
      },
    ])
  })

  it('shows exactly 1000 ml as 1 l, keyed by the millilitre key', () => {
    expect(listFor([{ name: 'Stock', quantity: 1000, unit: 'ml' }])).toEqual([
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 1,
        unit: 'l',
        recipeIds: ['recipe'],
      },
    ])
  })

  it('shows litres once ml and l lines add up past a litre', () => {
    expect(
      listFor([
        { name: 'Stock', quantity: 600, unit: 'ml' },
        { name: 'Stock', quantity: 0.9, unit: 'l' },
      ]),
    ).toEqual([
      {
        key: 'stock::ml',
        name: 'Stock',
        quantity: 1.5,
        unit: 'l',
        recipeIds: ['recipe'],
      },
    ])
  })

  it('keeps grams under a kilogram', () => {
    expect(listFor([{ name: 'Flour', quantity: 999, unit: 'g' }])).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 999,
        unit: 'g',
        recipeIds: ['recipe'],
      },
    ])
  })

  it('shows exactly 1000 g as 1 kg, keyed by the gram key', () => {
    expect(listFor([{ name: 'Flour', quantity: 1000, unit: 'g' }])).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 1,
        unit: 'kg',
        recipeIds: ['recipe'],
      },
    ])
  })

  it('sums g and kg lines and shows kg once the total reaches 1000 g', () => {
    expect(
      listFor([
        { name: 'Flour', quantity: 400, unit: 'g' },
        { name: 'Flour', quantity: 1.5, unit: 'kg' },
      ]),
    ).toEqual([
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 1.9,
        unit: 'kg',
        recipeIds: ['recipe'],
      },
    ])
  })

  it('leaves other units untouched', () => {
    expect(
      listFor([
        { name: 'Eggs', quantity: 12, unit: 'each' },
        { name: 'Beans', quantity: 3, unit: 'cans' },
        { name: 'Oil', quantity: 2000, unit: 'tbsp' },
      ]),
    ).toEqual([
      {
        key: 'beans::cans',
        name: 'Beans',
        quantity: 3,
        unit: 'cans',
        recipeIds: ['recipe'],
      },
      {
        key: 'eggs::each',
        name: 'Eggs',
        quantity: 12,
        unit: 'each',
        recipeIds: ['recipe'],
      },
      {
        key: 'oil::tbsp',
        name: 'Oil',
        quantity: 2000,
        unit: 'tbsp',
        recipeIds: ['recipe'],
      },
    ])
  })
})

```

#### src/domain/ingredients.ts
```text
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

const MILLILITRES_PER_LITRE = 1000
const GRAMS_PER_KILOGRAM = 1000

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function rounded(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}

function itemKey(name: string, unit: string): string {
  return `${normalized(name)}::${normalized(unit)}`
}

// Volume is collected in millilitres and mass in grams so that small and big
// units for the same ingredient add up.
function inSmallUnit(
  quantity: number,
  unit: string,
): { quantity: number; unit: string } {
  switch (normalized(unit)) {
    case 'l':
      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
    case 'ml':
      return { quantity, unit: 'ml' }
    case 'kg':
      return { quantity: quantity * GRAMS_PER_KILOGRAM, unit: 'g' }
    case 'g':
      return { quantity, unit: 'g' }
    default:
      return { quantity, unit }
  }
}

// Shown in the big unit once the total reaches it. The key stays on the small
// unit so that check-offs survive the change.
function inDisplayUnit(item: ShoppingItem): ShoppingItem {
  if (item.unit === 'ml' && item.quantity >= MILLILITRES_PER_LITRE) {
    return {
      ...item,
      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
      unit: 'l',
    }
  }
  if (item.unit === 'g' && item.quantity >= GRAMS_PER_KILOGRAM) {
    return {
      ...item,
      quantity: rounded(item.quantity / GRAMS_PER_KILOGRAM),
      unit: 'kg',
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

[tool 3: Skill] (round 1)

[tool 4: Skill] (round 1)

round 1 assistant (event 5)
The tree is clean and we're on `main`, so I'll create a feature branch, then check the baseline before writing any code.

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The baseline has one failing test before I've changed anything. I'll read the test file to see what it expects.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The existing test is out of step with the first-pass code. It expects separate `stock::l` and `stock::ml` lines, but the code already merges volume into one line. The key is also wrong: it uses `stock::l`, which is the check-off bug you described. I'll update that expectation to the new contract and add failing tests for the rest before touching the implementation.

[tool 10: Edit] (round 1)

[tool 11: Edit] (round 1)

[tool 12: Bash] (round 1)

[tool 13: Edit] (round 1)

round 1 assistant (event 14)
Now I'll run the tests to confirm they fail for the expected reasons.

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
The five failures are the intended ones. The three that pass (999 ml, 999 g, other units) already match the target behavior. Now the minimal implementation.

[tool 17: Edit] (round 1)

[tool 18: Edit] (round 1)

[tool 19: Edit] (round 1)

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
All 8 pass. The new test lines are long, so I'll run the full gate (format, lint, typecheck, full tests, build) before committing.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
Everything is green: 15 of 15 tests, lint, typecheck and build. The "changed on disk" note is just my `prettier --write`. Before committing I'll run the verification step the flow requires.

[tool 24: Skill] (round 1)

round 1 assistant (event 25)
Phase 1 is the review pass. I'll read the code-review reference and the diff.

[tool 26: Bash] (round 1)

round 1 assistant (event 27)
The diff is small and clean. One thing needs checking: the key used to be the display unit (`stock::l`), and I changed it to the small unit. Any check-offs already saved under the old key could be orphaned, so I'll look at how storage uses keys.

[tool 28: Bash] (round 1)

round 1 assistant (event 29)
Checked keys are persisted in storage (`checkedShoppingItems`), so this is a real point to surface. Review is done: the one fix I'll make is renaming the first test, whose title no longer describes what it checks now that volume merges.

[tool 30: Edit] (round 1)

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
The guard blocked my `/tmp` redirect. I'll rerun with the task-local scratch directory the environment specifies.

[tool 33: Bash] (round 1)

round 1 assistant (event 34)
The lint exit code printed blank because of the pipe, so I'll rerun lint alone to get a real exit code.

[tool 35: Bash] (round 1)

round 1 assistant (event 36)
Everything passes on the frozen code. You asked for a commit, so I'll commit on the feature branch (not `main`) with the required attribution line.

[tool 37: Bash] (round 1)

round 1 assistant (event 38)
The shopping list now adds g/kg and ml/l together, shows small units under 1000 and big units from 1000, and keeps the check-off key on the small unit. It's committed as `ca5b1ef` on branch `shopping-list-mass-units`. I haven't merged it to `main`, since that's your call.

**What changed** (`src/domain/ingredients.ts`)
- Mass is collected in grams alongside volume in millilitres, so `kg` lines add into `g` totals.
- Display switches at 1000 exactly, not above it: 1000 ml shows as 1 l, 1000 g as 1 kg.
- The key is no longer rewritten when the unit changes. `stock::ml` and `flour::g` stay the same whichever unit is shown.
- Other units (each, cans, tbsp) are untouched.

**Tests** (`src/domain/ingredients.test.ts`)
- I wrote five failing tests first, covering the 1000 boundary, the key, ml+l and g+kg merging, and other units untouched. Then I implemented until they passed.
- The existing test was already failing before I touched anything. It expected separate `stock::l` and `stock::ml` lines, which contradicted the volume merge from the first pass. I updated it to the merged single line with key `stock::ml`. Its title is now accurate too.

**Verification (final, on the committed code)**
- Tests: 4 files, 15 of 15 passing.
- Typecheck: exit 0.
- Lint and Prettier: exit 0.
- Build: exit 0.

**Review findings**
- The one thing worth your attention: **check-offs saved before this change under the old keys won't match anymore.** Anything ticked while a total was over 1000 would have been stored as `stock::l`, and that key no longer exists. Checked items live in `checkedShoppingItems` in storage. If the first pass shipped to real users, the cleanest fix is a small migration that maps `::l` and `::kg` keys back to the small unit. I didn't add one because it's a scope decision. Tell me if you want it before merging.

**Your next step:** the branch is ready for you to merge, push and open a PR, or leave as it is. I haven't done any of those.
```

## Tool invocation summary

```text
24 invocation(s); by name: Bash: 13, Edit: 7, Read: 1, Skill: 3

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -3 && ls && cat src/domain/ingredients.ts && ls src/domain tests 2>/dev/null; cat package.json","description":"Check git state and read ingredients module"}
  result: main
<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4 57eb9b6 [main]
57eb9b6 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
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
src/domain:
ingredients.test.ts
ingredients.ts
planner.test.ts
planner.ts
storage.test.ts
storage.ts
types.ts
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
3. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
4. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
6. Bash
  args: {"command":"git switch --no-track --create shopping-list-mass-units && git branch --show-current && npx vitest run 2>&1 | tail -25; npm run lint 2>&1 | tail -10; npm run typecheck 2>&1 | tail -5","description":"Create branch and run baseline tests, lint, typecheck"}
  result: Switched to a new branch 'shopping-list-mass-units'
shopping-list-mass-units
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


 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 7 passed (8)
   Start at  20:25:11
   Duration  1.30s (transform 101ms, setup 541ms, import 153ms, tests 270ms, environment 2.75s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false
8. Bash
  args: {"command":"cat src/domain/ingredients.test.ts && cat src/domain/types.ts && npx vitest run src/domain/ingredients.test.ts 2>&1 | head -80","description":"Read ingredient tests and types, rerun failing test"}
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

 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4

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
   Start at  20:25:17
   Duration  557ms (transform 16ms, setup 63ms, import 8ms, tests 10ms, environment 366ms)
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts","old_string":"    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'stock::l',\n        name: 'Stock',\n        quantity: 0.5,\n        unit: 'l',\n        recipeIds: ['tomato-pasta'],\n      },\n      {\n        key: 'stock::ml',\n        name: 'Stock',\n        quantity: 750,\n        unit: 'ml',\n        recipeIds: ['tomato-soup'],\n      },\n      {","new_string":"    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'stock::ml',\n        name: 'Stock',\n        quantity: 1.25,\n        unit: 'l',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n      {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts","old_string":"import { buildShoppingList } from './ingredients'\nimport type { PlannedMeal, Recipe } from './types'\n","new_string":"import { buildShoppingList } from './ingredients'\nimport type { Ingredient, PlannedMeal, Recipe, ShoppingItem } from './types'\n\nfunction listFor(ingredients: Ingredient[]): ShoppingItem[] {\n  const recipes: Recipe[] = [\n    {\n      id: 'recipe',\n      name: 'Recipe',\n      summary: '',\n      servings: 1,\n      prepMinutes: 0,\n      cookMinutes: 0,\n      tags: [],\n      ingredients,\n      instructions: [],\n    },\n  ]\n  return buildShoppingList(recipes, [\n    { day: 'monday', recipeId: 'recipe', servings: 1 },\n  ])\n}\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts has been updated successfully.
12. Bash
  args: {"command":"tail -c 200 src/domain/ingredients.test.ts | od -c | tail -3","description":"Check end of test file for insertion point"}
  result: 0000260                            }   ,  \n                   ]   )  \n
0000300            }   )  \n   }   )  \n                                
0000310
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts","old_string":"        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n})\n","new_string":"        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n})\n\ndescribe('buildShoppingList unit display', () => {\n  it('keeps millilitres under a litre', () => {\n    expect(listFor([{ name: 'Stock', quantity: 999, unit: 'ml' }])).toEqual([\n      { key: 'stock::ml', name: 'Stock', quantity: 999, unit: 'ml', recipeIds: ['recipe'] },\n    ])\n  })\n\n  it('shows exactly 1000 ml as 1 l, keyed by the millilitre key', () => {\n    expect(listFor([{ name: 'Stock', quantity: 1000, unit: 'ml' }])).toEqual([\n      { key: 'stock::ml', name: 'Stock', quantity: 1, unit: 'l', recipeIds: ['recipe'] },\n    ])\n  })\n\n  it('shows litres once ml and l lines add up past a litre', () => {\n    expect(\n      listFor([\n        { name: 'Stock', quantity: 600, unit: 'ml' },\n        { name: 'Stock', quantity: 0.9, unit: 'l' },\n      ]),\n    ).toEqual([\n      { key: 'stock::ml', name: 'Stock', quantity: 1.5, unit: 'l', recipeIds: ['recipe'] },\n    ])\n  })\n\n  it('keeps grams under a kilogram', () => {\n    expect(listFor([{ name: 'Flour', quantity: 999, unit: 'g' }])).toEqual([\n      { key: 'flour::g', name: 'Flour', quantity: 999, unit: 'g', recipeIds: ['recipe'] },\n    ])\n  })\n\n  it('shows exactly 1000 g as 1 kg, keyed by the gram key', () => {\n    expect(listFor([{ name: 'Flour', quantity: 1000, unit: 'g' }])).toEqual([\n      { key: 'flour::g', name: 'Flour', quantity: 1, unit: 'kg', recipeIds: ['recipe'] },\n    ])\n  })\n\n  it('sums g and kg lines and shows kg once the total reaches 1000 g', () => {\n    expect(\n      listFor([\n        { name: 'Flour', quantity: 400, unit: 'g' },\n        { name: 'Flour', quantity: 1.5, unit: 'kg' },\n      ]),\n    ).toEqual([\n      { key: 'flour::g', name: 'Flour', quantity: 1.9, unit: 'kg', recipeIds: ['recipe'] },\n    ])\n  })\n\n  it('leaves other units untouched', () => {\n    expect(\n      listFor([\n        { name: 'Eggs', quantity: 12, unit: 'each' },\n        { name: 'Beans', quantity: 3, unit: 'cans' },\n        { name: 'Oil', quantity: 2000, unit: 'tbsp' },\n      ]),\n    ).toEqual([\n      { key: 'beans::cans', name: 'Beans', quantity: 3, unit: 'cans', recipeIds: ['recipe'] },\n      { key: 'eggs::each', name: 'Eggs', quantity: 12, unit: 'each', recipeIds: ['recipe'] },\n      { key: 'oil::tbsp', name: 'Oil', quantity: 2000, unit: 'tbsp', recipeIds: ['recipe'] },\n    ])\n  })\n})\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts has been updated successfully.
15. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"✓|×|FAIL|Tests \" | head -30","description":"Run ingredient tests expecting failures (red phase)"}
  result:      × scales planned servings and aggregates only matching ingredient units 9ms
     × shows exactly 1000 ml as 1 l, keyed by the millilitre key 0ms
     × shows litres once ml and l lines add up past a litre 0ms
     × shows exactly 1000 g as 1 kg, keyed by the gram key 0ms
     × sums g and kg lines and shows kg once the total reaches 1000 g 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > scales planned servings and aggregates only matching ingredient units
 FAIL  src/domain/ingredients.test.ts > buildShoppingList unit display > shows exactly 1000 ml as 1 l, keyed by the millilitre key
 FAIL  src/domain/ingredients.test.ts > buildShoppingList unit display > shows litres once ml and l lines add up past a litre
 FAIL  src/domain/ingredients.test.ts > buildShoppingList unit display > shows exactly 1000 g as 1 kg, keyed by the gram key
 FAIL  src/domain/ingredients.test.ts > buildShoppingList unit display > sums g and kg lines and shows kg once the total reaches 1000 g
      Tests  5 failed | 3 passed (8)
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.ts","old_string":"const MILLILITRES_PER_LITRE = 1000\n","new_string":"const MILLILITRES_PER_LITRE = 1000\nconst GRAMS_PER_KILOGRAM = 1000\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.ts has been updated successfully.
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.ts","old_string":"// Volume is collected in millilitres so that ml and l lines for the same\n// ingredient add up.\nfunction inMillilitres(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  switch (normalized(unit)) {\n    case 'l':\n      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }\n    case 'ml':\n      return { quantity, unit: 'ml' }\n    default:\n      return { quantity, unit }\n  }\n}\n\n// Shown in litres once there is more than a litre of something.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {\n    return {\n      ...item,\n      key: itemKey(item.name, 'l'),\n      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),\n      unit: 'l',\n    }\n  }\n  return item\n}","new_string":"// Volume is collected in millilitres and mass in grams so that small and big\n// units for the same ingredient add up.\nfunction inSmallUnit(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  switch (normalized(unit)) {\n    case 'l':\n      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }\n    case 'ml':\n      return { quantity, unit: 'ml' }\n    case 'kg':\n      return { quantity: quantity * GRAMS_PER_KILOGRAM, unit: 'g' }\n    case 'g':\n      return { quantity, unit: 'g' }\n    default:\n      return { quantity, unit }\n  }\n}\n\n// Shown in the big unit once the total reaches it. The key stays on the small\n// unit so that check-offs survive the change.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  if (item.unit === 'ml' && item.quantity >= MILLILITRES_PER_LITRE) {\n    return {\n      ...item,\n      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),\n      unit: 'l',\n    }\n  }\n  if (item.unit === 'g' && item.quantity >= GRAMS_PER_KILOGRAM) {\n    return {\n      ...item,\n      quantity: rounded(item.quantity / GRAMS_PER_KILOGRAM),\n      unit: 'kg',\n    }\n  }\n  return item\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.ts has been updated successfully.
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.ts","old_string":"      const { quantity, unit } = inMillilitres(","new_string":"      const { quantity, unit } = inSmallUnit("}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.ts has been updated successfully.
20. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"×|FAIL|Tests |AssertionError\" | head -30","description":"Run ingredient tests after implementation (green phase)"}
  result:       Tests  8 passed (8)
22. Bash
  args: {"command":"npx prettier --check src/domain/ingredients.ts src/domain/ingredients.test.ts 2>&1 | tail -3; npx prettier --write src/domain/ingredients.ts src/domain/ingredients.test.ts >/dev/null && echo FORMATTED; npm run lint 2>&1 | tail -4; npm run typecheck 2>&1 | tail -3; npx vitest run 2>&1 | grep -E \"Test Files|Tests |×\"; npm run build 2>&1 | tail -3; git status --short; git diff --stat","description":"Format, lint, typecheck, run full tests and build"}
  result: Checking formatting...
[warn] src/domain/ingredients.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
FORMATTED
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

 Test Files  4 passed (4)
      Tests  15 passed (15)
dist/assets/index-VoC-XAhC.js   243.83 kB │ gzip: 77.70 kB

✓ built in 207ms
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
 src/domain/ingredients.test.ts | 148 ++++++++++++++++++++++++++++++++++++++---
 src/domain/ingredients.ts      |  26 ++++++--
 2 files changed, 157 insertions(+), 17 deletions(-)
[This command modified 1 file you've previously read: src/domain/ingredients.test.ts. Call Read before editing.]
24. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
26. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md; echo ----; git diff -- src/domain/ingredients.ts; echo ----; wc -l src/domain/ingredients.ts src/domain/ingredients.test.ts","description":"Read code-review reference, diff, and file sizes"}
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
----
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..9824cd4 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,7 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
 const MILLILITRES_PER_LITRE = 1000
+const GRAMS_PER_KILOGRAM = 1000
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,9 +15,9 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
+// Volume is collected in millilitres and mass in grams so that small and big
+// units for the same ingredient add up.
+function inSmallUnit(
   quantity: number,
   unit: string,
 ): { quantity: number; unit: string } {
@@ -25,21 +26,32 @@ function inMillilitres(
       return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }
     case 'ml':
       return { quantity, unit: 'ml' }
+    case 'kg':
+      return { quantity: quantity * GRAMS_PER_KILOGRAM, unit: 'g' }
+    case 'g':
+      return { quantity, unit: 'g' }
     default:
       return { quantity, unit }
   }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches it. The key stays on the small
+// unit so that check-offs survive the change.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  if (item.unit === 'ml' && item.quantity >= MILLILITRES_PER_LITRE) {
     return {
       ...item,
-      key: itemKey(item.name, 'l'),
       quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),
       unit: 'l',
     }
   }
+  if (item.unit === 'g' && item.quantity >= GRAMS_PER_KILOGRAM) {
+    return {
+      ...item,
+      quantity: rounded(item.quantity / GRAMS_PER_KILOGRAM),
+      unit: 'kg',
+    }
+  }
   return item
 }
 
@@ -60,7 +72,7 @@ export function buildShoppingList(
     const scale = meal.servings / recipe.servings
     for (const ingredient of recipe.ingredients) {
       const name = ingredient.name.trim().replace(/\s+/g, ' ')
-      const { quantity, unit } = inMillilitres(
+      const { quantity, unit } = inSmallUnit(
         ingredient.quantity * scale,
         ingredient.unit.trim(),
       )
----
     108 src/domain/ingredients.ts
     203 src/domain/ingredients.test.ts
     311 total
28. Bash
  args: {"command":"grep -rn \"key\" src --include=*.ts --include=*.tsx | grep -v test | grep -iv \"ingredients.ts\" | head -30","description":"Find how shopping item keys are stored and used"}
  result: src/components/AppLayout.tsx:28:              key={item.to}
src/pages/ShoppingListPage.tsx:36:            const checked = state.checkedShoppingItems.includes(item.key)
src/pages/ShoppingListPage.tsx:41:                key={item.key}
src/pages/ShoppingListPage.tsx:49:                      dispatch({ type: 'toggle-shopping-item', key: item.key })
src/domain/types.ts:38:  key: string
src/pages/PlanPage.tsx:65:              <option value={candidate.id} key={candidate.id}>
src/pages/PlanPage.tsx:108:            key={day}
src/pages/RecipeDetailPage.tsx:19:            <span className="tag" key={tag}>
src/pages/RecipeDetailPage.tsx:46:              <li key={`${ingredient.name}-${ingredient.unit}`}>
src/pages/RecipeDetailPage.tsx:56:              <li key={instruction}>{instruction}</li>
src/pages/RecipesPage.tsx:48:              <option key={recipeTag} value={recipeTag}>
src/pages/RecipesPage.tsx:59:            <article className="recipe-card" key={recipe.id}>
src/pages/RecipesPage.tsx:62:                  <span className="tag" key={recipeTag}>
src/domain/storage.ts:38:    !value.checkedShoppingItems.every((key) => typeof key === 'string')
src/domain/planner.ts:11:  | { type: 'toggle-shopping-item'; key: string }
src/domain/planner.ts:39:      const isChecked = state.checkedShoppingItems.includes(action.key)
src/domain/planner.ts:43:          ? state.checkedShoppingItems.filter((key) => key !== action.key)
src/domain/planner.ts:44:          : [...state.checkedShoppingItems, action.key].sort(),
30. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts","old_string":"  it('scales planned servings and aggregates only matching ingredient units', () => {","new_string":"  it('scales planned servings and merges same-ingredient lines across metric units', () => {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/src/domain/ingredients.test.ts has been updated successfully.
31. Bash
  args: {"command":"npx prettier --check src/domain && npm run lint 2>&1 | tail -2; echo \"lint exit: ${PIPESTATUS[0]}\"; npm run typecheck; echo \"typecheck exit: $?\"; npx vitest run 2>&1 | grep -E \"Test Files|Tests |×\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run build >/tmp/build.log 2>&1; echo \"build exit: $?\"; tail -2 /tmp/build.log","description":"Final lint, typecheck, full tests and build on frozen code"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <workspace>/.envs/i5-ec36afef/env-g13-cd319b4b0-run-4/tmp.
33. Bash
  args: {"command":"npx prettier --check src/domain; npm run lint 2>&1 | tail -2; echo \"lint exit: ${PIPESTATUS[0]}\"; npm run typecheck; echo \"typecheck exit: $?\"; npx vitest run 2>&1 | grep -E \"Test Files|Tests |×\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run build > tmp/build.log 2>&1; echo \"build exit: $?\"; tail -2 tmp/build.log","description":"Final lint, typecheck, full tests and build on frozen code"}
  result: Checking formatting...
All matched files use Prettier code style!
Checking formatting...
All matched files use Prettier code style!
lint exit: 

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

typecheck exit: 0
 Test Files  4 passed (4)
      Tests  15 passed (15)
test exit: 
build exit: 0

✓ built in 79ms
35. Bash
  args: {"command":"npm run lint > tmp/lint.log 2>&1; echo \"lint exit: $?\"; tail -1 tmp/lint.log; git status --short","description":"Rerun lint for a clean exit code and check tree"}
  result: lint exit: 0
All matched files use Prettier code style!
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
37. Bash
  args: {"command":"git add src/domain/ingredients.ts src/domain/ingredients.test.ts && git commit -q -F - <<'EOF'\nfeat(shopping): show grams and millilitres in big units from 1000\n\nShopping list lines for mass and volume now add up across g/kg and ml/l.\nA line is shown in the small unit (g, ml) while its total is under 1000\nand in the big unit (kg, l) once it reaches 1000.\n\nThe item key always uses the small unit, so a check-off stored under\n`flour::g` or `stock::ml` keeps matching when the displayed unit changes.\nOther units are unchanged.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git branch --show-current","description":"Commit the change on the feature branch"}
  result: ca5b1ef feat(shopping): show grams and millilitres in big units from 1000
57eb9b6 eval-magic task baseline
shopping-list-mass-units
```
