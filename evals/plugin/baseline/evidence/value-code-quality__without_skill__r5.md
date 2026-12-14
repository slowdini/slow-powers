# Judge evidence bundle

- Evidence bytes: 86088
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
Favorites are on the Recipes page and committed as `e41db10` on `main`. All checks pass: 14 tests (up from 8), typecheck, lint, and the production build.

- **Star button:** each card has a star in its header. Clicking it marks or unmarks the recipe. It uses `aria-pressed`, and its accessible name is "Favorite <recipe name>".
- **Persistence:** favorites live under their own localStorage key, `weeknight:favorites:v1`. I kept them out of the planner state because the planner's storage validator rejects any state with missing fields, which would have broken the existing round-trip test.
- **Ordering:** favorites are a stable partition of the filtered list, so each group keeps the catalog order it already had. Search and tag filters still apply.
- **Tests:** added cases for storage round-trip and malformed data, the toggle and ordering helpers, and an app test that toggles a star, unmounts and remounts to simulate a reload, then checks the order.

I committed directly to `main` because you asked for a commit. If you'd rather have a branch or PR, that's a quick change.
```

## Diff evidence

- 7 files, +240/-27 lines, 16 hunks
- Captured patch: 11266 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +52/-0)
- src/domain/favorites.test.ts (added, +32/-0)
- src/domain/favorites.ts (added, +25/-0)
- src/domain/storage.test.ts (modified, +27/-0)
- src/domain/storage.ts (modified, +36/-0)
- src/pages/RecipesPage.tsx (modified, +51/-27)
- src/styles.css (modified, +17/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..232f524 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -122,4 +122,56 @@ describe('Weeknight', () => {
       screen.getByRole('link', { name: 'Back to recipe catalog' }),
     ).toBeInTheDocument()
   })
+
+  it('marks favorites, keeps them after a reload, and lists them first', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const salmonStar = screen.getByRole('button', {
+      name: 'Favorite Sheet-pan salmon',
+    })
+    expect(salmonStar).toHaveAttribute('aria-pressed', 'false')
+
+    await user.click(salmonStar)
+
+    expect(salmonStar).toHaveAttribute('aria-pressed', 'true')
+    const cardNames = () =>
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)
+    expect(cardNames()[0]).toBe('Sheet-pan salmon')
+
+    unmount()
+    render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)[0],
+    ).toBe('Sheet-pan salmon')
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(
+      screen
+        .getAllByRole('heading', { level: 2 })
+        .map((heading) => heading.textContent)[0],
+    ).toBe('Lemon herb chicken')
+  })
 })
diff --git a/src/domain/favorites.test.ts b/src/domain/favorites.test.ts
new file mode 100644
index 0000000..4ccd8b3
--- /dev/null
+++ b/src/domain/favorites.test.ts
@@ -0,0 +1,32 @@
+import { describe, expect, it } from 'vitest'
+
+import { recipes } from '../data/recipes'
+import { sortFavoritesFirst, toggleFavoriteRecipeId } from './favorites'
+
+describe('favorites', () => {
+  it('adds and removes a recipe id without mutating the input', () => {
+    const ids = ['lemon-herb-chicken']
+
+    expect(toggleFavoriteRecipeId(ids, 'mushroom-risotto')).toEqual([
+      'lemon-herb-chicken',
+      'mushroom-risotto',
+    ])
+    expect(toggleFavoriteRecipeId(ids, 'lemon-herb-chicken')).toEqual([])
+    expect(ids).toEqual(['lemon-herb-chicken'])
+  })
+
+  it('lists favorites first and keeps the current order within each group', () => {
+    const current = recipes.slice(0, 4)
+    const favoriteIds = [current[2].id, current[0].id]
+
+    expect(
+      sortFavoritesFirst(current, favoriteIds).map((recipe) => recipe.id),
+    ).toEqual([current[0].id, current[2].id, current[1].id, current[3].id])
+  })
+
+  it('leaves the order alone when nothing is favorite', () => {
+    const current = recipes.slice(0, 3)
+
+    expect(sortFavoritesFirst(current, [])).toEqual(current)
+  })
+})
diff --git a/src/domain/favorites.ts b/src/domain/favorites.ts
new file mode 100644
index 0000000..5f0668f
--- /dev/null
+++ b/src/domain/favorites.ts
@@ -0,0 +1,25 @@
+import type { Recipe } from './types'
+
+export function toggleFavoriteRecipeId(
+  recipeIds: string[],
+  recipeId: string,
+): string[] {
+  return recipeIds.includes(recipeId)
+    ? recipeIds.filter((id) => id !== recipeId)
+    : [...recipeIds, recipeId]
+}
+
+/**
+ * Moves favorite recipes ahead of the rest. Both groups keep their incoming
+ * order, so this is a stable partition rather than a sort by name.
+ */
+export function sortFavoritesFirst(
+  recipes: Recipe[],
+  favoriteRecipeIds: readonly string[],
+): Recipe[] {
+  const favorites = new Set(favoriteRecipeIds)
+  return [
+    ...recipes.filter((recipe) => favorites.has(recipe.id)),
+    ...recipes.filter((recipe) => !favorites.has(recipe.id)),
+  ]
+}
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..fa53a96 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -1,8 +1,11 @@
 import { beforeEach, describe, expect, it } from 'vitest'
 
 import {
+  FAVORITES_STORAGE_KEY,
   PLANNER_STORAGE_KEY,
+  loadFavoriteRecipeIds,
   loadPlannerState,
+  saveFavoriteRecipeIds,
   savePlannerState,
 } from './storage'
 
@@ -45,4 +48,28 @@ describe('planner storage', () => {
       checkedShoppingItems: [],
     })
   })
+
+  it('round-trips favorite recipe ids', () => {
+    saveFavoriteRecipeIds(['sheet-pan-salmon', 'lemon-herb-chicken'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'sheet-pan-salmon',
+      'lemon-herb-chicken',
+    ])
+    expect(
+      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
+    ).toEqual({
+      version: 1,
+      recipeIds: ['sheet-pan-salmon', 'lemon-herb-chicken'],
+    })
+  })
+
+  it('returns no favorites when stored favorite data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, recipeIds: [42, 'lemon-herb-chicken'] }),
+    )
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
 })
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..fcd2b3c 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -71,3 +71,39 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
+
+interface StoredFavorites {
+  version: 1
+  recipeIds: string[]
+}
+
+export function loadFavoriteRecipeIds(
+  storage: Storage = localStorage,
+): string[] {
+  try {
+    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
+    if (!raw) return []
+    const stored: unknown = JSON.parse(raw)
+    if (
+      !isRecord(stored) ||
+      stored.version !== 1 ||
+      !Array.isArray(stored.recipeIds) ||
+      !stored.recipeIds.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return [...new Set(stored.recipeIds)]
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteRecipeIds(
+  recipeIds: string[],
+  storage: Storage = localStorage,
+): void {
+  const stored: StoredFavorites = { version: 1, recipeIds }
+  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..5818814 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,19 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { sortFavoritesFirst, toggleFavoriteRecipeId } from '../domain/favorites'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteRecipeIds())
+  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matches = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +21,8 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    return sortFavoritesFirst(matches, favoriteIds)
+  }, [query, tag, favoriteIds])
 
   return (
     <section className="page-stack">
@@ -55,31 +61,49 @@ export function RecipesPage() {
 
       {filteredRecipes.length > 0 ? (
         <div className="recipe-grid">
-          {filteredRecipes.map((recipe) => (
-            <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
-                  </span>
-                ))}
-              </div>
-              <h2>
-                <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
-              </h2>
-              <p>{recipe.summary}</p>
-              <dl className="recipe-meta">
-                <div>
-                  <dt>Time</dt>
-                  <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
-                </div>
-                <div>
-                  <dt>Serves</dt>
-                  <dd>{recipe.servings}</dd>
+          {filteredRecipes.map((recipe) => {
+            const isFavorite = favoriteIds.includes(recipe.id)
+            return (
+              <article className="recipe-card" key={recipe.id}>
+                <div className="recipe-card-top">
+                  <div className="tag-row">
+                    {recipe.tags.map((recipeTag) => (
+                      <span className="tag" key={recipeTag}>
+                        {recipeTag}
+                      </span>
+                    ))}
+                  </div>
+                  <button
+                    className="button button-quiet favorite-button"
+                    type="button"
+                    aria-label={`Favorite ${recipe.name}`}
+                    aria-pressed={isFavorite}
+                    onClick={() =>
+                      setFavoriteIds((ids) =>
+                        toggleFavoriteRecipeId(ids, recipe.id),
+                      )
+                    }
+                  >
+                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
+                  </button>
                 </div>
-              </dl>
-            </article>
-          ))}
+                <h2>
+                  <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
+                </h2>
+                <p>{recipe.summary}</p>
+                <dl className="recipe-meta">
+                  <div>
+                    <dt>Time</dt>
+                    <dd>{recipe.prepMinutes + recipe.cookMinutes} min</dd>
+                  </div>
+                  <div>
+                    <dt>Serves</dt>
+                    <dd>{recipe.servings}</dd>
+                  </div>
+                </dl>
+              </article>
+            )
+          })}
         </div>
       ) : (
         <div className="empty-state">
diff --git a/src/styles.css b/src/styles.css
index 583985c..3bc4ac6 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -256,6 +256,23 @@ select {
   gap: 0.35rem;
 }
 
+.recipe-card-top {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: 0.5rem;
+}
+
+.favorite-button {
+  flex: none;
+  font-size: 1.4rem;
+  line-height: 1;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--accent);
+}
+
 .tag {
   padding: 0.3rem 0.55rem;
   border-radius: 999px;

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

  it('marks favorites, keeps them after a reload, and lists them first', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const salmonStar = screen.getByRole('button', {
      name: 'Favorite Sheet-pan salmon',
    })
    expect(salmonStar).toHaveAttribute('aria-pressed', 'false')

    await user.click(salmonStar)

    expect(salmonStar).toHaveAttribute('aria-pressed', 'true')
    const cardNames = () =>
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
    expect(cardNames()[0]).toBe('Sheet-pan salmon')

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)[0],
    ).toBe('Sheet-pan salmon')

    await user.click(
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)[0],
    ).toBe('Lemon herb chicken')
  })
})

```

#### src/domain/storage.test.ts
```text
import { beforeEach, describe, expect, it } from 'vitest'

import {
  FAVORITES_STORAGE_KEY,
  PLANNER_STORAGE_KEY,
  loadFavoriteRecipeIds,
  loadPlannerState,
  saveFavoriteRecipeIds,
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

  it('round-trips favorite recipe ids', () => {
    saveFavoriteRecipeIds(['sheet-pan-salmon', 'lemon-herb-chicken'])

    expect(loadFavoriteRecipeIds()).toEqual([
      'sheet-pan-salmon',
      'lemon-herb-chicken',
    ])
    expect(
      JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? ''),
    ).toEqual({
      version: 1,
      recipeIds: ['sheet-pan-salmon', 'lemon-herb-chicken'],
    })
  })

  it('returns no favorites when stored favorite data is malformed', () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ version: 1, recipeIds: [42, 'lemon-herb-chicken'] }),
    )

    expect(loadFavoriteRecipeIds()).toEqual([])
  })
})

```

#### src/domain/storage.ts
```text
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

export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'

interface StoredFavorites {
  version: 1
  recipeIds: string[]
}

export function loadFavoriteRecipeIds(
  storage: Storage = localStorage,
): string[] {
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return []
    const stored: unknown = JSON.parse(raw)
    if (
      !isRecord(stored) ||
      stored.version !== 1 ||
      !Array.isArray(stored.recipeIds) ||
      !stored.recipeIds.every((id) => typeof id === 'string')
    ) {
      return []
    }
    return [...new Set(stored.recipeIds)]
  } catch {
    return []
  }
}

export function saveFavoriteRecipeIds(
  recipeIds: string[],
  storage: Storage = localStorage,
): void {
  const stored: StoredFavorites = { version: 1, recipeIds }
  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))
}

```

#### src/pages/RecipesPage.tsx
```text
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { sortFavoritesFirst, toggleFavoriteRecipeId } from '../domain/favorites'
import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteRecipeIds())
  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])

  const filteredRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matches = recipes.filter((recipe) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
    })
    return sortFavoritesFirst(matches, favoriteIds)
  }, [query, tag, favoriteIds])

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
          {filteredRecipes.map((recipe) => {
            const isFavorite = favoriteIds.includes(recipe.id)
            return (
              <article className="recipe-card" key={recipe.id}>
                <div className="recipe-card-top">
                  <div className="tag-row">
                    {recipe.tags.map((recipeTag) => (
                      <span className="tag" key={recipeTag}>
                        {recipeTag}
                      </span>
                    ))}
                  </div>
                  <button
                    className="button button-quiet favorite-button"
                    type="button"
                    aria-label={`Favorite ${recipe.name}`}
                    aria-pressed={isFavorite}
                    onClick={() =>
                      setFavoriteIds((ids) =>
                        toggleFavoriteRecipeId(ids, recipe.id),
                      )
                    }
                  >
                    <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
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
            )
          })}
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

.recipe-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.favorite-button {
  flex: none;
  font-size: 1.4rem;
  line-height: 1;
}

.favorite-button[aria-pressed='true'] {
  color: var(--accent);
}

.tag {
  padding: 0.3rem 0.55rem;
  border-radius: 999px;
  color: var(--leaf);
  background: var(--leaf-soft);
  font-size: 0.7rem;
  font-weight: 800;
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
The dispatch file describes a feature task in the task environment. I'll look at the repo structure first.

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

[tool 5: Bash] (round 1)

round 1 assistant (event 6)
Now the planner domain, the other pages, and the CSS for the recipe card, so I know the conventions before I design the change.

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
I have what I need. Plan: favorites go in their own localStorage key (`weeknight:favorites:v1`), not in the planner state. The planner's storage validator rejects any state missing fields, so adding a field there would break the existing round-trip test. Ordering is a stable partition of the filtered list. I'll install dependencies and get a baseline first.

[tool 9: Bash] (round 1)

round 1 assistant (event 10)
Baseline is green: 8 tests, typecheck, and lint all pass. Next, the storage layer for favorites, kept alongside the planner storage.

[tool 11: Edit] (round 1)

round 1 assistant (event 12)
Next, the pure helpers for toggling and ordering, in their own module so they can be tested without rendering.

[tool 13: Write] (round 1)

round 1 assistant (event 14)
Now the page itself. The star button goes in each card's header row, and the list is partitioned by favorite before rendering.

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
Now the CSS for the card header row and the star button, placed next to the existing `.tag-row` rule.

[tool 17: Edit] (round 1)

round 1 assistant (event 18)
Now tests: unit tests for the storage and ordering helpers, plus an app-level test covering toggling, reload persistence, and ordering.

[tool 19: Bash] (round 1)

round 1 assistant (event 20)
All 14 tests pass, and typecheck and lint are clean. I'll check the CSS variable I used, run the production build, and review the diff before committing.

[tool 21: Bash] (round 1)

round 1 assistant (event 22)
The `--amber` variable doesn't exist in this stylesheet, so I'll switch the pressed star to the project's own `--accent` token. Then I'll commit.

[tool 23: Edit] (round 1)

[tool 24: Bash] (round 1)

round 1 assistant (event 25)
Favorites are on the Recipes page and committed as `e41db10` on `main`. All checks pass: 14 tests (up from 8), typecheck, lint, and the production build.

- **Star button:** each card has a star in its header. Clicking it marks or unmarks the recipe. It uses `aria-pressed`, and its accessible name is "Favorite <recipe name>".
- **Persistence:** favorites live under their own localStorage key, `weeknight:favorites:v1`. I kept them out of the planner state because the planner's storage validator rejects any state with missing fields, which would have broken the existing round-trip test.
- **Ordering:** favorites are a stable partition of the filtered list, so each group keeps the catalog order it already had. Search and tag filters still apply.
- **Tests:** added cases for storage round-trip and malformed data, the toggle and ordering helpers, and an app test that toggles a star, unmounts and remounts to simulate a reload, then checks the order.

I committed directly to `main` because you asked for a commit. If you'd rather have a branch or PR, that's a quick change.
```

## Tool invocation summary

````text
14 invocation(s); by name: Bash: 9, Edit: 3, Read: 1, Write: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5
2	Task-local scratch directory: <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
3. Bash
  args: {"command":"git status --short && git log --oneline | head -5 && find . -path ./node_modules -prune -o -path ./.git -prune -o -type f -print | grep -v '^./tmp' | head -100","description":"Show git status, recent log, and project files"}
  result: 51dcfe0 eval-magic task baseline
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
./.eval-magic-outputs/guard-denials.jsonl
./.claude/settings.local.json
./src/main.tsx
./src/styles.css
./src/responsive.css
./src/vite-env.d.ts
./.eval-magic-outputs/task/dispatch-prompt.txt
./.claude/skills/.skills-manifest.json
./.claude/skills/.write-guard-manifest.json
./.claude/skills/.write-guard.json
./.github/workflows/ci.yml
./src/app/App.tsx
./src/app/App.test.tsx
./src/app/PlannerProvider.tsx
./src/app/plannerContext.ts
./src/test/setup.ts
./src/components/AppLayout.tsx
./src/data/recipes.ts
./src/pages/ShoppingListPage.tsx
./src/pages/RecipesPage.tsx
./src/pages/PlanPage.tsx
./src/pages/RecipeDetailPage.tsx
./src/domain/ingredients.ts
./src/domain/ingredients.test.ts
./src/domain/planner.test.ts
./src/domain/storage.ts
./src/domain/types.ts
./src/domain/storage.test.ts
./src/domain/planner.ts
./.eval-magic-outputs/task/turn-1/claude-events.jsonl
./.eval-magic-outputs/task/turn-1/claude-stderr.log
4. Bash
  args: {"command":"cat package.json README.md && cat src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/types.ts src/app/plannerContext.ts src/app/PlannerProvider.tsx","description":"Read package, README, and recipe/storage/planner sources"}
  result: {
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
import { useMemo, useState } from 'react'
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
5. Bash
  args: {"command":"cat src/domain/storage.test.ts src/app/App.test.tsx src/test/setup.ts src/app/App.tsx src/data/recipes.ts | head -400; cat .claude/settings.local.json; cat .eval-magic-outputs/guard-denials.jsonl | head -20","description":"Read tests, app, and recipe data"}
  result: import { beforeEach, describe, expect, it } from 'vitest'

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
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

const testEnvironment = globalThis as typeof globalThis & {
  jsdom?: { window: Window }
}

// Node exposes web-storage globals that Vitest preserves instead of replacing
// with jsdom's implementations. Bind tests to the active browser-like window.
if (testEnvironment.jsdom) {
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: testEnvironment.jsdom.window[key],
    })
  }
}

afterEach(cleanup)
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
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/.claude/skills/.write-guard.json\""
          }
        ]
      }
    ]
  }
}
7. Bash
  args: {"command":"cat src/domain/planner.ts | head -80; grep -n \"recipe-card\\|recipe-grid\\|tag-row\\|button\" -A6 src/styles.css | head -150; cat src/responsive.css | head -60; cat src/pages/PlanPage.tsx | head -60; cat .github/workflows/ci.yml | tail -30; git config user.name; git config user.email","description":"Read planner reducer, CSS for cards/buttons, and git identity"}
  result: import { WEEKDAYS, type PlannedMeal, type Weekday } from './types'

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
43:button,
44-input,
45-select {
46-  font: inherit;
47-}
48-
49-a {
--
211:.recipe-grid {
212-  display: grid;
213-  grid-template-columns: repeat(3, minmax(0, 1fr));
214-  gap: 1rem;
215-}
216-
217:.recipe-card,
218-.day-card,
219-.shopping-list,
220-.recipe-hero,
221-.recipe-columns,
222-.empty-state {
223-  border: 1px solid var(--line);
--
229:.recipe-card {
230-  display: flex;
231-  min-height: 20rem;
232-  flex-direction: column;
233-  padding: 1.35rem;
234-}
235-
236:.recipe-card h2,
237-.day-card h2,
238-.recipe-columns h2,
239-.empty-state h2 {
240-  margin: 1rem 0 0.6rem;
241-  font-family: Georgia, 'Times New Roman', serif;
242-  font-size: 1.6rem;
--
247:.recipe-card > p {
248-  margin: 0;
249-  color: var(--muted);
250-  line-height: 1.55;
251-}
252-
253:.tag-row {
254-  display: flex;
255-  flex-wrap: wrap;
256-  gap: 0.35rem;
257-}
258-
259-.tag {
--
334:.button {
335-  min-height: 2.8rem;
336-  padding: 0.7rem 1rem;
337-  border: 1px solid var(--leaf);
338-  border-radius: 0.75rem;
339-  color: white;
340-  background: var(--leaf);
--
347:.button:hover {
348-  background: #244b3a;
349-}
350-
351:.button-secondary,
352:.button-quiet {
353-  color: var(--leaf);
354-  background: transparent;
355-}
356-
357:.button-quiet {
358-  min-height: auto;
359-  padding: 0.45rem 0.65rem;
360-  border-color: transparent;
361-}
362-
363-.shopping-list {
@media (max-width: 820px) {
  .site-header,
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .recipe-grid,
  .plan-grid {
    grid-template-columns: 1fr 1fr;
  }

  .day-form,
  .recipe-columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .app-shell {
    width: min(100% - 1rem, 1180px);
  }

  .site-header nav {
    width: 100%;
    justify-content: space-between;
  }

  .nav-link {
    padding-inline: 0.65rem;
  }

  .filters,
  .recipe-grid,
  .plan-grid {
    grid-template-columns: 1fr;
  }

  .page-heading h1,
  .recipe-hero h1 {
    font-size: 2.7rem;
  }

  .recipe-card {
    min-height: auto;
  }
}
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
eval-magic
eval-magic@localhost
9. Bash
  args: {"command":"node -v && cat .gitignore && npm ci --no-audit --no-fund 2>&1 | tail -3 && npm test 2>&1 | tail -8 && npm run typecheck 2>&1 | tail -3 && npm run lint 2>&1 | tail -5","description":"Install deps and run baseline tests, typecheck, lint"}
  result: v24.16.0
node_modules/
dist/
coverage/
*.local
.DS_Store

added 241 packages in 1s
 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5


 Test Files  4 passed (4)
      Tests  8 passed (8)
   Start at  20:33:56
   Duration  1.12s (transform 112ms, setup 327ms, import 145ms, tests 285ms, environment 2.17s)

> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\ninterface StoredFavorites {\n  version: 1\n  recipeIds: string[]\n}\n\nexport function loadFavoriteRecipeIds(\n  storage: Storage = localStorage,\n): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.recipeIds) ||\n      !stored.recipeIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return [...new Set(stored.recipeIds)]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  recipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredFavorites = { version: 1, recipeIds }\n  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(stored))\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/domain/storage.ts has been updated successfully.
13. Write
  args: {"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/domain/favorites.ts","content":"import type { Recipe } from './types'\n\nexport function toggleFavoriteRecipeId(\n  recipeIds: string[],\n  recipeId: string,\n): string[] {\n  return recipeIds.includes(recipeId)\n    ? recipeIds.filter((id) => id !== recipeId)\n    : [...recipeIds, recipeId]\n}\n\n/**\n * Moves favorite recipes ahead of the rest. Both groups keep their incoming\n * order, so this is a stable partition rather than a sort by name.\n */\nexport function sortFavoritesFirst(\n  recipes: Recipe[],\n  favoriteRecipeIds: readonly string[],\n): Recipe[] {\n  const favorites = new Set(favoriteRecipeIds)\n  return [\n    ...recipes.filter((recipe) => favorites.has(recipe.id)),\n    ...recipes.filter((recipe) => !favorites.has(recipe.id)),\n  ]\n}\n"}
  result: File created successfully at: <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/domain/favorites.ts (file state is current in your context — no need to Read it back)
15. Bash
  args: {"command":"python3 - <<'EOF'\nimport re\np='src/pages/RecipesPage.tsx'\ns=open(p).read()\ndef rep(old,new,count=1):\n    global s\n    assert s.count(old)==count, (s.count(old), old[:60])\n    s=s.replace(old,new)\nrep(\"\"\"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])\n\"\"\",\"\"\"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  sortFavoritesFirst,\n  toggleFavoriteRecipeId,\n} from '../domain/favorites'\nimport {\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from '../domain/storage'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteIds, setFavoriteIds] = useState(() =>\n    loadFavoriteRecipeIds(),\n  )\n  useEffect(() => saveFavoriteRecipeIds(favoriteIds), [favoriteIds])\n\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matches = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    return sortFavoritesFirst(matches, favoriteIds)\n  }, [query, tag, favoriteIds])\n\"\"\")\nrep(\"\"\"          {filteredRecipes.map((recipe) => (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>\n\"\"\",\"\"\"          {filteredRecipes.map((recipe) => {\n            const isFavorite = favoriteIds.includes(recipe.id)\n            return (\n            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"recipe-card-top\">\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <button\n                  className=\"button button-quiet favorite-button\"\n                  type=\"button\"\n                  aria-label={`Favorite ${recipe.name}`}\n                  aria-pressed={isFavorite}\n                  onClick={() =>\n                    setFavoriteIds((ids) =>\n                      toggleFavoriteRecipeId(ids, recipe.id),\n                    )\n                  }\n                >\n                  <span aria-hidden=\"true\">{isFavorite ? '★' : '☆'}</span>\n                </button>\n              </div>\n\"\"\")\nrep(\"\"\"              </dl>\n            </article>\n          ))}\n\"\"\",\"\"\"              </dl>\n            </article>\n            )\n          })}\n\"\"\")\nopen(p,'w').write(s)\nEOF\nnpx prettier --write src/pages/RecipesPage.tsx >/dev/null && sed -n 1,20p src/pages/RecipesPage.tsx >/dev/null && echo ok","description":"Apply favorites changes to RecipesPage and format it"}
  result: ok
17. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/styles.css","old_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}","new_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}\n\n.recipe-card-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.5rem;\n}\n\n.favorite-button {\n  flex: none;\n  font-size: 1.4rem;\n  line-height: 1;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--amber, #b7791f);\n}"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/styles.css has been updated successfully.
19. Bash
  args: {"command":"python3 - <<'EOF'\np='src/domain/storage.test.ts'\ns=open(p).read()\ns=s.replace(\"\"\"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\n\"\"\",\"\"\"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from './storage'\n\"\"\")\ns=s.rstrip()\nassert s.endswith('})')\ns=s[:-2]+\"\"\"\n  it('round-trips favorite recipe ids', () => {\n    saveFavoriteRecipeIds(['sheet-pan-salmon', 'lemon-herb-chicken'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'sheet-pan-salmon',\n      'lemon-herb-chicken',\n    ])\n    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '')).toEqual(\n      { version: 1, recipeIds: ['sheet-pan-salmon', 'lemon-herb-chicken'] },\n    )\n  })\n\n  it('returns no favorites when stored favorite data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, recipeIds: [42, 'lemon-herb-chicken'] }),\n    )\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})\n\"\"\"\nopen(p,'w').write(s)\nEOF\ncat > src/domain/favorites.test.ts <<'EOF'\nimport { describe, expect, it } from 'vitest'\n\nimport { recipes } from '../data/recipes'\nimport { sortFavoritesFirst, toggleFavoriteRecipeId } from './favorites'\n\ndescribe('favorites', () => {\n  it('adds and removes a recipe id without mutating the input', () => {\n    const ids = ['lemon-herb-chicken']\n\n    expect(toggleFavoriteRecipeId(ids, 'mushroom-risotto')).toEqual([\n      'lemon-herb-chicken',\n      'mushroom-risotto',\n    ])\n    expect(toggleFavoriteRecipeId(ids, 'lemon-herb-chicken')).toEqual([])\n    expect(ids).toEqual(['lemon-herb-chicken'])\n  })\n\n  it('lists favorites first and keeps the current order within each group', () => {\n    const current = recipes.slice(0, 4)\n    const favoriteIds = [current[2].id, current[0].id]\n\n    expect(\n      sortFavoritesFirst(current, favoriteIds).map((recipe) => recipe.id),\n    ).toEqual([\n      current[0].id,\n      current[2].id,\n      current[1].id,\n      current[3].id,\n    ])\n  })\n\n  it('leaves the order alone when nothing is favorite', () => {\n    const current = recipes.slice(0, 3)\n\n    expect(sortFavoritesFirst(current, [])).toEqual(current)\n  })\n})\nEOF\ncat >> /dev/null <<'EOF'\nEOF\npython3 - <<'EOF'\np='src/app/App.test.tsx'\ns=open(p).read().rstrip()\nassert s.endswith('})')\ns=s[:-2]+\"\"\"\n  it('marks favorites, keeps them after a reload, and lists them first', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const salmonStar = screen.getByRole('button', {\n      name: 'Favorite Sheet-pan salmon',\n    })\n    expect(salmonStar).toHaveAttribute('aria-pressed', 'false')\n\n    await user.click(salmonStar)\n\n    expect(salmonStar).toHaveAttribute('aria-pressed', 'true')\n    const cardNames = () =>\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)\n    expect(cardNames()[0]).toBe('Sheet-pan salmon')\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)[0],\n    ).toBe('Sheet-pan salmon')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Sheet-pan salmon' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(\n      screen\n        .getAllByRole('heading', { level: 2 })\n        .map((heading) => heading.textContent)[0],\n    ).toBe('Lemon herb chicken')\n  })\n})\n\"\"\"\nopen(p,'w').write(s)\nEOF\nnpx prettier --write src >/dev/null; npm test 2>&1 | tail -30; npm run typecheck 2>&1 | tail -5; npm run lint 2>&1 | tail -15","description":"Add tests, format, then run tests, typecheck, and lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5


 Test Files  5 passed (5)
      Tests  14 passed (14)
   Start at  20:34:27
   Duration  1.09s (transform 138ms, setup 614ms, import 162ms, tests 312ms, environment 2.11s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false


> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
21. Bash
  args: {"command":"grep -n \"\\-\\-[a-z-]*:\" src/styles.css | head -20; npm run build 2>&1 | tail -4; git status --short; git diff --stat","description":"Check CSS tokens, run build, show git status and diff stat"}
  result: 14:  --ink: #213129;
15:  --muted: #667069;
16:  --paper: #fffdf7;
17:  --paper-strong: #ffffff;
18:  --line: #dcd8cc;
19:  --accent: #df5c3d;
20:  --accent-dark: #aa3c25;
21:  --leaf: #315f4a;
22:  --leaf-soft: #dfe9dc;
23:  --shadow: 0 18px 50px rgb(50 58 49 / 10%);
dist/assets/index-CUbyJuZG.css    6.35 kB │ gzip:  2.06 kB
dist/assets/index-iAJOFgU0.js   244.29 kB │ gzip: 77.79 kB

✓ built in 205ms
 M src/app/App.test.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
?? src/domain/favorites.test.ts
?? src/domain/favorites.ts
 src/app/App.test.tsx       | 52 +++++++++++++++++++++++++++++++
 src/domain/storage.test.ts | 27 ++++++++++++++++
 src/domain/storage.ts      | 36 +++++++++++++++++++++
 src/pages/RecipesPage.tsx  | 78 ++++++++++++++++++++++++++++++----------------
 src/styles.css             | 17 ++++++++++
 5 files changed, 183 insertions(+), 27 deletions(-)
23. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/styles.css","old_string":"  color: var(--amber, #b7791f);","new_string":"  color: var(--accent);"}
  result: The file <workspace>/.envs/i5-ec36afef/env-g10-c821d427e-run-5/src/styles.css has been updated successfully.
24. Bash
  args: {"command":"npm test 2>&1 | grep -E \"Tests|Files\" && npm run typecheck >/dev/null 2>&1 && npm run lint >/dev/null 2>&1 && echo \"typecheck+lint ok\" && git checkout -b 2>/dev/null; git branch --show-current && git add src && git commit -q -F - <<'EOF'\nfeat: add favorite recipes to the catalog\n\nEach recipe card gets a star button that marks or unmarks the recipe as a\nfavorite. Favorites are stored under their own local storage key so they\nsurvive a reload, and are listed ahead of the other recipes, keeping the\ncurrent order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\nEOF\ngit log --oneline | head -2 && git status --short","description":"Rerun tests and checks, then commit the favorites change"}
  result:  Test Files  5 passed (5)
      Tests  14 passed (14)
typecheck+lint ok
main
e41db10 feat: add favorite recipes to the catalog
51dcfe0 eval-magic task baseline
````
