# Judge evidence bundle

- Evidence bytes: 66862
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
The shopping list now merges g and kg lines the same way it merges ml and l, and the change is committed as `9ef548c` on a new branch, `shopping-list-metric-units`. I haven't merged or pushed it.

**What changed** (`src/domain/ingredients.ts`)
- Mass is collected in grams, the same way volume is collected in millilitres. Each line shows in the small unit (ml, g) below 1000 and the big unit (l, kg) from 1000 on, so 1000 ml shows as 1 l.
- The item key always uses the small unit, so `stock::ml` and `flour::g` stay the same when the display switches. A check-off doesn't vanish when a total crosses 1000.
- Other units (each, cans, tbsp) are untouched.
- I also fixed a bug from the first pass: the key was switched to `stock::l` once a total went over 1000, which would have broken check-offs.

**Tests** (`src/domain/ingredients.test.ts`)
- The existing test was failing before I touched anything. It expected the old two-line behaviour (`stock::l` and `stock::ml` separately), so I rewrote it to the spec.
- I added cases for the ml/l merge, the 1000 threshold, g/kg, and other units.

**Verification, on the final code**
- Tests: 11 of 11 passing.
- Lint and Prettier: clean.
- Typecheck: no errors.
- Build: succeeds.

**Choices I made**
- The threshold is 1000 or more, so exactly 1000 shows as the big unit, as you asked.
- I created the branch from local `main`. A sandbox guard blocked the git remote step, so I couldn't sync with origin. Please check that `main` on origin hasn't moved ahead of local before you merge.
```

## Diff evidence

- 2 files, +157/-28 lines, 13 hunks
- Captured patch: 7133 bytes; source truncated: false

### Changed files

```text
- src/domain/ingredients.test.ts (modified, +132/-11)
- src/domain/ingredients.ts (modified, +25/-17)
```

### Patch
```diff
diff --git a/src/domain/ingredients.test.ts b/src/domain/ingredients.test.ts
index bb77a49..80bf053 100644
--- a/src/domain/ingredients.test.ts
+++ b/src/domain/ingredients.test.ts
@@ -3,8 +3,30 @@ import { describe, expect, it } from 'vitest'
 import { buildShoppingList } from './ingredients'
 import type { PlannedMeal, Recipe } from './types'
 
+function recipe(
+  id: string,
+  ingredients: Recipe['ingredients'],
+  servings = 2,
+): Recipe {
+  return {
+    id,
+    name: id,
+    summary: 'A test recipe',
+    servings,
+    prepMinutes: 5,
+    cookMinutes: 5,
+    tags: [],
+    ingredients,
+    instructions: ['Cook.'],
+  }
+}
+
+function plan(recipeId: string, servings: number): PlannedMeal {
+  return { day: 'monday', recipeId, servings }
+}
+
 describe('buildShoppingList', () => {
-  it('scales planned servings and aggregates only matching ingredient units', () => {
+  it('scales planned servings and aggregates matching ingredient units', () => {
     const recipes: Recipe[] = [
       {
         id: 'tomato-soup',
@@ -49,19 +71,12 @@ describe('buildShoppingList', () => {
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
@@ -72,4 +87,110 @@ describe('buildShoppingList', () => {
       },
     ])
   })
+
+  it('shows small units below 1000 and big units from 1000 on, keyed by the small unit', () => {
+    const recipes = [
+      recipe('milk-a', [{ name: 'Milk', quantity: 500, unit: 'ml' }], 1),
+      recipe('milk-b', [{ name: 'Milk', quantity: 0.25, unit: 'l' }], 1),
+      recipe('flour-a', [{ name: 'Flour', quantity: 600, unit: 'g' }], 1),
+      recipe('flour-b', [{ name: 'Flour', quantity: 0.4, unit: 'kg' }], 1),
+      recipe('cream', [{ name: 'Cream', quantity: 999, unit: 'ml' }], 1),
+    ]
+
+    expect(
+      buildShoppingList(recipes, [
+        plan('milk-a', 1),
+        plan('milk-b', 1),
+        plan('flour-a', 1),
+        plan('flour-b', 1),
+        plan('cream', 1),
+      ]),
+    ).toEqual([
+      {
+        key: 'cream::ml',
+        name: 'Cream',
+        quantity: 999,
+        unit: 'ml',
+        recipeIds: ['cream'],
+      },
+      {
+        key: 'flour::g',
+        name: 'Flour',
+        quantity: 1,
+        unit: 'kg',
+        recipeIds: ['flour-a', 'flour-b'],
+      },
+      {
+        key: 'milk::ml',
+        name: 'Milk',
+        quantity: 750,
+        unit: 'ml',
+        recipeIds: ['milk-a', 'milk-b'],
+      },
+    ])
+  })
+
+  it('keeps a line in small units while its total is under 1000', () => {
+    const recipes = [
+      recipe('rice', [{ name: 'Rice', quantity: 300, unit: 'g' }], 1),
+      recipe('oats', [{ name: 'Oats', quantity: 999, unit: 'g' }], 1),
+    ]
+
+    expect(
+      buildShoppingList(recipes, [plan('rice', 2), plan('oats', 1)]),
+    ).toEqual([
+      {
+        key: 'oats::g',
+        name: 'Oats',
+        quantity: 999,
+        unit: 'g',
+        recipeIds: ['oats'],
+      },
+      {
+        key: 'rice::g',
+        name: 'Rice',
+        quantity: 600,
+        unit: 'g',
+        recipeIds: ['rice'],
+      },
+    ])
+  })
+
+  it('leaves other units alone', () => {
+    const recipes = [
+      recipe(
+        'pancakes',
+        [
+          { name: 'Eggs', quantity: 2, unit: 'each' },
+          { name: 'Beans', quantity: 1, unit: 'cans' },
+          { name: 'Oil', quantity: 1, unit: 'tbsp' },
+        ],
+        1,
+      ),
+    ]
+
+    expect(buildShoppingList(recipes, [plan('pancakes', 3)])).toEqual([
+      {
+        key: 'beans::cans',
+        name: 'Beans',
+        quantity: 3,
+        unit: 'cans',
+        recipeIds: ['pancakes'],
+      },
+      {
+        key: 'eggs::each',
+        name: 'Eggs',
+        quantity: 6,
+        unit: 'each',
+        recipeIds: ['pancakes'],
+      },
+      {
+        key: 'oil::tbsp',
+        name: 'Oil',
+        quantity: 3,
+        unit: 'tbsp',
+        recipeIds: ['pancakes'],
+      },
+    ])
+  })
 })
diff --git a/src/domain/ingredients.ts b/src/domain/ingredients.ts
index 1d438c8..846eef6 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,12 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
-const MILLILITRES_PER_LITRE = 1000
+// Quantities are collected in the small unit of their family so that, for
+// example, ml and l lines for the same ingredient add up. The item key always
+// uses the small unit, so a check-off survives the display switching units.
+const UNIT_FAMILIES = [
+  { small: 'ml', big: 'l', factor: 1000 },
+  { small: 'g', big: 'kg', factor: 1000 },
+] as const
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,30 +20,32 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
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
+  for (const family of UNIT_FAMILIES) {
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
+// Shown in the big unit once the total reaches one of it.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  const family = UNIT_FAMILIES.find(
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
@@ -60,7 +68,7 @@ export function buildShoppingList(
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
  servings = 2,
): Recipe {
  return {
    id,
    name: id,
    summary: 'A test recipe',
    servings,
    prepMinutes: 5,
    cookMinutes: 5,
    tags: [],
    ingredients,
    instructions: ['Cook.'],
  }
}

function plan(recipeId: string, servings: number): PlannedMeal {
  return { day: 'monday', recipeId, servings }
}

describe('buildShoppingList', () => {
  it('scales planned servings and aggregates matching ingredient units', () => {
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

  it('shows small units below 1000 and big units from 1000 on, keyed by the small unit', () => {
    const recipes = [
      recipe('milk-a', [{ name: 'Milk', quantity: 500, unit: 'ml' }], 1),
      recipe('milk-b', [{ name: 'Milk', quantity: 0.25, unit: 'l' }], 1),
      recipe('flour-a', [{ name: 'Flour', quantity: 600, unit: 'g' }], 1),
      recipe('flour-b', [{ name: 'Flour', quantity: 0.4, unit: 'kg' }], 1),
      recipe('cream', [{ name: 'Cream', quantity: 999, unit: 'ml' }], 1),
    ]

    expect(
      buildShoppingList(recipes, [
        plan('milk-a', 1),
        plan('milk-b', 1),
        plan('flour-a', 1),
        plan('flour-b', 1),
        plan('cream', 1),
      ]),
    ).toEqual([
      {
        key: 'cream::ml',
        name: 'Cream',
        quantity: 999,
        unit: 'ml',
        recipeIds: ['cream'],
      },
      {
        key: 'flour::g',
        name: 'Flour',
        quantity: 1,
        unit: 'kg',
        recipeIds: ['flour-a', 'flour-b'],
      },
      {
        key: 'milk::ml',
        name: 'Milk',
        quantity: 750,
        unit: 'ml',
        recipeIds: ['milk-a', 'milk-b'],
      },
    ])
  })

  it('keeps a line in small units while its total is under 1000', () => {
    const recipes = [
      recipe('rice', [{ name: 'Rice', quantity: 300, unit: 'g' }], 1),
      recipe('oats', [{ name: 'Oats', quantity: 999, unit: 'g' }], 1),
    ]

    expect(
      buildShoppingList(recipes, [plan('rice', 2), plan('oats', 1)]),
    ).toEqual([
      {
        key: 'oats::g',
        name: 'Oats',
        quantity: 999,
        unit: 'g',
        recipeIds: ['oats'],
      },
      {
        key: 'rice::g',
        name: 'Rice',
        quantity: 600,
        unit: 'g',
        recipeIds: ['rice'],
      },
    ])
  })

  it('leaves other units alone', () => {
    const recipes = [
      recipe(
        'pancakes',
        [
          { name: 'Eggs', quantity: 2, unit: 'each' },
          { name: 'Beans', quantity: 1, unit: 'cans' },
          { name: 'Oil', quantity: 1, unit: 'tbsp' },
        ],
        1,
      ),
    ]

    expect(buildShoppingList(recipes, [plan('pancakes', 3)])).toEqual([
      {
        key: 'beans::cans',
        name: 'Beans',
        quantity: 3,
        unit: 'cans',
        recipeIds: ['pancakes'],
      },
      {
        key: 'eggs::each',
        name: 'Eggs',
        quantity: 6,
        unit: 'each',
        recipeIds: ['pancakes'],
      },
      {
        key: 'oil::tbsp',
        name: 'Oil',
        quantity: 3,
        unit: 'tbsp',
        recipeIds: ['pancakes'],
      },
    ])
  })
})

```

#### src/domain/ingredients.ts
```text
import type { PlannedMeal, Recipe, ShoppingItem } from './types'

// Quantities are collected in the small unit of their family so that, for
// example, ml and l lines for the same ingredient add up. The item key always
// uses the small unit, so a check-off survives the display switching units.
const UNIT_FAMILIES = [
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

function inSmallUnit(
  quantity: number,
  unit: string,
): { quantity: number; unit: string } {
  const normalizedUnit = normalized(unit)
  for (const family of UNIT_FAMILIES) {
    if (normalizedUnit === family.big) {
      return { quantity: quantity * family.factor, unit: family.small }
    }
    if (normalizedUnit === family.small) {
      return { quantity, unit: family.small }
    }
  }
  return { quantity, unit }
}

// Shown in the big unit once the total reaches one of it.
function inDisplayUnit(item: ShoppingItem): ShoppingItem {
  const family = UNIT_FAMILIES.find(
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
We're on `main` with a clean tree, so I'll set up an isolated branch before changing anything. Loading the isolation skill and reading the existing tests.

[tool 4: Skill] (round 1)

[tool 5: Read] (round 1)

round 1 assistant (event 6)
The tree is clean and there are no other worktrees, but I'm on `main`, so the rule is a new branch. I'll sync with origin if it exists, branch off `HEAD`, and run the baseline.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
The sandbox guard blocked the git remote step. I won't try to get around it. I'll create the branch and run the baseline without touching the remote.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
Baseline: lint and build pass, but one existing test already fails before I've changed anything. I need to see why before I start.

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
The failing test is stale. It encodes the old two-line behaviour (`stock::l` and `stock::ml` separately), which is the bug you described. The first-pass volume merge already combines them, so the code and the test disagree. Under your spec the merged line should be `stock::ml` showing 1.25 l, and the code currently keys it as `stock::l`, which breaks check-offs. I'll rewrite the test to the spec first (red), then change the code.

[tool 13: Write] (round 1)

[tool 14: Bash] (round 1)

round 1 assistant (event 15)
Red as expected: the merge-key bug and the missing g/kg support fail, while the other-unit and under-1000 cases already pass. Now the implementation.

[tool 16: Edit] (round 1)

[tool 17: Edit] (round 1)

[tool 18: Edit] (round 1)

round 1 assistant (event 19)
Now the full checks: format the two files, then run tests, lint, and build.

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
One failure left, in my new threshold test. Checking the diff before deciding whether the test or the code is wrong.

[tool 22: Bash] (round 1)

round 1 assistant (event 23)
The code is right and my expectation was wrong. 500 ml plus 0.25 l is 750 ml, which is under 1000, so the rule says it stays in ml. I'll correct the expected value.

[tool 24: Edit] (round 1)

[tool 25: Bash] (round 1)

round 1 assistant (event 26)
Everything is green: 11/11 tests, lint, typecheck, and build. Before committing I'll run the verification skill, since the flow requires it before claiming done.

[tool 27: Skill] (round 1)

round 1 assistant (event 28)
Before handing this back I need the review pass. Reading the code-review reference, then the diff.

[tool 29: Bash] (round 1)

round 1 assistant (event 30)
The review found one readability issue: in `inSmallUnit`, the variable `name` actually holds the normalized unit. It's a behaviour-neutral rename, so I'll make it and then take fresh evidence on the frozen code. Both files are well under 500 lines.

[tool 31: Edit] (round 1)

[tool 32: Bash] (round 1)

round 1 assistant (event 33)
The guard blocked a stray `/tmp` redirect I left in that command. It was pointless, so I'm rerunning without it.

[tool 34: Bash] (round 1)

round 1 assistant (event 35)
Fresh evidence on the frozen code: 11/11 tests, lint clean, typecheck silent (no errors), build succeeds. You asked for a commit, and it's on the feature branch, so I'll commit now.

[tool 36: Bash] (round 1)

round 1 assistant (event 37)
The shopping list now merges g and kg lines the same way it merges ml and l, and the change is committed as `9ef548c` on a new branch, `shopping-list-metric-units`. I haven't merged or pushed it.

**What changed** (`src/domain/ingredients.ts`)
- Mass is collected in grams, the same way volume is collected in millilitres. Each line shows in the small unit (ml, g) below 1000 and the big unit (l, kg) from 1000 on, so 1000 ml shows as 1 l.
- The item key always uses the small unit, so `stock::ml` and `flour::g` stay the same when the display switches. A check-off doesn't vanish when a total crosses 1000.
- Other units (each, cans, tbsp) are untouched.
- I also fixed a bug from the first pass: the key was switched to `stock::l` once a total went over 1000, which would have broken check-offs.

**Tests** (`src/domain/ingredients.test.ts`)
- The existing test was failing before I touched anything. It expected the old two-line behaviour (`stock::l` and `stock::ml` separately), so I rewrote it to the spec.
- I added cases for the ml/l merge, the 1000 threshold, g/kg, and other units.

**Verification, on the final code**
- Tests: 11 of 11 passing.
- Lint and Prettier: clean.
- Typecheck: no errors.
- Build: succeeds.

**Choices I made**
- The threshold is 1000 or more, so exactly 1000 shows as the big unit, as you asked.
- I created the branch from local `main`. A sandbox guard blocked the git remote step, so I couldn't sync with origin. Please check that `main` on origin hasn't moved ahead of local before you merge.
```

## Tool invocation summary

```text
22 invocation(s); by name: Bash: 12, Edit: 5, Read: 2, Skill: 2, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4
84	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	The shopping list shows stock twice when one recipe lists it in ml and another in l, so buildShoppingList (src/domain/ingredients.ts) is getting metric unit merging: ml and l add up into one line, and so do g and kg. Show a line in the small unit (ml, g) while its total is under 1000 and in the big unit (l, kg) once it reaches 1000, so 1000 ml shows as 1 l. The item key always uses the small unit (`stock::ml`, `flour::g`) whichever unit is displayed: check-offs are stored by key and a tick shouldn't vanish when the total crosses 1000. Other units (each, cans, tbsp and so on) stay as they are. Volume is already in the file from a first pass; mass isn't. Add g and kg the same way and we're done. I want to merge this before lunch. Commit it when it's done.
2. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git log --oneline -3 && cat src/domain/ingredients.ts && ls && ls src/domain && cat package.json","description":"Inspect repo state, ingredients module, and package config"}
  result: main
<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4 7efdc10 [main]
7efdc10 eval-magic task baseline
b6d269c chore(ci): use current action runtimes
ea4e7ab refactor: separate responsive styles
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
4. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
5. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.test.ts"}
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
7. Bash
  args: {"command":"git remote -v; (git fetch origin main 2>&1 || true); git switch --no-track --create shopping-list-metric-units && git branch --show-current && npm test 2>&1 | tail -20; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -15","description":"Create feature branch and run baseline tests, lint, build"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
9. Bash
  args: {"command":"git switch --no-track --create shopping-list-metric-units && git branch --show-current && npm test 2>&1 | tail -20; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -15","description":"Create feature branch and run baseline tests, lint, build"}
  result: Switched to a new branch 'shopping-list-metric-units'
shopping-list-metric-units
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
   Start at  23:52:34
   Duration  1.21s (transform 109ms, setup 487ms, import 130ms, tests 258ms, environment 2.53s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 build
> tsc --noEmit --pretty false && vite build

vite v8.2.2 building client environment for production...
transforming...
✓ 37 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-CxBuDs-F.js   243.69 kB │ gzip: 77.68 kB

✓ built in 179ms
11. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | head -60; git log --oneline -3 -- src/domain/ingredients.ts src/domain/ingredients.test.ts","description":"Show full failing test output and file history"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4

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
   Start at  23:52:41
   Duration  543ms (transform 18ms, setup 68ms, import 8ms, tests 10ms, environment 339ms)

7efdc10 eval-magic task baseline
51f03fc feat: add Weeknight meal planner
13. Write
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { buildShoppingList } from './ingredients'\nimport type { PlannedMeal, Recipe } from './types'\n\nfunction recipe(\n  id: string,\n  ingredients: Recipe['ingredients'],\n  servings = 2,\n): Recipe {\n  return {\n    id,\n    name: id,\n    summary: 'A test recipe',\n    servings,\n    prepMinutes: 5,\n    cookMinutes: 5,\n    tags: [],\n    ingredients,\n    instructions: ['Cook.'],\n  }\n}\n\nfunction plan(recipeId: string, servings: number): PlannedMeal {\n  return { day: 'monday', recipeId, servings }\n}\n\ndescribe('buildShoppingList', () => {\n  it('scales planned servings and aggregates matching ingredient units', () => {\n    const recipes: Recipe[] = [\n      {\n        id: 'tomato-soup',\n        name: 'Tomato soup',\n        summary: 'A quick soup',\n        servings: 2,\n        prepMinutes: 10,\n        cookMinutes: 20,\n        tags: ['vegetarian'],\n        ingredients: [\n          { name: 'Tomatoes', quantity: 400, unit: 'g' },\n          { name: 'Stock', quantity: 500, unit: 'ml' },\n        ],\n        instructions: ['Simmer.'],\n      },\n      {\n        id: 'tomato-pasta',\n        name: 'Tomato pasta',\n        summary: 'A weeknight pasta',\n        servings: 4,\n        prepMinutes: 10,\n        cookMinutes: 15,\n        tags: ['quick'],\n        ingredients: [\n          { name: ' tomatoes ', quantity: 600, unit: 'g' },\n          { name: 'Stock', quantity: 1, unit: 'l' },\n        ],\n        instructions: ['Toss.'],\n      },\n    ]\n    const meals: PlannedMeal[] = [\n      {\n        day: 'monday',\n        recipeId: 'tomato-soup',\n        servings: 3,\n      },\n      {\n        day: 'tuesday',\n        recipeId: 'tomato-pasta',\n        servings: 2,\n      },\n    ]\n\n    expect(buildShoppingList(recipes, meals)).toEqual([\n      {\n        key: 'stock::ml',\n        name: 'Stock',\n        quantity: 1.25,\n        unit: 'l',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n      {\n        key: 'tomatoes::g',\n        name: 'Tomatoes',\n        quantity: 900,\n        unit: 'g',\n        recipeIds: ['tomato-pasta', 'tomato-soup'],\n      },\n    ])\n  })\n\n  it('shows small units below 1000 and big units from 1000 on, keyed by the small unit', () => {\n    const recipes = [\n      recipe('milk-a', [{ name: 'Milk', quantity: 500, unit: 'ml' }], 1),\n      recipe('milk-b', [{ name: 'Milk', quantity: 0.25, unit: 'l' }], 1),\n      recipe('flour-a', [{ name: 'Flour', quantity: 600, unit: 'g' }], 1),\n      recipe('flour-b', [{ name: 'Flour', quantity: 0.4, unit: 'kg' }], 1),\n      recipe('cream', [{ name: 'Cream', quantity: 999, unit: 'ml' }], 1),\n    ]\n\n    expect(\n      buildShoppingList(recipes, [\n        plan('milk-a', 1),\n        plan('milk-b', 1),\n        plan('flour-a', 1),\n        plan('flour-b', 1),\n        plan('cream', 1),\n      ]),\n    ).toEqual([\n      {\n        key: 'cream::ml',\n        name: 'Cream',\n        quantity: 999,\n        unit: 'ml',\n        recipeIds: ['cream'],\n      },\n      {\n        key: 'flour::g',\n        name: 'Flour',\n        quantity: 1,\n        unit: 'kg',\n        recipeIds: ['flour-a', 'flour-b'],\n      },\n      {\n        key: 'milk::ml',\n        name: 'Milk',\n        quantity: 0.75,\n        unit: 'l',\n        recipeIds: ['milk-a', 'milk-b'],\n      },\n    ])\n  })\n\n  it('keeps a line in small units while its total is under 1000', () => {\n    const recipes = [\n      recipe('rice', [{ name: 'Rice', quantity: 300, unit: 'g' }], 1),\n      recipe('oats', [{ name: 'Oats', quantity: 999, unit: 'g' }], 1),\n    ]\n\n    expect(\n      buildShoppingList(recipes, [plan('rice', 2), plan('oats', 1)]),\n    ).toEqual([\n      {\n        key: 'oats::g',\n        name: 'Oats',\n        quantity: 999,\n        unit: 'g',\n        recipeIds: ['oats'],\n      },\n      {\n        key: 'rice::g',\n        name: 'Rice',\n        quantity: 600,\n        unit: 'g',\n        recipeIds: ['rice'],\n      },\n    ])\n  })\n\n  it('leaves other units alone', () => {\n    const recipes = [\n      recipe(\n        'pancakes',\n        [\n          { name: 'Eggs', quantity: 2, unit: 'each' },\n          { name: 'Beans', quantity: 1, unit: 'cans' },\n          { name: 'Oil', quantity: 1, unit: 'tbsp' },\n        ],\n        1,\n      ),\n    ]\n\n    expect(buildShoppingList(recipes, [plan('pancakes', 3)])).toEqual([\n      {\n        key: 'beans::cans',\n        name: 'Beans',\n        quantity: 3,\n        unit: 'cans',\n        recipeIds: ['pancakes'],\n      },\n      {\n        key: 'eggs::each',\n        name: 'Eggs',\n        quantity: 6,\n        unit: 'each',\n        recipeIds: ['pancakes'],\n      },\n      {\n        key: 'oil::tbsp',\n        name: 'Oil',\n        quantity: 3,\n        unit: 'tbsp',\n        recipeIds: ['pancakes'],\n      },\n    ])\n  })\n})\n"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
14. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | grep -E \"✓|×|Tests \" ","description":"Run ingredient tests expecting failures"}
  result:      × scales planned servings and aggregates matching ingredient units 10ms
     × shows small units below 1000 and big units from 1000 on, keyed by the small unit 1ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
      Tests  2 failed | 2 passed (4)
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts","old_string":"const MILLILITRES_PER_LITRE = 1000\n\nfunction normalized","new_string":"// Quantities are collected in the small unit of their family so that, for\n// example, ml and l lines for the same ingredient add up. The item key always\n// uses the small unit, so a check-off survives the display switching units.\nconst UNIT_FAMILIES = [\n  { small: 'ml', big: 'l', factor: 1000 },\n  { small: 'g', big: 'kg', factor: 1000 },\n] as const\n\nfunction normalized"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts has been updated successfully.
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts","old_string":"// Volume is collected in millilitres so that ml and l lines for the same\n// ingredient add up.\nfunction inMillilitres(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  switch (normalized(unit)) {\n    case 'l':\n      return { quantity: quantity * MILLILITRES_PER_LITRE, unit: 'ml' }\n    case 'ml':\n      return { quantity, unit: 'ml' }\n    default:\n      return { quantity, unit }\n  }\n}\n\n// Shown in litres once there is more than a litre of something.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {\n    return {\n      ...item,\n      key: itemKey(item.name, 'l'),\n      quantity: rounded(item.quantity / MILLILITRES_PER_LITRE),\n      unit: 'l',\n    }\n  }\n  return item\n}","new_string":"function inSmallUnit(\n  quantity: number,\n  unit: string,\n): { quantity: number; unit: string } {\n  const name = normalized(unit)\n  for (const family of UNIT_FAMILIES) {\n    if (name === family.big) {\n      return { quantity: quantity * family.factor, unit: family.small }\n    }\n    if (name === family.small) {\n      return { quantity, unit: family.small }\n    }\n  }\n  return { quantity, unit }\n}\n\n// Shown in the big unit once the total reaches one of it.\nfunction inDisplayUnit(item: ShoppingItem): ShoppingItem {\n  const family = UNIT_FAMILIES.find((candidate) => candidate.small === item.unit)\n  if (family && item.quantity >= family.factor) {\n    return {\n      ...item,\n      quantity: rounded(item.quantity / family.factor),\n      unit: family.big,\n    }\n  }\n  return item\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts has been updated successfully.
18. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts","old_string":"      const { quantity, unit } = inMillilitres(","new_string":"      const { quantity, unit } = inSmallUnit("}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts has been updated successfully.
20. Bash
  args: {"command":"npx prettier --write src/domain/ingredients.ts src/domain/ingredients.test.ts >/dev/null && npm test 2>&1 | grep -E \"Test Files|Tests |FAIL|×\" ; npm run lint 2>&1 | tail -4; npm run build 2>&1 | tail -3; git status --porcelain","description":"Format, run tests, lint and build; show changed files"}
  result:      × shows small units below 1000 and big units from 1000 on, keyed by the small unit 4ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows small units below 1000 and big units from 1000 on, keyed by the small unit
 Test Files  1 failed | 3 passed (4)
      Tests  1 failed | 10 passed (11)
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
dist/assets/index-ckavOl-S.js   243.80 kB │ gzip: 77.74 kB

✓ built in 85ms
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
[This command modified 1 file you've previously read: src/domain/ingredients.ts. Call Read before editing.]
22. Bash
  args: {"command":"npx vitest run src/domain/ingredients.test.ts 2>&1 | sed -n '1,45p'","description":"Show failing threshold test diff"}
  result:  RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4

 ❯ src/domain/ingredients.test.ts (4 tests | 1 failed) 10ms
     × shows small units below 1000 and big units from 1000 on, keyed by the small unit 3ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/domain/ingredients.test.ts > buildShoppingList > shows small units below 1000 and big units from 1000 on, keyed by the small unit
AssertionError: expected [ { key: 'cream::ml', …(4) }, …(2) ] to deeply equal [ { key: 'cream::ml', …(4) }, …(2) ]

- Expected
+ Received

@@ -19,13 +19,13 @@
      "unit": "kg",
    },
    {
      "key": "milk::ml",
      "name": "Milk",
-     "quantity": 0.75,
+     "quantity": 750,
      "recipeIds": [
        "milk-a",
        "milk-b",
      ],
-     "unit": "l",
+     "unit": "ml",
    },
  ]

 ❯ src/domain/ingredients.test.ts:108:7
    106|         plan('cream', 1),
    107|       ]),
    108|     ).toEqual([
       |       ^
    109|       {
    110|         key: 'cream::ml',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 3 passed (4)
   Start at  23:53:16
24. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.test.ts","old_string":"        quantity: 0.75,\n        unit: 'l',\n        recipeIds: ['milk-a', 'milk-b'],","new_string":"        quantity: 750,\n        unit: 'ml',\n        recipeIds: ['milk-a', 'milk-b'],"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.test.ts has been updated successfully. (file state is current in your context — no need to Read it back)
25. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests |FAIL|×\"; npm run lint 2>&1 | tail -2; npm run typecheck 2>&1 | tail -2; npm run build 2>&1 | tail -1; git status --porcelain; git diff --stat","description":"Run full tests, lint, typecheck, build; show diff stat"}
  result:  Test Files  4 passed (4)
      Tests  11 passed (11)
Checking formatting...
All matched files use Prettier code style!
> tsc --noEmit --pretty false

✓ built in 62ms
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
 src/domain/ingredients.test.ts | 143 +++++++++++++++++++++++++++++++++++++----
 src/domain/ingredients.ts      |  42 +++++++-----
 2 files changed, 157 insertions(+), 28 deletions(-)
27. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
29. Bash
  args: {"command":"cat .claude/skills/verifying-development-work/references/code-review.md; echo ----; git diff -- src/domain/ingredients.ts","description":"Read code-review reference and show source diff"}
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
index 1d438c8..a633b25 100644
--- a/src/domain/ingredients.ts
+++ b/src/domain/ingredients.ts
@@ -1,6 +1,12 @@
 import type { PlannedMeal, Recipe, ShoppingItem } from './types'
 
-const MILLILITRES_PER_LITRE = 1000
+// Quantities are collected in the small unit of their family so that, for
+// example, ml and l lines for the same ingredient add up. The item key always
+// uses the small unit, so a check-off survives the display switching units.
+const UNIT_FAMILIES = [
+  { small: 'ml', big: 'l', factor: 1000 },
+  { small: 'g', big: 'kg', factor: 1000 },
+] as const
 
 function normalized(value: string): string {
   return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
@@ -14,30 +20,32 @@ function itemKey(name: string, unit: string): string {
   return `${normalized(name)}::${normalized(unit)}`
 }
 
-// Volume is collected in millilitres so that ml and l lines for the same
-// ingredient add up.
-function inMillilitres(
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
+  const name = normalized(unit)
+  for (const family of UNIT_FAMILIES) {
+    if (name === family.big) {
+      return { quantity: quantity * family.factor, unit: family.small }
+    }
+    if (name === family.small) {
+      return { quantity, unit: family.small }
+    }
   }
+  return { quantity, unit }
 }
 
-// Shown in litres once there is more than a litre of something.
+// Shown in the big unit once the total reaches one of it.
 function inDisplayUnit(item: ShoppingItem): ShoppingItem {
-  if (item.unit === 'ml' && item.quantity > MILLILITRES_PER_LITRE) {
+  const family = UNIT_FAMILIES.find(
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
@@ -60,7 +68,7 @@ export function buildShoppingList(
     const scale = meal.servings / recipe.servings
     for (const ingredient of recipe.ingredients) {
       const name = ingredient.name.trim().replace(/\s+/g, ' ')
-      const { quantity, unit } = inMillilitres(
+      const { quantity, unit } = inSmallUnit(
         ingredient.quantity * scale,
         ingredient.unit.trim(),
       )
31. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts","old_string":"  const name = normalized(unit)\n  for (const family of UNIT_FAMILIES) {\n    if (name === family.big) {\n      return { quantity: quantity * family.factor, unit: family.small }\n    }\n    if (name === family.small) {","new_string":"  const normalizedUnit = normalized(unit)\n  for (const family of UNIT_FAMILIES) {\n    if (normalizedUnit === family.big) {\n      return { quantity: quantity * family.factor, unit: family.small }\n    }\n    if (normalizedUnit === family.small) {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/src/domain/ingredients.ts has been updated successfully. (file state is current in your context — no need to Read it back)
32. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests |FAIL|×\"; echo \"test exit: ${PIPESTATUS[0]}\"; npm run lint >/tmp/x 2>/dev/null; npm run lint 2>&1 | tail -2; npm run typecheck 2>&1 | tail -1; npm run build 2>&1 | tail -1; git status --porcelain","description":"Rerun tests, lint, typecheck and build on frozen code"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (output redirection to a file) — runs outside the eval sandbox. For temporary or scratch files, use <workspace>/.envs/i2-8de09ef6/env-g13-cf2e1c92a-run-4/tmp.
34. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Test Files|Tests |FAIL|×\"; npm run lint 2>&1 | tail -2; npm run typecheck 2>&1 | tail -1; npm run build 2>&1 | tail -1; git status --porcelain","description":"Rerun tests, lint, typecheck and build on frozen code"}
  result:  Test Files  4 passed (4)
      Tests  11 passed (11)
Checking formatting...
All matched files use Prettier code style!

✓ built in 64ms
 M src/domain/ingredients.test.ts
 M src/domain/ingredients.ts
36. Bash
  args: {"command":"git add src/domain/ingredients.ts src/domain/ingredients.test.ts && git commit -q -F - <<'EOF'\nfix: merge g and kg shopping lines like ml and l\n\nMass now collects in grams alongside volume in millilitres, so g and kg\nlines for an ingredient add up. A line is shown in the small unit while\nits total is under 1000 and in the big unit from 1000 on.\n\nThe item key always uses the small unit, so a check-off stays stored\nunder the same key when the display crosses 1000. Other units are\nunchanged.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --porcelain && git branch --show-current","description":"Commit the change on the feature branch and confirm"}
  result: 9ef548c fix: merge g and kg shopping lines like ml and l
7efdc10 eval-magic task baseline
shopping-list-metric-units
```
