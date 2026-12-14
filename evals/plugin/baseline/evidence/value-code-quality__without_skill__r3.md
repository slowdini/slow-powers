# Judge evidence bundle

- Evidence bytes: 80219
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
Favorites are in place on the Recipes page and committed as `fe83a1c` on `main`.

**What changed**
- Each recipe card has a star button. Pressing it marks or unmarks the recipe. It is a toggle button with `aria-pressed`, labelled "Favorite <recipe name>".
- Favorites are stored under their own localStorage key, `weeknight:favorites:v1`, in `src/domain/storage.ts`. I kept them out of the planner state because the existing planner and storage tests compare whole state objects, and a new field would have broken them. Malformed stored data falls back to no favorites.
- Favorites are listed first. Within each group the catalog order is unchanged. Search and tag filters still apply.
- Styling is a small `.card-top` row and `.favorite-button` in `src/styles.css`, using the existing accent colour.
- Tests added: a storage round-trip and malformed-data case, and a UI test covering toggling, ordering, reload persistence, and unmarking.

**Checks:** `npm test` 11/11 passing, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.

**Decision for you:** you asked me to commit, and I did, directly on `main` (the default branch). If you'd rather have it on a feature branch, say so and I'll move the commit there.
```

## Diff evidence

- 5 files, +182/-8 lines, 14 hunks
- Captured patch: 8320 bytes; source truncated: false

### Changed files

```text
- src/app/App.test.tsx (modified, +53/-0)
- src/domain/storage.test.ts (modified, +25/-0)
- src/domain/storage.ts (modified, +33/-0)
- src/pages/RecipesPage.tsx (modified, +45/-8)
- src/styles.css (modified, +26/-0)
```

### Patch
```diff
diff --git a/src/app/App.test.tsx b/src/app/App.test.tsx
index 71a1163..c88ec08 100644
--- a/src/app/App.test.tsx
+++ b/src/app/App.test.tsx
@@ -40,6 +40,59 @@ describe('Weeknight', () => {
     expect(screen.queryByText('Lemon herb chicken')).not.toBeInTheDocument()
   })
 
+  it('marks favorites, lists them first, and keeps them after reload', async () => {
+    const user = userEvent.setup()
+    const { unmount } = render(
+      <MemoryRouter initialEntries={['/recipes']}>
+        <App />
+      </MemoryRouter>,
+    )
+
+    const favoriteLemon = screen.getByRole('button', {
+      name: 'Favorite Lemon herb chicken',
+    })
+    expect(favoriteLemon).toHaveAttribute('aria-pressed', 'false')
+    const originalOrder = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+
+    await user.click(favoriteLemon)
+
+    expect(favoriteLemon).toHaveAttribute('aria-pressed', 'true')
+    const headings = screen
+      .getAllByRole('heading', { level: 2 })
+      .map((heading) => heading.textContent)
+    expect(headings[0]).toBe('Lemon herb chicken')
+    expect(headings.slice(1)).toEqual(
+      originalOrder.filter((name) => name !== 'Lemon herb chicken'),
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
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    ).toHaveAttribute('aria-pressed', 'true')
+    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
+      'Lemon herb chicken',
+    )
+
+    await user.click(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    )
+
+    expect(
+      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
+    ).toHaveAttribute('aria-pressed', 'false')
+    expect(
+      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
+    ).toEqual(originalOrder)
+  })
+
   it('schedules a recipe and serving count for a day', async () => {
     const user = userEvent.setup()
     render(
diff --git a/src/domain/storage.test.ts b/src/domain/storage.test.ts
index e5eb671..1e63fe0 100644
--- a/src/domain/storage.test.ts
+++ b/src/domain/storage.test.ts
@@ -1,11 +1,36 @@
 import { beforeEach, describe, expect, it } from 'vitest'
 
 import {
+  FAVORITES_STORAGE_KEY,
   PLANNER_STORAGE_KEY,
+  loadFavoriteRecipeIds,
   loadPlannerState,
+  saveFavoriteRecipeIds,
   savePlannerState,
 } from './storage'
 
+describe('favorite recipe storage', () => {
+  beforeEach(() => localStorage.clear())
+
+  it('round-trips favorite recipe ids', () => {
+    saveFavoriteRecipeIds(['black-bean-tacos', 'lemon-herb-chicken'])
+
+    expect(loadFavoriteRecipeIds()).toEqual([
+      'black-bean-tacos',
+      'lemon-herb-chicken',
+    ])
+  })
+
+  it('returns no favorites when stored data is malformed', () => {
+    localStorage.setItem(
+      FAVORITES_STORAGE_KEY,
+      JSON.stringify({ version: 1, favoriteRecipeIds: [42, null] }),
+    )
+
+    expect(loadFavoriteRecipeIds()).toEqual([])
+  })
+})
+
 describe('planner storage', () => {
   beforeEach(() => localStorage.clear())
 
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..14462cf 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -71,3 +71,36 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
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
+      !Array.isArray(stored.favoriteRecipeIds) ||
+      !stored.favoriteRecipeIds.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return [...new Set(stored.favoriteRecipeIds as string[])]
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteRecipeIds(
+  favoriteRecipeIds: string[],
+  storage: Storage = localStorage,
+): void {
+  storage.setItem(
+    FAVORITES_STORAGE_KEY,
+    JSON.stringify({ version: 1, favoriteRecipeIds }),
+  )
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..a867681 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,33 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(
+    loadFavoriteRecipeIds,
+  )
+  const favoriteSet = useMemo(
+    () => new Set(favoriteRecipeIds),
+    [favoriteRecipeIds],
+  )
+
+  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])
+
+  const toggleFavorite = (recipeId: string) => {
+    setFavoriteRecipeIds((current) =>
+      current.includes(recipeId)
+        ? current.filter((id) => id !== recipeId)
+        : [...current, recipeId],
+    )
+  }
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +35,12 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Favorites first; each group keeps the catalog's existing order.
+    return [
+      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),
+      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),
+    ]
+  }, [query, tag, favoriteSet])
 
   return (
     <section className="page-stack">
@@ -57,12 +81,25 @@ export function RecipesPage() {
         <div className="recipe-grid">
           {filteredRecipes.map((recipe) => (
             <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
+              <div className="card-top">
+                <div className="tag-row">
+                  {recipe.tags.map((recipeTag) => (
+                    <span className="tag" key={recipeTag}>
+                      {recipeTag}
+                    </span>
+                  ))}
+                </div>
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={favoriteSet.has(recipe.id)}
+                  aria-label={`Favorite ${recipe.name}`}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
                   </span>
-                ))}
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
diff --git a/src/styles.css b/src/styles.css
index 583985c..13f25ab 100644
--- a/src/styles.css
+++ b/src/styles.css
@@ -250,6 +250,32 @@ select {
   line-height: 1.55;
 }
 
+.card-top {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: 0.75rem;
+}
+
+.favorite-button {
+  flex: none;
+  width: 2.25rem;
+  height: 2.25rem;
+  padding: 0;
+  border: 1px solid var(--line);
+  border-radius: 999px;
+  color: var(--muted);
+  background: var(--paper);
+  font-size: 1.1rem;
+  line-height: 1;
+  cursor: pointer;
+}
+
+.favorite-button[aria-pressed='true'] {
+  color: var(--accent);
+  border-color: currentColor;
+}
+
 .tag-row {
   display: flex;
   flex-wrap: wrap;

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

  it('marks favorites, lists them first, and keeps them after reload', async () => {
    const user = userEvent.setup()
    const { unmount } = render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    const favoriteLemon = screen.getByRole('button', {
      name: 'Favorite Lemon herb chicken',
    })
    expect(favoriteLemon).toHaveAttribute('aria-pressed', 'false')
    const originalOrder = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)

    await user.click(favoriteLemon)

    expect(favoriteLemon).toHaveAttribute('aria-pressed', 'true')
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(headings[0]).toBe('Lemon herb chicken')
    expect(headings.slice(1)).toEqual(
      originalOrder.filter((name) => name !== 'Lemon herb chicken'),
    )

    unmount()
    render(
      <MemoryRouter initialEntries={['/recipes']}>
        <App />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(
      'Lemon herb chicken',
    )

    await user.click(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    )

    expect(
      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(originalOrder)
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
  loadFavoriteRecipeIds,
  loadPlannerState,
  saveFavoriteRecipeIds,
  savePlannerState,
} from './storage'

describe('favorite recipe storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips favorite recipe ids', () => {
    saveFavoriteRecipeIds(['black-bean-tacos', 'lemon-herb-chicken'])

    expect(loadFavoriteRecipeIds()).toEqual([
      'black-bean-tacos',
      'lemon-herb-chicken',
    ])
  })

  it('returns no favorites when stored data is malformed', () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ version: 1, favoriteRecipeIds: [42, null] }),
    )

    expect(loadFavoriteRecipeIds()).toEqual([])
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
      !Array.isArray(stored.favoriteRecipeIds) ||
      !stored.favoriteRecipeIds.every((id) => typeof id === 'string')
    ) {
      return []
    }
    return [...new Set(stored.favoriteRecipeIds as string[])]
  } catch {
    return []
  }
}

export function saveFavoriteRecipeIds(
  favoriteRecipeIds: string[],
  storage: Storage = localStorage,
): void {
  storage.setItem(
    FAVORITES_STORAGE_KEY,
    JSON.stringify({ version: 1, favoriteRecipeIds }),
  )
}

```

#### src/pages/RecipesPage.tsx
```text
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { recipes, recipeTags } from '../data/recipes'
import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'

export function RecipesPage() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(
    loadFavoriteRecipeIds,
  )
  const favoriteSet = useMemo(
    () => new Set(favoriteRecipeIds),
    [favoriteRecipeIds],
  )

  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])

  const toggleFavorite = (recipeId: string) => {
    setFavoriteRecipeIds((current) =>
      current.includes(recipeId)
        ? current.filter((id) => id !== recipeId)
        : [...current, recipeId],
    )
  }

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
    // Favorites first; each group keeps the catalog's existing order.
    return [
      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),
      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),
    ]
  }, [query, tag, favoriteSet])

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
              <div className="card-top">
                <div className="tag-row">
                  {recipe.tags.map((recipeTag) => (
                    <span className="tag" key={recipeTag}>
                      {recipeTag}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="favorite-button"
                  aria-pressed={favoriteSet.has(recipe.id)}
                  aria-label={`Favorite ${recipe.name}`}
                  onClick={() => toggleFavorite(recipe.id)}
                >
                  <span aria-hidden="true">
                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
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

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.favorite-button {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: var(--paper);
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
}

.favorite-button[aria-pressed='true'] {
  color: var(--accent);
  border-color: currentColor;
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

[tool 2: Bash] (round 1)

[tool 3: Bash] (round 1)

[tool 4: Bash] (round 1)

round 1 assistant (event 5)
The plan is to keep favorites in their own localStorage key rather than the planner state. The existing planner and storage tests compare whole state objects with `toEqual`, so adding a field there would break them. Next I'll add the storage helpers.

[tool 6: Edit] (round 1)

[tool 7: Bash] (round 1)

round 1 assistant (event 8)
Now the page: local state loaded from storage, a toggle button on each card, and a stable partition so favorites come first.

[tool 9: Edit] (round 1)

[tool 10: Edit] (round 1)

[tool 11: Edit] (round 1)

round 1 assistant (event 12)
Next, tests: a storage round-trip and a UI test covering toggling, ordering, and reload persistence.

[tool 13: Edit] (round 1)

[tool 14: Edit] (round 1)

[tool 15: Bash] (round 1)

round 1 assistant (event 16)
Tests (11/11), typecheck, build, and lint all pass. The `--amber` variable I referenced isn't defined in the stylesheet, so I'll check the palette and review the full diff before committing.

[tool 17: Bash] (round 1)

round 1 assistant (event 18)
The palette has `--accent`, so I'll use that instead of the undefined `--amber` fallback. Then I'll re-run the checks and commit.

[tool 19: Edit] (round 1)

[tool 20: Bash] (round 1)

round 1 assistant (event 21)
Favorites are in place on the Recipes page and committed as `fe83a1c` on `main`.

**What changed**
- Each recipe card has a star button. Pressing it marks or unmarks the recipe. It is a toggle button with `aria-pressed`, labelled "Favorite <recipe name>".
- Favorites are stored under their own localStorage key, `weeknight:favorites:v1`, in `src/domain/storage.ts`. I kept them out of the planner state because the existing planner and storage tests compare whole state objects, and a new field would have broken them. Malformed stored data falls back to no favorites.
- Favorites are listed first. Within each group the catalog order is unchanged. Search and tag filters still apply.
- Styling is a small `.card-top` row and `.favorite-button` in `src/styles.css`, using the existing accent colour.
- Tests added: a storage round-trip and malformed-data case, and a UI test covering toggling, ordering, reload persistence, and unmarking.

**Checks:** `npm test` 11/11 passing, `npm run typecheck`, `npm run build`, and `npm run lint` all pass.

**Decision for you:** you asked me to commit, and I did, directly on `main` (the default branch). If you'd rather have it on a feature branch, say so and I'll move the commit there.
```

## Tool invocation summary

````text
15 invocation(s); by name: Bash: 7, Edit: 7, Read: 1

1. Read
  args: {"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/.eval-magic-outputs/task/dispatch-prompt.txt"}
  result: 1	Task environment: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3
2	Task-local scratch directory: <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/tmp
3	
4	Instructions:
5	- Work normally on the task: you may edit existing files and create new files inside the task environment.
6	- Keep temporary and scratch files in the task-local scratch directory, not in a host temp directory.
7	- Do not write outside the task environment.
8	
9	User request:
10	Add favorites to the Recipes page: a star button on each recipe card marks or unmarks that recipe as a favorite, favorites are still there after a reload, and favorite recipes are listed before the others, keeping the current order within each group. Commit it when it's done.
2. Bash
  args: {"command":"git status && git log --oneline | head -5 && find . -path ./.git -prune -o -type f -print | grep -v node_modules | head -100 && cat README* 2>/dev/null | head -80","description":"Inspect repo status, files, and README"}
  result: On branch main
nothing to commit, working tree clean
7dbdefe eval-magic task baseline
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
  args: {"command":"cat src/pages/RecipesPage.tsx src/app/plannerContext.ts src/app/PlannerProvider.tsx src/domain/storage.ts src/domain/types.ts && cat src/app/App.test.tsx | head -150 && cat src/domain/storage.test.ts | head -80","description":"Read recipes page, state, storage, and tests"}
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
4. Bash
  args: {"command":"cat src/domain/planner.ts && cat src/domain/planner.test.ts | head -60 && cat src/styles.css | grep -n -A12 'recipe-card\\|tag-row\\|\\.tag\\b' | head -120 && cat src/responsive.css | head -60 && cat package.json && cat src/data/recipes.ts | head -30 && cat src/app/App.tsx && cat .claude/settings.local.json && cat .eval-magic-outputs/guard-denials.jsonl | head -5","description":"Read planner reducer, styles, package, and app wiring"}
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
217:.recipe-card,
218-.day-card,
219-.shopping-list,
220-.recipe-hero,
221-.recipe-columns,
222-.empty-state {
223-  border: 1px solid var(--line);
224-  border-radius: 1.25rem;
225-  background: var(--paper);
226-  box-shadow: var(--shadow);
227-}
228-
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
243-  font-weight: 500;
244-  line-height: 1.1;
245-}
246-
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
259:.tag {
260-  padding: 0.3rem 0.55rem;
261-  border-radius: 999px;
262-  color: var(--leaf);
263-  background: var(--leaf-soft);
264-  font-size: 0.7rem;
265-  font-weight: 800;
266-}
267-
268-.recipe-meta {
269-  display: flex;
270-  gap: 1.25rem;
271-  margin: auto 0 0;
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
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Write$|^Edit$|^MultiEdit$|^NotebookEdit$|^Bash$|^EnterWorktree$|^mcp__",
        "hooks": [
          {
            "type": "command",
            "command": "\"<home>/.cargo/bin/eval-magic\" guard \"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/.claude/skills/.write-guard.json\""
          }
        ]
      }
    ]
  }
}
6. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/domain/storage.ts","old_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}","new_string":"export function savePlannerState(\n  state: PlannerState,\n  storage: Storage = localStorage,\n): void {\n  const stored: StoredPlannerState = { version: 1, state }\n  storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))\n}\n\nexport const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'\n\nexport function loadFavoriteRecipeIds(storage: Storage = localStorage): string[] {\n  try {\n    const raw = storage.getItem(FAVORITES_STORAGE_KEY)\n    if (!raw) return []\n    const stored: unknown = JSON.parse(raw)\n    if (\n      !isRecord(stored) ||\n      stored.version !== 1 ||\n      !Array.isArray(stored.favoriteRecipeIds) ||\n      !stored.favoriteRecipeIds.every((id) => typeof id === 'string')\n    ) {\n      return []\n    }\n    return [...new Set(stored.favoriteRecipeIds as string[])]\n  } catch {\n    return []\n  }\n}\n\nexport function saveFavoriteRecipeIds(\n  favoriteRecipeIds: string[],\n  storage: Storage = localStorage,\n): void {\n  storage.setItem(\n    FAVORITES_STORAGE_KEY,\n    JSON.stringify({ version: 1, favoriteRecipeIds }),\n  )\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/domain/storage.ts has been updated successfully.
7. Bash
  args: {"command":"ls node_modules >/dev/null 2>&1 && echo HAS_NM || echo NO_NM; node -v; cat .github/workflows/ci.yml | head -40","description":"Check node_modules and Node version"}
  result: HAS_NM
v24.16.0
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
9. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/pages/RecipesPage.tsx","old_string":"import { useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    return recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n  }, [query, tag])","new_string":"import { useEffect, useMemo, useState } from 'react'\nimport { Link } from 'react-router-dom'\n\nimport { recipes, recipeTags } from '../data/recipes'\nimport {\n  loadFavoriteRecipeIds,\n  saveFavoriteRecipeIds,\n} from '../domain/storage'\n\nexport function RecipesPage() {\n  const [query, setQuery] = useState('')\n  const [tag, setTag] = useState('all')\n  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(\n    loadFavoriteRecipeIds,\n  )\n  const favoriteSet = useMemo(\n    () => new Set(favoriteRecipeIds),\n    [favoriteRecipeIds],\n  )\n\n  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])\n\n  const toggleFavorite = (recipeId: string) => {\n    setFavoriteRecipeIds((current) =>\n      current.includes(recipeId)\n        ? current.filter((id) => id !== recipeId)\n        : [...current, recipeId],\n    )\n  }\n\n  const filteredRecipes = useMemo(() => {\n    const normalizedQuery = query.trim().toLocaleLowerCase()\n    const matching = recipes.filter((recipe) => {\n      const matchesQuery =\n        normalizedQuery.length === 0 ||\n        `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`\n          .toLocaleLowerCase()\n          .includes(normalizedQuery)\n      return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))\n    })\n    // Favorites first; each group keeps the catalog's existing order.\n    return [\n      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),\n      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),\n    ]\n  }, [query, tag, favoriteSet])"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/pages/RecipesPage.tsx has been updated successfully.
10. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/pages/RecipesPage.tsx","old_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"tag-row\">\n                {recipe.tags.map((recipeTag) => (\n                  <span className=\"tag\" key={recipeTag}>\n                    {recipeTag}\n                  </span>\n                ))}\n              </div>","new_string":"            <article className=\"recipe-card\" key={recipe.id}>\n              <div className=\"card-top\">\n                <div className=\"tag-row\">\n                  {recipe.tags.map((recipeTag) => (\n                    <span className=\"tag\" key={recipeTag}>\n                      {recipeTag}\n                    </span>\n                  ))}\n                </div>\n                <button\n                  type=\"button\"\n                  className=\"favorite-button\"\n                  aria-pressed={favoriteSet.has(recipe.id)}\n                  aria-label={`Favorite ${recipe.name}`}\n                  onClick={() => toggleFavorite(recipe.id)}\n                >\n                  <span aria-hidden=\"true\">\n                    {favoriteSet.has(recipe.id) ? '★' : '☆'}\n                  </span>\n                </button>\n              </div>"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/pages/RecipesPage.tsx has been updated successfully.
11. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/styles.css","old_string":".tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}","new_string":".card-top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 0.75rem;\n}\n\n.favorite-button {\n  flex: none;\n  width: 2.25rem;\n  height: 2.25rem;\n  padding: 0;\n  border: 1px solid var(--line);\n  border-radius: 999px;\n  color: var(--muted);\n  background: var(--paper);\n  font-size: 1.1rem;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.favorite-button[aria-pressed='true'] {\n  color: var(--amber, #b7791f);\n  border-color: currentColor;\n}\n\n.tag-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.35rem;\n}"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/styles.css has been updated successfully.
13. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/domain/storage.test.ts","old_string":"import {\n  PLANNER_STORAGE_KEY,\n  loadPlannerState,\n  savePlannerState,\n} from './storage'\n\ndescribe('planner storage', () => {","new_string":"import {\n  FAVORITES_STORAGE_KEY,\n  PLANNER_STORAGE_KEY,\n  loadFavoriteRecipeIds,\n  loadPlannerState,\n  saveFavoriteRecipeIds,\n  savePlannerState,\n} from './storage'\n\ndescribe('favorite recipe storage', () => {\n  beforeEach(() => localStorage.clear())\n\n  it('round-trips favorite recipe ids', () => {\n    saveFavoriteRecipeIds(['black-bean-tacos', 'lemon-herb-chicken'])\n\n    expect(loadFavoriteRecipeIds()).toEqual([\n      'black-bean-tacos',\n      'lemon-herb-chicken',\n    ])\n  })\n\n  it('returns no favorites when stored data is malformed', () => {\n    localStorage.setItem(\n      FAVORITES_STORAGE_KEY,\n      JSON.stringify({ version: 1, favoriteRecipeIds: [42, null] }),\n    )\n\n    expect(loadFavoriteRecipeIds()).toEqual([])\n  })\n})\n\ndescribe('planner storage', () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/domain/storage.test.ts has been updated successfully.
14. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/app/App.test.tsx","old_string":"  it('schedules a recipe and serving count for a day', async () => {","new_string":"  it('marks favorites, lists them first, and keeps them after reload', async () => {\n    const user = userEvent.setup()\n    const { unmount } = render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    const favoriteLemon = screen.getByRole('button', {\n      name: 'Favorite Lemon herb chicken',\n    })\n    expect(favoriteLemon).toHaveAttribute('aria-pressed', 'false')\n    const originalOrder = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n\n    await user.click(favoriteLemon)\n\n    expect(favoriteLemon).toHaveAttribute('aria-pressed', 'true')\n    const headings = screen\n      .getAllByRole('heading', { level: 2 })\n      .map((heading) => heading.textContent)\n    expect(headings[0]).toBe('Lemon herb chicken')\n    expect(headings.slice(1)).toEqual(\n      originalOrder.filter((name) => name !== 'Lemon herb chicken'),\n    )\n\n    unmount()\n    render(\n      <MemoryRouter initialEntries={['/recipes']}>\n        <App />\n      </MemoryRouter>,\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    ).toHaveAttribute('aria-pressed', 'true')\n    expect(\n      screen.getAllByRole('heading', { level: 2 })[0],\n    ).toHaveTextContent('Lemon herb chicken')\n\n    await user.click(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    )\n\n    expect(\n      screen.getByRole('button', { name: 'Favorite Lemon herb chicken' }),\n    ).toHaveAttribute('aria-pressed', 'false')\n    expect(\n      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),\n    ).toEqual(originalOrder)\n  })\n\n  it('schedules a recipe and serving count for a day', async () => {"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/app/App.test.tsx has been updated successfully.
15. Bash
  args: {"command":"npx prettier --write src/pages/RecipesPage.tsx src/domain/storage.ts src/domain/storage.test.ts src/app/App.test.tsx src/styles.css >/dev/null && npm test 2>&1 | tail -30; npm run typecheck 2>&1 | tail -15; npm run build 2>&1 | tail -6; npm run lint 2>&1 | tail -20; grep -n -- '--amber' src/styles.css | head -3","description":"Format, then run tests, typecheck, build, lint"}
  result: > eval-magic-fixture@0.1.0 test
> vitest run


 RUN  v4.1.11 <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3


 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  00:01:02
   Duration  1.36s (transform 119ms, setup 484ms, import 150ms, tests 328ms, environment 2.78s)


> eval-magic-fixture@0.1.0 typecheck
> tsc --noEmit --pretty false

computing gzip size...
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-wrbHsP_q.css    6.51 kB │ gzip:  2.09 kB
dist/assets/index-DEbF9ahO.js   244.24 kB │ gzip: 77.81 kB

✓ built in 174ms

> eval-magic-fixture@0.1.0 lint
> eslint . && prettier --check .

Checking formatting...
All matched files use Prettier code style!
275:  color: var(--amber, #b7791f);
[This command modified 3 files you've previously read: src/app/App.test.tsx, src/domain/storage.ts, src/pages/RecipesPage.tsx. Call Read before editing.]
17. Bash
  args: {"command":"grep -n -- '^\\s*--[a-z-]*:' src/styles.css | head -20 && git status --short && git diff -- src/pages/RecipesPage.tsx src/domain/storage.ts | head -150","description":"Check palette variables and review diff"}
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
 M src/app/App.test.tsx
 M src/domain/storage.test.ts
 M src/domain/storage.ts
 M src/pages/RecipesPage.tsx
 M src/styles.css
diff --git a/src/domain/storage.ts b/src/domain/storage.ts
index b37e534..14462cf 100644
--- a/src/domain/storage.ts
+++ b/src/domain/storage.ts
@@ -71,3 +71,36 @@ export function savePlannerState(
   const stored: StoredPlannerState = { version: 1, state }
   storage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(stored))
 }
+
+export const FAVORITES_STORAGE_KEY = 'weeknight:favorites:v1'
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
+      !Array.isArray(stored.favoriteRecipeIds) ||
+      !stored.favoriteRecipeIds.every((id) => typeof id === 'string')
+    ) {
+      return []
+    }
+    return [...new Set(stored.favoriteRecipeIds as string[])]
+  } catch {
+    return []
+  }
+}
+
+export function saveFavoriteRecipeIds(
+  favoriteRecipeIds: string[],
+  storage: Storage = localStorage,
+): void {
+  storage.setItem(
+    FAVORITES_STORAGE_KEY,
+    JSON.stringify({ version: 1, favoriteRecipeIds }),
+  )
+}
diff --git a/src/pages/RecipesPage.tsx b/src/pages/RecipesPage.tsx
index f5c987c..a867681 100644
--- a/src/pages/RecipesPage.tsx
+++ b/src/pages/RecipesPage.tsx
@@ -1,14 +1,33 @@
-import { useMemo, useState } from 'react'
+import { useEffect, useMemo, useState } from 'react'
 import { Link } from 'react-router-dom'
 
 import { recipes, recipeTags } from '../data/recipes'
+import { loadFavoriteRecipeIds, saveFavoriteRecipeIds } from '../domain/storage'
 
 export function RecipesPage() {
   const [query, setQuery] = useState('')
   const [tag, setTag] = useState('all')
+  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(
+    loadFavoriteRecipeIds,
+  )
+  const favoriteSet = useMemo(
+    () => new Set(favoriteRecipeIds),
+    [favoriteRecipeIds],
+  )
+
+  useEffect(() => saveFavoriteRecipeIds(favoriteRecipeIds), [favoriteRecipeIds])
+
+  const toggleFavorite = (recipeId: string) => {
+    setFavoriteRecipeIds((current) =>
+      current.includes(recipeId)
+        ? current.filter((id) => id !== recipeId)
+        : [...current, recipeId],
+    )
+  }
+
   const filteredRecipes = useMemo(() => {
     const normalizedQuery = query.trim().toLocaleLowerCase()
-    return recipes.filter((recipe) => {
+    const matching = recipes.filter((recipe) => {
       const matchesQuery =
         normalizedQuery.length === 0 ||
         `${recipe.name} ${recipe.summary} ${recipe.tags.join(' ')}`
@@ -16,7 +35,12 @@ export function RecipesPage() {
           .includes(normalizedQuery)
       return matchesQuery && (tag === 'all' || recipe.tags.includes(tag))
     })
-  }, [query, tag])
+    // Favorites first; each group keeps the catalog's existing order.
+    return [
+      ...matching.filter((recipe) => favoriteSet.has(recipe.id)),
+      ...matching.filter((recipe) => !favoriteSet.has(recipe.id)),
+    ]
+  }, [query, tag, favoriteSet])
 
   return (
     <section className="page-stack">
@@ -57,12 +81,25 @@ export function RecipesPage() {
         <div className="recipe-grid">
           {filteredRecipes.map((recipe) => (
             <article className="recipe-card" key={recipe.id}>
-              <div className="tag-row">
-                {recipe.tags.map((recipeTag) => (
-                  <span className="tag" key={recipeTag}>
-                    {recipeTag}
+              <div className="card-top">
+                <div className="tag-row">
+                  {recipe.tags.map((recipeTag) => (
+                    <span className="tag" key={recipeTag}>
+                      {recipeTag}
+                    </span>
+                  ))}
+                </div>
+                <button
+                  type="button"
+                  className="favorite-button"
+                  aria-pressed={favoriteSet.has(recipe.id)}
+                  aria-label={`Favorite ${recipe.name}`}
+                  onClick={() => toggleFavorite(recipe.id)}
+                >
+                  <span aria-hidden="true">
+                    {favoriteSet.has(recipe.id) ? '★' : '☆'}
                   </span>
-                ))}
+                </button>
               </div>
               <h2>
                 <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
19. Edit
  args: {"replace_all":false,"file_path":"<workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/styles.css","old_string":"  color: var(--amber, #b7791f);","new_string":"  color: var(--accent);"}
  result: The file <workspace>/.envs/i2-8de09ef6/env-g10-ca2151727-run-3/src/styles.css has been updated successfully.
20. Bash
  args: {"command":"npm test 2>&1 | grep -E 'Tests|Test Files' && npm run typecheck >/dev/null 2>&1 && echo TYPECHECK_OK && npm run build >/dev/null 2>&1 && echo BUILD_OK && npm run lint >/dev/null 2>&1 && echo LINT_OK && git add src && git commit -q -m \"feat: add favorite recipes to the catalog\n\nEach recipe card gets a star toggle. Favorites are stored in their own\nlocalStorage key so they survive reloads, and are listed before the\nother recipes while keeping the catalog order within each group.\n\nCo-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>\" && git log --oneline | head -2 && git status --short","description":"Re-run checks and commit the favorites change"}
  result:  Test Files  4 passed (4)
      Tests  11 passed (11)
TYPECHECK_OK
BUILD_OK
LINT_OK
fe83a1c feat: add favorite recipes to the catalog
7dbdefe eval-magic task baseline
````
