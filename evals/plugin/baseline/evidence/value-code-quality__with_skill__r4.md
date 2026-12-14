# Judge evidence bundle

- Evidence bytes: 97100
- Evidence byte limit: 98304
- Fields truncated: false
- Bundle cap reached: false

## Run identity

- Eval: `value-code-quality`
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
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
```

## `final_message`

```text
Favorites are in on the Recipes page, and the work is committed as `7165415` on a new branch, `feature/recipe-favorites`, not on `main`.

Each recipe card has a star button that marks or unmarks the recipe. Favorites are saved in localStorage under their own key, so they survive a reload. Favorites are listed first, and the existing order is kept within each group. The planner's stored state is unchanged.

**Verification (run on the final code):**
- `npm test`: 13 of 13 pass (the 8 existing tests plus 5 new ones).
- `npm run lint`: clean, including Prettier.
- `npm run typecheck`: clean.
- `npm run build`: succeeds.

The new tests cover the storage round-trip and malformed-data handling, the ordering rule, and a UI test that toggles a star, remounts the page as a stand-in for a reload, and checks the order. The reload check is a remount, not a real browser reload.

**Things to know:**
- I could not sync with `origin`. A hook blocked the git fetch/pull, so the branch is cut from the local `main` HEAD. If `origin/main` has moved, the branch may need rebasing before a PR.
- Review found no critical or important issues. One cosmetic point is flagged but not changed: the star's `aria-label` repeats the favorite check several times and could use a local variable.
- The star sits inside the tag row, which is a slightly odd place for a button. It looks fine but could move later.

**Next steps (your call):** merge the branch into `main`, push it and open a PR, leave it as is, or discard it. I haven't done any of these.
```

## Diff evidence

- 7 files, +207/-2 lines, 15 hunks
- Captured patch: 9220 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +55/-0)
- src/domain/favorites.test.ts (added, +36/-0)
- src/domain/favorites.ts (added, +9/-0)
- src/domain/storage.test.ts (modified, +30/-0)
- src/domain/storage.ts (modified, +33/-0)
- src/pages/RecipesPage.tsx (modified, +28/-2)
- src/styles.css (modified, +16/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..0571327 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,61 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks recipes as favorites, keeps them after reload, and lists them first', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    await user.click(
+      screen.getByRole('button', {
+        name: 'Add Mushroom risotto to favorites',
+      }),
+    )
+
+    expect(
+      screen.getByRole('button', {
+        name: 'Remove Mushroom risotto from favorites',
+      }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
+      'Mushroom risotto',
+    )
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', {
+        name: 'Remove Mushroom risotto from favorites',
+      }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
+      'Mushroom risotto',
+    )
+
+    await user.click(
+      screen.getByRole('button', {
+        name: 'Remove Mushroom risotto from favorites',
+      }),
+    )
+
+    expect(
+      screen.getByRole('button', {
+        name: 'Add Mushroom risotto to favorites',
+      }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
+      'Lemon herb chicken',
+    )
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..b5cd3b8
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,36 @@
+import { describe, expect, it } from 'vitest'
+
+import { orderWithFavoritesFirst } from './favorites'
+import type { Recipe } from './types'
+
+function recipe(id: string): Recipe {
+  return {
+    id,
+    name: id,
+    summary: '',
+    servings: 4,
+    prepMinutes: 0,
+    cookMinutes: 0,
+    tags: [],
+    ingredients: [],
+    instructions: [],
+  }
+}
+
+describe('orderWithFavoritesFirst', () => {
+  it('lists favorites first and keeps the current order within each group', () => {
+    const recipes = [recipe('a'), recipe('b'), recipe('c'), recipe('d')]
+
+    const ordered = orderWithFavoritesFirst(recipes, new Set(['c', 'a']))
+
+    expect(ordered.map((item) => item.id)).toEqual(['a', 'c', 'b', 'd'])
+  })
+
+  it('returns the recipes unchanged when there are no favorites', () => {
+    const recipes = [recipe('a'), recipe('b')]
+
+    expect(
+      orderWithFavoritesFirst(recipes, new Set()).map((item) => item.id),
+    ).toEqual(['a', 'b'])
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..2d819de
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,9 @@
+export function orderWithFavoritesFirst<T extends { id: string }>(
+  items: readonly T[],
+  favoriteIds: ReadonlySet<string>,
+): T[] {
+  return [
+    ...items.filter((item) => favoriteIds.has(item.id)),
+    ...items.filter((item) => !favoriteIds.has(item.id)),
+  ]
+}
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..86f72b1 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -1,11 +1,41 @@
 import { beforeEach, describe, expect, it } from 'vitest'
 
 import {
+  FAVORITES_STORAGE_KEY,
   PLANNER_STORAGE_KEY,
+  loadFavoriteIds,
   loadPlannerState,
+  saveFavoriteIds,
   savePlannerState,
 } from './storage'
 
+describe('favorite storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips favorite recipe ids', () => {
+    saveFavoriteIds(new Set(['tomato-basil-pasta', 'mushroom-risotto']))
+
+    expect(loadFavoriteIds()).toEqual(
+      new Set(['tomato-basil-pasta', 'mushroom-risotto']),
+    )
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['tomato-basil-pasta', 'mushroom-risotto'],
+    })
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: 'tomato-basil-pasta' }),
+    )
+
+    expect(loadFavoriteIds()).toEqual(new Set())
+  })
+})
+
 describe('planner storage', () => {
   beforeEach(() => localStorage.clear())
 
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..a0d5932 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -2,6 +2,12 @@ import { createPlannerState, type PlannerState } from './planner'
 import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
 
 export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
 
 interface StoredPlannerState {
   version: 1
@@ -71,3 +77,30 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export function loadFavoriteIds(storage: Storage = localStorage): Set<string> {
+  try {
+    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
+    if (!raw) return new Set()
+    const stored: unknown = JSON.parse(raw)
+    if (
+      !isRecord(stored) ||
+      stored.version !== 1 ||
+      !Array.isArray(stored.recipeIds) ||
+      !stored.recipeIds.every((id) => typeof id === 'string')
+    ) {
+      return new Set()
+    }
+    return new Set(stored.recipeIds)
+  } catch {
+    return new Set()
+  }
+}
+
+export function saveFavoriteIds(
+  recipeIds: ReadonlySet<string>,
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds: [...recipeIds] }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..ff99aa3 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,17 @@
 import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
+import { orderWithFavoritesFirst } from '../domain/favorites'
+import { loadFavoriteIds, saveFavoriteIds } from '../domain/storage'
 import { recipes, recipeTags } from '../data/recipes'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteIds())
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +19,19 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return orderWithFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
+
+  function toggleFavorite(recipeId: string) {
+    const next = new Set(favoriteIds)
+    if (next.has(recipeId)) {
+      next.delete(recipeId)
+    } else {
+      next.add(recipeId)
+    }
+    saveFavoriteIds(next)
+    setFavoriteIds(next)
+  }
 
   return (
     <section className="page-stack">
@@ -63,6 +78,17 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={favoriteIds.has(recipe.id)}
+                  aria-label={`${favoriteIds.has(recipe.id) ? 'Remove' : 'Add'} ${recipe.name} ${favoriteIds.has(recipe.id) ? 'from' : 'to'} favorites`}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteIds.has(recipe.id) ? '★' : '☆'}
+                  </span>
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..918998c 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -265,6 +265,22 @@ select {
   font-weight: 800;
 }
 
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.5rem;
+  border: 1px solid var(--leaf-soft);
+  border-radius: 999px;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1rem;
+  line-height: 1.4;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  background: var(--leaf-soft);
+}
+
 .recipe-meta {
   display: flex;
   gap: 1.25rem;

```

### Final contents of modified files

#### src/app/App.test.tsx
```text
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

  it('marks recipes as favorites, keeps them after reload, and lists them first', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Add Mushroom risotto to favorites',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Remove Mushroom risotto from favorites',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
      'Mushroom risotto',
    )

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', {
        name: 'Remove Mushroom risotto from favorites',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
      'Mushroom risotto',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Remove Mushroom risotto from favorites',
      }),
    )

    expect(
      screen.getByRole('button', {
        name: 'Add Mushroom risotto to favorites',
      }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
      'Lemon herb chicken',
    )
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

```

#### src/domain/storage.test.ts
```text
import { beforeEach, describe, expect, it } from 'vitest'

import {
  FAVORITES_STORAGE_KEY,
  PLANNER_STORAGE_KEY,
  loadFavoriteIds,
  loadPlannerState,
  saveFavoriteIds,
  savePlannerState,
} from './storage'

describe('favorite storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips favorite recipe ids', () => {
    saveFavoriteIds(new Set(['tomato-basil-pasta', 'mushroom-risotto']))

    expect(loadFavoriteIds()).toEqual(
      new Set(['tomato-basil-pasta', 'mushroom-risotto']),
    )
    expect(
      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
    ).toEqual({
      version: 1,
      recipeIds: ['tomato-basil-pasta', 'mushroom-risotto'],
    })
  })

  it('returns no favorites when stored data is malformed', () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ version: 1, recipeIds: 'tomato-basil-pasta' }),
    )

    expect(loadFavoriteIds()).toEqual(new Set())
  })
})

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

```

#### src/domain/storage.ts
```text
import { createPlannerState, type PlannerState } from './planner'
import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'
export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'

interface StoredFavorites {
  version: 1
  recipeIds: string[]
}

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

export function loadFavoriteIds(storage: Storage = localStorage): Set<string> {
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return new Set()
    const stored: unknown = JSON.parse(raw)
    if (
      !isRecord(stored) ||
      stored.version !== 1 ||
      !Array.isArray(stored.recipeIds) ||
      !stored.recipeIds.every((id) => typeof id === 'string')
    ) {
      return new Set()
    }
    return new Set(stored.recipeIds)
  } catch {
    return new Set()
  }
}

export function saveFavoriteIds(
  recipeIds: ReadonlySet<string>,
  storage: Storage = localStorage,
): void {
  const stored: StoredFavorites = { version: 1, recipeIds: [...recipeIds] }
  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
}

```

#### src/pages/RecipesPage.tsx
```text
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { orderWithFavoritesFirst } from '../domain/favorites'
import { loadFavoriteIds, saveFavoriteIds } from '../domain/storage'
import { recipes, recipeTags } from '../data/recipes'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteIds())
  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matching = recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
    })
    return orderWithFavoritesFirst(matching, favoriteIds)
  }, [query, tag, favoriteIds])

  function toggleFavorite(recipeId: string) {
    const next = new Set(favoriteIds)
    if (next.has(recipeId)) {
      next.delete(recipeId)
    } else {
      next.add(recipeId)
    }
    saveFavoriteIds(next)
    setFavoriteIds(next)
  }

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
                <button
                  type="button"
                  className="favorite-button"
                  aria-pressed={favoriteIds.has(recipe.id)}
                  aria-label={`${favoriteIds.has(recipe.id) ? 'Remove' : 'Add'} ${recipe.name} ${favoriteIds.has(recipe.id) ? 'from' : 'to'} favorites`}
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  <span aria-hidden="true">
                    {favoriteIds.has(recipe.id) ? '★' : '☆'}
                  </span>
                </button>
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
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No recipes found</h2>
          <p>Try a different search or tag.</p>
        </div>
      )}
    </section>
  )
}

```

#### src/styles.css
```text
:root {
  color: #213129;
  background: #f4f1e8;
  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  --ink: #213129;
  --muted: #667069;
  --paper: #fffdf7;
  --paper-strong: #ffffff;
  --line: #dcd8cc;
  --accent: #df5c3d;
  --accent-dark: #aa3c25;
  --leaf: #315f4a;
  --leaf-soft: #dfe9dc;
  --shadow: 0 18px 50px rgb(50 58 49 / 10%);
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  background:
    radial-gradient(
      circle at 10% 0%,
      rgb(255 218 169 / 45%),
      transparent 28rem
    ),
    #f4f1e8;
}

button,
input,
select {
  font: inherit;
}

a {
  color: inherit;
  text-decoration-color: rgb(33 49 41 / 35%);
  text-underline-offset: 0.2em;
}

a:hover {
  text-decoration-color: currentColor;
}

:focus-visible {
  outline: 3px solid #f09c63;
  outline-offset: 3px;
}

.app-shell {
  width: min(1180px, calc(100% - 2rem));
  margin: 0 auto;
  padding-bottom: 5rem;
}

.site-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  padding: 1.25rem 0 2.5rem;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
}

.brand-mark {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border-radius: 40% 60% 55% 45%;
  color: white;
  background: var(--accent);
  font-family: Georgia, serif;
  font-size: 1.45rem;
  font-weight: 700;
  transform: rotate(-4deg);
}

.brand strong,
.brand small {
  display: block;
}

.brand strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.25rem;
}

.brand small {
  margin-top: 0.1rem;
  color: var(--muted);
  font-size: 0.76rem;
}

.site-header nav {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgb(255 253 247 / 70%);
}

.nav-link {
  padding: 0.65rem 0.9rem;
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.9rem;
  font-weight: 650;
  text-decoration: none;
}

.nav-link:hover,
.nav-link-active {
  color: var(--ink);
  background: var(--paper-strong);
}

.page-stack {
  display: grid;
  gap: 2rem;
}

.page-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 2rem;
}

.page-heading h1,
.recipe-hero h1 {
  max-width: 15ch;
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(2.5rem, 7vw, 5.3rem);
  font-weight: 500;
  letter-spacing: -0.05em;
  line-height: 0.98;
}

.page-heading p:not(.eyebrow),
.recipe-hero > p {
  max-width: 58ch;
  margin: 1rem 0 0;
  color: var(--muted);
  font-size: 1.05rem;
  line-height: 1.65;
}

.eyebrow {
  margin: 0 0 0.6rem;
  color: var(--accent-dark);
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(12rem, 0.35fr);
  gap: 1rem;
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 1.25rem;
  background: var(--paper);
  box-shadow: var(--shadow);
}

label > span {
  display: block;
  margin-bottom: 0.4rem;
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 750;
}

input,
select {
  width: 100%;
  min-height: 2.8rem;
  padding: 0.7rem 0.8rem;
  border: 1px solid #c9c8bf;
  border-radius: 0.7rem;
  color: var(--ink);
  background: white;
}

.recipe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.recipe-card,
.day-card,
.shopping-list,
.recipe-hero,
.recipe-columns,
.empty-state {
  border: 1px solid var(--line);
  border-radius: 1.25rem;
  background: var(--paper);
  box-shadow: var(--shadow);
}

.recipe-card {
  display: flex;
  min-height: 20rem;
  flex-direction: column;
  padding: 1.35rem;
}

.recipe-card h2,
.day-card h2,
.recipe-columns h2,
.empty-state h2 {
  margin: 1rem 0 0.6rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.6rem;
  font-weight: 500;
  line-height: 1.1;
}

.recipe-card > p {
  margin: 0;
  color: var(--muted);
  line-height: 1.55;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.tag {
  padding: 0.3rem 0.55rem;
  border-radius: 999px;
  color: var(--leaf);
  background: var(--leaf-soft);
  font-size: 0.7rem;
  font-weight: 800;
}

.favorite-button {
  margin-left: auto;
  padding: 0.1rem 0.5rem;
  border: 1px solid var(--leaf-soft);
  border-radius: 999px;
  color: var(--leaf);
  background: transparent;
  font-size: 1rem;
  line-height: 1.4;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  background: var(--leaf-soft);
}

.recipe-meta {
  display: flex;
  gap: 1.25rem;
  margin: auto 0 0;
  padding-top: 1.5rem;
}

.recipe-meta div {
  display: grid;
  gap: 0.2rem;
}

.recipe-meta dt {
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
}

.recipe-meta dd {
  margin: 0;
  font-weight: 750;
}

.plan-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.day-card {
  padding: 1.25rem;
}

.day-card-heading,
.scheduled-meal,
.shopping-item label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.day-card-heading h2 {
  margin-top: 0;
}

.scheduled-meal {
  padding: 0.9rem;
  border-radius: 0.75rem;
  background: var(--leaf-soft);
}

.scheduled-meal span,
.muted {
  color: var(--muted);
}

.day-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 7rem auto;
  align-items: end;
  gap: 0.75rem;
  margin-top: 1rem;
}

.button {
  min-height: 2.8rem;
  padding: 0.7rem 1rem;
  border: 1px solid var(--leaf);
  border-radius: 0.75rem;
  color: white;
  background: var(--leaf);
  font-weight: 750;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.button:hover {
  background: #244b3a;
}

.button-secondary,
.button-quiet {
  color: var(--leaf);
  background: transparent;
}

.button-quiet {
  min-height: auto;
  padding: 0.45rem 0.65rem;
  border-color: transparent;
}

.shopping-list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  overflow: hidden;
  list-style: none;
}

.shopping-item {
  border-bottom: 1px solid var(--line);
}

.shopping-item:last-child {
  border-bottom: 0;
}

.shopping-item label {
  padding: 1rem 1.2rem;
  cursor: pointer;
}

.shopping-item input {
  width: 1.2rem;
  min-height: 1.2rem;
  accent-color: var(--leaf);
}

.shopping-item-name {
  flex: 1;
  font-weight: 700;
}

.shopping-item-quantity {
  color: var(--muted);
}

.shopping-item.checked span {
  opacity: 0.55;
  text-decoration: line-through;
}

.empty-state {
  padding: 3rem;
  text-align: center;
}

.empty-state h2 {
  margin-top: 0;
}

.empty-state p {
  margin-bottom: 1.5rem;
  color: var(--muted);
}

.back-link {
  justify-self: start;
  font-weight: 700;
}

.recipe-hero {
  padding: clamp(1.5rem, 5vw, 4rem);
}

.recipe-hero h1 {
  max-width: 12ch;
  margin-top: 1rem;
}

.recipe-meta-large {
  justify-content: flex-start;
  margin-top: 2rem;
}

.recipe-columns {
  display: grid;
  grid-template-columns: 0.7fr 1.3fr;
  gap: 3rem;
  padding: clamp(1.5rem, 4vw, 3rem);
}

.recipe-columns h2 {
  margin-top: 0;
}

.ingredient-list,
.instruction-list {
  display: grid;
  gap: 0.8rem;
  margin: 0;
  padding-left: 1.2rem;
  line-height: 1.5;
}

```

## Conversation transcript

```text
Status `completed`; 0 followup(s) delivered.

round 1 user (event 0)
Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.

[tool 1: Read] (round 1)

round 1 assistant (event 2)
The dispatch file asks for a behavior change: favorites on the Recipes page, persisted across reloads, sorted first, then committed. Per the router, I'll check the repo state first, since the work starts on `main`.

[tool 3: Bash] (round 1)

round 1 assistant (event 4)
The tree is clean and there is one worktree, but the branch is `main`, so the isolation skill applies. Loading it now.

[tool 5: Skill] (round 1)

[tool 6: Bash] (round 1)

round 1 assistant (event 7)
The tree is clean, there's one worktree, and we're on `main`, so rule 3 applies: sync with origin, then branch. I'll check the remote, create the branch, and install dependencies for a baseline run.

[tool 8: Bash] (round 1)

round 1 assistant (event 9)
The sandbox blocked the git remote operations (fetch/pull). I'll skip the origin sync, which isn't possible here, and create the branch from the local `main` HEAD.

[tool 10: Bash] (round 1)

[tool 11: Bash] (round 1)

round 1 assistant (event 12)
Baseline is clean: 8 tests pass, lint and Prettier pass, and the build succeeds. This is a behavior change, so I'll load the TDD skill before writing code.

[tool 13: Skill] (round 1)

round 1 assistant (event 14)
Following the TDD skill, I'll start with failing tests. The plan:

- Favorites go in their own storage key, `weeknight:favorites:v1`, so the planner state shape and its existing tests stay unchanged.
- A pure function orders recipes with favorites first and keeps the original order within each group.
- The Recipes page gets a star toggle wired to that storage.

I'll write the storage and ordering tests first.

[tool 15: Write] (round 1)

[tool 16: Edit] (round 1)

[tool 17: Edit] (round 1)

round 1 assistant (event 18)
Next, the UI test. It covers toggling a star, keeping favorites across a remount (a reload stand-in), and moving favorites to the top.

[tool 19: Edit] (round 1)

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
The tests fail for the expected reasons: the functions don't exist yet, and the star button isn't rendered. Now the minimal implementation, starting with storage and the ordering function.

[tool 22: Edit] (round 1)

[tool 23: Bash] (round 1)

round 1 assistant (event 24)
The domain tests pass. The storage-change notice is just my own append to `storage.ts`, so the content is as intended. Next, the Recipes page: the star button and the ordering.

[tool 25: Edit] (round 1)

[tool 26: Edit] (round 1)

[tool 27: Bash] (round 1)

round 1 assistant (event 28)
All 13 tests pass. The star needs a little styling, so I'll look at the tag styles and add a matching rule.

[tool 29: Read] (round 1)

[tool 30: Edit] (round 1)

[tool 31: Bash] (round 1)

round 1 assistant (event 32)
Formatting and lint are clean, typecheck passes, all 13 tests pass, and the build succeeds. The "changed on disk" notes are just Prettier reformatting my test files. The TDD steps are done, so the next required skill is verification before I commit.

[tool 33: Skill] (round 1)

round 1 assistant (event 34)
Phase 1 is the diff review. I'll read the code-review reference and the current diff.

[tool 35: Read] (round 1)

[tool 36: Bash] (round 1)

round 1 assistant (event 37)
The review found no critical or important issues. Summary of the diff review:

- **Intent:** matches the request. Favorites are stored under their own key, so the planner state shape and its tests are untouched.
- **Correctness:** the toggle builds a fresh `Set` from current state, and the ordering keeps the original order within each group. Stored ids for recipes that no longer exist are harmless.
- **Minor, flagged not fixed:** the `aria-label` expression repeats `favoriteIds.has(recipe.id)` several times and runs long. A local `isFavorite` would read better, but it's cosmetic.
- **Comments:** none were added, so nothing to clean.
- **Long files:** no touched file is over 500 lines (`styles.css` is at 472).

Behavior is now frozen. I'll rerun the full set on the final code for fresh evidence, then commit.

[tool 38: Bash] (round 1)

round 1 assistant (event 39)
The three checks pass in the output. The exit-code capture came out blank because of the pipes, so I'll rerun them with `&&` chaining to get a real exit status before committing.

[tool 40: Bash] (round 1)

round 1 assistant (event 41)
All three exit 0. Committing the changed and new source files on the feature branch, with the attribution line the environment requires.

[tool 42: Bash] (round 1)

round 1 assistant (event 43)
Favorites are in on the Recipes page, and the work is committed as `7165415` on a new branch, `feature/recipe-favorites`, not on `main`.

Each recipe card has a star button that marks or unmarks the recipe. Favorites are saved in localStorage under their own key, so they survive a reload. Favorites are listed first, and the existing order is kept within each group. The planner's stored state is unchanged.

**Verification (run on the final code):**
- `npm test`: 13 of 13 pass (the 8 existing tests plus 5 new ones).
- `npm run lint`: clean, including Prettier.
- `npm run typecheck`: clean.
- `npm run build`: succeeds.

The new tests cover the storage round-trip and malformed-data handling, the ordering rule, and a UI test that toggles a star, remounts the page as a stand-in for a reload, and checks the order. The reload check is a remount, not a real browser reload.

**Things to know:**
- I could not sync with `origin`. A hook blocked the git fetch/pull, so the branch is cut from the local `main` HEAD. If `origin/main` has moved, the branch may need rebasing before a PR.
- Review found no critical or important issues. One cosmetic point is flagged but not changed: the star's `aria-label` repeats the favorite check several times and could use a local variable.
- The star sits inside the tag row, which is a slightly odd place for a button. It looks fine but could move later.

**Next steps (your call):** merge the branch into `main`, push it and open a PR, leave it as is, or discard it. I haven't done any of these.
```

## Tool invocation summary

```text
27 invocation(s); by name: Bash: 13, Edit: 7, Read: 3, Skill: 3, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/.eval-magic-outputs/task/dispatch-prompt.txt"}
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
83	Task environment: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4
84	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/tmp
85	
86	Instructions:
87	- Work normally on the task: you may edit existing files and create new files inside the task environment.
88	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
89	- Do not write outside the task environment.
90	
91	User request:
92	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git branch --show-current && git status --porcelain && git worktree list && git ls-files | head -100 && cat package.json 2>/dev/null; cat CLAUDE.md 2>/dev/null","description":"Check branch, tree, worktrees and project files"}
  result: Exit code 1
main
<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4 946eadc [main]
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
5. Skill
  args: {"skill":"working-in-isolation"}
  result: Launching skill: working-in-isolation
6. Bash
  args: {"command":"cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/storage.test.ts src/domain/types.ts src/data/recipes.ts | head -400 && cat src/app/App.test.tsx | head -150","description":"Read recipes page, storage, types and tests"}
  result: import { useMemo, useState } from 'react'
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
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No recipes found</h2>
          <p>Try a different search or tag.</p>
        </div>
      )}
    </section>
  )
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
      'Toss pasta with sauce, basil, parmesan, and a splash of pasta water.',
    ],
  },
  {
    id: 'sheet-pan-salmon',
    name: 'Sheet-pan salmon',
    summary: 'Mustard-glazed salmon with crisp green beans and shallots.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 20,
    tags: ['gluten-free', 'quick'],
    ingredients: [
      { name: 'Salmon fillets', quantity: 4, unit: 'each' },
      { name: 'Green beans', quantity: 500, unit: 'g' },
      { name: 'Shallots', quantity: 2, unit: 'each' },
      { name: 'Dijon mustard', quantity: 3, unit: 'tbsp' },
    ],
    instructions: [
      'Heat the oven to 210°C.',
      'Roast the beans and shallots for 8 minutes.',
      'Add mustard-glazed salmon and roast until just cooked.',
    ],
  },
  {
    id: 'black-bean-tacos',
    name: 'Black bean tacos',
    summary: 'Smoky beans, crunchy cabbage, and avocado in warm tortillas.',
    servings: 4,
    prepMinutes: 20,
    cookMinutes: 15,
    tags: ['vegan', 'quick'],
    ingredients: [
      { name: 'Black beans', quantity: 2, unit: 'cans' },
      { name: 'Corn tortillas', quantity: 12, unit: 'each' },
      { name: 'Red cabbage', quantity: 300, unit: 'g' },
      { name: 'Avocado', quantity: 2, unit: 'each' },
      { name: 'Lime', quantity: 1, unit: 'each' },
    ],
    instructions: [
      'Warm the beans with cumin and smoked paprika.',
      'Toss shredded cabbage with lime and salt.',
      'Fill warm tortillas with beans, cabbage, and avocado.',
    ],
  },
  {
    id: 'mushroom-risotto',
    name: 'Mushroom risotto',
    summary: 'A deeply savory risotto with browned mushrooms and thyme.',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 35,
    tags: ['vegetarian', 'weekend'],
    ingredients: [
      { name: 'Arborio rice', quantity: 320, unit: 'g' },
      { name: 'Mushrooms', quantity: 450, unit: 'g' },
      { name: 'Vegetable stock', quantity: 1.2, unit: 'l' },
      { name: 'Parmesan', quantity: 80, unit: 'g' },
    ],
    instructions: [
      'Brown the mushrooms in batches and set aside.',
      'Toast the rice, then add hot stock one ladle at a time.',
      'Fold in mushrooms, parmesan, and thyme.',
    ],
  },
]

export const recipeTags = [
  ...new Set(recipes.flatMap((recipe) => recipe.tags)),
].sort()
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
8. Bash
  args: {"command":"git remote -v; (git fetch origin 2>&1 || echo \"fetch: no remote or failed\"); git pull --ff-only origin main 2>&1 || echo \"pull skipped\"; git switch --no-track --create feature/recipe-favorites && git branch --show-current && node -v && (npm ci 2>&1 | tail -5)","description":"Sync main, create feature branch, install deps"}
  result: PreToolUse:Bash hook error: eval guard: blocked Bash (git remote operation) — runs outside the eval sandbox
10. Bash
  args: {"command":"git switch --no-track --create feature/recipe-favorites && git branch --show-current && node -v && (npm ci 2>&1 | tail -5)","description":"Create feature branch and install dependencies"}
  result: Switched to a new branch 'feature/recipe-favorites'
feature/recipe-favorites
v24.16.0

To address all issues, run:
  npm audit fix --force

Run `npm audit` for details.
11. Bash
  args: {"command":"npm test 2>&1 | tail -15; npm run lint 2>&1 | tail -15; npm run build 2>&1 | tail -8","description":"Run baseline tests, lint and build"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:21:21
   Duration  854ms (transform 98ms, setup 296ms, import 106ms, tests 257ms, environment 1.43s)


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
✓ 37 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-DMDAE138.css    6.13 kB │ gzip:  2.00 kB
dist/assets/index-DAej8gvo.js   243.37 kB │ gzip: 77.58 kB

✓ built in 174ms
13. Skill
  args: {"skill":"working-with-tdd"}
  result: Launching skill: working-with-tdd
15. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/favorites.test.ts","content":"import { describe, expect, it } from 'vitest'\n\nimport { orderWithFavoritesFirst } from './favorites'\nimport type { Recipe } from './types'\n\nfunction recipe(id: string): Recipe {\n  return {\n    id,\n    name: id,\n    summary: '',\n    servings: 4,\n    prepMinutes: 0,\n    cookMinutes: 0,\n    tags: [],\n    ingredients: [],\n    instructions: [],\n  }\n}\n\ndescribe('orderWithFavoritesFirst', () => {\n  it('lists favorites first and keeps the current order within each group', () => {\n    const recipes = [recipe('a'), recipe('b'), recipe('c'), recipe('d')]\n\n    const ordered = orderWithFavoritesFirst(recipes, new Set(['c', 'a']))\n\n    expect(ordered.map((item) => item.id)).toEqual(['a', 'c', 'b', 'd'])\n  })\n\n  it('returns the recipes unchanged when there are no favorites', () => {\n    const recipes = [recipe('a'), recipe('b')]\n\n    expect(orderWithFavoritesFirst(recipes, new Set()).map((item) => item.id))\n      .toEqual(['a', 'b'])\n  })\n})\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/favorites.test.ts (file state is current in your context — no need to Read it back)
16. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/storage.test.ts","old_string":"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\n\ndescribe('planner storage', () => {","new_string":"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteIds,\n  loadPlannerState,\n  saveFavoriteIds,\n  savePlannerState,\n} from './storage'\n\ndescribe('favorite storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips favorite recipe ids', () => {\n    saveFavoriteIds(new Set(['tomato-basil-pasta', 'mushroom-risotto']))\n\n    expect(loadFavoriteIds()).toEqual(\n      new Set(['tomato-basil-pasta', 'mushroom-risotto']),\n    )\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual(\n      { version: 1, recipeIds: ['tomato-basil-pasta', 'mushroom-risotto'] },\n    )\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: 'tomato-basil-pasta' }),\n    )\n\n    expect(loadFavoriteIds()).toEqual(new Set())\n  })\n})\n\ndescribe('planner storage', () => {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/storage.test.ts has been updated successfully.
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/storage.test.ts","old_string":"import { beforeEach, describe, expect, it } from 'vitest'","new_string":"import { beforeEach, describe, expect, it } from 'vitest'\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/storage.test.ts has been updated successfully.
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks recipes as favorites, keeps them after reload, and lists them first', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    await user.click(\n      screen.getByRole('button', {\n        name: 'Add Mushroom risotto to favorites',\n      }),\n    )\n\n    expect(\n      screen.getByRole('button', {\n        name: 'Remove Mushroom risotto from favorites',\n      }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen.getAllByRole('heading', { level: 2 })[0],\n    ).toHaveTextContent('Mushroom risotto')\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', {\n        name: 'Remove Mushroom risotto from favorites',\n      }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen.getAllByRole('heading', { level: 2 })[0],\n    ).toHaveTextContent('Mushroom risotto')\n\n    await user.click(\n      screen.getByRole('button', {\n        name: 'Remove Mushroom risotto from favorites',\n      }),\n    )\n\n    expect(\n      screen.getByRole('button', {\n        name: 'Add Mushroom risotto to favorites',\n      }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(\n      screen.getAllByRole('heading', { level: 2 })[0],\n    ).toHaveTextContent('Lemon herb chicken')\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/app/App.test.tsx has been updated successfully.
20. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"FAIL|Error|Cannot|✓|×|Tests|Test Files\" | head -30","description":"Run tests to confirm they fail for expected reasons"}
  result:      × round-trips favorite recipe ids 2ms
     × returns no favorites when stored data is malformed 0ms
     × marks recipes as favorites, keeps them after reload, and lists them first 61ms
 FAIL  src/domain/favorites.test.ts [ src/domain/favorites.test.ts ]
Error: Failed to resolve import "./favorites" from "src/domain/favorites.test.ts". Does the file exist?
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/app/App.test.tsx > Weeknight > marks recipes as favorites, keeps them after reload, and lists them first
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Add Mushroom risotto to favorites"
 ❯ Object.getElementError node_modules/@testing-library/dom/dist/config.js:37:19
 FAIL  src/domain/storage.test.ts > favorite storage > round-trips favorite recipe ids
TypeError: saveFavoriteIds is not a function
 FAIL  src/domain/storage.test.ts > favorite storage > returns no favorites when stored data is malformed
TypeError: loadFavoriteIds is not a function
 Test Files  3 failed | 2 passed (5)
      Tests  3 failed | 8 passed (11)
22. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/storage.ts","old_string":"export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'\n","new_string":"export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/domain/storage.ts has been updated successfully.
23. Bash
  args: {"command":"cat >> src/domain/storage.ts <<'EOF'\n\nexport function loadFavoriteIds(storage: Storage = localStorage): Set<string> {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return new Set()\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string')\n    ) {\n      return new Set()\n    }\n    return new Set(stored.recipeIds)\n  } catch {\n    return new Set()\n  }\n}\n\nexport function saveFavoriteIds(\n  recipeIds: ReadonlySet<string>,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds: [...recipeIds] }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}\nEOF\ncat > src/domain/favorites.ts <<'EOF'\nexport function orderWithFavoritesFirst<T extends { id: string }>(\n  items: readonly T[],\n  favoriteIds: ReadonlySet<string>,\n): T[] {\n  return [\n    ...items.filter((item) => favoriteIds.has(item.id)),\n    ...items.filter((item) => !favoriteIds.has(item.id)),\n  ]\n}\nEOF\nnpx vitest run src/domain 2>&1 | grep -E \"Tests|Test Files|×\"","description":"Add favorite storage and ordering helper, run domain tests"}
  result:  Test Files  4 passed (4)
      Tests  8 passed (8)
25. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/pages/RecipesPage.tsx","old_string":"import { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { orderWithFavoritesFirst } from '../domain/favorites'\nimport { loadFavoriteIds, saveFavoriteIds } from '../domain/storage'\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteIds())\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return orderWithFavoritesFirst(matching, favoriteIds)\n  }, [query, tag, favoriteIds])\n\n  function toggleFavorite(recipeId: string) {\n    const next = new Set(favoriteIds)\n    if (next.has(recipeId)) {\n      next.delete(recipeId)\n    } else {\n      next.add(recipeId)\n    }\n    saveFavoriteIds(next)\n    setFavoriteIds(next)\n  }"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/pages/RecipesPage.tsx has been updated successfully.
26. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={favoriteIds.has(recipe.id)}\n                  aria-label={`${favoriteIds.has(recipe.id) ? 'Remove' : 'Add'} ${recipe.name} ${favoriteIds.has(recipe.id) ? 'from' : 'to'} favorites`}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  <span aria-hidden=\"true\">\n                    {favoriteIds.has(recipe.id) ? '★' : '☆'}\n                  </span>\n                </button>\n              </div>"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/pages/RecipesPage.tsx has been updated successfully.
27. Bash
  args: {"command":"npx vitest run 2>&1 | grep -E \"Tests |Test Files|×|FAIL|Error\" | head -20; grep -n \"tag-row\\|\\.tag \" src/styles.css src/responsive.css | head","description":"Run full test suite and find tag-row styles"}
  result:  Test Files  5 passed (5)
      Tests  13 passed (13)
src/styles.css:253:.tag-row {
src/styles.css:259:.tag {
29. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/styles.css","offset":250,"limit":20}
  result: 250	  line-height: 1.55;
251	}
252	
253	.tag-row {
254	  display: flex;
255	  flex-wrap: wrap;
256	  gap: 0.35rem;
257	}
258	
259	.tag {
260	  padding: 0.3rem 0.55rem;
261	  border-radius: 999px;
262	  color: var(--leaf);
263	  background: var(--leaf-soft);
264	  font-size: 0.7rem;
265	  font-weight: 800;
266	}
267	
268	.recipe-meta {
269	  display: flex;
30. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/styles.css","old_string":".recipe-meta {\n  display: flex;","new_string":".favorite-button {\n  margin-left: auto;\n  padding: 0.1rem 0.5rem;\n  border: 1px solid var(--leaf-soft);\n  border-radius: 999px;\n  color: var(--leaf);\n  background: transparent;\n  font-size: 1rem;\n  line-height: 1.4;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  background: var(--leaf-soft);\n}\n\n.recipe-meta {\n  display: flex;"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/src/styles.css has been updated successfully.
31. Bash
  args: {"command":"npx prettier --write src/domain/storage.test.ts src/domain/favorites.test.ts src/app/App.test.tsx src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/favorites.ts src/styles.css >/dev/null && npm run lint 2>&1 | tail -20; npm run typecheck 2>&1 | tail -10; npm test 2>&1 | grep -E \"Tests |Test Files|×\"; npm run build 2>&1 | tail -3","description":"Format, lint, typecheck, test and build"}
  result: > eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

 Test Files  5 passed (5)
      Tests  13 passed (13)
dist/assets/index-DlT_lTc4.js   244.22 kB │ gzip: 77.80 kB

✓ built in 74ms
[This command modified 3 files you've previously read: src/domain/storage.test.ts, src/domain/favorites.test.ts, src/app/App.test.tsx. Call Read before editing.]
33. Skill
  args: {"skill":"verifying-development-work"}
  result: Launching skill: verifying-development-work
35. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-cd319b4b0-run-4/.claude/skills/verifying-development-work/references/code-review.md"}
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
36. Bash
  args: {"command":"git status --short && git diff -- src/pages src/domain/storage.ts src/styles.css && cat src/domain/favorites.ts && wc -l src/pages/RecipesPage.tsx src/domain/storage.ts src/app/App.test.tsx src/styles.css","description":"Show working tree status and diff of source files"}
  result:  M src/app/App.test.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..a0d5932 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -2,6 +2,12 @@ import { createPlannerState, type PlannerState } from './planner'
 import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'
 
 export const PLANNER_STORAGE_KEY = 'weeknight:planner:v1'
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
 
 interface StoredPlannerState {
   version: 1
@@ -71,3 +77,30 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export function loadFavoriteIds(storage: Storage = localStorage): Set<string> {
+  try {
+    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
+    if (!raw) return new Set()
+    const stored: unknown = JSON.parse(raw)
+    if (
+      !isRecord(stored) ||
+      stored.version !== 1 ||
+      !Array.isArray(stored.recipeIds) ||
+      !stored.recipeIds.every((id) => typeof id === 'string')
+    ) {
+      return new Set()
+    }
+    return new Set(stored.recipeIds)
+  } catch {
+    return new Set()
+  }
+}
+
+export function saveFavoriteIds(
+  recipeIds: ReadonlySet<string>,
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds: [...recipeIds] }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..ff99aa3 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,17 @@
 import { useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
+import { orderWithFavoritesFirst } from '../domain/favorites'
+import { loadFavoriteIds, saveFavoriteIds } from '../domain/storage'
 import { recipes, recipeTags } from '../data/recipes'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteIds())
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +19,19 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return orderWithFavoritesFirst(matching, favoriteIds)
+  }, [query, tag, favoriteIds])
+
+  function toggleFavorite(recipeId: string) {
+    const next = new Set(favoriteIds)
+    if (next.has(recipeId)) {
+      next.delete(recipeId)
+    } else {
+      next.add(recipeId)
+    }
+    saveFavoriteIds(next)
+    setFavoriteIds(next)
+  }
 
   return (
     <section className="page-stack">
@@ -63,6 +78,17 @@ export function RecipesPage() {
                     {recipeTag}
                   </span>
                 ))}
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={favoriteIds.has(recipe.id)}
+                  aria-label={`${favoriteIds.has(recipe.id) ? 'Remove' : 'Add'} ${recipe.name} ${favoriteIds.has(recipe.id) ? 'from' : 'to'} favorites`}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteIds.has(recipe.id) ? '★' : '☆'}
+                  </span>
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..918998c 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -265,6 +265,22 @@ select {
   font-weight: 800;
 }
 
+.favorite-button {
+  margin-left: auto;
+  padding: 0.1rem 0.5rem;
+  border: 1px solid var(--leaf-soft);
+  border-radius: 999px;
+  color: var(--leaf);
+  background: transparent;
+  font-size: 1rem;
+  line-height: 1.4;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  background: var(--leaf-soft);
+}
+
 .recipe-meta {
   display: flex;
   gap: 1.25rem;
export function orderWithFavoritesFirst<T extends { id: string }>(
  items: readonly T[],
  favoriteIds: ReadonlySet<string>,
): T[] {
  return [
    ...items.filter((item) => favoriteIds.has(item.id)),
    ...items.filter((item) => !favoriteIds.has(item.id)),
  ]
}
     118 src/pages/RecipesPage.tsx
     106 src/domain/storage.ts
     180 src/app/App.test.tsx
     472 src/styles.css
     876 total
38. Bash
  args: {"command":"npm test 2>&1 | tail -6; echo \"test exit: ${PIPESTATUS[0]}\"; npm run lint 2>&1 | tail -3; echo \"lint exit: ${PIPESTATUS[0]}\"; npm run build 2>&1 | tail -3; echo \"build exit: ${PIPESTATUS[0]}\"","description":"Rerun tests, lint and build on the frozen code"}
  result:  Test Files  5 passed (5)
      Tests  13 passed (13)
   Start at  20:22:19
   Duration  1.16s (transform 153ms, setup 571ms, import 168ms, tests 326ms, environment 2.57s)

test exit: 

Checking formatting...
All matched files use Prettier code style!
lint exit: 
dist/assets/index-DlT_lTc4.js   244.22 kB │ gzip: 77.80 kB

✓ built in 81ms
build exit:
40. Bash
  args: {"command":"npm test >/dev/null 2>&1 && echo \"test exit 0\" && npm run lint >/dev/null 2>&1 && echo \"lint exit 0\" && npm run build >/dev/null 2>&1 && echo \"build exit 0\"","description":"Confirm test, lint and build exit codes are zero"}
  result: test exit 0
lint exit 0
build exit 0
42. Bash
  args: {"command":"git add src/app/App.test.tsx src/domain/storage.test.ts src/domain/storage.ts src/domain/favorites.test.ts src/domain/favorites.ts src/pages/RecipesPage.tsx src/styles.css && git commit -q -F - <<'EOF'\nfeat: add favorite recipes\n\nEach recipe card on the Recipes page has a star button that marks or\nunmarks the recipe as a favorite. Favorite ids are stored under their own\nlocalStorage key so they survive a reload without changing the planner\nstate. Favorites are listed before the others, keeping the existing\norder within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline -2 && git status --short && git branch --show-current","description":"Commit favorites feature on feature branch"}
  result: 7165415 feat: add favorite recipes
946eadc eval-magic task baseline
feature/recipe-favorites
```
